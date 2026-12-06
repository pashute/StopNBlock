<img src="imgs/icon_stopnblock.png" align="left" width="64" alt="StopNBlock icon">

# StopNBlock - Stop and block ads upon request

While watching a YouTube ad that seems inappropriate, offensive, disturbing or with dubious value, just click StopNBlock or press `Ctrl+Shift+Q`.

It stops the video, opens the Google My Ad Center and runs through the block-request procedure.

- It does nothing automatically, only on your initiative during a running ad.
- It serves as a one-click accessibility shortcut for Google's My Ad Center on YouTube, helping users quickly access and submit feedback on ads that seem offensive or disturbing.
- It is totally open source. See the [StopNBlock repo on github](https://github.com/pashute/StopNBlock).
- It is distributed with UnLicense - to the public domain, with no warranty but also no restrictions to use copy or modify. See the [UnLicense](../../docs/dev/UnLicense.md) document.
- For any questions contact [the developer (@pashute)](mailto:pashute@gmail.com)

## Screenshots

![StopNBlock UI](imgs/screenshots/screenshot640.png)

![Blocked ads list](imgs/screenshots/list-screenshot-example-1280x800.png)

## Download and install

There is no Chrome Web Store release yet on the Chrome and App stores.

For testing [Download the repository as a ZIP](https://github.com/pashute/StopNBlock/archive/refs/heads/main.zip) and extract it. In Chrome, open `chrome://extensions`, enable **Developer mode**, select **Load unpacked**, and choose the extracted `StopNBlock-main` folder. Pin StopNBlock to the toolbar if desired.

Note: Chrome shortcuts can be changed at `chrome://extensions/shortcuts`.

### Access Permissions

The need for access permission to `youtube`, is solely for interacting with ad center according to the user's request, while following Google's restrictions. No information is recovered stored or changed by this add-on app. No advertisements are bypassed or any other action taken other than requesting the Google Ad Center interface upon the user's request.

## Third-party software

- [ExcelJS](https://github.com/exceljs/exceljs) 4.4.0, MIT License, Copyright (c) 2014-2019 Guyon Roche. It is bundled, unchanged, as `lib/exceljs.min.js` to write the Excel export. The license text is in `lib/exceljs.LICENSE.txt`.

## Developer notes:

- See [Developer Notes](https://github.com/pashute/StopNBlock/blob/main/docs/dev/Development.md) to understand how the program works, and its features.
