# sebastianahlman

pnpm and Turborepo workspace for sebastianahlman.se, hawaiidev.sh, and the related apps.

Requires Node >= 22.23.4. This repo pins Node 26.2.0 with mise.

```sh
pnpm install
pnpm dev
pnpm build
pnpm check-types
pnpm lint
```

`pnpm dev` starts the Astro sites on ports 4321 and 4322.

## Auth

Custom GitHub OAuth + EdDSA JWTs for `sebastianahlman.se` apps.

| Package / app | Role |
| --- | --- |
| `packages/auth/schema` | Shared Zod schemas |
| `packages/auth/db` | D1 + Drizzle schema/migrations |
| `packages/auth/server` | Auth domain logic (no HTTP) |
| `packages/auth/client-web` | Browser PKCE / login redirect |
| `packages/auth/client-server` | Token exchange, JWKS verify, cookies, Hono middleware |
| `apps/auth/server` | Hono Worker at `auth.sebastianahlman.se` (port 8787 locally) |
| `apps/auth/web` | TanStack Start admin at `admin.sebastianahlman.se` (port 3000 locally) |

Any GitHub user can create an account. Client CRUD is limited to `ADMIN_GITHUB_IDS`.

```sh
# API
cp apps/auth/server/.dev.vars.example apps/auth/server/.dev.vars
# fill GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, ADMIN_GITHUB_IDS
pnpm --filter @sebastianahlman/auth-api db:migrate:local
pnpm --filter @sebastianahlman/auth-api dev

# Admin UI (Node SSR locally; Cloudflare plugin used for build/deploy)
pnpm --filter @sebastianahlman/auth-web dev
```

Local admin UI runs on `http://127.0.0.1:3000`. The Cloudflare Vite plugin is enabled for `build`/`preview` only, because `vite dev` currently hits a `module is not defined` bug in that plugin.
