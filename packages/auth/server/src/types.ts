import type { AuthDb } from "@sebastianahlman/auth-db";

export type AuthServerEnv = {
  issuer: string;
  githubClientId: string;
  githubClientSecret: string;
  adminGithubIds: string[];
  sessionTtlSeconds: number;
  codeTtlSeconds: number;
  accessTokenTtlSeconds: number;
};

export type AuthServerContext = {
  db: AuthDb;
  env: AuthServerEnv;
  now?: () => Date;
};

export class AuthError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = code;
  }
}
