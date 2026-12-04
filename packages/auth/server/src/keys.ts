import { signingKeys } from "@sebastianahlman/auth-db";
import type { Context } from "@sebastianahlman/ctx";
import type { ILogger } from "@sebastianahlman/logger";
import type { IRandom } from "@sebastianahlman/random";
import { and, eq, isNull } from "drizzle-orm";
import { exportJWK, generateKeyPair, importJWK } from "jose";
import type { IAuthDatabase, INow } from "./types";

export async function ensureActiveSigningKey(
  ctx: Context<[IAuthDatabase, ILogger, INow, IRandom]>,
) {
  const existing = await ctx.db.query.signingKeys.findFirst({
    where: isNull(signingKeys.revokedAt),
  });
  if (existing) {
    return existing;
  }

  const { privateKey, publicKey } = await generateKeyPair("EdDSA", {
    crv: "Ed25519",
    extractable: true,
  });
  const kid = ctx.random.id();
  const publicJwk = await exportJWK(publicKey);
  const privateJwk = await exportJWK(privateKey);
  publicJwk.kid = kid;
  publicJwk.alg = "EdDSA";
  publicJwk.use = "sig";
  privateJwk.kid = kid;
  privateJwk.alg = "EdDSA";

  const createdAt = ctx.now();
  const row = {
    kid,
    publicJwk: publicJwk as JsonWebKey,
    privateJwk: privateJwk as JsonWebKey,
    createdAt,
    revokedAt: null as Date | null,
  };
  await ctx.db.insert(signingKeys).values(row);
  ctx.log.info("signing key created", { kid });

  return row;
}

export async function getJwks(
  ctx: Context<[IAuthDatabase, ILogger, INow, IRandom]>,
) {
  await ensureActiveSigningKey(ctx);
  const keys = await ctx.db.query.signingKeys.findMany({
    where: isNull(signingKeys.revokedAt),
  });
  return {
    keys: keys.map((key) => ({
      ...key.publicJwk,
      kid: key.kid,
      alg: "EdDSA",
      use: "sig",
    })),
  };
}

export async function getActivePrivateKey(
  ctx: Context<[IAuthDatabase, ILogger, INow, IRandom]>,
) {
  const key = await ensureActiveSigningKey(ctx);
  const privateKey = await importJWK(key.privateJwk, "EdDSA");
  return { kid: key.kid, privateKey };
}

export async function revokeSigningKey(
  ctx: Context<[IAuthDatabase, INow]>,
  kid: string,
) {
  const now = ctx.now();
  await ctx.db
    .update(signingKeys)
    .set({ revokedAt: now })
    .where(and(eq(signingKeys.kid, kid), isNull(signingKeys.revokedAt)));
}
