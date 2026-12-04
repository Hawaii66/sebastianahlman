import type { AuthServerEnv } from "@sebastianahlman/auth-server";

export type WorkerBindings = {
  DB: D1Database;
  AUTH_ISSUER: string;
  ADMIN_GITHUB_IDS: string;
  SESSION_TTL_SECONDS: string;
  CODE_TTL_SECONDS: string;
  ACCESS_TOKEN_TTL_SECONDS: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
};

export function toAuthEnv(env: WorkerBindings): AuthServerEnv {
  return {
    issuer: env.AUTH_ISSUER.replace(/\/$/, ""),
    githubClientId: env.GITHUB_CLIENT_ID,
    githubClientSecret: env.GITHUB_CLIENT_SECRET,
    adminGithubIds: env.ADMIN_GITHUB_IDS.split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    sessionTtlSeconds: Number(env.SESSION_TTL_SECONDS) || 2592000,
    codeTtlSeconds: Number(env.CODE_TTL_SECONDS) || 300,
    accessTokenTtlSeconds: Number(env.ACCESS_TOKEN_TTL_SECONDS) || 3600,
  };
}
