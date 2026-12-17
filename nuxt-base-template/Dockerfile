# Production image for the Nuxt app. Works in both monorepo and standalone mode.
#
# Monorepo (build context = monorepo root):
#   docker build -f projects/app/Dockerfile --build-arg API_DIR=projects/api \
#     --build-arg APP_DIR=projects/app --build-arg APP_VERSION_COMMIT=$CI_COMMIT_SHA .
# Standalone (build context = the app repo root, APP_DIR defaults to .):
#   docker build --build-arg APP_VERSION_COMMIT=$CI_COMMIT_SHA .

ARG APP_DIR=.

# All three stages run on the same Node image, pinned by digest. The version tag in front of the digest
# only makes it readable (Docker ignores it once a digest is given), so keep both in step on every
# change. 24.24.0 is the December 2026 security release (TLS client hostname checks, HTTP/2, crypto)
# and contains the October and November ones, among them CVE-2026-111497 (Brotli decoder, on CISA's
# list of exploited vulnerabilities). Guides in nuxt-base-starter: migration-guides/4.0.9-node-security-image.md
# (24.18.0 -> 24.22.3) and migration-guides/4.1.0-node-december-security-image.md (24.22.3 -> 24.24.0).
#
# Cross-build: `deps` and `builder` run on the platform of the machine that builds
# (`--platform=$BUILDPLATFORM`), only the runner on the platform the image is for. A multi-platform
# build (`docker buildx build --platform linux/amd64,linux/arm64`) therefore installs and builds once,
# natively, instead of running `pnpm install` and `nuxt build` under emulation once per platform, and
# `--platform linux/amd64` on an arm64 machine (Apple silicon) emulates only the runner. A build for
# the machine's own platform is unchanged. This works because `.output` is JavaScript: the only
# architecture-bound files would be native addons Nitro traces into `.output/server/node_modules`
# (sharp through @nuxt/image, napi-rs or node-gyp packages). The template has none, and the guard in
# the runner stage fails the build when one for another architecture arrives there.
# Needs BuildKit, the default builder since Docker 23 and the one `docker compose build` and
# `docker buildx build` use. The legacy builder (`DOCKER_BUILDKIT=0`) leaves $BUILDPLATFORM empty and
# stops with `failed to parse platform`.

# Stage 1: Install dependencies
FROM --platform=$BUILDPLATFORM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS deps
WORKDIR /app

# Copy every package.json (+ the workspace files) so pnpm resolves deps in both
# monorepo (multiple project manifests) and standalone (a single root manifest)
# mode. Copying everything then installing is the simplest cross-mode approach —
# mirrors projects/api/Dockerfile.
# `patches/` carries the files `patchedDependencies` in `pnpm-workspace.yaml` points
# at. The template ships `reka-ui@2.11.0.patch` (toast announcements for screen
# readers, see `pnpm-workspace.yaml`): without this copy `pnpm install` stops on
# `ENOENT: … patches/<pkg>.patch` inside the Docker build, long after every test
# reported green.
#
# Note the failure mode being guarded: absent is fine, present-but-uncopyable is
# not. A plain `|| true` would swallow a real copy failure and still run the `rm`
# below, producing an image whose dependencies are silently unpatched. The
# directory test keeps "no patches" quiet and lets anything else fail loudly.
#
# Path caveat for monorepos: pnpm resolves `patchedDependencies` relative to the
# workspace root, so only a CONTEXT-ROOT `patches/` is copied here. A project that
# puts patches in `projects/app/patches/` needs this line extended.
COPY . /tmp/src
RUN find /tmp/src -maxdepth 3 -name "package.json" -not -path "*/node_modules/*" \
      -exec sh -c 'dir=$(dirname "$1" | sed "s|^/tmp/src|.|"); mkdir -p "/app/$dir"; cp "$1" "/app/$dir/"' _ {} \; \
    && cp -f /tmp/src/pnpm-lock.yaml /app/ 2>/dev/null || true \
    && cp -f /tmp/src/pnpm-workspace.yaml /app/ 2>/dev/null || true \
    && cp -f /tmp/src/.npmrc /app/ 2>/dev/null || true \
    && { [ ! -d /tmp/src/patches ] || cp -rf /tmp/src/patches /app/; } \
    && rm -rf /tmp/src

# Provision the exact pnpm declared in package.json (single source of truth).
# No corepack: Node >= 25 no longer ships it. The +sha512 suffix is stripped;
# npm enforces registry integrity for the tarball itself.
RUN npm install -g "$(node -p "require('./package.json').packageManager.split('+')[0]")"

