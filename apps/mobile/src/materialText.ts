/** Text materials arrive as data:text/plain URLs. Returns the decoded text, or null for images and links. */
export function materialText(mediaUrl: string): string | null {
  if (!mediaUrl.startsWith("data:text/plain")) return null;
  try {
    return decodeURIComponent(mediaUrl.slice(mediaUrl.indexOf(",") + 1));
  } catch {
    return null;
  }
}

/** Image source for partner pictures. Wikimedia answers 403 to Android's default okhttp User-Agent, so name the app. */
export function materialImage(uri: string) {
  return { uri, headers: { "User-Agent": "LangkahBelajar/1.0 (id.nex.langkahbelajar)" } };
}
