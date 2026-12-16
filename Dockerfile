FROM --platform=$BUILDPLATFORM node:24-alpine@sha256:427a23a8622a9e535f4b665861ed9a07ee18b11955de2ba73e461681beaafb44 AS test
WORKDIR /workspace
COPY site/ ./
COPY runtime/nginx.conf /runtime/nginx.conf
RUN node check.mjs
ARG APP_REVISION=unknown
ARG REVISION=${APP_REVISION}
RUN node -e "require('node:fs').writeFileSync('dist/version.json', JSON.stringify({revision: process.env.REVISION}) + '\\n')"

FROM nginxinc/nginx-unprivileged:1.27-alpine@sha256:65e3e85dbaed8ba248841d9d58a899b6197106c23cb0ff1a132b7bfe0547e4c0 AS runtime
ARG APP_REVISION=unknown
ARG REVISION=${APP_REVISION}
ARG APP_SOURCE_URL=unknown
LABEL org.opencontainers.image.revision="${REVISION}" \
      org.opencontainers.image.source="${APP_SOURCE_URL}"
COPY runtime/nginx.conf /etc/nginx/nginx.conf
COPY --chmod=0755 runtime/entrypoint.sh /usr/local/bin/entrypoint.sh
COPY --from=test --chown=101:101 /workspace/dist/ /srv/site/
USER 101:101
RUN printf 'map $host $robots { default ""; }\n' > /tmp/robots.conf && nginx -t && rm -f /tmp/robots.conf
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health >/dev/null || exit 1
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
