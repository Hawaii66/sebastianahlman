import { codes } from "@sebastianahlman/auth-db";
import {
  type AuthorizeQuery,
  authorizeQuerySchema,
} from "@sebastianahlman/auth-schema";
import type { Context } from "@sebastianahlman/ctx";
import type { ILogger } from "@sebastianahlman/logger";
import type { IRandom } from "@sebastianahlman/random";
import { assertRedirectUri, requireClient } from "./clients";
import { sha256Base64Url } from "./crypto";
import { startGithubLogin } from "./github";
import { getValidSession } from "./sessions";
import type { AuthServerContext, IAuthDatabase, IAuthEnv, INow } from "./types";
import { AuthError } from "./types";

export type AuthorizeResult =
  | { type: "redirect"; location: string }
  | { type: "error"; status: number; code: string; message: string };

async function mintAuthorizationCode(
  ctx: Context<[IAuthDatabase, IAuthEnv, INow, IRandom]>,
  input: {
    clientId: string;
    userId: string;
    redirectUri: string;
    codeChallenge: string;
  },
) {
  const code = ctx.random.token(32);
  const codeHash = await sha256Base64Url(code);
  const now = ctx.now();
  const expiresAt = new Date(now.getTime() + ctx.env.codeTtlSeconds * 1000);

  await ctx.db.insert(codes).values({
    id: ctx.random.id(),
    clientId: input.clientId,
    userId: input.userId,
    codeHash,
    redirectUri: input.redirectUri,
    codeChallenge: input.codeChallenge,
    expiresAt,
  });

  return code;
}

export async function handleAuthorize(
  ctx: AuthServerContext,
  rawQuery: Record<string, string | undefined>,
  sessionId: string | null,
): Promise<AuthorizeResult> {
  let query: AuthorizeQuery;
  try {
    query = authorizeQuerySchema.parse(rawQuery);
  } catch {
    ctx.log.warn("authorize request invalid");
    return {
      type: "error",
      status: 400,
      code: "invalid_request",
      message: "Invalid authorize request",
    };
  }

  try {
    const client = await requireClient(ctx, query.client_id);
    assertRedirectUri(client, query.redirect_uri);

    const session = sessionId ? await getValidSession(ctx, sessionId) : null;
    if (!session) {
      const location = await startGithubLogin(ctx, {
        clientId: query.client_id,
        redirectUri: query.redirect_uri,
        codeChallenge: query.code_challenge,
        appState: query.state,
      });
      return { type: "redirect", location };
    }

    const code = await mintAuthorizationCode(ctx, {
      clientId: query.client_id,
      userId: session.userId,
      redirectUri: query.redirect_uri,
      codeChallenge: query.code_challenge,
    });

    ctx.log.info("authorization code issued", {
      clientId: query.client_id,
      userId: session.userId,
    });

    const location = new URL(query.redirect_uri);
    location.searchParams.set("code", code);
    location.searchParams.set("state", query.state);
    return { type: "redirect", location: location.toString() };
  } catch (error) {
    if (error instanceof AuthError) {
      ctx.log.warn("authorize failed", {
        code: error.code,
        status: error.status,
      });
      return {
        type: "error",
        status: error.status,
        code: error.code,
        message: error.message,
      };
    }
    throw error;
  }
}

export async function completeAuthorizeAfterLogin(
  ctx: Context<[IAuthDatabase, IAuthEnv, ILogger, INow, IRandom]>,
  pending: {
    clientId: string;
    redirectUri: string;
    codeChallenge: string;
    appState: string;
  },
  userId: string,
) {
  const client = await requireClient(ctx, pending.clientId);
  assertRedirectUri(client, pending.redirectUri);
  const code = await mintAuthorizationCode(ctx, {
    clientId: pending.clientId,
    userId,
    redirectUri: pending.redirectUri,
    codeChallenge: pending.codeChallenge,
  });
  ctx.log.info("authorization code issued after login", {
    clientId: pending.clientId,
    userId,
  });
  const location = new URL(pending.redirectUri);
  location.searchParams.set("code", code);
  location.searchParams.set("state", pending.appState);
  return location.toString();
}
