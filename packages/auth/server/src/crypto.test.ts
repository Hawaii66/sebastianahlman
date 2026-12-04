import { createRandom } from "@sebastianahlman/random";
import { describe, expect, it } from "vitest";
import { createPkcePair, sha256Base64Url } from "./crypto";

describe("pkce", () => {
  it("creates s256 challenge from verifier", async () => {
    const ctx = { random: createRandom({ seed: "pkce" }) };
    const { verifier, challenge } = await createPkcePair(ctx);
    expect(verifier.length).toBeGreaterThan(40);
    expect(await sha256Base64Url(verifier)).toBe(challenge);
  });
});
