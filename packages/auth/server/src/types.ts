import type { AuthDb } from "@sebastianahlman/auth-db";
import type {
  Context,
  ContextInterface,
  IAuth,
  IRequest,
} from "@sebastianahlman/ctx";
import type { ILogger } from "@sebastianahlman/logger";
import type { IRandom } from "@sebastianahlman/random";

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
export type INow = ContextInterface<"now", () => Date>;

export type GithubClient = {
  exchangeCode(input: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
  }): Promise<{ accessToken: string }>;
  getUser(accessToken: string): Promise<{ id: string }>;
};

export type IGithub = ContextInterface<"github", GithubClient>;

/** Unauthenticated request context (no auth field). */
export type AuthServerContext = Context<
  [ILogger, IAuthDatabase, IRequest, IAuthEnv, INow, IRandom, IGithub]
>;

/** Request context after a signed-in user is attached. */
export type AuthenticatedAuthServerContext = AuthServerContext &
  Context<[IAuth]>;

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
