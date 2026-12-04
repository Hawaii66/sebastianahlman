import { clients } from "@sebastianahlman/auth-db";
import type {
  CreateClientInput,
  UpdateClientInput,
} from "@sebastianahlman/auth-schema";
import { eq } from "drizzle-orm";
import type { AuthServerContext } from "./types";
import { AuthError } from "./types";

function toClient(row: {
  id: string;
  name: string;
  redirectUris: string[];
  createdAt: Date;
}) {
  return {
    id: row.id,
    name: row.name,
    redirectUris: row.redirectUris,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listClients(ctx: AuthServerContext) {
  const rows = await ctx.db.query.clients.findMany();
  return rows.map(toClient);
}

export async function getClient(ctx: AuthServerContext, id: string) {
  const row = await ctx.db.query.clients.findFirst({
    where: eq(clients.id, id),
  });
  return row ? toClient(row) : null;
}

export async function requireClient(ctx: AuthServerContext, id: string) {
  const client = await getClient(ctx, id);
  if (!client) {
    throw new AuthError(404, "client_not_found", `Unknown client: ${id}`);
  }
  return client;
}

export function assertRedirectUri(
  client: { redirectUris: string[] },
  redirectUri: string,
) {
  if (!client.redirectUris.includes(redirectUri)) {
    throw new AuthError(
      400,
      "invalid_redirect_uri",
      "Redirect URI is not registered",
    );
  }
}

export async function createClient(
  ctx: AuthServerContext,
  input: CreateClientInput,
) {
  const existing = await getClient(ctx, input.id);
  if (existing) {
    throw new AuthError(
      409,
      "client_exists",
      `Client already exists: ${input.id}`,
    );
  }
  const createdAt = (ctx.now ?? (() => new Date()))();
  await ctx.db.insert(clients).values({
    id: input.id,
    name: input.name,
    redirectUris: input.redirectUris,
    createdAt,
  });
  return toClient({
    id: input.id,
    name: input.name,
    redirectUris: input.redirectUris,
    createdAt,
  });
}

export async function updateClient(
  ctx: AuthServerContext,
  id: string,
  input: UpdateClientInput,
) {
  const existing = await requireClient(ctx, id);
  const name = input.name ?? existing.name;
  const redirectUris = input.redirectUris ?? existing.redirectUris;
  await ctx.db
    .update(clients)
    .set({ name, redirectUris })
    .where(eq(clients.id, id));
  return {
    ...existing,
    name,
    redirectUris,
  };
}

export async function deleteClient(ctx: AuthServerContext, id: string) {
  await requireClient(ctx, id);
  await ctx.db.delete(clients).where(eq(clients.id, id));
}
