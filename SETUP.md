# RADAR SETUP

About 10 minutes, once. After this, Radar works on your phone and Mac with the same list.

You can also open `index.html` straight away and use Radar on one device without any of this. Your data saves in that browser until you connect a Sheet.

## 1. Make the Google Sheet

1. Go to sheets.google.com and create a blank sheet named **RADAR**.
2. Open **Extensions → Apps Script**.
3. Delete what's in the editor, then paste in everything from `Code.gs`.
4. On the line `const KEY = '...'`, replace the text in quotes with a private phrase only you know, for example `pink-tuesday-7841`. Write it down.
5. Click **Save** (the disk icon).

## 2. Turn the script into a web app

1. Click **Deploy → New deployment**.
2. Click the gear next to "Select type" and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
   The key from step 1 is what keeps your data private: without it, the script refuses every request.
4. Click **Deploy**, then **Authorize access**, and approve with your Google account. If Google warns the app isn't verified, click **Advanced → Go to (project name)**. It's your own script.
5. Copy the **Web app URL** (it ends in `/exec`).

If you edit `Code.gs` later, use **Deploy → Manage deployments → Edit → Version: New version** so the same URL keeps working.

## 3. Put Radar on GitHub Pages

1. Create a new repository on GitHub, for example `radar`. It can be private if your plan allows Pages on private repos; otherwise public is fine, since your data lives in the Sheet, not in the repo.
2. Add every file from the Radar folder except `Code.gs`, `SETUP.md` and `test_core.js` (keeping them does no harm).
3. In the repo: **Settings → Pages → Source: Deploy from a branch → main / root → Save**.
4. After a minute, your Radar address appears there, like `https://yourname.github.io/radar/`.

## 4. Connect and install

1. Open your Radar address.
2. Open **Settings**: the gear in the sidebar on a Mac, or the **⋯** button on a phone.
3. Paste the **Web app URL** into **Script URL** and your private phrase into **Key**. Tap **Sync now**, then **Done**.
   The first sync copies the list from this device into the Sheet. Open the Sheet to see the **Items**, **Weeks**, **Quarters** and **Settings** tabs.
4. **iPhone:** open the address in Safari, tap **Share → Add to Home Screen**, open Radar from the home screen, and enter the same URL and key in Settings.
5. **Mac:** in Chrome, use **⋮ → Cast, save and share → Install page as app**. In Safari, use **File → Add to Dock**.

## Everyday use

- **Add:** + (phone) or **N** (Mac). Type When loosely, or tap the calendar. Tap **?** for the formats.
- **Week Map:** Quarter tab. Tap a week to set Mode, Where and a note. "Weeks → Through W9" applies Mode and Where to a span.
- **Copy:** **Copy** on the Quarter or Year tab gives you a Markdown table to paste into Obsidian. Copy again at the Sunday Review to refresh the highlights.
- **Find dates:** ⋯ → Find dates (phone) or **Find dates** (Mac). Copy the prompt into Claude, paste the reply back, and approve each match.
- **Backup:** Settings → Export backup saves a file you can keep in your vault.

## If something goes wrong

- **"Wrong key":** the key in Settings doesn't match `KEY` in `Code.gs`.
- **"Could not reach your Sheet":** check the URL ends in `/exec`, and that access is set to **Anyone**.
- **Changes don't appear on the other device:** open Radar there or tap Sync now. It syncs when opened, after changes, and every 5 minutes while open.
- **Editing the Sheet by hand works,** as long as the column headers stay as they are. Set `updated` to a bigger number than before, for example by adding 1, so devices accept your edit.
