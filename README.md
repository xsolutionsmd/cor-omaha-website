# Church of the Resurrection, Omaha

Edit the HTML in `site/pages/` at the same path as the page on coromaha.org.
The home page is `site/pages/index.html`. Shared navigation and layout live in `site/menu.json` and `site/layout.html`.
Home and Get Involved both use `site/newsletter.html`. Signup requests go to the parish by email.
Run `node site/build.mjs` with Node 24 to generate `site/dist/`. No package install is needed.
Run `node site/check.mjs` to rebuild and check all six pages, the 404, old addresses, links, images and service destinations locally. The check reads the permanent redirects from `runtime/nginx.conf`.
The Docker image runs these checks and serves the site with unprivileged nginx on port 8080.
