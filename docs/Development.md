# Development

## 1. Development Instructions

1.1 Make everything on the `main` branch.
1.2 All testing will be done manually by the human developer, with AI instructions. There will be no automated testing.

1.3 Dev mode: (Note: The following is all outside the Task-Fix Cycle.)
1.3.1 We always push together with the commit.
1.3.2 We may commit (and of course push) before testing.
1.3.3 Always ask for specific approval before committing (approval also implies the push is permitted).
1.3.4 Advancing the version number is done by the human developer only.
1.3.5 All responses say: `Dev mode - direct on main. manual testing and version setting, commit only after consent. always commit with push`

## 2. Task-Fix Cycle

2.1 Once instructed to move to the Task-Fix Cycle, the AI will always respond with the header. Each line is on its own line:

  Task-Fix Cycle #{version and link to issue}
  Hand in hand with human.
  {issuename},  Task: {tasknum}. {taskname},  Step {stepnum}: {stepname}.  Fix {fixnum}. {fixname}

  The fix details (`  Fix {fixnum}. {fixname}`) are only when available: fixnum and fixname are shown only once step 2 has defined the fix. If not available, omit the fix details.

2.1.1 Commit message: the AI writes it in the form below, with the link to the issue, followed by `: `. Each item is separated by ` :: `. The fix item is only when available.

  [#{version}]({github issue url}): {issuenum}. {issuename, without the word `feature`} :: {tasknum}. {taskname} :: {fixnum}. {fixname}

  Example: [#1.7.1.1](https://github.com/pashute/StopNBlock/issues/7): 7. Polish looks :: 1. Export file path :: 1. Folder first

2.2 NEVER move on to the next step without specifically asking to move on with the next `stepnum` and `stepname`, and receiving specific human approval for that.

2.3 `Discuss` — means get a reply and respond to it, requesting a human response, continuing back and forth until the human approves moving on to the next step.

2.4 Steps: (Instructions to AI)

1. Set version: 
   1.1 Set the version (without asking the human) to `{current major}.{issue}.{task}.{fixnum}`
   1.2 Create or overwrite `.git/COMMIT_MSG_DRAFT` with the commit message in the format of 2.1.1 (fix item only when available). 
   1.3 Copy to clipboard so he can paste it in textbox.
   1.4 In the chat, tell the commit msg to the user, and instruct to paste. 
   1.5 Move on only after consent (Fully comply with 2.2 above):
      1.5.1 With Task-fix cycle header, ask to move on to `step 2. Initiate`.
      1.5.2 Wait for human's specific approval to move on. 

2. Initiate: Discuss the task and planned fix.
3. Fix: 
   3.1 Update the `.git/COMMIT_MSG_DRAFT`, copy to clipboard, and notify the user in chat.
   3.2 Implement the agreed-upon fixes.
4. Discuss fixed: Discuss what was done.
5. Test steps:
   5.1 Test plan: Plan in your head what test steps are needed.
   5.2 Test instruct: Instruct the human how to test, one test step at a time.
   5.3 Test step header: In each response heading, add the test-step number and name.
   5.4 Test step follow-up: For each test step, discuss the results and cycle through any changes due, following the current test step discussion.
   5.5 If major changes are needed, propose a new plan and ask the human to decide whether to update the plans and commit (and push) or first complete the new fixes.
6. Commit (human): Once all test steps have been completed successfully:
   6.1 Give the human a commit summary of the fix.
   6.2 Request that the human commit.
7. Moving on: Get approval to move on to the next task. Re-iterate that all testing and commits are done by the human only.
8. Closing issue:
   8.1 Propose closing text: Mention any unclosed tasks and propose remarks for a comment per task if any remarks are needed.
   8.2 Close issue: Upon approval, post the comment, check off the completed task checkboxes to mark them as done, and close the GitHub issue.
9.  Done: Propose the next open issue to work on, or ask to go back to regular dev mode if there are no open issues.


## Build and deploy

There are no dependencies and no build step needed. The repository root is the unpacked Manifest V3 extension. Clone the repository and load that folder via `chrome://extensions` > **Developer mode** > **Load unpacked**. After modifying the source, click the extension's reload button there.

To distribute the unpacked source, publish a GitHub release containing a ZIP with `manifest.json`, `background.js`, `content.js`, `logger.js`, `popup.html`, `popup.js`, and `LICENSE` at the archive root. The README's main-branch ZIP is also available directly from GitHub.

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
- The app name and version live in `logger.js` (`APP_VERSION`), which all scripts read. `manifest.json` has its own `version` field, which Chrome requires, so update it to the same number.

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
