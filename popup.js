import { buildHandoffUrl, normalizeView, parseInstagramUrl } from "./instagram-url.js";

const form = document.getElementById("handoff-form");
const urlInput = document.getElementById("reel-url");
const viewSelect = document.getElementById("preferred-view");
const openBtn = document.getElementById("open-btn");
const copyBtn = document.getElementById("copy-btn");
const feedNote = document.getElementById("feed-note");
const message = document.getElementById("message");
const reelsFeed = /^https?:\/\/(?:www\.|m\.)?instagram\.com\/reels\/?(?:[?#].*)?$/i;
const stories = /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/stories(?:[/?#]|$)/i;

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
  feedNote.hidden = !reelsFeed.test(tab?.url || "");
}

urlInput.addEventListener("input", () => {
  manuallyEdited = true;
  urlInput.removeAttribute("aria-invalid");
  copyBtn.hidden = !detected || !parseInstagramUrl(urlInput.value);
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
      const latest = parseInstagramUrl(tab?.url);
      if (latest?.canonicalUrl !== detected.canonicalUrl) {
        showDetectedTab(tab, latest);
        if (latest) {
          say("The Instagram link changed. Click Open in ScriptReels again to confirm.");
        } else {
          say("This tab no longer has a public video link. Paste one to continue.");
          urlInput.focus();
        }
        return;
      }
    }

    const ref = parseInstagramUrl(urlInput.value);
    if (!ref) {
      urlInput.setAttribute("aria-invalid", "true");
      say(stories.test(urlInput.value.trim())
        ? "Instagram Stories aren't supported. Use a public Reel or video post."
        : "Paste a valid Instagram Reel or video post link from a public account.", true);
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
  const ref = parseInstagramUrl(urlInput.value);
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
    showDetectedTab(tab, parseInstagramUrl(tab?.url));
    if (detected) openBtn.focus();
    else urlInput.focus();
  }
}

init();
