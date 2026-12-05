import "server-only";

import { signMuxToken } from "./mux-token";

/**
 * Mux signed playback. Every playback ID uses Mux's "signed" policy, so a
 * player needs a short-lived token, which the server signs only after it has
 * checked the viewer's plan.
 *
 * Needs MUX_SIGNING_KEY_ID and MUX_SIGNING_PRIVATE_KEY (the base64 private
 * key Mux shows when you create a signing key).
 */

export type PlaybackTokens = { playback: string; thumbnail: string; storyboard: string };

const AUDIENCES = { playback: "v", thumbnail: "t", storyboard: "s" } as const;

function signingKey() {
  const id = process.env.MUX_SIGNING_KEY_ID;
  const encoded = process.env.MUX_SIGNING_PRIVATE_KEY;
  if (!id || !encoded) return null;
  const privateKeyPem = encoded.includes("BEGIN") ? encoded : Buffer.from(encoded, "base64").toString("utf8");
  return { id, privateKeyPem };
}

/** Tokens for the player, or null when Mux signing isn't configured. */
export function playbackTokens(playbackId: string): PlaybackTokens | null {
  const key = signingKey();
  if (!key) return null;
  return {
    playback: signMuxToken(playbackId, AUDIENCES.playback, key),
    thumbnail: signMuxToken(playbackId, AUDIENCES.thumbnail, key),
    storyboard: signMuxToken(playbackId, AUDIENCES.storyboard, key),
  };
}
