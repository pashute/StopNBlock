# issue

- number and name: 10 feature/chrome store prep
- datetime: 2026-12-02 02:18
- status (open / closed): open

#### text

Prepare StopNBlock for publishing on the Chrome Web Store. Developer account: paid, non-trader.

## Tasks

- [v] 0. repeats (for future use). Done in 5.2. The step to create issue 11 is dropped.
    a. check if feature exists with other name.  
    b. check which issue it was defined. 
    c. if not, for future use,  create new issue 11 repeats 
      a. on repeat (key: advertiser site advertisement) increase repeats. 
      b, store it
      c. show in table
      d. export it. 


- [v] 1. Privacy policy page: what is sent to Gemini for the AI summary (only with a key and "Use AI"), and what stays local.
- [v] 2. Permission justifications.
  - [ ] 2.1 File text.
    - [v] 2.1.1 Create the file: `docs/permissions.md`.
    - [v] 2.1.2 Make the file with the text below.
    - [v] 2.1.3 Text in this issue, as decided.
    - [v] 2.1.4 Open the file for the developer to see.


- [v] 3. Testing stage: cycles.
  - [v] test prep: 
    Notes: we are not testing `generativelanguage.googleapis.com`, nore `storage`. 
    - we are mainly testing 4 and maybe 6:  youtube, myadcenter, (adssettings or adsettings with pref to ads (double s)). [activeTab, scripting]
    Gemini answer: 
    ```
      adssettings.google.com (with two ss) is the older one.

      Google introduced adssettings.google.com as the original "Ads Settings" portal (around 2012,  replacing the older Google Ads Preferences Manager), and later registered adsettings.google.com (with one s) as a convenience/typo-catching redirect alias before replacing both with myadcenter.google.com in 2022.
    ```
    a. [v] comment off with double slash all old debug severity messages if any. 
    b. [v] set Log level to DEBUG (used to find the visit-site bug; set back to Warn in 3.9) 
    c. [skipped] Not built; 3.1 checked the removal by hand. If possible set up an api call that checks that permission was removed, and not cached from previous calls on chrome. 
    d. [skipped] Not built; the version number shows the cycle. And for each cycle set up a success or fail message at the end and a first expected fail message. version will tell us cycle number. 
    d. Test instructions given to developer [v]: Reload app. see version. Block ad. Show list. Find ad. in storage, and  show log. 
    e. No cycles tested yet. Cleared them all. 
  
  - [v] 3.1 no ad permissions. (Failed as expected: the shortcut did nothing.) Check that permissions are removed at all. 
       - Remove ALL permissions except ai and storage. 
       - should fail. if not perhaps its cached.  Remove sagoae
      - Remove `adsettings.google.com`, `adssettings.google.com`,
      - Remove `myadcenter.google.com`,  `activeTab`, `scripting`
      - Test result (version 1.10.3.1): shortcut key did nothing. Stop and block button did nothing. No WARN or DEBUG messages in the log. Nothing shown in the app. No red error badge on the Chrome toolbar icon. Not checked further.
  
  - [v] 3.2 only `youtube` no script and tab. (Failed as expected: no scripting permission.) 
      - Add `youtube.com` in manifest
      - Test result (version 1.10.3.2): Stop does nothing. Badge ERR. Service worker log: chrome.scripting undefined, because scripting was not in the manifest. Expected for this cycle.

  - [v] 3.3 only `youtube` with script and tab. (version 1.10.3.3) Works? [v]
    - Add `activeTab`, `scripting`.
    - Test result: shortcut key ran. No badge error. Marked on the list. Full ad info captured (advertiser, location, website, summary).

  - [skipped] 3.4 `youtube` with `myadcenter`. Skipped: 3.3 already captured all the info, and Gemini's answer matched. No need to narrow the ad-center hosts further.
  - [skipped] 3.5 `myad adset, no youtube.com`. Skipped: same reason as 3.4.
  - [skipped] 3.6 myad youtube and adset (no ss). Skipped: same reason as 3.4.

  - [v] 3.7 without `activeTab`. (version 1.10.3.4) Works? [v]
    - Remove `activeTab`.
    - Result: works. The 15:18 log shows the site, advertiser and Block called without `activeTab`. `activeTab` removed for good.
    - Expected (my view): it should still work. `youtube.com` is in host_permissions, which already allows scripting on YouTube, so `activeTab` is redundant. If it fails, `activeTab` is needed.
    - Test result (version 1.10.3.4): 3 trials. 2 without site info. 1 without summary. Log: the summary was missing because Gemini answered HTTP 503 (AI timed out, 15 s limit). Two YouTube 404s (`/_/og/bscframe`, `/error?src=404`) come from YouTube's own scripts, not StopNBlock.
    - Follow-up #1 (same version): re-enabled the step 2 DEBUG lines "ad overlay" and "visit element" in `content.js`, to see why site info is missing.
    - Follow-up #2 result: WARN "site info missing: no visit element found on the ad overlay" printed in the YouTube tab console at Warn level. Waiting for the "ad overlay" DEBUG line from the same ad.
    - Follow-up #4 (same version): test timing. Wait 2 s before reading the ad overlay, in case the "Visit site" control renders late.
    - Follow-up #5 (same version): replaced the fixed 2 s wait with a retry. Read the overlay, and if the site is missing, retry every 200 ms for up to 2 s. The DEBUG line shows the time taken and whether the site was found.
    - Follow-up #5 result: 1 ad, summary shown (Ghosthack audio ad), no site-info WARN. The "ad overlay" DEBUG line was not in the paste, so the timing is not confirmed yet. Other console lines are from YouTube and Google (404s, a report-only CSP notice, consent and ad-tracking fetches), not StopNBlock.
    - Follow-up #6 (same version): log 15:13 (docs/logs/www.youtube.com-1796217273993.log). Ad overlay read took 2137 ms and the site was 555.co.il, but the WARN said site missing. Cause: the retry and WARN checked the Visit control, not the site; adOverlay() had found the site from a website line. Fixed: retry and WARN now check the site.

  - [skipped] 3.8 replace with adssettings (ss). Skipped: same reason as 3.4.

  - [v] 3.9 Cleanup 
    - a. [v] Removed the debug helpers, commented DEBUG lines and test notes. Kept the step 2 overlay DEBUG line (silent at Warn).
    - b. [v] Log level set back to Warn.
  - [v] 3.10 Update the final list. with minimum that works. 
