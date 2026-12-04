import { getBearerOrCookieToken } from "@sebastianahlman/auth-client-server";
import { createDb } from "@sebastianahlman/auth-db";
import {
  ADMIN_CLIENT_ID,
  createClientSchema,
  updateClientSchema,
} from "@sebastianahlman/auth-schema";
import {
  AuthError,
  type AuthenticatedAuthServerContext,
  type AuthServerContext,
  createClient,
  createGithubClient,
  deleteClient,
  getJwks,
  handleAuthorize,
  handleGithubCallback,
  handleToken,
  listClients,
  requireAdminUser,
  updateClient,
  verifyAccessToken,
} from "@sebastianahlman/auth-server";
import { withAuth } from "@sebastianahlman/ctx";
import { createLogger } from "@sebastianahlman/logger";
import { createRandom } from "@sebastianahlman/random";
import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { buildSessionCookie, readSessionId } from "./cookies";
import { toAuthEnv, type WorkerBindings } from "./env";

type AppVariables = {
  ctx: AuthServerContext;
};

const app = new Hono<{ Bindings: WorkerBindings; Variables: AppVariables }>();

const rootLogger = createLogger({ service: "auth-api" });
const random = createRandom();

function createCtx(c: {
  env: WorkerBindings;
  req: {
    method: string;
    path: string;
    header: (name: string) => string | undefined;
  };
}): AuthServerContext {
  const request = {
    id: c.req.header("cf-ray") ?? random.id(),
    method: c.req.method,
    path: c.req.path,
  };
  const env = toAuthEnv(c.env);

  return {
    db: createDb(c.env.DB),
    env,
    request,
    now: () => new Date(),
    random,
    github: createGithubClient(env),
    log: rootLogger.child({
      requestId: request.id,
      method: request.method,
      path: request.path,
    }),
  };
}

app.use("*", async (c, next) => {
  const ctx = createCtx(c);
  c.set("ctx", ctx);
  ctx.log.debug("request started");
  await next();
});

function isSecureIssuer(issuer: string) {
  return issuer.startsWith("https://");
}

function authErrorJson(
  c: {
    get: (key: "ctx") => AuthServerContext;
    json: (data: unknown, status?: ContentfulStatusCode) => Response;
  },
  error: AuthError,
) {
  c.get("ctx").log.warn("request failed", {
    code: error.code,
    status: error.status,
  });
  return c.json(
    { error: error.code, error_description: error.message },
    error.status as ContentfulStatusCode,
  );
}

app.get("/health", (c) => c.json({ ok: true }));

app.get("/.well-known/jwks.json", async (c) => {
  return c.json(await getJwks(c.get("ctx")));
});

app.get("/authorize", async (c) => {
  const ctx = c.get("ctx");
  const query: Record<string, string | undefined> = {};
  for (const key of [
    "response_type",
    "client_id",
    "redirect_uri",
    "state",
    "code_challenge",
    "code_challenge_method",
  ]) {
    query[key] = c.req.query(key);
  }

  const result = await handleAuthorize(
    ctx,
    query,
    readSessionId(c.req.header("cookie")),
  );

  if (result.type === "redirect") {
    return c.redirect(result.location, 302);
  }

  return c.html(
    `<!doctype html><html><body><h1>${result.code}</h1><p>${result.message}</p></body></html>`,
    result.status as ContentfulStatusCode,
  );
});

app.get("/callback", async (c) => {
  const ctx = c.get("ctx");
  try {
    const result = await handleGithubCallback(ctx, {
      code: c.req.query("code"),
      state: c.req.query("state"),
      error: c.req.query("error") ?? undefined,
    });
    c.header(
      "Set-Cookie",
      buildSessionCookie(
        result.sessionId,
        result.sessionExpiresAt,
        isSecureIssuer(ctx.env.issuer),
      ),
    );
    return c.redirect(result.redirectLocation, 302);
  } catch (error) {
    if (error instanceof AuthError) {
      ctx.log.warn("callback failed", {
        code: error.code,
        status: error.status,
      });
      return c.html(
        `<!doctype html><html><body><h1>${error.code}</h1><p>${error.message}</p></body></html>`,
        error.status as ContentfulStatusCode,
      );
    }
    throw error;
  }
});

app.post("/token", async (c) => {
  const ctx = c.get("ctx");
  try {
    const contentType = c.req.header("content-type") ?? "";
    const body = contentType.includes("application/json")
      ? await c.req.json()
      : Object.fromEntries(new URLSearchParams(await c.req.text()));
    return c.json(await handleToken(ctx, body));
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorJson(c, error);
    }
    throw error;
  }
});

async function requireAdminAuth(c: {
  env: WorkerBindings;
  req: { raw: Request; header: (name: string) => string | undefined };
  get: (key: "ctx") => AuthServerContext;
}): Promise<{ ctx: AuthenticatedAuthServerContext; claims: { sub: string } }> {
  const base = c.get("ctx");
  const token = getBearerOrCookieToken(c.req.raw);
  if (!token) {
    base.log.warn("admin auth missing token");
    throw new AuthError(401, "unauthorized", "Missing access token");
  }
  const claims = await verifyAccessToken(base, token, ADMIN_CLIENT_ID);
  await requireAdminUser(base, claims.sub);
  const ctx: AuthenticatedAuthServerContext = {
    ...withAuth(base, { id: claims.sub }),
    log: base.log.child({ userId: claims.sub }),
  };
  ctx.log.info("admin authenticated", { userId: claims.sub });
  return { ctx, claims };
}

app.get("/api/clients", async (c) => {
  try {
    const { ctx } = await requireAdminAuth(c);
    return c.json({ clients: await listClients(ctx) });
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorJson(c, error);
    }
    return c.json({ error: "unauthorized" }, 401);
  }
});

app.post("/api/clients", async (c) => {
  try {
    const { ctx } = await requireAdminAuth(c);
    const input = createClientSchema.parse(await c.req.json());
    const client = await createClient(ctx, input);
    return c.json({ client }, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorJson(c, error);
    }
    return c.json({ error: "bad_request" }, 400);
  }
});

app.patch("/api/clients/:id", async (c) => {
  try {
    const { ctx } = await requireAdminAuth(c);
    const input = updateClientSchema.parse(await c.req.json());
    const client = await updateClient(ctx, c.req.param("id"), input);
    return c.json({ client });
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorJson(c, error);
    }
    return c.json({ error: "bad_request" }, 400);
  }
});

app.delete("/api/clients/:id", async (c) => {
  try {
    const { ctx } = await requireAdminAuth(c);
    await deleteClient(ctx, c.req.param("id"));
    return c.body(null, 204);
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorJson(c, error);
    }
    return c.json({ error: "unauthorized" }, 401);
  }
});

export default app;
