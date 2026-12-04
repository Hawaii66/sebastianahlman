import type { Context } from "@sebastianahlman/ctx";
import type { IRandom } from "@sebastianahlman/random";

const textEncoder = new TextEncoder();

export function base64UrlEncode(data: ArrayBuffer | Uint8Array): string {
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

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    textEncoder.encode(value),
  );
  return base64UrlEncode(digest);
}

export async function createPkcePair(
  ctx: Context<[IRandom]>,
): Promise<{ verifier: string; challenge: string }> {
  const verifier = ctx.random.token(32);
  const challenge = await sha256Base64Url(verifier);
  return { verifier, challenge };
}