# Install dependencies (--ignore-scripts prevents husky/simple-git-hooks errors in Docker)
RUN pnpm install --frozen-lockfile --ignore-scripts

# Stage 2: Build (on the build platform too, see the cross-build note at the top)
FROM --platform=$BUILDPLATFORM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS builder
ARG APP_DIR=.
WORKDIR /app

# Deployment environment, baked into the bundle. The bug.lt reporter widget is a
# BUILD choice (see nuxt.config.ts): unset stays production; a staging pipeline
# passes --build-arg NUXT_PUBLIC_APP_ENV=development to ship it. It must live in
# the builder (not the runner) because these options freeze at `nuxt build` time.
ARG NUXT_PUBLIC_APP_ENV
ENV NUXT_PUBLIC_APP_ENV=$NUXT_PUBLIC_APP_ENV

# Plausible's analytics host, read by `nuxt build` (nuxt.config.ts). Optional: unset, no tracker
# runs, unless the stage sets NUXT_PUBLIC_PLAUSIBLE_API_HOST at runtime, which needs no build arg.
# Without this line a CI variable never reaches the build: Docker passes no host environment.
ARG NUXT_PLAUSIBLE_API_URL
ENV NUXT_PLAUSIBLE_API_URL=$NUXT_PLAUSIBLE_API_URL

COPY --from=deps /app ./
COPY ${APP_DIR}/ ./${APP_DIR}/

# Provision the exact pnpm declared in package.json (single source of truth).
# No corepack: Node >= 25 no longer ships it. The +sha512 suffix is stripped;
# npm enforces registry integrity for the tarball itself.
RUN npm install -g "$(node -p "require('./package.json').packageManager.split('+')[0]")"

# Primary filter for the COPY above is the build CONTEXT ROOT `.dockerignore`
# (lt-monorepo ships one; it excludes `**/node_modules`, `**/.output`, `**/.env*`,
# …) — Docker never reads `projects/app/.dockerignore` for a root-context build.
# Note the `**/` on each of those: docker anchors a slash-free pattern at the
# CONTEXT ROOT, so a bare `node_modules` there would cover the monorepo root and
# nothing under `projects/*`.
# The rm below is a cheap secondary guard for the three build-read artefacts that
# must never influence the bundle even if that root file is missing or edited: a
# stale `.output`/`.nuxt` and a developer's `.env` (which `nuxt build` reads).
# `node_modules` is deliberately NOT purged here — it comes from the deps stage
# and removing it would break the build; only `.dockerignore` can keep a host
# copy out, which is why the root file, not this rm, is the real safeguard.
#
# Build by workspace DIRECTORY, not by package name: the app package is named
# `nuxt-base-template` (`lt fullstack init` does not rename it), so
# `pnpm --filter app` matches nothing — and pnpm exits 0 on a no-match, silently
# skipping the build. `cd` is name-agnostic and fails loudly. This mirrors
# projects/api/Dockerfile, which uses `cd ${API_DIR} && pnpm run build`.
# The globs matter: `.dockerignore` now covers `.nuxt-check` / `.nuxt-test` /
# `.output-test` and the whole `.env*` family, and this rm is the secondary guard
# for when the CONTEXT-ROOT ignore file is missing or edited. Listing only the three
# original names let a developer's `.env.production` — which `nuxt build` reads —
# and a stale `.output-test` survive into the builder.
RUN rm -rf ${APP_DIR}/.output ${APP_DIR}/.output-* ${APP_DIR}/.nuxt ${APP_DIR}/.nuxt-* ${APP_DIR}/.env ${APP_DIR}/.env.* \
    && cd ${APP_DIR} \
    && pnpm run build

# Stage 3: Production runner. No `--platform`: it runs on the platform the image is built for.
FROM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS runner
ARG APP_DIR=.
WORKDIR /app
# Pin the listen address instead of relying on Nitro's implicit defaults — the
# same "don't trust the implicit port" reasoning the smoke test applies with
# NITRO_PORT. Self-documents the EXPOSE below and survives a future Nitro default
# change. HOST=0.0.0.0 is required so the server is reachable from outside the
# container; compose maps host 3001 -> container 3000.
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

# Non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

# Nuxt output is self-contained (Nitro bundles all dependencies)
COPY --from=builder --chown=nodejs:nodejs /app/${APP_DIR}/.output ./.output

