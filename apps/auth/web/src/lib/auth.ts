import {
  buildAccessCookie,
  buildClearAccessCookie,
  exchangeCode,
  getBearerOrCookieToken,
  getSessionFromRequest,
} from "@sebastianahlman/auth-client-server";
import { ADMIN_CLIENT_ID } from "@sebastianahlman/auth-schema";

export type AdminEnv = {
  AUTH_BASE_URL: string;
  ADMIN_ORIGIN: string;
};

export function authConfig(env: AdminEnv) {
  const authBaseUrl = env.AUTH_BASE_URL.replace(/\/$/, "");
  const adminOrigin = env.ADMIN_ORIGIN.replace(/\/$/, "");
  return {
    authBaseUrl,
    adminOrigin,
    clientId: ADMIN_CLIENT_ID,
    redirectUri: `${adminOrigin}/auth/callback`,
    issuer: authBaseUrl,
    jwksUrl: `${authBaseUrl}/.well-known/jwks.json`,
    audience: ADMIN_CLIENT_ID,
  };
}

export async function readSession(request: Request, env: AdminEnv) {
  const config = authConfig(env);
  return getSessionFromRequest(request, {
    audience: config.audience,
    issuer: config.issuer,
    jwksUrl: config.jwksUrl,
  });
}

export async function completeLogin(
  env: AdminEnv,
  input: {
    code: string;
    codeVerifier: string;
  },
) {
  const config = authConfig(env);
  const tokens = await exchangeCode({
    authBaseUrl: config.authBaseUrl,
    clientId: config.clientId,
    code: input.code,
    redirectUri: config.redirectUri,
    codeVerifier: input.codeVerifier,
  });

  return {
    tokens,
    setCookie: buildAccessCookie(tokens.access_token, {
      maxAgeSeconds: tokens.expires_in,
      secure: config.adminOrigin.startsWith("https://"),
    }),
  };
}

export function logoutCookie(env: AdminEnv) {
  const config = authConfig(env);
  return buildClearAccessCookie({
    secure: config.adminOrigin.startsWith("https://"),
  });
}

export async function adminFetch(
  env: AdminEnv,
  request: Request,
  path: string,
  init: RequestInit = {},
) {
  const config = authConfig(env);
  const token = getBearerOrCookieToken(request);
  if (!token) {
    throw new Error("unauthorized");
  }

  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${token}`);

  return fetch(`${config.authBaseUrl}${path}`, {
    ...init,
    headers,
  });
}
