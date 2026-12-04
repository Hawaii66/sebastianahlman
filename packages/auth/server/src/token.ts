import { codes } from "@sebastianahlman/auth-db";
import {
  type TokenRequest,
  type TokenResponse,
  tokenRequestSchema,
} from "@sebastianahlman/auth-schema";
import { eq } from "drizzle-orm";
import { SignJWT } from "jose";
import { assertRedirectUri, requireClient } from "./clients";
import { sha256Base64Url } from "./crypto";
import { getActivePrivateKey } from "./keys";
import type { AuthServerContext } from "./types";
import { AuthError } from "./types";

export async function handleToken(
  ctx: AuthServerContext,
  rawBody: unknown,
): Promise<TokenResponse> {
  let body: TokenRequest;
  try {
    body = tokenRequestSchema.parse(rawBody);
  } catch {
    throw new AuthError(400, "invalid_request", "Invalid token request");
  }

  const client = await requireClient(ctx, body.client_id);
  assertRedirectUri(client, body.redirect_uri);

  const codeHash = await sha256Base64Url(body.code);
  const now = (ctx.now ?? (() => new Date()))();
  const row = await ctx.db.query.codes.findFirst({
    where: eq(codes.codeHash, codeHash),
  });

  if (
    !row ||
    row.clientId !== body.client_id ||
    row.redirectUri !== body.redirect_uri ||
    row.expiresAt.getTime() <= now.getTime()
  ) {
    throw new AuthError(400, "invalid_grant", "Authorization code is invalid");
  }

  const challenge = await sha256Base64Url(body.code_verifier);
  if (challenge !== row.codeChallenge) {
    throw new AuthError(400, "invalid_grant", "PKCE verification failed");
  }

  await ctx.db.delete(codes).where(eq(codes.id, row.id));

  const { kid, privateKey } = await getActivePrivateKey(ctx);
  const expiresIn = ctx.env.accessTokenTtlSeconds;
  const accessToken = await new SignJWT({})
    .setProtectedHeader({ alg: "EdDSA", kid, typ: "JWT" })
    .setIssuer(ctx.env.issuer)
    .setSubject(row.userId)
    .setAudience(body.client_id)
    .setIssuedAt()
    .setExpirationTime(`${expiresIn}s`)
    .sign(privateKey);

  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: expiresIn,
  };
}
