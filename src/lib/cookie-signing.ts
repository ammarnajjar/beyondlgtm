/**
 * Generate a Better Auth signed session cookie.
 *
 * Format: `${token}.${base64(HMAC-SHA256(token, secret))}`
 * Matches the signing logic in better-call/dist/crypto.mjs.
 */
export function signCookieValue(token: string, secret: string): string {
  const encoder = new TextEncoder();
  return crypto.subtle
    .importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    .then((key) => crypto.subtle.sign("HMAC", key, encoder.encode(token)))
    .then((signature) => {
      const base64 = btoa(String.fromCharCode(...new Uint8Array(signature)));
      return `${token}.${base64}`;
    });
}
