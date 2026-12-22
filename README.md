# ScriptReels Chrome Extension

Open any public Instagram Reel, Instagram video post, or TikTok video in ScriptReels to get a free timestamped transcript, clean text, or `.txt` / `.srt` / `.vtt` subtitles (v1.1.0).

[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/scriptreels-%E2%80%94-transcripts/emanchkoidhhkffkilelejdhjebmpdfj) · [ScriptReels Instagram transcript generator](https://scriptreels.com/) · [TikTok transcript generator](https://scriptreels.com/tiktok-transcript)

## Use the extension

1. Open a public Instagram Reel, video post, or TikTok video in desktop Chrome.
2. Click the ScriptReels toolbar icon, choose a transcript format, and click **Open in ScriptReels**.
3. Click **Transcribe** on the ScriptReels website.

You can also right-click a public Instagram or TikTok video link and choose **Transcribe with ScriptReels**, or paste the link into the popup. **Copy clean link** copies the canonical permalink without tracking parameters.

## Load from source

Download or clone this repository. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`. The extension needs no build step.

## Permissions

- `activeTab` reads the current tab URL when you open the popup.
- `contextMenus` adds the transcription option to supported public Instagram and TikTok links.
- `storage` remembers your selected transcript format locally.

Transcription runs on the ScriptReels website. See the [privacy policy](https://scriptreels.com/privacy).
