import { normalizeSpeech } from "@langkahbelajar/shared";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import { WEB_APP_URL } from "./services/ApiService";
import { pickIndonesianVoice } from "./voice";

// The app plays the same 73 Indonesian clips as the web app, streamed from the STB.
// Partner texts have no clip, so they fall back to the device's Indonesian voice, never another language.
const clips = new Map<string, string>();
let player: AudioPlayer | null = null;
let indonesianVoice: string | null = null;

// Android can report no voices until its speech engine has started, so try a few times.
function loadVoices(retries = 3) {
  Speech.getAvailableVoicesAsync()
    .then((voices) => {
      indonesianVoice = pickIndonesianVoice(voices);
      if (!indonesianVoice && retries > 0) setTimeout(() => loadVoices(retries - 1), 2000);
    })
    .catch(() => undefined);
}
loadVoices();

void fetch(`${WEB_APP_URL}audio/id/manifest.json`)
  .then((response) => (response.ok ? response.json() : { clips: {} }))
  .then((manifest: { clips?: Record<string, string> }) => {
    for (const [text, file] of Object.entries(manifest.clips ?? {})) clips.set(text, WEB_APP_URL + file.replace(/^\//, ""));
  })
  .catch(() => undefined);

void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);

/** Returns true when playback started, from a clip or from the device's Indonesian voice. */
export function speak(text: string): boolean {
  const clip = clips.get(normalizeSpeech(text));
  if (clip) {
    void Speech.stop();
    if (player) player.replace({ uri: clip });
    else player = createAudioPlayer({ uri: clip });
    player.play();
    return true;
  }
  if (!indonesianVoice) return false;
  const voice = indonesianVoice;
  player?.pause();
  void Speech.stop().finally(() => Speech.speak(text, { language: "id-ID", voice }));
  return true;
}
