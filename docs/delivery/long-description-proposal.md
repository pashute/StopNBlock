# Long description proposal (for review, not final)

Written for: the reviewer deciding on the store listing.

StopNBlock lets you stop a YouTube ad and send it to Google to be blocked, with one press (Ctrl+Shift+Q, or the Stop and block button in the popup).

How it works
- Press Stop and block while an ad plays. StopNBlock pauses the video and reads the advertiser's name, location, website and headline from the ad overlay and from Google's Ad Center.
- It then opens "Why this ad" in Ad Center and uses Google's own block option. Google decides what happens to the ad after that.
- The video resumes when the flow is done.

What is stored
- Each blocked ad is saved as one record, with: date and time, advertiser, location, website, headline, a short AI summary (optional), a comment (optional), and a count of how many times the ad was blocked.
- Records are kept in Chrome storage on your computer. Nothing is sent to a StopNBlock server.
- The list and your Gemini key (if you add one) stay in Chrome storage.

Repeat ads
- If the same ad is blocked again, it is not added a second time. Its count goes up by one, so you can see which ads keep coming back.

The list
- Open the list from the popup. It opens in its own tab.
- Columns: Date and Time, Advertiser, Location, Site, Advertisement, Summary, Comment.
- Click a column heading to sort by it. Click again to reverse the order. The first view is sorted by date, newest at the bottom.
- Add a comment to any record.
- Select records and delete them. A lock stops deletion by accident. Deletion is off while the lock is on.
- Export the list to an Excel workbook (.xlsx) and choose the folder for the export.

AI summary (optional)
- Off by default. Turn it on in the popup and add your own Gemini API key.
- When it is on, the ad text (advertiser, location, website, headline) is sent to Google's Gemini API to write the summary. The result is saved with the record.
- Nothing is sent to Gemini when the AI summary is off.

Example records (fictional names, for illustration only)
- 2026.12.02 09:14 | Blue Harbor Insurance Ltd. | aaa.com | "Save 5000 USD on your home policy" | blocked 3 times | comment: "keeps coming back"
- 2026.12.02 10:02 | Spoonworks Inc. | bbb.com | "The 5000 USD spoon that makes soup salty or sweet at the press of a button" | blocked 1 time
- 2026.12.02 11:40 | Miracle Faith Foundation | zzz.com | "Religious healing package, pay today" | blocked 2 times

What it does not do
- It does not block ads by itself, and it does not change anything on YouTube except the one ad you choose to stop.
- It does not read or store your YouTube account, watch history or search history.

Privacy
- See the privacy policy in the README. It lists exactly what is sent to Gemini, and what stays on your computer.
