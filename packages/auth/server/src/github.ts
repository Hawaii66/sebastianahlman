import { oauthStates } from "@sebastianahlman/auth-db";
import type { Context } from "@sebastianahlman/ctx";
import type { ILogger } from "@sebastianahlman/logger";
import type { IRandom } from "@sebastianahlman/random";
import { eq } from "drizzle-orm";
import { createPkcePair } from "./crypto";
import type {
  AuthServerEnv,
  GithubClient,
  IAuthDatabase,
  IAuthEnv,
  IGithub,
  INow,
} from "./types";
import { AuthError } from "./types";

type PendingAuthorize = {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  appState: string;
};

export function createGithubClient(env: AuthServerEnv): GithubClient {
  return {
    async exchangeCode(input) {
      const tokenRes = await fetch(
        "https://github.com/login/oauth/access_token",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            client_id: env.githubClientId,
            client_secret: env.githubClientSecret,
            code: input.code,
            redirect_uri: input.redirectUri,
            code_verifier: input.codeVerifier,
          }),
        },
      );

      if (!tokenRes.ok) {
        throw new AuthError(
          502,
          "github_token_error",
          "GitHub token exchange failed",
        );
      }

      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        error?: string;
      };
      if (!tokenJson.access_token) {
        throw new AuthError(
          400,
          "github_token_error",
          tokenJson.error ?? "GitHub did not return an access token",
        );
      }

      return { accessToken: tokenJson.access_token };
    },

    async getUser(accessToken) {
      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${accessToken}`,
          "User-Agent": "sebastianahlman-auth",
        },
      });
      if (!userRes.ok) {
        throw new AuthError(
          502,
          "github_user_error",
          "Failed to fetch GitHub user",
        );
      }

      const userJson = (await userRes.json()) as { id?: number };
      if (typeof userJson.id !== "number") {
        throw new AuthError(
          502,
          "github_user_error",
          "GitHub user payload missing id",
        );
      }

      return { id: String(userJson.id) };
    },
  };
}

export async function startGithubLogin(
  ctx: Context<[IAuthDatabase, IAuthEnv, ILogger, INow, IRandom]>,
  pending: PendingAuthorize,
) {
  const { verifier, challenge } = await createPkcePair(ctx);
  const state = ctx.random.id();
  const now = ctx.now();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

  await ctx.db.insert(oauthStates).values({
    id: state,
    codeVerifier: verifier,
    pendingAuthorize: pending,
    expiresAt,
  });

  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", ctx.env.githubClientId);
  url.searchParams.set("redirect_uri", `${ctx.env.issuer}/callback`);
  url.searchParams.set("scope", "read:user");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  ctx.log.info("github login started", { clientId: pending.clientId });
  return url.toString();
}

export async function consumeOauthState(
  ctx: Context<[IAuthDatabase, INow]>,
  state: string,
) {
  const now = ctx.now();
  const row = await ctx.db.query.oauthStates.findFirst({
    where: eq(oauthStates.id, state),
  });
  if (!row || row.expiresAt.getTime() <= now.getTime()) {
    throw new AuthError(
      400,
      "invalid_state",
      "OAuth state is invalid or expired",
    );
  }
  await ctx.db.delete(oauthStates).where(eq(oauthStates.id, state));
  return row;
}

export async function exchangeGithubCode(
  ctx: Context<[IAuthEnv, ILogger, IGithub]>,
  code: string,
  codeVerifier: string,
) {
  try {
    const { accessToken } = await ctx.github.exchangeCode({
      code,
      codeVerifier,
      redirectUri: `${ctx.env.issuer}/callback`,
    });
    const user = await ctx.github.getUser(accessToken);
    return { githubUserId: user.id };
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.code === "github_token_error") {
        ctx.log.error("github token exchange failed", {
          message: error.message,
        });
      } else {
        ctx.log.error("github user fetch failed", { message: error.message });
      }
      throw error;
    }
    throw error;
  }
}
