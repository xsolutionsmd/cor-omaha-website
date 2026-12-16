FROM --platform=$BUILDPLATFORM node:24-alpine AS test
WORKDIR /workspace
COPY site/ ./
COPY runtime/nginx.conf /runtime/nginx.conf
RUN node check.mjs
ARG APP_REVISION=unknown
ARG REVISION=${APP_REVISION}
RUN node -e "require('node:fs').writeFileSync('dist/version.json', JSON.stringify({revision: process.env.REVISION}) + '\\n')"

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
ARG APP_REVISION=unknown
ARG REVISION=${APP_REVISION}
ARG APP_SOURCE_URL=unknown
LABEL org.opencontainers.image.revision="${REVISION}" \
      org.opencontainers.image.source="${APP_SOURCE_URL}"
COPY runtime/nginx.conf /etc/nginx/nginx.conf
COPY --from=test --chown=101:101 /workspace/dist/ /srv/site/
USER 101:101
RUN nginx -t
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health >/dev/null || exit 1
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
