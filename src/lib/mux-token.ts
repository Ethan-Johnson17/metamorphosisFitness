import { createSign } from "node:crypto";

const TOKEN_LIFETIME_SECONDS = 6 * 60 * 60;

function base64url(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}

/** Signs one RS256 JWT for a Mux playback ID. */
export function signMuxToken(
  playbackId: string,
  audience: string,
  key: { id: string; privateKeyPem: string },
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: key.id }));
  const payload = base64url(
    JSON.stringify({ sub: playbackId, aud: audience, exp: nowSeconds + TOKEN_LIFETIME_SECONDS, kid: key.id }),
  );
  const signature = createSign("RSA-SHA256").update(`${header}.${payload}`).sign(key.privateKeyPem);
  return `${header}.${payload}.${base64url(signature)}`;
}
