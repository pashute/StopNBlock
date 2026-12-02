# issue

- number and name: 10 feature/chrome store prep
- datetime: 2026-12-02 02:18
- status (open / closed): open

#### text

Prepare StopNBlock for publishing on the Chrome Web Store. Developer account: paid, non-trader.

## Tasks

- [v] 1. Privacy policy page: what is sent to Gemini for the AI summary (only with a key and "Use AI"), and what stays local.
- [ ] 2. Permission justifications.
  - [ ] 2.1 File text.
    - [v] 2.1.1 Create the file: `docs/permissions.md`.
    - [v] 2.1.2 Make the file with the text below.
    - [v] 2.1.3 Text in this issue, as decided.
    - [v] 2.1.4 Open the file for the developer to see.


- [ ] 3. Testing stage: cycles.
  - [v] 3.1 Cycle 1: remove from the manifest `adsettings.google.com`, `adssettings.google.com`, `myadcenter.google.com`. Kept: `youtube.com`, `generativelanguage.googleapis.com`, `storage`, `activeTab`, `scripting`.
    - [ ] 3.1.1 Test instructions: a. Reload StopNBlock; version shows 1.10.3.1. b. Block one ad; the Ad Center step should fail. c. Show List and Export... show the ad.
  - [ ] 3.2 Cycle 2: add `myadcenter.google.com`.
  - [ ] 3.3 Cycle 3: add `adsettings.google.com`.
  - [ ] 3.4 Cycle 4: add `adssettings.google.com`.
  - [ ] 3.5 Remove the unnecessary checks from the code.
  - [ ] 3.6 Update the final list.
- [ ] 4. Manifest: add `icons` (16, 48, 128) and a fuller `description`.
- [ ] 5. Store listing text: short and long description, category, language.
- [ ] 6. Graphics: 128x128 icon file, and store-size screenshots (1280x800 or 640x400). The popup screenshot may need a larger capture.
- [ ] 7. Single-purpose statement.
- [ ] 8. Data-usage disclosures in the dashboard (non-trader).
- [ ] 9. Release ZIP from the `StopNBlock/` folder only; confirm `LOG_LEVEL` is `Warn`.
- [ ] 10. Upload, submit for review, then put the store URL in the README.

## 2.1.3 Permissions text

- `storage`: Secure Chrome Local Storage store for stored list and optional API key.
- `activeTab`: reads the YouTube tab you are on when you press Stop and block.
- `youtube.com`, `adsettings`, `myadcenter.google.com`: retrieving advertisement info.
- `scripting`: for running the ad retrieval process.
- `generativelanguage.googleapis.com`: for AI summary.


## comments

### comment
- datetime: 

#### text

