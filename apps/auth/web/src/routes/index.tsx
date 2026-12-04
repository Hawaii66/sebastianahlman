import { login } from "@sebastianahlman/auth-client-web";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  createClientFn,
  deleteClientFn,
  getAuthConfig,
  getSession,
  listClients,
  logout,
} from "../lib/server";

export const Route = createFileRoute("/")({
  loader: async () => {
    const session = await getSession();
    const authConfig = await getAuthConfig();
    if (!session) {
      return {
        session: null,
        clients: [],
        forbidden: false,
        authConfig,
      };
    }
    const clientsResult = await listClients();
    return {
      session,
      clients: clientsResult.clients,
      forbidden: clientsResult.forbidden,
      authConfig,
    };
  },
  component: HomePage,
});

function HomePage() {
  const data = Route.useLoaderData();
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [redirectUris, setRedirectUris] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    await logout();
    window.location.href = "/";
  }

  if (!data.session) {
    return (
      <main className="stack">
        <h1>Auth Admin</h1>
        <p className="muted">Sign in with GitHub to manage OAuth clients.</p>
        <div className="row">
          <button
            type="button"
            onClick={() => {
              void login({
                clientId: data.authConfig.clientId,
                redirectUri: data.authConfig.redirectUri,
                authBaseUrl: data.authConfig.authBaseUrl,
              });
            }}
          >
            Sign in with GitHub
          </button>
        </div>
      </main>
    );
  }

  if (data.forbidden) {
    return (
      <main className="stack">
        <h1>Auth Admin</h1>
        <p className="error">
          You are signed in, but you are not an admin. Client management is
          limited to configured GitHub IDs.
        </p>
        <button
          type="button"
          className="secondary"
          onClick={() => void handleLogout()}
        >
          Sign out
        </button>
      </main>
    );
  }

  return (
    <main className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Auth Admin</h1>
          <p className="muted">
            Manage OAuth clients for sebastianahlman.se apps.
          </p>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => void handleLogout()}
        >
          Sign out
        </button>
      </div>

      <section className="panel stack">
        <h2>Clients</h2>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Redirect URIs</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.clients.map((client) => (
              <tr key={client.id}>
                <td>{client.id}</td>
                <td>{client.name}</td>
                <td>
                  {client.redirectUris.map((uri) => (
                    <div key={uri}>{uri}</div>
                  ))}
                </td>
                <td>
                  {client.id !== "admin" ? (
                    <button
                      type="button"
                      className="secondary"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setError(null);
                        try {
                          await deleteClientFn({ data: { id: client.id } });
                          window.location.reload();
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : "Delete failed",
                          );
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Delete
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel stack">
        <h2>Create client</h2>
        <label>
          ID
          <input
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder="spotify"
          />
        </label>
        <label>
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Spotify"
          />
        </label>
        <label>
          Redirect URIs (one per line)
          <textarea
            rows={4}
            value={redirectUris}
            onChange={(e) => setRedirectUris(e.target.value)}
            placeholder="http://127.0.0.1:8788/auth/callback"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              await createClientFn({
                data: {
                  id,
                  name,
                  redirectUris: redirectUris
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean),
                },
              });
              window.location.reload();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Create failed");
            } finally {
              setBusy(false);
            }
          }}
        >
          Create
        </button>
      </section>
    </main>
  );
}
