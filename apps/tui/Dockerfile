# syntax=docker/dockerfile:1

# western-relay, for amd64 and arm64. Build it from the root:
#   docker build -f apps/tui/Dockerfile -t western-relay .

# Compiles for the other processor too, which is much faster than emulating it.
FROM --platform=$BUILDPLATFORM oven/bun:1.4.3 AS build
ARG TARGETARCH
WORKDIR /repo
COPY . .
# Without scripts: the root's `postinstall` prepares the other apps, which aren't installed here.
RUN bun install --frozen-lockfile --ignore-scripts --os=linux --cpu='*' \
  --filter western --filter tui
RUN case "$TARGETARCH" in amd64) arch=x64 ;; *) arch="$TARGETARCH" ;; esac \
  && cd apps/tui \
  && bun run build "linux-$arch" /western-relay

FROM cloudflare/cloudflared:2026.12.2 AS cloudflared

# No shell and no package manager, and not as root.
FROM gcr.io/distroless/cc-debian12:nonroot
LABEL org.opencontainers.image.source="https://github.com/thegamefatherco/twestern" \
  org.opencontainers.image.description="A relay for the fort teams of Western" \
  org.opencontainers.image.licenses="MIT"
COPY --from=cloudflared /usr/local/bin/cloudflared /usr/local/bin/cloudflared
COPY --from=build /western-relay /usr/local/bin/western-relay
# Inside a container, only the port that Docker publishes can be reached.
ENV RELAY_HOST=0.0.0.0 RELAY_PORT=3000 TERM=xterm-256color
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD ["western-relay", "health"]
ENTRYPOINT ["western-relay"]
