import { env } from "cloudflare:test";
import { createDb, plays } from "@sebastianahlman/spotify-db";
import { expect, it } from "vitest";

it("reads the migrated plays table", async () => {
  const db = createDb(env.DB);
  await db.insert(plays).values({
    id: "play-1",
    trackId: "track-1",
    playedAt: new Date(0),
  });

  const rows = await db.select().from(plays);

  expect(rows.map((row) => row.trackId)).toEqual(["track-1"]);
});
