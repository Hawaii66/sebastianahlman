import {
  type JwtClaims,
  jwtClaimsSchema,
  type TokenResponse,
  tokenResponseSchema,
} from "@sebastianahlman/auth-schema";
import type { Context, MiddlewareHandler } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";

export const DEFAULT_COOKIE_NAME = "sa_access_token";

export type ExchangeCodeOptions = {
  authBaseUrl: string;
  clientId: string;
  code: string;
  redirectUri: string;
  codeVerifier: string;
  fetch?: typeof fetch;
};

export async function exchangeCode(
  options: ExchangeCodeOptions,
): Promise<TokenResponse> {
  const fetchFn = options.fetch ?? fetch;
  const response = await fetchFn(new URL("/token", options.authBaseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code: options.code,
      redirect_uri: options.redirectUri,
      client_id: options.clientId,
      code_verifier: options.codeVerifier,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Token exchange failed (${response.status}): ${text}`);
  }

  return tokenResponseSchema.parse(await response.json());
}

export type VerifyOptions = {
  token: string;
  jwksUrl: string;
  audience: string;
  issuer: string;
};

export async function verify(options: VerifyOptions): Promise<JwtClaims> {
  const jwks = createRemoteJWKSet(new URL(options.jwksUrl));
  const { payload } = await jwtVerify(options.token, jwks, {
    issuer: options.issuer,
    audience: options.audience,
    algorithms: ["EdDSA"],
  });
  return jwtClaimsSchema.parse(payload);
}

export type CookieOptions = {
  name?: string;
  maxAgeSeconds: number;
  secure?: boolean;
};

export function buildAccessCookie(
  token: string,
  options: CookieOptions,
): string {
  const name = options.name ?? DEFAULT_COOKIE_NAME;
  const secure = options.secure ?? true;
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${options.maxAgeSeconds}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function buildClearAccessCookie(
  options: { name?: string; secure?: boolean } = {},
): string {
  const name = options.name ?? DEFAULT_COOKIE_NAME;
  const secure = options.secure ?? true;
  const parts = [`${name}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function readCookie(
  cookieHeader: string | null | undefined,
  name = DEFAULT_COOKIE_NAME,
): string | null {
  if (!cookieHeader) {
    return null;
  }
  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export function getBearerOrCookieToken(
  request: Request,
  cookieName = DEFAULT_COOKIE_NAME,
): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization?.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim();
  }
  return readCookie(request.headers.get("cookie"), cookieName);
}

export type RequireAuthOptions = {
  audience: string;
  issuer: string;
  jwksUrl: string;
  cookieName?: string;
};

type AuthVariables = {
  auth: JwtClaims;
};

export function requireAuth(
  options: RequireAuthOptions,
): MiddlewareHandler<{ Variables: AuthVariables }> {
  return async (c, next) => {
    const token = getBearerOrCookieToken(c.req.raw, options.cookieName);
    if (!token) {
      return c.json({ error: "unauthorized" }, 401);
    }
    try {
      const claims = await verify({
        token,
        audience: options.audience,
        issuer: options.issuer,
        jwksUrl: options.jwksUrl,
      });
      c.set("auth", claims);
      await next();
    } catch {
      return c.json({ error: "unauthorized" }, 401);
    }
  };
}

export async function getSessionFromRequest(
  request: Request,
  options: RequireAuthOptions,
): Promise<JwtClaims | null> {
  const token = getBearerOrCookieToken(request, options.cookieName);
  if (!token) {
    return null;
  }
  try {
    return await verify({
      token,
      audience: options.audience,
      issuer: options.issuer,
      jwksUrl: options.jwksUrl,
    });
  } catch {
    return null;
  }
}

export function getAuth(c: Context<{ Variables: AuthVariables }>): JwtClaims {
  return c.get("auth");
}
