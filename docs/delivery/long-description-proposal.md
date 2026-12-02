# Long description proposal (for review, not final)

Written for: the reviewer deciding on the store listing.

StopNBlock lets you stop a YouTube ad and ask Google to block it, in one press (Ctrl+Shift+Q).

What it does
- Press Stop and block while an ad plays. StopNBlock reads the advertiser and website from the ad overlay and from Google Ad Center, then sends the block request in Ad Center.
- Each blocked ad is saved in a list in your browser, with the advertiser, location, website, headline, a short AI summary (optional), the time, and a count of how many times the same ad was blocked.
- Repeat ads are not added twice. If the same ad comes back, its count goes up.
- The list opens in its own tab. Columns can be sorted (for example by date or by advertiser). You can add a comment to each record and delete selected records.
- You can export the list to a spreadsheet file.

Example (fictional names, for illustration only)
- 2026.12.02 09:14 | Blue Harbor Insurance Ltd. | aaa.com | "Save 5000 USD on your home policy" | blocked 3 times | comment: "keeps coming back"
- 2026.12.02 10:02 | Spoonworks Inc. | bbb.com | "The 5000 USD spoon that makes soup salty or sweet at the press of a button" | blocked 1 time
- 2026.12.02 11:40 | Miracle Faith Foundation | zzz.com | "Religious healing package, pay today" | blocked 2 times

Privacy
- Nothing is sent to a StopNBlock server. The list and your AI key are kept in Chrome storage on your computer.
- If you turn on AI summary and add a Gemini key, the ad text (advertiser, location, website, headline) is sent to Google's Gemini API to make the summary. See the privacy policy in the README.
