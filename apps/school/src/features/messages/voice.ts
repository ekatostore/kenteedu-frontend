"use client";

import { useEffect, useRef, useState } from "react";

import { VOICE_SECONDS } from "./messages";

/** Voice notes (C1): recorded in the browser at about 32 kbps, so two minutes is about
 * half a megabyte. WebM/Opus where the browser has it (Chrome, Android, Firefox), MP4/AAC
 * on iPhone and Safari. */

const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];

export function pickVoiceType(supported: (type: string) => boolean): string | undefined {
  return TYPES.find((type) => supported(type));
}

export function canRecord(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.MediaRecorder !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

export type RecorderState =
  | { kind: "idle" }
  | { kind: "recording"; seconds: number }
  | { kind: "ready"; blob: Blob; url: string; seconds: number }
  | { kind: "error"; message: string };

interface Media {
  recorder: MediaRecorder | null;
  stream: MediaStream | null;
  chunks: Blob[];
  started: number;
  timer: number | undefined;
  keep: boolean;
}

/** Let go of the microphone. */
function release(media: Media) {
  window.clearInterval(media.timer);
  for (const track of media.stream?.getTracks() ?? []) track.stop();
  media.stream = null;
  media.recorder = null;
}

export function useRecorder() {
  const [state, setState] = useState<RecorderState>({ kind: "idle" });
  const ref = useRef<Media>({
    recorder: null,
    stream: null,
    chunks: [],
    started: 0,
    timer: undefined,
    keep: true,
  });
  const url = state.kind === "ready" ? state.url : null;

  // Let go of the microphone if the composer goes away mid-recording.
  useEffect(() => {
    const media = ref.current;
    return () => {
      media.keep = false;
      if (media.recorder?.state === "recording") media.recorder.stop();
      release(media);
    };
  }, []);
  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  async function start() {
    const media = ref.current;
    if (!canRecord()) {
      setState({ kind: "error", message: "This browser can’t record voice notes." });
      return;
    }
    try {
      media.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState({
        kind: "error",
        message: "Allow the microphone for this site to record a voice note.",
      });
      return;
    }
    const mimeType = pickVoiceType((type) => MediaRecorder.isTypeSupported(type));
    const made = new MediaRecorder(media.stream, {
      ...(mimeType ? { mimeType } : {}),
      audioBitsPerSecond: 32_000,
    });
    media.chunks = [];
    media.keep = true;
    made.ondataavailable = (event) => {
      if (event.data.size > 0) media.chunks.push(event.data);
    };
    made.onstop = () => {
      const seconds = Math.min(VOICE_SECONDS, (Date.now() - media.started) / 1000);
      const blob = new Blob(media.chunks, { type: made.mimeType || mimeType || "audio/webm" });
      release(media);
      if (!media.keep || seconds < 1 || blob.size === 0) {
        setState({ kind: "idle" });
        return;
      }
      setState({ kind: "ready", blob, url: URL.createObjectURL(blob), seconds });
    };
    media.recorder = made;
    media.started = Date.now();
    made.start(1_000);
    setState({ kind: "recording", seconds: 0 });
    media.timer = window.setInterval(() => {
      const seconds = (Date.now() - media.started) / 1000;
      if (seconds >= VOICE_SECONDS) {
        media.recorder?.stop(); // two minutes at most
        return;
      }
      setState({ kind: "recording", seconds });
    }, 250);
  }

  function stop() {
    const media = ref.current;
    if (media.recorder?.state === "recording") media.recorder.stop();
  }

  function cancel() {
    const media = ref.current;
    media.keep = false;
    if (media.recorder?.state === "recording") media.recorder.stop();
    else release(media);
    setState({ kind: "idle" });
  }

  return { state, start, stop, cancel, reset: () => setState({ kind: "idle" }) };
}
