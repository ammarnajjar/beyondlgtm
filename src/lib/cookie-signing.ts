/**
 * Generate a Better Auth signed session cookie.
 *
 * Format: `${token}.${base64(HMAC-SHA256(token, secret))}`
 * Matches the signing logic in better-call/dist/crypto.mjs.
 */
export async function signCookieValue(token: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(token));
  const base64 = btoa(String.fromCharCode(...new Uint8Array(signature)));
  return `${token}.${base64}`;
}
