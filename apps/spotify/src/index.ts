import { createDb, plays } from "@sebastianahlman/spotify-db";

interface Env {
  DB: D1Database;
}

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const db = createDb(env.DB);
    const rows = await db.select().from(plays);
    return Response.json({ plays: rows.length });
  },
};
