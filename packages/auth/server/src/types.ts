import type { AuthDb } from "@sebastianahlman/auth-db";
import type {
  Context,
  ContextInterface,
  IAuth,
  IRequest,
} from "@sebastianahlman/ctx";
import type { ILogger } from "@sebastianahlman/logger";

export type AuthServerEnv = {
  issuer: string;
  githubClientId: string;
  githubClientSecret: string;
  adminGithubIds: string[];
  sessionTtlSeconds: number;
  codeTtlSeconds: number;
  accessTokenTtlSeconds: number;
};

export type IAuthDatabase = ContextInterface<"db", AuthDb>;
export type IAuthEnv = ContextInterface<"env", AuthServerEnv>;

export type AuthServerContext = Context<
  [ILogger, IAuthDatabase, IAuth, IRequest, IAuthEnv]
> & {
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
