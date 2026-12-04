import { describe, expect, it } from "vitest";
import { createPkcePair, sha256Base64Url } from "./crypto";

describe("pkce", () => {
  it("creates s256 challenge from verifier", async () => {
    const { verifier, challenge } = await createPkcePair();
    expect(verifier.length).toBeGreaterThan(40);
    expect(await sha256Base64Url(verifier)).toBe(challenge);
  });
});
