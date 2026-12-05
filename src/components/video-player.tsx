"use client";

import MuxPlayer from "@mux/mux-player-react/lazy";

import type { PlaybackTokens } from "@/lib/mux";

/** Mux player for a signed playback ID. Loads the player code when it scrolls into view. */
export function VideoPlayer({
  playbackId,
  tokens,
  title,
}: {
  playbackId: string;
  tokens: PlaybackTokens;
  title: string;
}) {
  return (
    <MuxPlayer
      playbackId={playbackId}
      tokens={tokens}
      title={title}
      streamType="on-demand"
      accentColor="#1f6b6b"
      metadata={{ video_title: title }}
      className="aspect-video w-full overflow-hidden rounded-xl"
    />
  );
}
