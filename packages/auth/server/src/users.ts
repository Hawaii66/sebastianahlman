import { identities, users } from "@sebastianahlman/auth-db";
import type { Context } from "@sebastianahlman/ctx";
import type { ILogger } from "@sebastianahlman/logger";
import type { IRandom } from "@sebastianahlman/random";
import { and, eq } from "drizzle-orm";
import type { IAuthDatabase, IAuthEnv, INow } from "./types";
import { AuthError } from "./types";

export async function findOrCreateGithubUser(
  ctx: Context<[IAuthDatabase, ILogger, INow, IRandom]>,
  githubUserId: string,
) {
  const existing = await ctx.db.query.identities.findFirst({
    where: and(
      eq(identities.provider, "github"),
      eq(identities.providerUserId, githubUserId),
    ),
  });
  if (existing) {
    ctx.log.info("github user found", {
      githubUserId,
      userId: existing.userId,
    });
    return { userId: existing.userId, created: false };
  }

  const userId = ctx.random.id();
  const now = ctx.now();
  await ctx.db.insert(users).values({ id: userId, createdAt: now });
  await ctx.db.insert(identities).values({
    id: ctx.random.id(),
    userId,
    provider: "github",
    providerUserId: githubUserId,
  });
  ctx.log.info("github user created", { githubUserId, userId });
  return { userId, created: true };
}

export async function getGithubUserIdForUser(
  ctx: Context<[IAuthDatabase]>,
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

export async function requireAdminUser(
  ctx: Context<[IAuthDatabase, IAuthEnv, ILogger]>,
  userId: string,
) {
  const githubUserId = await getGithubUserIdForUser(ctx, userId);
  if (!githubUserId || !isAdminGithubId(ctx, githubUserId)) {
    ctx.log.warn("admin check failed", { userId });
    throw new AuthError(403, "forbidden", "Admin privileges required");
  }
  return githubUserId;
}
