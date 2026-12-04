# Architecture

pnpm + Turborepo monorepo for `sebastianahlman.se`, `hawaiidev.sh`, and shared auth. Node is pinned via mise (`>=22.23.4`, currently 26.2.0).

## Layout

```
apps/
  auth/server/          Hono Worker — auth API (auth.sebastianahlman.se)
  auth/web/             TanStack Start — admin UI (admin.sebastianahlman.se)
  sebastianahlman/web/  Astro site
  hawaiidev/web/        Astro site
packages/
  auth/
    schema/             Shared Zod schemas + ADMIN_CLIENT_ID
    db/                 D1 + Drizzle schema/migrations
    server/             Auth domain logic (no HTTP)
    client-web/         Browser PKCE + login redirect
    client-server/      Token exchange, JWKS verify, cookies, Hono middleware
  ctx/
    core/               Typed request context helpers
    logger/             Structured logger
    random/             IDs / tokens
  economy/db/           Economy Drizzle package (schema stub)
  spotify/db/           Spotify Drizzle package (schema stub)
  config/               Shared Biome + TypeScript configs
```

Workspace globs live in `pnpm-workspace.yaml`. Packages export TypeScript source directly (`exports: { ".": "./src/index.ts" }`); Turbo runs `build`, `dev`, `check-types`, and Biome handles lint.

### Apps vs packages

| Kind | Responsibility |
| --- | --- |
| **Apps** | Deployable surfaces: HTTP routes, Worker bindings, UI |
| **Packages** | Reusable libraries with no deploy target of their own |

Auth is split so domain rules (`packages/auth/server`) stay free of Hono/Cloudflare. The Worker (`apps/auth/server`) wires bindings, cookies, and HTTP; the admin UI (`apps/auth/web`) is a client of the same API.

### Context pattern

`@sebastianahlman/ctx` models dependencies as typed context bags (`db`, `env`, `log`, `random`, `github`, …). Auth handlers take an `AuthServerContext` instead of reaching for globals, which keeps logic testable and portable across runtimes.

---

## Auth

Custom OAuth 2.0 Authorization Code + PKCE, with GitHub as the identity provider. Access tokens are EdDSA (Ed25519) JWTs issued by the auth API.

**Hosts (prod):**

- Auth API: `auth.sebastianahlman.se`
- Admin UI: `admin.sebastianahlman.se`

**Local ports:** API `8787`, admin `3000`.

### Packages

| Package | Role |
| --- | --- |
| `@sebastianahlman/auth-schema` | Request/response Zod schemas, JWT claims shape, `ADMIN_CLIENT_ID` |
| `@sebastianahlman/auth-db` | Drizzle schema + D1 client + migrations |
| `@sebastianahlman/auth-server` | Authorize, GitHub callback, token mint/verify, sessions, clients, users |
| `@sebastianahlman/auth-client-web` | Browser: create PKCE pair, redirect to `/authorize`, read callback params |
| `@sebastianahlman/auth-client-server` | Server: exchange code, verify via JWKS, access-token cookies, `requireAuth` middleware |

### Data model (D1)

| Table | Purpose |
| --- | --- |
| `users` | Internal user IDs |
| `identities` | Links a user to a provider (`github` + GitHub user id) |
| `clients` | Registered OAuth clients (`id`, name, redirect URIs) |
| `sessions` | Auth-server cookie sessions after GitHub login |
| `codes` | One-time authorization codes (stored hashed) + PKCE challenge |
| `oauth_states` | In-flight GitHub OAuth (verifier + pending authorize params) |
| `signing_keys` | Ed25519 keypairs for JWT signing; public half exposed via JWKS |

Any GitHub user can create an account. Client CRUD is limited to GitHub IDs listed in `ADMIN_GITHUB_IDS`. The seeded admin OAuth client id is `admin`.

### Login flow

Two nested OAuth dances: the **app** talks to the auth API with PKCE; the auth API talks to **GitHub** with its own PKCE when the user has no session.

```
App (browser)                    Auth API                         GitHub
     |                              |                                |
     |-- PKCE + GET /authorize ---->|                                |
     |                              |-- (no session) ---------------->|
     |                              |   GET /login/oauth/authorize   |
     |                              |<-- code + state ----------------|
     |                              |-- exchange + create user ------->
     |                              |-- set session cookie            |
     |                              |-- mint auth code -------------->|
     |<-- redirect ?code&state -----|                                |
     |-- POST /token (PKCE) ------->|                                |
     |<-- access_token (EdDSA JWT) -|                                |
```

1. **App starts login** (`auth-client-web` `login`): generate PKCE verifier/challenge and `state`, stash them in `sessionStorage`, redirect to `GET /authorize` with `response_type=code`, `client_id`, `redirect_uri`, `code_challenge` (S256).

2. **`/authorize`** (`handleAuthorize`):
   - Validate query + registered client/redirect URI.
   - If a valid **session cookie** exists → mint an authorization code and redirect to the app with `code` + `state`.
   - Otherwise → start GitHub login (`startGithubLogin`), storing pending authorize params + GitHub PKCE verifier in `oauth_states`, then redirect to GitHub.

3. **`/callback`** (`handleGithubCallback`): GitHub returns here (`{issuer}/callback`). Exchange code, `findOrCreateGithubUser`, create a session, set the session cookie, then complete the pending authorize (mint code and redirect to the app).

4. **App callback**: read `code`/`state`, take the stored verifier, assert state, then `exchangeCode` → `POST /token` with the PKCE verifier.

5. **`/token`** (`handleToken`): verify code hash, redirect URI, expiry, and PKCE challenge; delete the code; sign an EdDSA JWT (`iss`, `sub` = user id, `aud` = client id) with the active signing key.

6. **App stores the access token** (admin UI: HttpOnly `sa_access_token` cookie via `auth-client-server`).

On later visits, a valid session cookie on the auth API skips GitHub and goes straight to issuing an authorization code.

### Token verification

- **Public JWKS:** `GET /.well-known/jwks.json` (active, non-revoked public keys).
- **Relying parties** use `auth-client-server` `verify` / `requireAuth` / `getSessionFromRequest` against issuer + audience (client id). Token may come from `Authorization: Bearer` or the access-token cookie.
- **Auth API admin routes** verify the JWT with `verifyAccessToken` (local key lookup) and then `requireAdminUser` against `ADMIN_GITHUB_IDS`.

### Auth API surface (`apps/auth/server`)

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/health` | Liveness |
| `GET` | `/.well-known/jwks.json` | Public signing keys |
| `GET` | `/authorize` | OAuth authorize |
| `GET` | `/callback` | GitHub OAuth callback |
| `POST` | `/token` | Authorization-code → JWT |
| `GET/POST/PATCH/DELETE` | `/api/clients` | Admin-only client CRUD |

Worker bindings (see `apps/auth/server` env): `DB` (D1), `AUTH_ISSUER`, `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`, `ADMIN_GITHUB_IDS`, TTL knobs for session / code / access token.

### Admin UI (`apps/auth/web`)

TanStack Start app that:

1. Uses `auth-client-web` for the browser login redirect.
2. Finishes login in a server function (`finishLogin`) via `exchangeCode`, then sets the access-token cookie.
3. Proxies client CRUD to the auth API with the bearer token (`adminFetch`).

Locally it runs Node SSR (`vite dev`); the Cloudflare Vite plugin is used for build/preview only.
