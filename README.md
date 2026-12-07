# BiniyogJatra (বিনিয়োগ যাত্রা)

Free Bangladesh investment comparison site. `index.html` is the whole page. `rates.json` holds every rate.
A GitHub job reads the official pages once a day and updates `rates.json`; Vercel republishes automatically.

## Set up (about 15 minutes, all free)
1. **GitHub**: create a new repository (public is fine), then upload everything in this folder, including the hidden `.github` folder (drag the whole folder in on the website).
2. **Vercel**: sign in with GitHub, choose *Add New > Project*, pick the repository, leave all settings as they are, press *Deploy*. Every later commit redeploys by itself.
3. **Emails**: on GitHub open your profile picture > *Settings* > *Notifications* > *Actions* and tick *Send notifications for failed workflows only*.
4. **First run**: repository > *Actions* > *Update rates daily* > *Run workflow*. Read the log. Lines starting `FAIL` mean that rule could not read its page (see SOURCES.md).

## What the daily job does
- Reads each rule in `sources.json`. A good reading updates the rate and the "Checked" date.
- A change bigger than 1.5 points (or a rate outside 3 to 15%) is **held**: the old figure stays live with a "needs check" note. It goes live when the page returns to a normal value, or when the same new value has been seen for 7 days in a row.
- A page that cannot be read keeps the last figure, marked "needs check".
- GitHub emails you only when a **new** problem appears, not every day.
- The daily commit also stops GitHub pausing the schedule after 60 quiet days.

## Fixing a source
Open `sources.json` on GitHub, edit the `anchor` (text just before the number) or `pattern`, commit. No coding needed. Change thresholds in `settings`.

## Badges
Gold tick = figure from the provider's or government's own page. Green tick = third-party page, unverified. Set `"official": true/false` per provider in `rates.json`.

## Still needs doing by you
Provider logos (put image links in each provider's `logo`), a trademark check on the name, and a lawyer's look at the disclaimer.
