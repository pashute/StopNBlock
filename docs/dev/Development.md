# Development documentation  Last updated v1.8

## 1. Development Instructions


See [/docs/dev/DevelopmentCycle.md](./dev/DevelopmentCycle.md)

## 2. Task-fix Cycle

See [/docs/dev/TaskfixCycle.md](./TaskfixCycle.md)

## Build and deploy

There are no dependencies and no build step needed. The `StopNBlock/` folder in the repository is the unpacked Manifest V3 extension. Clone the repository and load that `StopNBlock/` folder via `chrome://extensions` > **Developer mode** > **Load unpacked**. After modifying the source, click the extension's reload button there.

To distribute the unpacked source, publish a GitHub release containing a ZIP with the contents of the `StopNBlock/` folder at the archive root: `manifest.json`, `background.js`, `content.js`, `aiAssess.js`, `logger.js`, `popup.html`, `popup.js`, `popup` helpers `exportFolder.js`, `exportWorkbook.js`, `simpDataStore.js`, the list page `ListUI.html` and `listUI.js`, the `lib/` folder (`exceljs.min.js` and `exceljs.LICENSE.txt`), and `LICENSE`. The README's main-branch ZIP is also available directly from GitHub.

To publish to the Chrome Web Store, create a developer account, package the extension files in a ZIP with `manifest.json` at its root, and upload it in the Chrome Web Store Developer Dashboard. Complete the listing, permission justifications, privacy disclosures, and any required review before publishing. Update the README with the actual store URL only after publication.

The automation relies on external interfaces and English labels. A human should check the toolbar and keyboard flows with a real eligible ad after interface or permission changes. Inspect the extension service worker and the relevant frame's developer console for errors.

## Debug logging

- `logger.js` holds the shared constants and the `log(severity, message)` function. `content.js`, `background.js` and `popup.js` load it.
- Severities are `IMPORTANT`, `ERROR`, `WARN` and `DEBUG`. `IMPORTANT` always prints.
- `LOG_LEVEL` in `logger.js` sets the rest: `LogLevel.Error` shows ERROR, `LogLevel.Warn` shows ERROR and WARN, `LogLevel.Debug` shows everything. Before a release, set it to `LogLevel.Warn`.
- To turn DEBUG lines on, set `LOG_LEVEL = LogLevel.Debug` in `logger.js`, then reload the extension at `chrome://extensions`. Only the lines that are not commented out print.
- Caught errors go through `logError(message, error)`. It prints the ERROR line, the error's stack on the next line, then `--- end of error message ---`.
- Log lines look like `yyyy.mm.dd hh:mm  [SEVERITY] StopNBlock.file.function:line message`. Steps run from `[stepN]` (start) to `[step8]` (ad check).
- ERROR lines show at every level.
- The `IMPORTANT` line "v1.0.x  Block called." prints every time Block is clicked, at every level.
- Where to look: the YouTube page console (F12, Console tab) for the main flow, and the Ad Center frame by choosing it in the console's frame dropdown. The service worker log is under `chrome://extensions` > **Inspect views: service worker**.
- The app name and version live in `logger.js` (`APP_VERSION`), which all scripts read. `manifest.json` has its own `version` field, which Chrome requires, so update it to the same number. The version rule and the commit message format are in [Task-Fix Cycle](./TaskfixCycle.md).

## Original request

### Intention

Make a chrome add-on called stopnblock that with both options of a hot key or a single mouse click stops the youtube (ad) playing, clicks on the ad center, chooses block and presses continue then closes the ad center and presses continue.

### StopNBlock repo

Create a new StopNBlock repo for me (user Pashute)
with a readme that says:
 StopNBlock - Stop and block ads upon request

While watching a YouTube ad you don't wish to watch,
just click StopNBlock or press Ctrl+Shift+Q. It finds the ad center, clicks block, continue and closes the ad center once done.

This software is provided as open source with UnLicense: A public-domain-like software license dedicating code to the public domain with zero restrictions, no warranty, and full freedom to copy, modify, and distribute.

For any questions you may contact the developer [pashute@gmail.com](mailto:pashute@gmail.com)

### Add-on Creation Instructions

Create a Manifest V3 Chrome extension named **StopNBlock** consisting of `manifest.json`, `background.js`, and `content.js` that automates blocking a YouTube ad via toolbar icon click or keyboard shortcut (originally `Ctrl+Alt+Period` / `MacCtrl+Alt+Period`, triggered by `AltGr+.` on Windows; this did not work because Windows treats Ctrl+Alt as AltGr, so the shortcut was changed to `Ctrl+Shift+Q` / `MacCtrl+Shift+Q`):

1. **Manifest (`manifest.json`)**:
   - Permissions: `activeTab`, `scripting`.
   - Host permissions: `*://*.youtube.com/*`, `*://adsettings.google.com/*`, `*://myadcenter.google.com/*`.
   - Configure `action` (originally no popup, click-triggered; changed to a popup with a Start button and the version, see `popup.html`) and `commands` (`trigger-stop-block` with default `Ctrl+Shift+Q` and mac `MacCtrl+Shift+Q`; originally `Ctrl+Alt+Period`, which did not work because Windows treats Ctrl+Alt as AltGr).
   - Register `background.js` as the service worker.

2. **Background Service Worker (`background.js`)**:
   - Listen to `chrome.action.onClicked` and `chrome.commands.onCommand`.
   - Verify the active tab URL includes `youtube.com`, then inject `content.js` with `allFrames: true` so it executes in both the YouTube main page and the cross-origin My Ad Center iframe.

3. **Content Script (`content.js`)**:
   - Implement a DOM-polling helper (`waitForElement`) and case-insensitive text/aria-label button matcher (`findByText`).
   - **On `youtube.com`**:
     1. Pause the active `<video>` element.
     2. Locate and click the Ad Info / My Ad Center button (`.ytp-ad-button-icon`, `[aria-label*="My Ad Center"]`, `[aria-label*="Why this ad"]`).
     3. Poll until the Ad Center modal/iframe closes, click `"Continue"` or `"Return to video"` if present, and call `video.play()` to resume playback.
   - **Inside `myadcenter.google.com` / `adssettings.google.com` iframe**:
     1. Wait for and click `"Block ad"` or `"Block"`.
     2. Wait for and click `"Continue"`.
     3. Wait ~500ms after clicking `"Continue"`, then click the top-right `X` close icon (`button[aria-label*="Close" i], [role="button"][aria-label*="Close" i]`).

### development doc

add a development.md document in the root, with everything in this prompt including this line.

Then add in that document a section with instructions for the developer how to build and deploy.

Update the readme with user instructions where to download and how to install the add-on.
