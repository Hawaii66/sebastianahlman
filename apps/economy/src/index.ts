import { createDb, transactions } from "@sebastianahlman/economy-db";

interface Env {
  DB: D1Database;
}

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const db = createDb(env.DB);
    const rows = await db.select().from(transactions);
    return Response.json({ transactions: rows.length });
  },
};
