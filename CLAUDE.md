# CLAUDE.md

Project context for Claude Code. Read this first in every session.

## What this is

StopNBlock: a Chrome extension (Manifest V3). On YouTube, it stops an ad and sends it to Google My Ad Center for blocking, via a button or `Ctrl+Shift+Q`. It keeps a local list of blocked ads, exports it to Excel (ExcelJS in `pkg/StopNBlock/lib/`), and can add an AI summary and suspected keywords with a user-supplied Gemini key ("Use AI" checkbox).

Repo: [github.com/pashute/StopNBlock](https://github.com/pashute/StopNBlock). Owner: pashute.

## Where we are

- Issue **#10 feature/chrome store prep** is closed (last commit 5bb9490).
- Current version: **1.10.502.3019** (manifest.json and logger.js).
- Open issues on GitHub: #11 repeated ad not shown in list, #12 bring back files to their location, #13 send a screenshot of the ad to Gemini for a description (improvement).
- Goal: publish on the Chrome Web Store (paid developer account, non-trader). Log level must be `Warn` for release.

## Layout

- `pkg/StopNBlock/`: the extension package. Load unpacked from here. Contains manifest, JS, popup, icons, lib, `keywords.yaml`, LICENSE and README.md.
- `download/`: `StopNBlock.zip` (the package) and `delivery.zip` (the store files). Rebuild both when the package or `pkg/delivery/` changes.
- `pkg/delivery/`: store text and review documents (`1.Details For Review.md`, `2.Data Usage Disclosure.md`, `3.Permissions.md`), the packaged README, and the screenshots.
- `docs/dev/`: development cycle rules and task tracking. `docs/dev/currentIssue.md` is empty; task lists are kept in `docs/logs/` (git-ignored).
- `README.md` (root): the repo front page, with the download link.

Package files must not be at the repo root. Issue #12 covers an accidental move. Do not move or delete package files without the developer's approval.

## Files (in `pkg/StopNBlock/`)

- `manifest.json`: MV3. Permissions `scripting`, `storage`. Host permissions `*://*.youtube.com/*` and `https://generativelanguage.googleapis.com/*`.
- `background.js`, `content.js`, `popup.js`, `popup.html`, `listUI.js`, `ListUI.html`: runtime and UI.
- `aiAssess.js`: Gemini call. Returns advertiser, location, site, headline, summary and suspected keywords. Keyword list and meanings come from `keywords.yaml`.
- `simpDataStore.js`: local record storage.
- `exportFolder.js`, `exportWorkbook.js`: Excel export.
- `logger.js`: APP_VERSION and LOG_LEVEL.

## Conventions

- **Dev cycle and task-fix cycle:** see `docs/dev/DevelopmentCycle.md` and `docs/dev/TaskfixCycle.md`.
- **Testing is manual** by the developer. No automated tests unless asked.
- **Done markers:** `[v]` for done; `[skipped]` or `[failed]` otherwise.
- **Commit format:** `[#<version>](https://github.com/pashute/StopNBlock/issues/<n>): <n>. <branch title> :: <task> :: <short description>`. End with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- **Version:** set `manifest.json` and `logger.js` to the same number.
- **Line endings:** `core.autocrlf` is `false` for this repo only.
- **Privacy:** only ad details go to Gemini, and only when the user has a key and "Use AI" on. Any change to what is sent must be documented in `pkg/delivery/2.Data Usage Disclosure.md` and the root README.
- **Store text:** the files in `pkg/delivery/` are drafts for the store. Do not change store claims without approval.

## Open items

- Deliver (next issue): release ZIP upload, store submission, dashboard data-usage answers, and a GitHub static privacy page linked from the README and the dashboard.
- Issue #13: sending a screenshot of the ad to Gemini adds new data to what is sent. Update the data disclosure and the README before the change ships.
- Review notes for the store documents: `3.Permissions.md` lists the Ad Center hosts (`adsettings`, `myadcenter`) that are not in the manifest's host permissions. `1.Details For Review.md` says each ad has "an optional comment", but the app now stores suspected keywords. Its list items "2.See" and "3.See" have stray numbers.
- After loading the unpacked extension, the shortcut may need to be set again: check `chrome://extensions/shortcuts`.
