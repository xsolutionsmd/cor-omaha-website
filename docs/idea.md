# COR Omaha website: the idea

**The core.** The church stops paying $300 a year for its website and keeps coromaha.org.

**What it is.** A rebuild of the Church of the Resurrection Episcopal Church's website (Omaha, Nebraska), moved off WordPress.com onto Derek's Oracle server. A new and improved version of the WordPress site: the church's own words grouped into six pages, brought out in a design that looks and feels fancy and expensive.

**Who it is for.** People looking for the church: visitors checking service times and where it is, members looking for events, giving, the newsletter and the Sunday stream. Derek builds and runs it for the church.

**Done looks like.** coromaha.org shows the new site with all six pages, old links still work, the church's email keeps arriving, and the WordPress Business plan is cancelled before it renews on October 16, 2027.

**What it is not.** Not WordPress, and nobody at the church logs in to edit pages (proposed, Derek has not confirmed). The site stores nothing itself: contact and newsletter requests go to the parish by email, events come from Google Calendar, giving is Realm, video is YouTube. The one thing saved is anonymous visit counts, in the staff's reporting tool at reporting.coromaha.org.

**Where it runs.** Derek's Oracle server `xsolutions-web` (129.213.141.197), in its own container behind the shared Caddy gateway, released from the public GitHub repo `xsolutionsmd/cor-omaha-website`. Preview and release checks stay at new.coromaha.org.
