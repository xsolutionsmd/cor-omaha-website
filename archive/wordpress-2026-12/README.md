# Old church website

Static emergency copy of the Church of the Resurrection Episcopal Church website as it appeared on WordPress.com. Captured December 16, 2026. It includes all 22 pages, counting the home page, and the three published posts at their old paths.

## How it was captured

The home page and Newsletter Signup came directly from WordPress.com. Requests ran on the Oracle server with the church domain pinned to WordPress's old address.
WordPress rate-limited the other HTML requests. Seven pages use content from public Internet Archive snapshots from September 7, 2025 whose text matches the December export. The remaining 16 pages and posts use their exported WordPress content in the original theme.
The archive serves its styles, fonts, menu scripts and images locally. Where the image service no longer served a requested size, the archive uses a resized copy of the original exported image.

## What works differently

- Site search, comments and the Constant Contact form on Contact and Newsletter Signup need WordPress to handle submissions. The visible controls are still there.
- Google Calendar remains live. Contact uses a Google Maps embed for the original location in place of the old Jetpack map, and keeps the original directions link.
- The exported posts preserve their text. The three featured photos are missing, and their header layouts are reconstructed. Some recovered pages may render differently from the originals.
- The old portrait link to the rector's bio pointed to an unavailable WordPress staging path. The portrait stays in the archive. The WordPress.com footer credit remains a clickable link. The theme CSS comments still link to the original theme.

## Put it online in an emergency

Serve this `site/` folder as the root of any static web server. For a local check, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory site` from this folder and open `http://127.0.0.1:8080/`.

On Oracle, a separate nginx container can serve the archived folder mounted read-only at `/usr/share/nginx/html`. Make it reachable from the shared Caddy gateway, then point the existing `coromaha.org` route at that container. Follow the gateway rules in [AGENTS.md](../../AGENTS.md), including backing up the shared Caddyfile, validating the staged change and preserving the preview route and the `www` redirect. The archive is outside the regular site's Docker build.
