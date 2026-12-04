import { signingKeys } from "@sebastianahlman/auth-db";
import { jwtClaimsSchema } from "@sebastianahlman/auth-schema";
import type { Context } from "@sebastianahlman/ctx";
import { eq, isNull } from "drizzle-orm";
import { decodeProtectedHeader, importJWK, jwtVerify } from "jose";
import type { IAuthDatabase, IAuthEnv } from "./types";
import { AuthError } from "./types";

export async function verifyAccessToken(
  ctx: Context<[IAuthDatabase, IAuthEnv]>,
  token: string,
  audience: string,
) {
  let kid: string | undefined;
  try {
    kid = decodeProtectedHeader(token).kid;
  } catch {
    throw new AuthError(401, "unauthorized", "Malformed access token");
  }

  const keyRow = kid
    ? await ctx.db.query.signingKeys.findFirst({
        where: eq(signingKeys.kid, kid),
      })
    : await ctx.db.query.signingKeys.findFirst({
        where: isNull(signingKeys.revokedAt),
      });

  if (!keyRow || keyRow.revokedAt) {
    throw new AuthError(401, "unauthorized", "Unknown signing key");
  }

  try {
    const key = await importJWK(keyRow.publicJwk, "EdDSA");
    const { payload } = await jwtVerify(token, key, {
      issuer: ctx.env.issuer,
      audience,
      algorithms: ["EdDSA"],
    });
    return jwtClaimsSchema.parse(payload);
  } catch (error) {
    if (error instanceof AuthError) {
      throw error;
    }
    throw new AuthError(401, "unauthorized", "Invalid access token");
  }
}