# Cross-build guard. The builder ran on the build platform, so a native addon Nitro traced into
# `.output` (`*.node`, or a shared library such as sharp's libvips) is compiled for the build
# machine. On another target the server boots, and the first request that loads the addon fails
# (sharp: the first `/_ipx/**` request). This stage runs on the target, so `uname -m` names its
# architecture: every ELF file of those names must be built for it (e_machine 62 = x86_64,
# 183 = aarch64; other architectures are not checked). A `prebuilds/` directory (node-gyp-build)
# ships one binary per platform and loads the matching one at runtime, so there one ELF for the
# target is enough; one without any ELF (no Linux build at all) is no cross-build matter and passes.
# A project that needs such an addon installs its binaries for $TARGETARCH in a
# stage of its own and copies them over the traced ones; this check then passes by itself.
RUN case "$(uname -m)" in x86_64) want=62 ;; aarch64) want=183 ;; *) want= ;; esac; \
    elf() { [ "$(od -An -tx1 -N4 "$1" | tr -d ' \n')" = 7f454c46 ]; }; \
    fits() { [ "$(od -An -tu2 -j18 -N2 "$1" | tr -d ' \n')" = "$want" ]; }; \
    wrong=; \
    if [ -n "$want" ]; then \
      for f in $(find .output -type f \( -name '*.node' -o -name '*.so' -o -name '*.so.*' \) ! -path '*/prebuilds/*'); do \
        if elf "$f" && ! fits "$f"; then wrong="$wrong $f"; fi; \
      done; \
      for d in $(find .output -type d -name prebuilds); do \
        linux=; ok=; \
        for f in $(find "$d" -type f -name '*.node'); do if elf "$f"; then linux=1; if fits "$f"; then ok=1; fi; fi; done; \
        if [ -n "$linux" ] && [ -z "$ok" ]; then wrong="$wrong $d"; fi; \
      done; \
    fi; \
    if [ -n "$wrong" ]; then \
      echo "Native binaries in .output are built for another architecture than $(uname -m):$wrong" >&2; \
      echo "Install them for the target in a stage of their own (see the cross-build note at the top)." >&2; \
      exit 1; \
    fi

# Build identity for /app/admin/system, which compares it against the API's
# GET /meta to spot a stale container after a partial rollout. Injected at
# RUNTIME: on boot Nitro applies every NUXT_PUBLIC_* env var over
# runtimeConfig.public, so the commit needs no rebuild. Keeping it out of the
# builder stage also keeps the expensive `nuxt build` layer cacheable — an ARG
# in scope is added to every following RUN's environment and would invalidate
# that layer on every commit. APP_VERSION_COMMIT is the arg name that
# docker-compose.yml already passes.
ARG APP_VERSION_COMMIT=unknown
ENV NUXT_PUBLIC_APP_COMMIT=$APP_VERSION_COMMIT
# Second, platform-proof copy under the API's variable name.
#
# `NUXT_PUBLIC_*` is not ours alone: a deployment platform that manages Nuxt env
# vars may export EVERY key it knows from the runtime config, exporting the ones
# it has no value for as an EMPTY string — which Nitro then applies over the
# commit above, leaving /app/admin/system showing "unknown". Observed on
# TurboOps. This name carries no `NUXT_` prefix, so it stays untouched (the API
# has always reported correctly for exactly that reason), and
# `server/api/build-identity.get.ts` reads it when the public one arrives blank.
ENV APP_VERSION_COMMIT=$APP_VERSION_COMMIT
# Build number for people (the CI pipeline counter; the cluster deploy pipeline and the
# lt-monorepo CI pass it): /app/admin/system and /api/build-identity show the version as <Major>.<Minor>.<Build>.
# Runtime-injected and platform-proof exactly like the commit above; empty for local builds.
ARG APP_VERSION_BUILD=
ENV NUXT_PUBLIC_APP_BUILD=$APP_VERSION_BUILD
ENV APP_VERSION_BUILD=$APP_VERSION_BUILD

USER nodejs
EXPOSE 3000

# Container-level liveness probe so an orchestrator (compose `depends_on:
# condition: service_healthy`, swarm, k8s) can gate on a real render, not just a
# running PID. Alpine has no curl; busybox `wget` is built in. Hits `/` (the
# public landing page, renders 200 even with the API down). start-period covers
# the Nitro boot before failures count.
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3000/ >/dev/null 2>&1 || exit 1

CMD ["node", ".output/server/index.mjs"]
