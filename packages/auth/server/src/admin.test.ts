import { describe, expect, it } from "vitest";
import { AuthError } from "./types";
import { isAdminGithubId } from "./users";

describe("admin privilege", () => {
  it("allows only configured github ids", () => {
    const ctx = {
      db: {} as never,
      env: {
        issuer: "http://127.0.0.1:8787",
        githubClientId: "x",
        githubClientSecret: "y",
        adminGithubIds: ["42", "99"],
        sessionTtlSeconds: 3600,
        codeTtlSeconds: 300,
        accessTokenTtlSeconds: 3600,
      },
    };

    expect(isAdminGithubId(ctx, "42")).toBe(true);
    expect(isAdminGithubId(ctx, "1")).toBe(false);
  });

  it("uses AuthError shape for forbidden responses", () => {
    const error = new AuthError(403, "forbidden", "Admin privileges required");
    expect(error.status).toBe(403);
    expect(error.code).toBe("forbidden");
  });
});
