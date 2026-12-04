import { identities, users } from "@sebastianahlman/auth-db";
import type { Context } from "@sebastianahlman/ctx";
import { and, eq } from "drizzle-orm";
import { randomId } from "./crypto";
import type { AuthServerContext, IAuthEnv } from "./types";
import { AuthError } from "./types";

export async function findOrCreateGithubUser(
  ctx: AuthServerContext,
  githubUserId: string,
) {
  const existing = await ctx.db.query.identities.findFirst({
    where: and(
      eq(identities.provider, "github"),
      eq(identities.providerUserId, githubUserId),
    ),
  });
  if (existing) {
    return { userId: existing.userId, created: false };
  }

  const userId = randomId();
  const now = (ctx.now ?? (() => new Date()))();
  await ctx.db.insert(users).values({ id: userId, createdAt: now });
  await ctx.db.insert(identities).values({
    id: randomId(),
    userId,
    provider: "github",
    providerUserId: githubUserId,
  });
  return { userId, created: true };
}

export async function getGithubUserIdForUser(
  ctx: AuthServerContext,
  userId: string,
) {
  const identity = await ctx.db.query.identities.findFirst({
    where: and(
      eq(identities.userId, userId),
      eq(identities.provider, "github"),
    ),
  });
  return identity?.providerUserId ?? null;
}

export function isAdminGithubId(
  ctx: Context<[IAuthEnv]>,
  githubUserId: string,
) {
  return ctx.env.adminGithubIds.includes(githubUserId);
}

export async function requireAdminUser(ctx: AuthServerContext, userId: string) {
  const githubUserId = await getGithubUserIdForUser(ctx, userId);
  if (!githubUserId || !isAdminGithubId(ctx, githubUserId)) {
    throw new AuthError(403, "forbidden", "Admin privileges required");
  }
  return githubUserId;
}
