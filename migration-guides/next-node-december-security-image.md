# Migration Guide: the app image runs Node 24.24.0, the December 2026 security release

A change to the Dockerfile and to `engines.node`. The app's code does not change.

**The starter's Dockerfile pinned Node 24.22.3**, the November 2026 security release
(`migration-guides/4.0.9-node-security-image.md`). On 2026-12-07 Node.js published the next one:
22.24.0, 24.24.0 and 26.15.0. Every line before them is affected, among others by:

| CVE             | Severity | What                                                                                        |
| --------------- | -------- | ------------------------------------------------------------------------------------------- |
| CVE-2026-143941 | high     | HTTP/2: a reset `respondWithFD()` stream frees a file read still in flight (remote crash)   |
| CVE-2026-143942 | high     | TLS: a client that renegotiates to another certificate stays `authorized: true`             |
| CVE-2026-143943 | high     | TLS: a bracketed IPv6 literal skips the IP SAN check, so a DNS certificate passes for it    |
| CVE-2026-143948 | high     | crypto: a PEM public key with `Proc-Type`/`DEK-Info` headers blocks the event loop on stdin |

Further medium fixes concern TLS hostname verification on session resumption, HTTP/2 session limits and
proxy credentials in error messages. The app server is a TLS client: every server-side request to the API
over HTTPS goes through the hostname checks these releases fix. Source:
https://nodejs.org/en/blog/vulnerability/december-2026-security-releases.

**Now all three stages use `node:24.24.0-alpine@sha256:0b019592…`** (the multi-arch index on Docker Hub,
amd64 and arm64), and `engines.node` in `package.json` names the patched release of each line:
`^22.24.0 || ^24.24.0 || >=26.15.0`. The API side already runs the same image: nest-server-starter's
Dockerfile, described in nest-server's migration guide for 12.15.5; nest-server 12.16.0 raises its own
`engines.node` to the same range.

| Project                                      | What to do                                                                                                                                                                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Builds the app with the starter's Dockerfile | Steps 1 to 3                                                                                                                                                                                                     |
| Builds from an image of its own              | The same check: the Node in the running container is at least one of the versions above. Build with `docker build --pull`: without it, Docker reuses a local `node:24-alpine` (`--no-cache` alone does not pull) |
| `lt fullstack` monorepo                      | The API image as well: the same digest in all three `FROM` lines of `projects/api/Dockerfile`, see nest-server's migration guide for 12.15.5                                                                     |

## Upgrade steps (existing project)

In an `lt fullstack` monorepo, the steps happen in `projects/app/`.

### 1. The Dockerfile

Replace the image in all three `FROM` lines (`deps`, `builder`, `runner`):

```dockerfile
FROM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS deps
FROM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS builder
FROM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS runner
```

### 2. `engines.node` in `package.json`

```json
"engines": {
  "node": "^22.24.0 || ^24.24.0 || >=26.15.0",
  "pnpm": "^11.0.0"
}
```

pnpm then warns (`Unsupported engine`) on a machine or a CI image with an older Node, without stopping
the install. The starter's CI uses `node-version: '24'`, which resolves the newest 24.x.

### 3. Local Node

Update the Node on every developer machine to one of the versions above (with fnm:
`fnm install 24.24.0` or `fnm install 26.15.0`, then `fnm default <version>`). Node 26.14.0, for example, is
still affected by the December release.

## Check it

Standalone project, from its root:

```bash
docker build --build-arg APP_VERSION_COMMIT=check -t app-node-check .
docker run --rm --entrypoint node app-node-check -p process.version   # v24.24.0
```

`lt fullstack` monorepo, from the repository root (`projects/app` has no lockfile of its own, so a build
from there stops at `pnpm install --frozen-lockfile`):

```bash
docker build -f projects/app/Dockerfile --build-arg API_DIR=projects/api --build-arg APP_DIR=projects/app \
  --build-arg APP_VERSION_COMMIT=check -t app-node-check .
docker run --rm --entrypoint node app-node-check -p process.version   # v24.24.0
```
