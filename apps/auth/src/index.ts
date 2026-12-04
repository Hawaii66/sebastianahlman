import { createDb, users } from "@sebastianahlman/auth-db";

interface Env {
  DB: D1Database;
}

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const db = createDb(env.DB);
    const rows = await db.select().from(users);
    return Response.json({ users: rows.length });
  },
};
