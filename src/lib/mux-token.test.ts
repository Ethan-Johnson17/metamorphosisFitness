import { createVerify, generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";

import { signMuxToken } from "./mux-token";

describe("signMuxToken", () => {
  it("signs an RS256 token Mux can verify", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs1", format: "pem" }).toString();
    const token = signMuxToken("playback123", "v", { id: "key1", privateKeyPem: pem }, 1_000);

    const [header, payload, signature] = token.split(".");
    expect(JSON.parse(Buffer.from(header, "base64url").toString())).toEqual({ alg: "RS256", typ: "JWT", kid: "key1" });
    expect(JSON.parse(Buffer.from(payload, "base64url").toString())).toMatchObject({
      sub: "playback123",
      aud: "v",
      exp: 1_000 + 6 * 60 * 60,
    });
    const valid = createVerify("RSA-SHA256").update(`${header}.${payload}`).verify(publicKey, Buffer.from(signature, "base64url"));
    expect(valid).toBe(true);
  });
});
