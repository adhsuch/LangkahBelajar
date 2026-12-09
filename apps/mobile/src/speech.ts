import { normalizeSpeech } from "@langkahbelajar/shared";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { WEB_APP_URL } from "./services/ApiService";

// The app plays the same 73 Indonesian clips as the web app, streamed from the STB,
// so speech never depends on whether the phone has an Indonesian voice.
const clips = new Map<string, string>();
let player: AudioPlayer | null = null;

void fetch(`${WEB_APP_URL}audio/id/manifest.json`)
  .then((response) => (response.ok ? response.json() : { clips: {} }))
  .then((manifest: { clips?: Record<string, string> }) => {
    for (const [text, file] of Object.entries(manifest.clips ?? {})) clips.set(text, WEB_APP_URL + file.replace(/^\//, ""));
  })
  .catch(() => undefined);

void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);

/** Returns true when a clip exists for the text and playback started. */
export function speak(text: string): boolean {
  const clip = clips.get(normalizeSpeech(text));
  if (!clip) return false;
  if (player) player.replace({ uri: clip });
  else player = createAudioPlayer({ uri: clip });
  player.play();
  return true;
}
