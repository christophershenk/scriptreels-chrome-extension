import { buildHandoffUrl, normalizeView, parseMediaUrl } from "./instagram-url.js";

const form = document.getElementById("handoff-form");
const urlInput = document.getElementById("reel-url");
const viewSelect = document.getElementById("preferred-view");
const openBtn = document.getElementById("open-btn");
const copyBtn = document.getElementById("copy-btn");
const feedNote = document.getElementById("feed-note");
const message = document.getElementById("message");
const reelsFeed = /^https?:\/\/(?:www\.|m\.)?instagram\.com\/reels\/?(?:[?#].*)?$/i;
const tiktokFeed = /^https?:\/\/(?:www\.|m\.)?tiktok\.com\/(?:foryou|explore|following)?\/?(?:[?#].*)?$/i;
const stories = /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/stories(?:[/?#]|$)/i;
const tiktokUnsupported = /^(?:https?:\/\/)?(?:www\.|m\.)?tiktok\.com\/(?:@[^/?#]+\/(?:photo|live)(?:[/?#]|$)|live(?:[/?#]|$))/i;

let detected = null;
let manuallyEdited = false;

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function say(text, error = false) {
  message.textContent = text;
  message.toggleAttribute("data-error", error);
}

function showDetectedTab(tab, ref) {
  detected = ref;
  urlInput.value = ref?.canonicalUrl || "";
  copyBtn.hidden = !ref;
  const tabUrl = tab?.url || "";
  feedNote.hidden = !reelsFeed.test(tabUrl) && !tiktokFeed.test(tabUrl);
}

urlInput.addEventListener("input", () => {
  manuallyEdited = true;
  urlInput.removeAttribute("aria-invalid");
  copyBtn.hidden = !detected || !parseMediaUrl(urlInput.value);
  say("");
});

viewSelect.addEventListener("change", async () => {
  try {
    await chrome.storage.local.set({ preferredView: normalizeView(viewSelect.value) });
  } catch {
    say("Chrome couldn't save your format preference.", true);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (openBtn.disabled) return;
  openBtn.disabled = true;
  say("");
  urlInput.removeAttribute("aria-invalid");

  let opened = false;
  try {
    const tab = await getActiveTab();
    if (detected && !manuallyEdited) {
      const latest = parseMediaUrl(tab?.url);
      if (latest?.canonicalUrl !== detected.canonicalUrl) {
        showDetectedTab(tab, latest);
        if (latest) {
          say("The active video link changed. Click Open in ScriptReels again to confirm.");
        } else {
          say("This tab no longer has a public video link. Paste one to continue.");
          urlInput.focus();
        }
        return;
      }
    }

    const ref = parseMediaUrl(urlInput.value);
    if (!ref) {
      urlInput.setAttribute("aria-invalid", "true");
      const trimmed = urlInput.value.trim();
      if (stories.test(trimmed)) {
        say("Instagram Stories aren't supported. Use a public Reel, video post, or TikTok video.", true);
      } else if (tiktokUnsupported.test(trimmed)) {
        say("TikTok Photo Mode slideshows and LIVE streams aren't supported. Use a public TikTok video link.", true);
      } else {
        say("Paste a valid public Instagram Reel/video or TikTok video link.", true);
      }
      urlInput.focus();
      return;
    }

    await chrome.tabs.create({
      url: buildHandoffUrl({ ...ref, view: viewSelect.value }),
      active: true,
      windowId: tab?.windowId,
      index: typeof tab?.index === "number" ? tab.index + 1 : undefined,
    });
    opened = true;
  } catch {
    say("ScriptReels couldn't open a new tab. Try again.", true);
  } finally {
    if (opened) setTimeout(() => { openBtn.disabled = false; }, 500);
    else openBtn.disabled = false;
  }
});

copyBtn.addEventListener("click", async () => {
  const ref = parseMediaUrl(urlInput.value);
  if (!ref) return;
  try {
    await navigator.clipboard.writeText(ref.canonicalUrl);
    say("Copied");
  } catch {
    say("Clipboard access was blocked. Select the link and copy it manually.", true);
    urlInput.select();
  }
});

async function init() {
  viewSelect.disabled = true;
  const [tab, preferences] = await Promise.all([
    getActiveTab().catch(() => undefined),
    chrome.storage.local.get("preferredView").catch(() => ({})),
  ]);
  viewSelect.value = normalizeView(preferences.preferredView);
  viewSelect.disabled = false;
  openBtn.disabled = false;

  if (!manuallyEdited) {
    showDetectedTab(tab, parseMediaUrl(tab?.url));
    if (detected) openBtn.focus();
    else urlInput.focus();
  }
}

init();
