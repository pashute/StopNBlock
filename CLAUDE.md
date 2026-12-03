# CLAUDE.md

Project context for Claude Code. Read this first in every session.

## What this is

StopNBlock: a Chrome extension (Manifest V3). On YouTube, it stops an ad and sends it to Google My Ad Center for blocking, via a button or `Ctrl+Shift+Q`. It keeps a local list of blocked ads, exports it to Excel (ExcelJS in `StopNBlock/lib/`), and can add an AI summary and suspected keywords with a user-supplied Gemini key ("Use AI" checkbox).

Repo: [github.com/pashute/StopNBlock](https://github.com/pashute/StopNBlock). Owner: pashute.

## Where we are

- Issue **#10 feature/chrome store prep**, branch `feature/chrome-store-prep`, base `develop`. Task list: `docs/dev/currentIssue.md`.
- Current version: **1.10.5.1** (manifest.json and logger.js).
- Task 5.1 (suspected keywords replace comment) is committed and pushed (21ad68b). Next: manual test.
- Goal: publish on the Chrome Web Store (paid developer account, non-trader). Log level must be `Warn` for release.

## Layout

The extension package is in `StopNBlock/`: manifest, JS, popup, icons, images, lib. Release ZIP comes from that folder only.

Package files must not be at the repo root. Issue #12 fixed an accidental move. Do not move or delete package files without the developer's approval.

## Files (in `StopNBlock/` unless noted)

- `manifest.json`: MV3. Permissions `scripting`, `storage`. Host permissions `*://*.youtube.com/*` and `https://generativelanguage.googleapis.com/*`.
- `background.js`, `content.js`, `popup.js`, `popup.html`, `listUI.js`, `ListUI.html`: runtime and UI.
- `aiAssess.js`: Gemini call. Returns advertiser, location, site, headline, summary and suspected.
- `simpDataStore.js`: local record storage.
- `exportFolder.js`, `exportWorkbook.js`: Excel export.
- `logger.js`: APP_VERSION and log levels.
- `docs/permissions.md`, `docs/delivery/` (store text drafts, not approved), `docs/dev/` (issue tracking and cycle rules), `docs/logs/` (git-ignored).

## Suspected keywords

The AI returns `suspected` from this fixed list only, empty when nothing matches. Stored as comma-separated text, editable in the list's Suspected column.

Lewd (explicit sexual content or profanity), Violent, Rival, Religion, Politics, AI Figures, AI Narrated, Fake Product, AI Video, Advice, Repeated, Unscientific, Opinion, Revision.

## Conventions

- **Dev cycle and task-fix cycle:** see `docs/dev/DevelopmentCycle.md` and `docs/dev/TaskfixCycle.md`. For issue work, use the task-fix cycle: header on every reply, get approval for each step, then implement.
- **No code changes** before the developer approves the task and fix. Commit and push only with approval.
- **Testing is manual** by the developer. No automated tests unless asked.
- **Done markers:** `[v]` for done; `[skipped]` or `[failed]` otherwise.
- **Commit format:** `[#1.10.5.1](https://github.com/pashute/StopNBlock/issues/10): 10. feature/chrome store prep :: <task> :: <short description>`. End with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- **Line endings:** `core.autocrlf` is `false` for this repo only.
- **Privacy:** only ad details go to Gemini, and only when the user has a key and "Use AI" on. Any change to what is sent must be documented.
- **Store text:** drafts in `docs/delivery/` are not approved. Do not change store claims without approval.

## Open items

- `docs/delivery/info.md` line 17 says Gemini is asked about "suspected spamming, abuse or other unwished conduct". The code asks for the keywords above. Decide which wording is final.
- Manifest does not list `adsettings.google.com` or `myadcenter.google.com`, but `docs/permissions.md` does. Check before submission.
- Site names can end in `visit` (for example `blogstay22.comvisit`). Check the overlay text join in `content.js`.
- Repeat count is stored but not shown in the list.
- Test: after the layout restore, the shortcut may need to be set again. Load the unpacked extension from `StopNBlock/`, then check `chrome://extensions/shortcuts`.