- [v] 4. Manifest: add `icons` (16, 48, 128) and a fuller but short `description`. Icons: one 128 PNG used for all three sizes (16 and 48 to come if wanted). Icon and screenshots moved into the package (`StopNBlock/icons/`, `StopNBlock/images/`).
- [v] 5. Store listing text: short and long description, category, language.
  - [v] 5.1 Suspected keywords replace the comment. Keyword list with "Dubious" added. Version 1.10.5.1. (21ad68b, 0352633)
  - [v] 5.2 Repeat counter in the list (Repeats column) and in the Excel export. (bb1e6a8)
  - [v] 5.3 Example list and screenshot: fictional ads, sorted by site, repeats 5 and 11 on the last two groups. Files: `docs/delivery/list-screenshot-example.html`, `docs/delivery/list-screenshot-example-1280x800.png`.
    Works? [v]
  - [v] 5.4 Keywords file and reasons. Move the suspected keywords and their meanings to `StopNBlock/keywords.yaml`, read by `aiAssess.js`. The prompt asks for the probable reasons a user pressed Block, based on what is known about the advertiser and how people respond to its ads. Reason output: not decided yet.
    Works? [v]
- [v] 6. Graphics (files in place: `StopNBlock/images/screenshot1280.png`, `screenshot640.png`): 128x128 icon file, and store-size screenshots (1280x800 or 640x400). The popup screenshot may need a larger capture.
- [v] 7. Single-purpose statement. Text is in `pkg/delivery/2.Data Usage Disclosure.md`.
- ~~8. Data-usage disclosures in the dashboard (non-trader).~~ Moved to the deliver issue.
- ~~9. Release ZIP from the `StopNBlock/` folder only; confirm `LOG_LEVEL` is `Warn`.~~ Moved to the deliver issue. `LOG_LEVEL` is `Warn` (checked).
- ~~10. Upload, submit for review, then put the store URL in the README.~~ Moved to the deliver issue.
- [v] Unrelated cosmetics fix: git line-ending warnings removed (core.autocrlf set to false for this repo only; no file content changed).

## Extra tasks

- [v] Icons: 16 and 48 px made from the 128 px icon. Manifest uses them.
- [v] Icon and screenshots moved into the package (`StopNBlock/icons/`, `StopNBlock/images/`).
- [v] `docs/delivery/info.md`: store listing, single purpose, data disclosure (text as written by the developer).
- [v] Review the contradictions flagged (superseded by the rewritten `pkg/delivery/2.Data Usage Disclosure.md`) in `docs/delivery/info.md` (claim at line 17 vs `aiAssess.js:85`). No changes until approved.
- [v] Approve or edit the long description: now `pkg/delivery/1.Details For Review.md`, final.
- ~~Privacy policy URL for the dashboard (README privacy section).~~ Moved to the deliver issue.
- [v] Example list screenshot: now task 5.3 above.
- [ ] Bug, not fixed: some sites end in `visit` (for example `blogstay22.comvisit`). Check the overlay text join in `content.js`.
- [v] Repeat count shown in the list and export: now task 5.2 above.

## 2.1.3 Permissions text

- `storage`: Secure Chrome Local Storage for stored list and optional API key.
- `youtube.com`, `adsettings.google.com`, `myadcenter.google.com`: retrieving advertisement info.
- `scripting`: for running the ad retrieval process.
- `generativelanguage.googleapis.com`: for AI summary.


## comments

### comment
- datetime: 

#### text

