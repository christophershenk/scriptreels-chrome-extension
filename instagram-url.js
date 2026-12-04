const INSTAGRAM_HOSTS = ["instagram.com", "www.instagram.com", "m.instagram.com"];
const CODE_PATTERN = /^[A-Za-z0-9_-]{5,40}$/;

export function parseInstagramUrl(input) {
  if (typeof input !== "string" || !input.trim()) return null;
  const trimmed = input.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    if (!INSTAGRAM_HOSTS.includes(url.hostname) || url.username || url.password || url.port) return null;
    if (url.pathname.startsWith("/stories/")) return null;

    const match = url.pathname.match(/^\/(?:[A-Za-z0-9_.]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})(?:\/(?:embed\/?)?)?$/);
    if (!match) return null;

    const [, rawType, code] = match;
    if (rawType === "reels" && code.toLowerCase() === "audio") return null;
    const type = rawType === "reels" ? "reel" : rawType;
    return { type, code, canonicalUrl: `https://www.instagram.com/${type}/${code}/` };
  } catch {
    return null;
  }
}

export function normalizeView(view) {
  return view === "clean" || view === "srt" ? view : "timestamps";
}

export function buildHandoffUrl({ type, code, view }) {
  if ((type !== "reel" && type !== "p" && type !== "tv") ||
      typeof code !== "string" || !CODE_PATTERN.test(code)) {
    throw new TypeError("Invalid Instagram media reference");
  }

  return `https://scriptreels.com/#sr=1&type=${type}&code=${code}&view=${normalizeView(view)}`;
}
