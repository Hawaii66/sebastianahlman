import { env } from "cloudflare:test";
import { createDb, users } from "@sebastianahlman/auth-db";
import { expect, it } from "vitest";

it("reads the migrated users table", async () => {
  const db = createDb(env.DB);
  await db.insert(users).values({ id: "user-1", createdAt: new Date(0) });

  const rows = await db.select().from(users);

  expect(rows.map((row) => row.id)).toEqual(["user-1"]);
});
