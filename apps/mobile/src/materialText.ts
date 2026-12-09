/** Text materials arrive as data:text/plain URLs. Returns the decoded text, or null for images and links. */
export function materialText(mediaUrl: string): string | null {
  if (!mediaUrl.startsWith("data:text/plain")) return null;
  try {
    return decodeURIComponent(mediaUrl.slice(mediaUrl.indexOf(",") + 1));
  } catch {
    return null;
  }
}
