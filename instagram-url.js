const INSTAGRAM_HOSTS = ["instagram.com", "www.instagram.com", "m.instagram.com"];
const CODE_PATTERN = /^[A-Za-z0-9_-]{5,40}$/;
const TIKTOK_ID_PATTERN = /^\d{8,25}$/;
const TIKTOK_USER_PATTERN = /^[A-Za-z0-9_.]{1,40}$/;
const TIKTOK_SHORT_CODE_PATTERN = /^[A-Za-z0-9_-]{4,40}$/;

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

export function parseTikTokUrl(input) {
  if (typeof input !== "string" || !input.trim()) return null;
  const trimmed = input.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();

    if (host === "tiktok.com" || host === "www.tiktok.com") {
      const videoMatch = url.pathname.match(/^\/(?:@([A-Za-z0-9_.]{1,40})\/)?video\/(\d{8,25})\/?$/);
      if (videoMatch) {
        const [, user = "", videoId] = videoMatch;
        return {
          platform: "tiktok",
          type: "tiktok",
          id: videoId,
          user,
          canonicalUrl: user ? `https://www.tiktok.com/@${user}/video/${videoId}` : `https://www.tiktok.com/video/${videoId}`,
        };
      }
      const shortMatch = url.pathname.match(/^\/t\/([A-Za-z0-9_-]{4,40})\/?$/);
      if (shortMatch) {
        const [, code] = shortMatch;
        return {
          platform: "tiktok",
          type: "tiktok_short",
          host: "www.tiktok.com",
          code,
          canonicalUrl: `https://www.tiktok.com/t/${code}/`,
        };
      }
      return null;
    }

    if (host === "m.tiktok.com") {
      const mobileMatch = url.pathname.match(/^\/v\/(\d{8,25})(?:\.html)?\/?$/);
      if (mobileMatch) {
        const [, videoId] = mobileMatch;
        return {
          platform: "tiktok",
          type: "tiktok",
          id: videoId,
          user: "",
          canonicalUrl: `https://www.tiktok.com/video/${videoId}`,
        };
      }
      return null;
    }

    if (host === "vm.tiktok.com" || host === "vt.tiktok.com") {
      const shortMatch = url.pathname.match(/^\/([A-Za-z0-9_-]{4,40})\/?$/);
      if (shortMatch) {
        const [, code] = shortMatch;
        return {
          platform: "tiktok",
          type: "tiktok_short",
          host,
          code,
          canonicalUrl: `https://${host}/${code}/`,
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function parseMediaUrl(input) {
  const ig = parseInstagramUrl(input);
  if (ig) return { platform: "instagram", ...ig };
  return parseTikTokUrl(input);
}

export function normalizeView(view) {
  return view === "clean" || view === "srt" ? view : "timestamps";
}

export function buildHandoffUrl(ref) {
  if (!ref || typeof ref !== "object") {
    throw new TypeError("Invalid media reference");
  }

  const view = normalizeView(ref.view);

  if (ref.type === "reel" || ref.type === "p" || ref.type === "tv") {
    if (typeof ref.code !== "string" || !CODE_PATTERN.test(ref.code)) {
      throw new TypeError("Invalid Instagram media reference");
    }
    return `https://scriptreels.com/#sr=1&type=${ref.type}&code=${ref.code}&view=${view}`;
  }

  if (ref.type === "tiktok") {
    if (typeof ref.id !== "string" || !TIKTOK_ID_PATTERN.test(ref.id)) {
      throw new TypeError("Invalid TikTok video reference");
    }
    const hasUser = ref.user !== undefined && ref.user !== "";
    if (hasUser && (typeof ref.user !== "string" || !TIKTOK_USER_PATTERN.test(ref.user))) {
      throw new TypeError("Invalid TikTok username reference");
    }
    return `https://scriptreels.com/tiktok-transcript#sr=1&type=tiktok&id=${ref.id}${hasUser ? `&user=${ref.user}` : ""}&view=${view}`;
  }

  if (ref.type === "tiktok_short") {
    if ((ref.host !== "vm.tiktok.com" && ref.host !== "vt.tiktok.com" && ref.host !== "www.tiktok.com") ||
        typeof ref.code !== "string" || !TIKTOK_SHORT_CODE_PATTERN.test(ref.code)) {
      throw new TypeError("Invalid TikTok short link reference");
    }
    return `https://scriptreels.com/tiktok-transcript#sr=1&type=tiktok_short&host=${ref.host}&code=${ref.code}&view=${view}`;
  }

  throw new TypeError("Invalid media reference");
}
