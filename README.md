<img src="pkg/StopNBlock/icons/icon_stopnblock.png" align="left" width="64" alt="StopNBlock icon">

# StopNBlock

<img src="./pkg/delivery/imgs/screenshots/screenshot640.png" align="right" width="350" alt="StopNBlock UI" />
StopNBlock stops a YouTube ad you find inappropriate, offensive,  disturbing, or of dubious value, and sends it to Google's My Ad Center for blocking, with one click or by typing `Ctrl+Shift+Q`.

<table width="100%">
  <tr>
    <td align="right">
      <a href="./download/StopNBlock.zip">
        <img src="https://img.shields.io/badge/Download_StopNBlock_here!-0066cc?style=flat" alt="Download StopNBlock here" />
      </a>
    </td>
  </tr>
</table>

## Download and install

1. Download [StopNBlock.zip](./download/StopNBlock.zip) and extract it.
2. In Chrome, open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the extracted folder (the one that contains `manifest.json`).
4. Pin StopNBlock to the toolbar if you like. Shortcuts can be changed at `chrome://extensions/shortcuts`.

## Privacy policy

- No browsing information is taken. No personal data is collected, sold or shared.
- Everything is stored locally.
- The app stores no information online.
- The user may opt to receive an AI generated ad summary with possible negative aspects of the ad. See further down here about Google privacy policy.
  
- The app is [open source on GitHub](https://github.com/pashute/StopNBlock), donated to the public domain ([Unlicense](docs/dev/UnLicense.md)).
- It is totally free and unlimited to use, copy, modify, or distribute.

### Using the AI and Google Privacy

- Choosing to use the AI is optional.
  - It gives you an automated advertiser and ad summary with an editable list of possible reasons for blocking the ads.
  - This is a non-objective assessment taken after the fact that you chose to block it, and is based on a guess.
  - This information is editable. you can change it as you wish.

- For using it, you supply you own Gemini key from [Google AI Studio](https://aistudio.google.com/api-keys).

- The prompt text sent to Gemini contains only the blocked advertisement info.

- Google reviewers and improvement processes see only anonymous data stripped of the Gemini API key and of any personal identification info.

- See [Gemini privacy statement](https://ai.google.dev/gemini-api/docs/logs-policy).

### ExcelJS for exporting to a spreadsheet
  
- ExcelJS package is open source with an MIT license. It too is free to use, copy, modify, or distribute, with proper notification.

### Screenshots

 ![StopNBlock UI](./pkg/delivery/imgs/screenshots/screenshot640.png)

![Blocked ads list](./pkg/delivery/imgs/screenshots/list-screenshot-example-1280x800.png)

### Further notes

For developers, see [Developer notes](docs/dev/Development.md).

Development follows the GitFlow methodology: feature branches are made from `develop`, and `develop` is merged into `main` for releases.

See the [UnLicense](docs/dev/UnLicense.md) document for this app's unrestricted license donated to the common domain.
