/**
 * Picks an Indonesian device voice, preferring one installed on the device over a network one.
 * Returns null when there is none, so callers never fall back to another language.
 */
export function pickIndonesianVoice(voices: { identifier: string; language: string }[]): string | null {
  // Android still reports Indonesian with the legacy "in" code on some devices.
  const indonesian = voices.filter((voice) => /^(id|in)([-_]|$)/i.test(voice.language));
  return (indonesian.find((voice) => !/network/i.test(voice.identifier)) ?? indonesian[0])?.identifier ?? null;
}
