#!/bin/sh
set -eu
rev="${GIT_SHA:-${APP_REVISION:-unknown}}"
printf '{"revision":"%s"}\n' "$rev" > /tmp/version.json
if [ "${APP_ENV:-production}" = "production" ]; then
  printf 'map $host $robots {\n    default "";\n    new.coromaha.org "noindex, nofollow";\n}\n' > /tmp/robots.conf
else
  printf 'map $host $robots {\n    default "noindex, nofollow";\n}\n' > /tmp/robots.conf
fi
exec nginx -g 'daemon off;'
