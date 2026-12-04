import { oauthStates } from "@sebastianahlman/auth-db";
import type { Context } from "@sebastianahlman/ctx";
import type { ILogger } from "@sebastianahlman/logger";
import { eq } from "drizzle-orm";
import { createPkcePair, randomId } from "./crypto";
import type { IAuthDatabase, IAuthEnv, WithNow } from "./types";
import { AuthError } from "./types";

type PendingAuthorize = {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  appState: string;
};

export async function startGithubLogin(
  ctx: Context<[IAuthDatabase, IAuthEnv, ILogger]> & WithNow,
  pending: PendingAuthorize,
) {
  const { verifier, challenge } = await createPkcePair();
  const state = randomId();
  const now = (ctx.now ?? (() => new Date()))();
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
  ctx: Context<[IAuthDatabase]> & WithNow,
  state: string,
) {
  const now = (ctx.now ?? (() => new Date()))();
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
  ctx: Context<[IAuthEnv, ILogger]>,
  code: string,
  codeVerifier: string,
) {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: ctx.env.githubClientId,
      client_secret: ctx.env.githubClientSecret,
      code,
      redirect_uri: `${ctx.env.issuer}/callback`,
      code_verifier: codeVerifier,
    }),
  });

  if (!tokenRes.ok) {
    ctx.log.error("github token exchange failed", { status: tokenRes.status });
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
    ctx.log.warn("github token missing", { error: tokenJson.error });
    throw new AuthError(
      400,
      "github_token_error",
      tokenJson.error ?? "GitHub did not return an access token",
    );
  }

  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${tokenJson.access_token}`,
      "User-Agent": "sebastianahlman-auth",
    },
  });
  if (!userRes.ok) {
    ctx.log.error("github user fetch failed", { status: userRes.status });
    throw new AuthError(
      502,
      "github_user_error",
      "Failed to fetch GitHub user",
    );
  }

  const userJson = (await userRes.json()) as { id?: number };
  if (typeof userJson.id !== "number") {
    ctx.log.error("github user payload missing id");
    throw new AuthError(
      502,
      "github_user_error",
      "GitHub user payload missing id",
    );
  }

  return { githubUserId: String(userJson.id) };
}
