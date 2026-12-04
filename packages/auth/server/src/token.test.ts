import { createRandom } from "@sebastianahlman/random";
import {
  exportJWK,
  generateKeyPair,
  importJWK,
  jwtVerify,
  SignJWT,
} from "jose";
import { describe, expect, it } from "vitest";
import { createPkcePair, sha256Base64Url } from "./crypto";

describe("jwt + pkce", () => {
  it("signs and verifies eddsa tokens with kid", async () => {
    const { privateKey, publicKey } = await generateKeyPair("EdDSA", {
      crv: "Ed25519",
      extractable: true,
    });
    const publicJwk = await exportJWK(publicKey);
    publicJwk.kid = "test-kid";
    publicJwk.alg = "EdDSA";

    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "EdDSA", kid: "test-kid", typ: "JWT" })
      .setIssuer("http://127.0.0.1:8787")
      .setSubject("user-1")
      .setAudience("admin")
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(privateKey);

    const key = await importJWK(publicJwk, "EdDSA");
    const { payload, protectedHeader } = await jwtVerify(token, key, {
      issuer: "http://127.0.0.1:8787",
      audience: "admin",
      algorithms: ["EdDSA"],
    });

    expect(protectedHeader.kid).toBe("test-kid");
    expect(payload.sub).toBe("user-1");
    expect(payload.aud).toBe("admin");
  });

  it("binds authorization codes to pkce challenges", async () => {
    const ctx = { random: createRandom({ seed: "token-pkce" }) };
    const { verifier, challenge } = await createPkcePair(ctx);
    expect(await sha256Base64Url(verifier)).toBe(challenge);
    expect(await sha256Base64Url("tampered")).not.toBe(challenge);
  });
});
