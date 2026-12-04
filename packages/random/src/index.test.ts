import { describe, expect, it } from "vitest";
import { createRandom } from "./index";

describe("createRandom", () => {
  it("is deterministic for the same seed", () => {
    const a = createRandom({ seed: "test" });
    const b = createRandom({ seed: "test" });

    expect(a.id()).toBe(b.id());
    expect(a.token(16)).toBe(b.token(16));
    expect(a.id()).toBe(b.id());
  });

  it("diverges for different seeds", () => {
    const a = createRandom({ seed: "a" });
    const b = createRandom({ seed: "b" });
    expect(a.id()).not.toBe(b.id());
  });

  it("produces uuid-shaped ids", () => {
    const random = createRandom({ seed: "uuid" });
    expect(random.id()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
