# What must keep working

## What people do

- See the welcome, Sunday time, map link, Directions, Watch Online and Food Pantry and Help on the first phone screen [`node site/check.mjs` and Chromium at 390 by 660]
- Reach all six pages and follow old bookmarks to the right sections, with retired posts going to Events [`node site/check.mjs`]
- Give through Realm and watch Sunday worship on YouTube [`node site/check.mjs`]
- Find pantry dates on Get Help, see upcoming Events and tap to call if the calendar fails or before traveling [`node site/check.mjs` and check both lists at 390px]
- Request weekly email on Home or Get Involved and reach the parish by phone or email [`node site/check.mjs`]
- Find the map, address and directions under Visit and Worship, and all nine leaders under About [`node site/check.mjs`]
- Invited staff sign in at reporting.coromaha.org with a work email code, switch week and month, find Get Help, pages, sources and devices, and sign out. Empty reports say when there are no visits. Everyone else stays out [`python -m unittest discover -s reporting`, then Tab and Enter at 390px]
- Visiting coromaha.org still counts without signing in [`node site/check.mjs`, then open Get Help on the public site and check the staff report after a few minutes]
- Open Menu by keyboard or with scripts off and read every page without horizontal scrolling [Chromium with Tab and Enter, then a 320px screen at 200% zoom]

## Never cut without asking

- The church's email records on coromaha.org (MX, SPF, DMARC, Google verification).
- The WordPress plan, until the new site is live on coromaha.org.
- The old page addresses: links people saved must keep working.

What was chosen on purpose is in [docs/decisions.md](docs/decisions.md).
