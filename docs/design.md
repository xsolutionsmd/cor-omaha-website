# The design

Decided by a design council on December 16, 2026 (five advisors, three reviewers, a chairman), at Derek's request: "a new and improved reimagination", "fancy and expensive", and "very simple easy and intuitive" for an older congregation. Change this file when the design changes; do not let the site drift from it.

## Navigation

Visit and Worship, Get Help, Get Involved, Events, About, plus a red Give button (Realm). No drop-downs. On a phone, a labelled "Menu" button opens one list of those links plus "Call the church".

## Page map

Four addresses stay, two are new, and the rest redirect (permanent, in `runtime/nginx.conf`, landing on the named section).

| Room | Address | Old pages folded in |
|---|---|---|
| Home | `/` | stays |
| Visit and Worship | `/worship/` | Worship Services (keep the "Christ himself" copy, drop the duplicate), Choir, Education, Contact |
| Get Help | `/get-help/` (new) | Outreach, Food Security, North Omaha, plus the AARP paragraph |
| Get Involved | `/get-involved/` | What We Do, Ministries, Volunteer, Newsletter Signup |
| Events | `/events/` (new) | Calendar of Events, Annual Events, Ecumenical Worship, CoR News |
| About | `/about-us/` | Our Story, Leadership, The Benedictine Way |

The three old post addresses redirect to Events and their content is dropped.

## Home, top to bottom

1. **Front desk** (the whole phone first screen at 390 by 660): "We are a culturally diverse family united in God's Love!", "Sunday worship 10:30 a.m.", the address as a map link, and three buttons: Directions, Watch Online, Food Pantry and Help.
2. The red-door photo (the sharpest exterior) beside the affirming welcome and the unaltered Pride shield. On desktop this sits to the right of the front desk.
3. Get Help card: pantry, bus tickets, tax help and a Call button, with no times.
4. The 1986 union, two sentences in the church's words, linking to About.
5. Three matted photos into Events, Worship and music, and Get Involved.
6. Weekly email and Give.
7. Footer: address, tap-to-call phone, email.

## Get Help, in order

1. Call and Directions buttons, with the church's "call ahead" line.
2. Food pantry: "Dates and times come from the church's calendar. Look for Walk-in Pantry and Drive-Up Food Pantry. Call to confirm before you travel." Then the calendar list.
3. Little Free Pantry, in front of the church.
4. Bus tickets.
5. Free AARP tax help, always shown, because its own text says February to April.
6. The full Food Security and North Omaha text, unsplit.
7. A link to Get Involved for people who want to help.

## What updates itself

- **In:** the church's Google Calendar in agenda (list) mode, on Events and Get Help only: `calendar.google.com/calendar/embed?src=cor.omaha%40gmail.com&ctz=America%2FChicago&mode=AGENDA&showTitle=0&showPrint=0&showTabs=0&showCalendars=0&showTz=0`, lazy-loaded. Printed behind the frame and repeated below it: "Calendar not showing? Call (402) 455-7015", plus "Open the calendar".
- **In:** the church's YouTube streams link, and a lazy map on Visit and Worship with the address and a Directions link beside it.
- **Out:** the month grid, any YouTube embed, "Live now" banners, countdowns, date-rule cards, a scheduled feed build, weekly news, a text-size toggle.

## Facts that can go stale

- Type only Sunday 10:30 a.m., the address and the phone number. Every other time comes from the calendar.
- The church's pantry sentence stays as written, in its paragraph below the calendar. No typed pantry hours anywhere else.
- Retire the sign photo that reads "This Saturday 10:00 AM - 12:00 PM".
- Fix "potlock" and "welcome Chris". Keep the youth leader's name but drop the link to the mistyped "hayoo.com" address. End the Easter Vigil paragraph at its last full sentence. Remove the dead staging link on the rector's portrait.

## Look

- Warm ivory pages, paper cards, sand utility bars, charcoal text, navy bands and blue underlined links. Gold rules and card edges.
- Wine primary buttons (inverted on navy), navy outlines for secondary actions. No button underlines.
- Self-hosted Cormorant for large headings, Source Sans 3 for subheadings and 20px body.
- **Photos:** real ones only, framed with a mat, never wider than their true pixel width. All nine portraits share one size, 190px at most.
- **"Expensive" means** space, alignment, one accent colour and nothing moving.
- **Forbidden:** text over photos, carousels, animation, stock photos, upscaling, gold or pale text on light backgrounds, unlabelled icons, pop-ups.

## Rules every page meets

Nothing under 18px. Contrast 4.5:1 or better. Tap targets 48px tall. Text links underlined. No hover-only anything. Phone numbers tap to call and addresses tap to map. No sideways scroll at 200% zoom on a 320px screen. Visible focus ring. Same header and footer everywhere. Works with scripts off.

## Added and dropped

- **Added:** the Get Help page, a row of in-page links atop long pages, search-engine markup for the service time, address and phone, and a pre-written "add me to the weekly email" link with the address also in plain text.
- **Dropped:** search, the Constant Contact form, link-only pages, the three 2020 news posts.

## When to change course

- The calendar goes a month without events, or list mode proves unusable on a phone: switch to times the church confirms in writing.
- The church confirms it streams every week: add a latest-service embed.
- Members cannot find Contact: add it as a sixth menu item.
- A Constant Contact sign-up link arrives: restore the real form.

## The risk to guard

Someone travels to a closed pantry because the calendar is wrong, blank or misread. So: a tap-to-call "confirm before you travel" line beside every pantry mention, no typed pantry hours, help content that stands without the calendar, and a check that fails the build if Get Help loses its phone link.
