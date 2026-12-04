import { sessions } from "@sebastianahlman/auth-db";
import type { Context } from "@sebastianahlman/ctx";
import type { IRandom } from "@sebastianahlman/random";
import { and, eq, gt } from "drizzle-orm";
import type { IAuthDatabase, IAuthEnv, INow } from "./types";
import { AuthError } from "./types";

export async function createSession(
  ctx: Context<[IAuthDatabase, IAuthEnv, INow, IRandom]>,
  userId: string,
) {
  const now = ctx.now();
  const expiresAt = new Date(now.getTime() + ctx.env.sessionTtlSeconds * 1000);
  const id = ctx.random.id();
  await ctx.db.insert(sessions).values({
    id,
    userId,
    expiresAt,
  });
  return { id, expiresAt };
}

export async function getValidSession(
  ctx: Context<[IAuthDatabase, INow]>,
  sessionId: string,
) {
  const now = ctx.now();
  const session = await ctx.db.query.sessions.findFirst({
    where: and(eq(sessions.id, sessionId), gt(sessions.expiresAt, now)),
  });
  return session ?? null;
}

export async function requireSession(
  ctx: Context<[IAuthDatabase, INow]>,
  sessionId: string | null,
) {
  if (!sessionId) {
    throw new AuthError(401, "unauthorized", "Missing session");
  }
  const session = await getValidSession(ctx, sessionId);
  if (!session) {
    throw new AuthError(401, "unauthorized", "Invalid or expired session");
  }
  return session;
}

export async function revokeSession(
  ctx: Context<[IAuthDatabase]>,
  sessionId: string,
) {
  await ctx.db.delete(sessions).where(eq(sessions.id, sessionId));
}
