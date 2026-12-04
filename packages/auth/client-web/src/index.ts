const VERIFIER_KEY = "sa_auth_pkce_verifier";
const STATE_KEY = "sa_auth_oauth_state";

function base64UrlEncode(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function createPkcePair(): Promise<{
  verifier: string;
  challenge: string;
}> {
  const buffer = new Uint8Array(32);
  crypto.getRandomValues(buffer);
  const verifier = base64UrlEncode(buffer);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return { verifier, challenge: base64UrlEncode(digest) };
}

export type LoginOptions = {
  clientId: string;
  redirectUri: string;
  authBaseUrl: string;
  storage?: Pick<Storage, "setItem">;
};

export async function login(options: LoginOptions): Promise<void> {
  const storage = options.storage ?? sessionStorage;
  const { verifier, challenge } = await createPkcePair();
  const state = base64UrlEncode(crypto.getRandomValues(new Uint8Array(16)));
  storage.setItem(VERIFIER_KEY, verifier);
  storage.setItem(STATE_KEY, state);

  const url = new URL("/authorize", options.authBaseUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", options.clientId);
  url.searchParams.set("redirect_uri", options.redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  window.location.assign(url.toString());
}

export type CallbackParams = {
  code: string;
  state: string;
};

export function readCallbackParams(
  search: string | URLSearchParams = window.location.search,
): CallbackParams | null {
  const params =
    typeof search === "string" ? new URLSearchParams(search) : search;
  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state) {
    return null;
  }
  return { code, state };
}

export function takePkceVerifier(
  storage: Pick<Storage, "getItem" | "removeItem"> = sessionStorage,
): { verifier: string; expectedState: string } | null {
  const verifier = storage.getItem(VERIFIER_KEY);
  const expectedState = storage.getItem(STATE_KEY);
  storage.removeItem(VERIFIER_KEY);
  storage.removeItem(STATE_KEY);
  if (!verifier || !expectedState) {
    return null;
  }
  return { verifier, expectedState };
}

export function assertCallbackState(actual: string, expected: string) {
  if (actual !== expected) {
    throw new Error("OAuth state mismatch");
  }
}
