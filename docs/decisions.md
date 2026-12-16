# Decisions

Dated. "Decided" means Derek agreed; "proposed" means an agent suggested it and he has not said yes. Latest wins: when a decision changes, replace the entry.

## Hosting

- **Build it on Derek's existing Oracle server.** "ohhh okay then do that." It has room (2 CPUs, 12 GB, about 8 GB free), costs nothing extra, and the site can move to the church's own account later. (Decided, December 16, 2026)
- **Same build process as the other sites on that server.** "use the same container build process we use to build websites on that server to keep data seperate from application via volumes, using caddy as reverse proxy, etc." Anything that ever saves data goes in a volume outside the container. (Decided, December 16, 2026)
- **The site uses the church's own address.** "the website needs to use its own url." coromaha.org, never an xsolutions address, except for the preview. (Decided, December 16, 2026)
- **The repo is public, in the xsolutionsmd GitHub org,** like every other site on that server, so GitHub builds it for free. Because it is public, anything private (accounts, cards, people's personal details) goes in `docs/private.md`, which Git ignores. (Proposed, December 16, 2026)
- **Gitea is the main copy of the code and GitHub is its mirror, as on every site on that server.** "force everything to use roosts ways. so github should be the mirror". The mirror was switched on December 16, 2026 at his word ("switch GitHub mirror on"). (Decided, December 16, 2026)
- **This site moves to Roost's standard with the rest of the server:** production, sandbox and dev, and "2 persistant branches main and dev", with no per-person branches or preview copies. Roost is not installed there yet, so releases still go through GitHub's build and the server's updater. (Decided, December 16, 2026)
- **The church's own Oracle account is paused.** The sign-up stopped at the card check. Details are in `docs/private.md` (not in Git). (December 16, 2026)

- **Releases follow the server's standard path.** A checked pull request merged into `main` publishes an image and a release note on GitHub; the server's own updater (`cor-omaha-update`) pulls it and checks it at https://new.coromaha.org/version.json. The updater and its image clean-up were installed December 16, 2026, with the timer enabled for the first release. (Decided by "use the same container build process", December 16, 2026)

## Domain and the WordPress plan

- **The preview lives at new.coromaha.org.** Derek added that A record (129.213.141.197) on December 16, 2026. Releases are checked against it, so it stays after the switch.
- **coromaha.org already points at the server.** Derek saved the A record (name blank, 129.213.141.197) on December 16, 2026, before the new site existed. The domain stays registered at WordPress.com ($12 a year, renews June 28, 2027); `www` follows the root.
- **coromaha.org has served the new site since December 16, 2026.** After the preview passed, the shared Caddy switched from the WordPress bridge to `cor-omaha:8080`. The `www` redirect, DNS, email and WordPress plan stayed unchanged.
- **Manage the church's DNS from Derek's Cloudflare account.** "add the churches domain to my cloudflare to manage from there then." He wanted any number of subdomains without adding a record each time, which WordPress's DNS does not allow. Keep every record "DNS only" so traffic goes straight to the server's Caddy. (Decided, December 16, 2026)
- **Never touch the mail records.** Five Google MX records, the SPF record, DMARC and the Google site verification record stay exactly as they are.
- **Do not cancel the WordPress Business plan until the new site is live on coromaha.org.** It is paid through October 16, 2027 ($300), so that date is the deadline, not a reason to rush.
- **Keep a frozen static copy of the old WordPress site in [archive/wordpress-2026-12/](../archive/wordpress-2026-12/) and serve it at https://old.coromaha.org/.** "create a version that is exactly what their old website was on wordpress incase we need to revert back to that with out subcribing again" and "Deploy it under the old.coromaha.org url". Captured December 16, 2026 outside the regular site's container build, served read-only and marked noindex from `/opt/cor-omaha-old` on Oracle so it can be viewed or swapped onto `coromaha.org` without renewing WordPress. (Decided, December 16, 2026)

## The site

- **Fewer underlines, and the agent-written labels reworded in the church's voice.** "Do you think so many things should be underlined or anything should be reworded better or made more concise and clear and easy to understand and natural to understand using the voice of the person that made the website to begin with?" He said yes to: underlines only on links inside text and on contact details; shorter labels using the church's own phrase "call ahead"; the call-ahead line said once at the top of Get Help and once by the calendar; the Little Free Pantry paragraph shown once. The church's own paragraphs were left as written. (Decided, December 16, 2026)
- **Full-screen mobile menu instead of a floating dropdown.** "Can you make this ux more natural and better full send to prod". On phones, tapping Menu opens a full-screen navigation screen (`✕ Close` at top, grouped links, Give and Call buttons, Sunday time and map link below) with background scroll locked and pure `<details>` CSS so it still works with scripts off. (Decided, December 16, 2026)
- **A new and improved version, not a copy.** "i want it to be new and improved version of what already exists bringing out all the best elements of it making it look and feel fancy and expensive." The church's own words stay as written; the design, structure and photography get the upgrade. (Decided, December 16, 2026)
- **Very simple for older people.** "considering that theyre old and web something very simple easy and intuitive while keeping nice feature and adding any of your own if you see beneficial." (Decided, December 16, 2026)
- **The design is the council's verdict in [design.md](design.md):** five plain menu items and a Give button, no drop-downs, the Sunday time, address and a Food Pantry button on the first phone screen, a new Get Help page, pantry and event times only from the church's own calendar, and "expensive" through type and space. Derek asked to build it "from a different branch" and "use full send to prod". Keep `site-v1` for comparison. The six pages keep old links working and use email for contact and newsletter requests until the church supplies a signup link. (Decided, December 16, 2026)
- **The look was refined on top of that design.** "Improve the styling of the council version to look sleek nice and clean and intuitive especially for old people and professional and expensive." Wine is kept for the main action, text links are navy and underlined, small headings use the sturdy sans, and there are two kinds of button; the rules are in [design.md](design.md). Released December 16, 2026 at his word ("Full send to prod"). (Decided, December 16, 2026)
- **The stylesheet's address changes with its content** (`/style.css?v=...`), because browsers keep it for a day while pages refresh every two minutes; without it a returning visitor gets new pages with the old look. (December 16, 2026)
- **Staff see visitor counts at reporting.coromaha.org.** "a reporting/stats tool that the staff could log into with their work emails? make the url like reporting.coromaha.org". "the reporting software ui ux is horrific. improve it alot like alotttt. use gpt6.3 to do so". "it needs a do over not polish it needs to be reimagined". "full send to prod". (Decided, December 16, 2026)
- **Give staff a church report with a code by email.** Show this week and month in Omaha, visits to Get Help, pages, sources and devices. Keep GoatCounter behind the scenes counting only on the public site, without visitor cookies. Read its existing database without changing it. (Proposed, December 16, 2026)
- **Nobody at the church edits it; changes come through Derek.** (Proposed, December 16, 2026. The WordPress pages were last edited in May 2024.)

## How agents work here

- **GPT 6.3 builds the site.** "use gpt 6.3 to build the site." (Decided, December 16, 2026)
- **Browser work only in the `derek` browser.** "i told you to stop using that only to use the one that looks human." (Decided, December 16, 2026)
