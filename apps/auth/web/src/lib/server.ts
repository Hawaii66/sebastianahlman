import { env } from "cloudflare:workers";
import { DEFAULT_COOKIE_NAME } from "@sebastianahlman/auth-client-server";
import type { Client } from "@sebastianahlman/auth-schema";
import { createServerFn } from "@tanstack/react-start";
import { getRequest, setCookie } from "@tanstack/react-start/server";
import {
  type AdminEnv,
  adminFetch,
  authConfig,
  completeLogin,
  readSession,
} from "./auth";

function getEnv(): AdminEnv {
  return {
    AUTH_BASE_URL: env.AUTH_BASE_URL,
    ADMIN_ORIGIN: env.ADMIN_ORIGIN,
  };
}

export const getAuthConfig = createServerFn({ method: "GET" }).handler(() => {
  const config = authConfig(getEnv());
  return {
    clientId: config.clientId,
    redirectUri: config.redirectUri,
    authBaseUrl: config.authBaseUrl,
  };
});

export const getSession = createServerFn({ method: "GET" }).handler(
  async () => {
    const request = getRequest();
    return readSession(request, getEnv());
  },
);

export const finishLogin = createServerFn({ method: "POST" })
  .validator((data: { code: string; codeVerifier: string }) => data)
  .handler(async ({ data }) => {
    const adminEnv = getEnv();
    const result = await completeLogin(adminEnv, {
      code: data.code,
      codeVerifier: data.codeVerifier,
    });
    setCookie(DEFAULT_COOKIE_NAME, result.tokens.access_token, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: adminEnv.ADMIN_ORIGIN.startsWith("https://"),
      maxAge: result.tokens.expires_in,
    });
    return { ok: true as const };
  });

export const logout = createServerFn({ method: "POST" }).handler(() => {
  const adminEnv = getEnv();
  setCookie(DEFAULT_COOKIE_NAME, "", {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: adminEnv.ADMIN_ORIGIN.startsWith("https://"),
    maxAge: 0,
  });
  return { ok: true as const };
});

export const listClients = createServerFn({ method: "GET" }).handler(
  async () => {
    const request = getRequest();
    const response = await adminFetch(getEnv(), request, "/api/clients");
    if (response.status === 403) {
      return { forbidden: true as const, clients: [] as Client[] };
    }
    if (response.status === 401) {
      return {
        forbidden: false as const,
        clients: [] as Client[],
        unauthorized: true as const,
      };
    }
    if (!response.ok) {
      throw new Error(`Failed to list clients (${response.status})`);
    }
    const json = (await response.json()) as { clients: Client[] };
    return {
      forbidden: false as const,
      clients: json.clients,
      unauthorized: false as const,
    };
  },
);

export const createClientFn = createServerFn({ method: "POST" })
  .validator(
    (data: { id: string; name: string; redirectUris: string[] }) => data,
  )
  .handler(async ({ data }) => {
    const request = getRequest();
    const response = await adminFetch(getEnv(), request, "/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || `Create failed (${response.status})`);
    }
    return (await response.json()) as { client: Client };
  });

export const deleteClientFn = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const request = getRequest();
    const response = await adminFetch(
      getEnv(),
      request,
      `/api/clients/${encodeURIComponent(data.id)}`,
      { method: "DELETE" },
    );
    if (!response.ok && response.status !== 204) {
      throw new Error(`Delete failed (${response.status})`);
    }
    return { ok: true as const };
  });
