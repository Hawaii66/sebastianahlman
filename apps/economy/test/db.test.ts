import { env } from "cloudflare:test";
import { createDb, transactions } from "@sebastianahlman/economy-db";
import { expect, it } from "vitest";

it("reads the migrated transactions table", async () => {
  const db = createDb(env.DB);
  await db.insert(transactions).values({
    id: "txn-1",
    amountOre: 1250,
    description: "coffee",
    createdAt: new Date(0),
  });

  const rows = await db.select().from(transactions);

  expect(rows.map((row) => row.amountOre)).toEqual([1250]);
});
