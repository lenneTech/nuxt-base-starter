# Migration Guide: the app image builds on the build machine's platform

A change to the Dockerfile and to one test. The app's code does not change, and neither does the image
a build for the machine's own platform produces.

**Up to now every stage ran on the target platform.** A multi-platform build
(`docker buildx build --platform linux/amd64,linux/arm64`) ran `pnpm install` and `nuxt build` once per
platform, the foreign one under emulation, and `--platform linux/amd64` on an arm64 machine (Apple
silicon) emulated the whole build. Measured on the template with Docker Desktop on Apple silicon,
which emulates amd64 with Rosetta, without cache (2026-12-17): the emulated amd64 `nuxt build` took
44 s and 97 s in two runs, natively 23 s and 40 s. A multi-platform build now runs `pnpm install` and
`nuxt build` once instead of twice. Its total barely moved there (134 s against 140 s), because
downloads dominate and Rosetta is fast. Linux CI runners emulate with QEMU, which costs far more. A
project on the stack that builds amd64 and arm64 images on such runners measured 800 s instead of 82 s
for the arm64 `nuxt build`. Its emulated build also hung in Nitro's "Bundling server" every few releases
until the job timed out. Its API and app images for both platforms now build in 461 s instead of 31 to
45 minutes.

**Now `deps` and `builder` run on the build platform** (`FROM --platform=$BUILDPLATFORM`), only the
runner on the target. BuildKit runs the two stages once and natively, also for several targets. That
is safe because `.output` is JavaScript. The exception is a native addon Nitro traces into
`.output/server/node_modules`: built on the build platform, it has the build machine's architecture.
A guard in the runner fails the build in that case, instead of a container that boots and fails on the
first request that loads the addon.

| Project                                                    | What to do                                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Builds the app with the starter's Dockerfile               | Steps 1 to 4                                                                                  |
| The same, with a native addon in `.output` (sharp, …)      | Steps 1 to 4, then "Native addons" below                                                      |
| Builds only for the platform of its CI runner (amd64 only) | Optional: the image stays the same. Worth it for anyone who builds on Apple silicon for amd64 |
| Builds from an image of its own                            | Nothing                                                                                       |

In an `lt fullstack` monorepo the steps apply to `projects/app/`. The API image
(`projects/api/Dockerfile`) is a file of its own and not part of this guide.

**Requirement: BuildKit.** It is the default builder since Docker 23, and `docker compose build` and
`docker buildx build` always use it. The legacy builder (`DOCKER_BUILDKIT=0`, or a Docker without the
buildx plugin) leaves `$BUILDPLATFORM` empty and stops at the first `FROM` with
`failed to parse platform : "" is an invalid OS component`.

## Upgrade steps (existing project)

### 1. The `FROM` lines of `deps` and `builder`

Put `--platform=$BUILDPLATFORM` in front of the image, and leave the runner's `FROM` as it is:

```dockerfile
FROM --platform=$BUILDPLATFORM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS deps
…
FROM --platform=$BUILDPLATFORM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS builder
…
FROM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS runner
```

The digest has to be the multi-platform index (the one above is: amd64 and arm64). A digest of a
single platform's manifest pins that platform, whatever `--platform` says.

### 2. The guard in the runner

Copy the `RUN` block that starts with `# Cross-build guard.` from the starter's `Dockerfile` into the
runner stage, directly after `COPY --from=builder … .output ./.output` and before `USER nodejs`.

It reads the ELF header of every `*.node`, `*.so` and `*.so.*` file in `.output` and fails when one is
built for another architecture than the stage (`uname -m`, which under emulation reports the target).
A `prebuilds/` directory (node-gyp-build) ships one binary per platform and picks the matching one at
runtime, so there one binary for the target is enough; one without any Linux binary passes, because
that is no cross-build matter. Files that are no ELF and architectures other than x86_64 and aarch64
are not checked.

### 3. `tests/unit/plugins/plausible-tracker.test.ts`

The test cuts the `builder` stage out of the Dockerfile with `^FROM \S+ AS builder`. With the flag in
front of the image the pattern no longer matches, and the `Dockerfile` describe is skipped without an
error (measured: `23 passed | 1 skipped`). Allow flags in the pattern:

```ts
return dockerfile.split(/^(?=FROM )/m).find((part) => new RegExp(`^FROM (?:--\\S+ )*\\S+ AS ${name}\\b`).test(part)) ?? '';
```

A test of your own that parses `FROM` lines needs the same check.

### 4. Check

```bash
pnpm run build && find .output -name '*.node' -o -name '*.so' -o -name '*.so.*'
```

No output: nothing in the image depends on the architecture, and the cross-build needs nothing more.
Then build for the other platform and start it (on Apple silicon, for example). The build context is
the one the image is built from anyway: in a standalone app the repository root, in an `lt fullstack`
monorepo the monorepo root, because the lockfile and the `packageManager` line live there.

```bash
# Standalone app, from its repository root:
docker buildx build --platform linux/amd64 -t app:amd64 --load .
# lt fullstack monorepo, from the monorepo root:
docker buildx build --platform linux/amd64 -f projects/app/Dockerfile --build-arg APP_DIR=projects/app -t app:amd64 --load .

docker run --rm -d -p 3999:3000 --name app-amd64 app:amd64
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3999/   # 200
docker rm -f app-amd64
```

In the build log the `deps` and `builder` steps carry the build platform (`[linux/arm64 …]` or no
platform at all), the runner steps the target.

## Native addons

A project that adds a package with a native addon that Nitro traces into `.output` (sharp through
`@nuxt/image` is the common one) gets it for the build machine's architecture. The guard then stops a
build for another platform. The fix is a stage on `$BUILDPLATFORM` that installs the binaries for the
target and copies them over the traced ones, with `ARG TARGETARCH` declared in that stage. What a
project on the stack learned doing it for sharp:

- Install the version Nitro traced, for the target: `npm install sharp@<version> --os=linux
  --cpu=<x64|arm64> --libc=musl` (`TARGETARCH` says `amd64`, npm wants `x64`).
- Copy only `@img/sharp-linuxmusl-<cpu>` and `@img/sharp-libvips-linuxmusl-<cpu>`, not `@img/sharp-*`:
  npm also installs `@img/sharp-wasm32`, 9 MB nobody loads.
- Check it as the server loads it. Nitro traces only sharp's ESM entry (`dist/index.mjs`), so
  `require('sharp')` fails in the image with "Cannot find module …/dist/index.cjs" whatever the
  architecture. In `.output/server`: `node --input-type=module -e "const { default: sharp } = await
  import('sharp'); console.log(sharp.versions)"`, better with one rendered pixel.

The guard needs no change afterwards: the copied binaries are built for the target, so it passes.
