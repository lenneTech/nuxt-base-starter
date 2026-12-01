# Migration Guide: next — the app image runs a Node with the October and November 2026 security fixes

A change to the Dockerfile and to `engines.node`. The app's code does not change.

**The starter's Dockerfile pinned Node 24.18.0.** All three stages used
`node:24-alpine@sha256:a0b9bf06…`, pinned in July 2026 and not moved since. That Node is affected by:

| Node security release | Fixed in                    | What                                                                                                                                     |
| --------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| October 2026          | 22.23.4 / 24.22.1 / 26.12.1 | among others CVE-2026-111497, an out-of-bounds write in the Brotli decoder, on CISA's list of exploited vulnerabilities since 2026-10-27 |
| November 2026         | 22.23.5 / 24.22.3 / 26.13.1 | further CVEs in the TLS server, HTTP/2 and the HTTP client                                                                               |

The Brotli flaw is most exposed on the API: Express' body-parser unpacks request bodies sent with
`Content-Encoding: br` before any authentication. The app's server does not: h3 and Nitro read request
bodies as they come, and the `/api/iam` proxy passes them through untouched. It still reaches the decoder
through responses, because Node's `fetch` unpacks a `br` response (measured), so every server-side request
to the API or anywhere else goes through it. Add the November CVEs in the HTTP client and TLS, and the app
image moves in the same step as the API's. Sources: https://nodejs.org/en/blog/vulnerability/october-2026-security-releases and
https://nodejs.org/en/blog/vulnerability/november-2026-security-releases.

**Now all three stages use `node:24.22.3-alpine@sha256:116b800c…`** (the multi-arch index on Docker Hub,
amd64 and arm64), and `engines.node` in `package.json` names the patched release of each line:
`^22.23.5 || ^24.22.3 || >=26.13.1`. The version tag in front of the digest only makes the pin readable;
Docker ignores it once a digest is given.

| Project                                      | What to do                                                                                                                                                                                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Builds the app with the starter's Dockerfile | Steps 1 to 3                                                                                                                                                                                                                       |
| Builds from an image of its own              | The same check: the Node in the running container is at least one of the versions above. Build with `docker build --pull`: without it, Docker reuses a local `node:24-alpine` (`--no-cache` alone does not pull)                   |
| `lt fullstack` monorepo                      | The API image as well: the same digest in all three `FROM` lines of `projects/api/Dockerfile` (the last one has no `AS` name), described in nest-server's migration guide for 12.12.2, section 1. The API is the more exposed side |

## Upgrade steps (existing project)

In an `lt fullstack` monorepo, the steps happen in `projects/app/`.

### 1. The Dockerfile

Replace the image in all three `FROM` lines (`deps`, `builder`, `runner`):

```dockerfile
FROM node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS deps
FROM node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS builder
FROM node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS runner
```

### 2. `engines.node` in `package.json`

```json
"engines": {
  "node": "^22.23.5 || ^24.22.3 || >=26.13.1",
  "pnpm": "^11.0.0"
}
```

pnpm then warns (`Unsupported engine`) on a machine or a CI image with an older Node, without stopping
the install. The starter's CI uses `node-version: '24'`, which resolves the newest 24.x.

### 3. Local Node

Update the Node on every developer machine to one of the versions above (with fnm:
`fnm install 24.22.3` or `fnm install 26.13.1`, then `fnm default <version>`). Node 26.13.0, for example, is
still affected by the November release.

## Check it

Standalone project, from its root:

```bash
docker build --build-arg APP_VERSION_COMMIT=check -t app-node-check .
docker run --rm --entrypoint node app-node-check -p process.version   # v24.22.3
```

`lt fullstack` monorepo, from the repository root (`projects/app` has no lockfile of its own, so a build
from there stops at `pnpm install --frozen-lockfile`):

```bash
docker build -f projects/app/Dockerfile --build-arg API_DIR=projects/api --build-arg APP_DIR=projects/app \
  --build-arg APP_VERSION_COMMIT=check -t app-node-check .
docker run --rm --entrypoint node app-node-check -p process.version   # v24.22.3
```

Then deploy as usual; the new image replaces the old one on the next pipeline run.
