import {
  assertCallbackState,
  readCallbackParams,
  takePkceVerifier,
} from "@sebastianahlman/auth-client-web";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { finishLogin } from "../lib/server";

export const Route = createFileRoute("/auth/callback")({
  component: CallbackPage,
});

function CallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const params = readCallbackParams();
        if (!params) {
          throw new Error("Missing code or state");
        }
        const pkce = takePkceVerifier();
        if (!pkce) {
          throw new Error("Missing PKCE verifier");
        }
        assertCallbackState(params.state, pkce.expectedState);
        await finishLogin({
          data: {
            code: params.code,
            codeVerifier: pkce.verifier,
          },
        });
        await navigate({ to: "/" });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Login failed");
      }
    })();
  }, [navigate]);

  return (
    <main className="stack">
      <h1>Signing in…</h1>
      {error ? (
        <p className="error">{error}</p>
      ) : (
        <p className="muted">Completing GitHub login.</p>
      )}
    </main>
  );
}
