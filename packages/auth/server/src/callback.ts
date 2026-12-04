import { completeAuthorizeAfterLogin } from "./authorize";
import { consumeOauthState, exchangeGithubCode } from "./github";
import { createSession } from "./sessions";
import type { AuthServerContext } from "./types";
import { AuthError } from "./types";
import { findOrCreateGithubUser } from "./users";

export type GithubCallbackResult = {
  redirectLocation: string;
  sessionId: string;
  sessionExpiresAt: Date;
};

export async function handleGithubCallback(
  ctx: AuthServerContext,
  input: { code?: string; state?: string; error?: string },
): Promise<GithubCallbackResult> {
  if (input.error) {
    ctx.log.warn("github denied login", { error: input.error });
    throw new AuthError(400, "github_denied", input.error);
  }
  if (!input.code || !input.state) {
    ctx.log.warn("github callback missing code or state");
    throw new AuthError(400, "invalid_request", "Missing code or state");
  }

  const oauthState = await consumeOauthState(ctx, input.state);
  const { githubUserId } = await exchangeGithubCode(
    ctx,
    input.code,
    oauthState.codeVerifier,
  );
  const { userId, created } = await findOrCreateGithubUser(ctx, githubUserId);
  const session = await createSession(ctx, userId);
  const redirectLocation = await completeAuthorizeAfterLogin(
    ctx,
    oauthState.pendingAuthorize,
    userId,
  );

  ctx.log.info("github callback completed", {
    userId,
    githubUserId,
    created,
    clientId: oauthState.pendingAuthorize.clientId,
  });

  return {
    redirectLocation,
    sessionId: session.id,
    sessionExpiresAt: session.expiresAt,
  };
}
