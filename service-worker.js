import { buildHandoffUrl, parseMediaUrl } from "./instagram-url.js";

const MENU_ID = "scriptreels-transcribe-link";
const igHosts = ["instagram.com", "www.instagram.com", "m.instagram.com"];
const targetUrlPatterns = [
  ...igHosts.flatMap((host) =>
    ["/reel/*", "/reels/*", "/p/*", "/tv/*", "/*/reel/*", "/*/reels/*", "/*/p/*", "/*/tv/*"]
      .map((path) => `*://${host}${path}`)
  ),
  "*://tiktok.com/*/video/*",
  "*://www.tiktok.com/*/video/*",
  "*://tiktok.com/video/*",
  "*://www.tiktok.com/video/*",
  "*://tiktok.com/t/*",
  "*://www.tiktok.com/t/*",
  "*://m.tiktok.com/v/*",
  "*://vm.tiktok.com/*",
  "*://vt.tiktok.com/*",
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: "Transcribe with ScriptReels",
      contexts: ["link"],
      targetUrlPatterns,
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const ref = parseMediaUrl(info.linkUrl);
  if (!ref) return;

  try {
    const { preferredView } = await chrome.storage.local.get("preferredView");
    await chrome.tabs.create({
      url: buildHandoffUrl({ ...ref, view: preferredView }),
      active: true,
      windowId: tab?.windowId,
      index: typeof tab?.index === "number" ? tab.index + 1 : undefined,
    });
  } catch (error) {
    console.warn("ScriptReels could not open a tab.", error);
  }
});
