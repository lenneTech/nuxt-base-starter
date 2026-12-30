// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite';

import { SITE_DESCRIPTION, SITE_NAME } from './app/utils/site';
import pkg from './package.json';
import { PUBLIC_PAGES } from './server/utils/public-pages';

// Build identity surfaced under /app/admin/system so we can always tell which
// build is running and compare App vs. API. These are the build-time defaults;
// the production image overrides appCommit at runtime via NUXT_PUBLIC_APP_COMMIT
// (see Dockerfile), which keeps the commit out of the `nuxt build` cache key.
// APP_VERSION_COMMIT stays as the escape hatch for local / manual builds.
const appVersion = (pkg as { version?: string }).version || '0.0.0';
const appCommit = process.env.APP_VERSION_COMMIT || 'unknown';
// Build number (CI pipeline counter) for the version people read, <Major>.<Minor>.<Build>
// (shared/utils/build-version.ts). Injected at runtime like the commit (NUXT_PUBLIC_APP_BUILD).
const appBuild = process.env.APP_VERSION_BUILD || '';

// Deployment environment. NUXT_PUBLIC_APP_ENV wins when set; otherwise fall back
// to NODE_ENV so `nuxt dev` (NODE_ENV=development) gets dev features on a fresh
// clone WITHOUT a copied .env. Every other NODE_ENV resolves to "production" —
// including an unset one, which nuxi defaults to "production" at build time — so
// a Docker image with .env stripped and no build-arg stays production-safe. Note
// `build:test` (NODE_ENV=test) therefore also ships as production unless it sets
// NUXT_PUBLIC_APP_ENV explicitly.
const appEnv = process.env.NUXT_PUBLIC_APP_ENV || (process.env.NODE_ENV === 'development' ? 'local' : 'production');

export default defineNuxtConfig({
  // ============================================================================
  // App Configuration
  // ============================================================================
  app: {
    head: {
      // The UI is German throughout. Without this, screen readers pronounce every
      // label with English phonetics (WCAG 3.1.1). Set once here for the whole app.
      htmlAttrs: {
        lang: 'de',
      },
      title: SITE_NAME,
      // No `maximum-scale` / `user-scalable=no`: blocking pinch zoom fails WCAG 1.4.4
      // (Android honours it; iOS ignores it). Their usual purpose, stopping iOS from
      // zooming into inputs under 16px, does not apply: Nuxt UI fields are 16px at the
      // default `md` size.
      viewport: 'width=device-width, initial-scale=1.0',
    },
  },

  // ============================================================================
  // Bug Reporting (Linear Integration via @lenne.tech/bug.lt)
  // ============================================================================
  bug: {
    // Module options are frozen at build time, so the reporter widget is a BUILD
    // choice: the image built without NUXT_PUBLIC_APP_ENV stays production and
    // ships no widget, while a staging image built with NUXT_PUBLIC_APP_ENV set
    // (see Dockerfile builder ARG) enables it. A running container cannot turn it
    // on: `enabled: false` leaves the module out of the build. An image that ships
    // it can turn it off with NUXT_PUBLIC_BUG_LT_ENABLED=false (bug.lt 1.7.0+).
    enabled: appEnv !== 'production',
    linearApiKey: process.env.NUXT_LINEAR_API_KEY,
    linearProjectName: process.env.NUXT_LINEAR_PROJECT_NAME,
    linearTeamName: process.env.NUXT_LINEAR_TEAM_NAME,
  },

  // ============================================================================
  // Build Directory
  // ============================================================================
  // `nuxt dev`, `nuxt prepare` and `nuxt build` all write their generated types
  // — including `tsconfig.json` — into this directory. With one shared `.nuxt/`
  // a parked dev server rewrites that file in place while the `check` chain's
  // type-check is reading it, and the run fails with a flood of TS2307 on every
  // `~`/`#` alias plus TS1378 — on code that is perfectly fine. It looks exactly
  // like a real type error, so it costs a debugging round every time.
  //
  // Making the directory overridable gives the gates their own copy:
  // `build:check` / `typecheck:tests` run with `NUXT_BUILD_DIR=.nuxt-check` and
  // type-check against `tsconfig.check.json` / `tsconfig.tests.check.json`,
  // which resolve through `./.nuxt-check/tsconfig.json`. The dev server and the
  // IDE keep the unchanged `.nuxt/` default, so `check` and `dev` can run in
  // parallel. `tests/unit/nuxt-builddir-isolation.test.ts` keeps the wiring
  // honest.
  //
  // `||`, not `??`: an exported-but-empty `NUXT_BUILD_DIR=` is falsy but not
  // nullish, so `??` would forward `''`. Nuxt's schema happens to catch that
  // (`val && typeof val === 'string' ? val : '.nuxt'`) — but relying on it puts
  // the safety in the framework, and without it `resolve(rootDir, '')` is the
  // rootDir itself, i.e. Nuxt would write `tsconfig.json` / `nuxt.d.ts` /
  // `types/` straight over the checked-in sources in this directory.
  buildDir: process.env.NUXT_BUILD_DIR || '.nuxt',

  // The OUTPUT dir — the second half of the same problem (DEV-2724). `buildDir`
  // above and Nitro's `output.dir` are unrelated knobs, so splitting the former
  // left `.output/` shared between `build`, `build:check` and `lt dev test`. And
  // `lt dev test` rewrites it on EVERY run: it serves the production bundle
  // rather than `nuxt dev`, so each suite run overwrote whatever a local
  // `pnpm run build` (or a server started from it) was using. Nitro ships no env
  // lever of its own here — unlike `buildDir` there is no `NITRO_OUTPUT_DIR` that
  // works out of the box — so this opens one.
  //
  // `||`, not `??`, for the same reason as `buildDir`: an exported-but-empty
  // `NITRO_OUTPUT_DIR=` is falsy but not nullish, and Nitro resolves `output.dir`
  // against `rootDir`, so `''` would resolve to the rootDir itself.
  //
  // `publicDir` / `serverDir` are deliberately NOT set: Nitro defaults them to
  // `{{ output.dir }}/public` and `{{ output.dir }}/server` and resolves
  // `output.dir` first, so they follow this on their own.
  nitro: {
    output: {
      dir: process.env.NITRO_OUTPUT_DIR || '.output',
    },
    // A bounded server cache. @nuxt/icon answers `/_nuxt_icon/<collection>.json?icons=…` publicly and caches
    // every answer for a week (swr), keyed by the icon list in the URL. Without a mount here a production
    // build keeps that cache in unstorage's in-memory store, which never evicts, so new icon combinations
    // grow the heap until the process dies (measured on a production build, 18,000 requests with 42 KB
    // answers: 719 MB and still growing without the bound, 282–320 MB with it). The LRU driver ships with
    // unstorage. `nuxt dev` mounts its own file cache over it.
    // tests/unit/nitro-cache-bound.test.ts
    storage: {
      cache: { driver: 'lru-cache', max: 500, maxSize: 32 * 1024 * 1024 },
    },
  },

  compatibilityDate: '2025-01-15',

  // ============================================================================
  // Styles
  // ============================================================================
  css: ['~/assets/css/tailwind.css'],

  // ============================================================================
  // Development Server
  // ============================================================================
  devServer: {
    port: Number(process.env.PORT) || 3001,
  },

  // ============================================================================
  // Nuxt DevTools
  // ============================================================================
  // Off, because Nuxt 4.7 no longer ships them. Without `@nuxt/devtools` in the project,
  // `nuxt dev` puts an install button on every page instead, and its hidden panel carries
  // `role="dialog"`: `page.getByRole('dialog')` then finds a dialog the app does not have,
  // and E2E tests against the dev server fail. A build never contains the button.
  // To use the DevTools: `pnpm add -DE @nuxt/devtools` and set `enabled: true`.
  devtools: {
    enabled: false,
  },

  // ============================================================================
  // Experimental Features
  // ============================================================================
  experimental: {
    asyncContext: true,
    renderJsonPayloads: false,
    typedPages: true,
  },

  // ============================================================================
  // Icon Configuration
  // ============================================================================
  icon: {
    // Icons used in v-for loops or dynamic rendering must be in the client bundle
    // Dynamic icons can set via icons, e.g. icons: ['lucide:trash', 'lucide:key', 'lucide:copy', 'lucide:loader-circle'],
    clientBundle: {
      scan: true,
    },
    // Move the icon fallback endpoint off `/api/**`.
    //
    // The Vite dev proxy below forwards every `/api/*` request to the backend,
    // so the module's default `/api/_nuxt_icon/:collection` is answered by the
    // NestJS API with a 404. Any icon that misses the client bundle — a runtime
    // name like `i-lucide-${key}`, or one configured in `app.config.ts` — then
    // silently fails to render, with nothing but a console warning to say why.
    localApiEndpoint: '/_nuxt_icon',
  },

  // ============================================================================
  // Auto-imports
  // ============================================================================
  imports: {
    dirs: ['./states', './stores', './forms', './interfaces', './base', './plugins'],
  },

  // ============================================================================
  // lenne.tech Nuxt Extensions
  // ============================================================================
  ltExtensions: {
    ai: {
      // AI assistant composables. basePath must match the nest-server AI controller.
      // Keep `enabled: true`: the layout and ai.global.ts call useLtAiStatus() on every page, and
      // whether the AI UI shows is the API's call (GET /ai/status, 404 = module off). To remove
      // the AI UI, see the README section "AI Assistant" first.
      enabled: true,
      basePath: '/ai',
    },
    auth: {
      enabled: true,
      // baseURL: resolved at runtime via NUXT_PUBLIC_API_URL (not baked at build time)
      // Local dev: .env provides http://localhost:3000
      // Production: deployment env provides the production API URL
      baseURL: '',
      basePath: '/iam',
      loginPath: '/auth/login',
      twoFactorRedirectPath: '/auth/2fa',
      // Better Auth's admin client plugin. Off: nest-server registers no admin() plugin, so every
      // admin.* call answers 404, and nothing here calls one. The admin area goes by the user's
      // role (isAdminUser). An API that registers admin() itself sets this to true.
      // tests/unit/auth-admin-plugin-contract.test.ts, tests/e2e/auth-admin-role.spec.ts
      enableAdmin: false,
      enableTwoFactor: true,
      enablePasskey: true,
      systemSetup: {
        enabled: true,
        setupPath: '/auth/setup',
      },
      interceptor: {
        enabled: true,
        publicPaths: ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password', '/auth/setup'],
      },
    },
    // Both of the following repair framework-level hydration defects and are ON by default.
    // They are spelled out here because this template is the reference configuration people
    // copy: a knob nobody can see is a knob nobody turns off when they need to.
    formLabelAssociation: {
      // Re-points Nuxt UI field labels whose `for` no longer resolves after hydration, caused
      // by `useId()` returning different values on server and client. Without it the control
      // has no accessible name and clicking the label focuses nothing.
      // Disable only if your app assigns `for` itself, or if tests assert on literal id values.
      enabled: true,
      maxRepairMs: 1500,
    },
    preHydrationInput: {
      // Keeps text typed before Vue hydrates. Vue 3.5.41 covers `type="text"` and `textarea`;
      // `email`, `password`, `tel`, `url`, `search` and `number` still lose the entry — which
      // is most of a sign-in form. Remove once Vue widens its gate (vuejs/core#15210).
      enabled: true,
      maxRestoreMs: 1500,
    },
    securityTxt: {
      // Serves /.well-known/security.txt (RFC 9116), where security researchers report a
      // vulnerability. OFF by default: only turn it on where somebody reads the contact address,
      // because a published address nobody answers is worse than none. For a customer project,
      // decide first whether reports go to lenne.Tech or to the customer.
      // `enabled` is fixed at build time. `Expires` is computed per request and never runs out
      // between deployments, `Canonical` comes from NUXT_PUBLIC_SITE_URL. Once enabled, the values
      // can be overridden per stage via NUXT_LT_EXTENSIONS_SECURITY_TXT_CONTACT / …_HOSTS /
      // …_VALID_DAYS (needs nuxt-extensions 1.24.0).
      enabled: false,
      contact: 'mailto:security@lenne.tech',
      // Hostnames served without a redirect (apex and www): each gets its own Canonical line.
      // hosts: ['example.com', 'www.example.com'],
    },
    tus: {
      // nest-server's TUS route. Relative on purpose: since nuxt-extensions 1.19.0 it resolves
      // against the API (`/api/tus` behind the dev proxy, `NUXT_PUBLIC_API_URL` + `/tus`
      // otherwise). The former `'/files/upload'` went to the app origin and every upload answered
      // 404 (DEV-3595); with 1.19.0 it would reach the API's multipart route instead. Pinned by
      // `tests/unit/tus-endpoint-contract.test.ts`.
      defaultEndpoint: '/tus',
      defaultChunkSize: 5 * 1024 * 1024,
    },
  },

  // ============================================================================
  // Nuxt Modules
  // ============================================================================
  modules: [
    '@lenne.tech/nuxt-extensions', // Auth, Upload, Transitions
    '@nuxt/test-utils/module', // E2E testing with Playwright
    '@lenne.tech/bug.lt', // Bug reporting to Linear
    '@vueuse/nuxt', // Vue composition utilities
    '@nuxt/ui', // NuxtUI component library
    '@nuxtjs/plausible', // Privacy-friendly analytics — `app/plugins/plausible.client.ts` imports `@plausible-analytics/tracker` itself, so the tracker is a dependency in package.json (pnpm is strict) and an entry in `vite.optimizeDeps.include` below
    '@nuxtjs/seo', // SEO optimization (sitemap, robots, og-image)
    '@pinia/nuxt', // State management — `pinia` is its required peer dependency (kept explicit in package.json; do not drop it as "unused")
  ],

  // ============================================================================
  // SEO: OG Images (nuxt-og-image, part of @nuxtjs/seo)
  // ============================================================================
  // Off until a page calls `defineOgImage()`. Enabled, the module registers a runtime
  // image renderer under `/_og` and signs its URLs with a secret generated on every
  // build, warning about that on every `nuxt dev` start. With no page defining an OG
  // image it renders nothing: an unused endpoint plus a warning people learn to ignore.
  // While off, `defineOgImage*()` resolve to no-op mocks, so a call compiles but does
  // nothing.
  //
  // To switch it on: remove this block, call `defineOgImage()` in the pages that need
  // a preview image, and set a fixed NUXT_APP_SECRET of at least 32 characters (`npx
  // nuxt-og-image generate-secret`; nuxt-og-image 7 renamed it from NUXT_OG_IMAGE_SECRET)
  // in every environment, documented in .env.example. An
  // auto-generated secret changes with each build, so signed URLs break as soon as two
  // builds or instances serve the site. `tests/unit/og-image-contract.test.ts` holds
  // both directions.
  ogImage: {
    enabled: false,
  },

  // ============================================================================
  // SEO: modules @nuxtjs/seo 6 bundles and enables by default
  // ============================================================================
  // Both off, measured 2026-10-24; `tests/unit/seo-bundled-modules-contract.test.ts` keeps
  // each one an explicit decision (a missing key means ON).
  //
  // Skew Protection keeps old build assets only while its storage survives between builds.
  // Every deploy builds a fresh Docker image, so it never restores a chunk, and the rest
  // (hourly manifest polling, reload on a chunk error) is Nuxt core already. It would still
  // register a service worker at scope `/` for every visitor, one that stays in their
  // browsers after the module is switched off. To use it, configure `skewProtection.storage`
  // with a store that outlives the build (S3, Redis), never the default `node_modules/.cache`.
  skewProtection: false,
  // AI Ready serves /llms.txt and Markdown versions of every page (`Accept: text/markdown`
  // or `<path>.md`). It hooks into every request, redirects some API-style `Accept` headers
  // to `.md`, writes `Content-Signal: ai-input=yes` into robots.txt on the customer's behalf,
  // and warns on every build without a build-time site URL. Worth it on a marketing or docs
  // site: then set `contentSignal` deliberately and a build-time `site.url`, and remove
  // server/routes/llms.txt.ts, with which the template serves /llms.txt itself.
  aiReady: false,

  // ============================================================================
  // Analytics (Plausible)
  // ============================================================================
  // Off unless an analytics host is set explicitly: at build time through NUXT_PLAUSIBLE_API_URL,
  // or on the stage through NUXT_PUBLIC_PLAUSIBLE_API_HOST. Without one there is no tracker, no
  // request and no preconnect, and never the module's fallback to plausible.io.
  plausible: {
    // The module's own plugin stays idle. `app/plugins/plausible.client.ts` starts the tracker once
    // a host is set, and only that way do the URL and referrer of every event pass the masks in
    // `app/utils/analytics-url.ts`: the module occupies the tracker's `transformRequest`. Do not
    // switch this on.
    enabled: false,
    // An empty string, never undefined: undefined lets the module default `https://plausible.io`
    // in, and NUXT_PUBLIC_PLAUSIBLE_API_HOST only lands on a key the build wrote.
    apiHost: process.env.NUXT_PLAUSIBLE_API_URL?.trim() || '',
    // Off on purpose: the tracker would report `location.href` before a page can strip a reset
    // token, and hand it to the analytics host. `app/plugins/plausible-pageviews.client.ts` sends
    // the pageviews instead. Do not switch this on.
    autoPageviews: false,
    ignoredHostnames: ['localhost'],
  },

  // ============================================================================
  // SEO: Robots.txt
  // ============================================================================
  robots: {
    disallow: ['/app', '/auth', '/admin'],
  },

  // ============================================================================
  // Route Rules
  // ============================================================================
  routeRules: {
    // robots.txt already disallows these prefixes, but robots.txt only asks. A
    // per-route `noindex` header travels with the page itself, so a URL that leaks
    // (a shared reset link, a referrer) stays out of an index even when the crawler
    // never read robots.txt.
    '/admin/**': { robots: false },
    '/app/**': { robots: false },
    '/auth/**': { robots: false },
  },

  // ============================================================================
  // Runtime Configuration (Environment Variables)
  // ============================================================================
  runtimeConfig: {
    // Server-only — NUXT_API_URL overrides at runtime
    // Local dev: .env provides http://localhost:3000
    apiUrl: '',
    public: {
      // Build identity (see top of file). Compared against the API's GET /meta
      // under /app/admin/system to detect a drifted / stale deployment. Nitro
      // applies NUXT_PUBLIC_APP_COMMIT / _APP_VERSION over these on boot — but
      // only for keys declared here, hence the explicit defaults.
      appBuild,
      appCommit,
      // Deployment environment ("local", "development", "production", ...).
      // MUST be declared for NUXT_PUBLIC_APP_ENV to take effect at runtime; the
      // baked default follows the build (production unless this is a dev build),
      // so an unset variable never unlocks dev-only UI on a production image.
      // Any value other than `production` also makes the whole site noindex
      // (server/plugins/site-indexing.ts).
      appEnv,
      appVersion,
      // Client-side — NUXT_PUBLIC_API_URL overrides at runtime
      // Local dev: .env provides http://localhost:3000
      apiUrl: '',
      // Public origin of THIS app. Builds the absolute auth redirect URLs that end
      // up in password-reset and e-mail-verification links (see utils/app-origin.ts).
      //
      // MUST be declared here: Nitro applies NUXT_PUBLIC_* only over keys that
      // already exist in runtimeConfig.public. An undeclared key stays `undefined`
      // no matter how the variable is set — which is exactly how a template literal
      // once produced the text "undefined/auth/reset-password" and locked users out.
      // `tests/unit/runtime-config-contract.test.ts` now guards that for every
      // documented NUXT_PUBLIC_* variable.
      //
      // Use NUXT_PUBLIC_SITE_URL, never NUXT_SITE_URL. Both feed the SEO site config
      // (canonicals, OG tags, sitemap), but only the NUXT_PUBLIC_ form also reaches
      // this key — Nitro derives the variable name from the `public.siteUrl` path.
      // Setting only NUXT_SITE_URL yields correct canonicals and an empty auth origin.
      //
      // Empty is safe but not intended for production: the client then falls back to
      // the browser's own origin, which is right for a single-origin deployment and
      // wrong behind a proxy or vanity domain. The fallback warns on the console.
      siteUrl: '',
      // NUXT_PUBLIC_WEB_PUSH_KEY overrides this
      webPushKey: '',
      // NUXT_PUBLIC_AUTH_SILENT_PROVIDER: the social provider (an id from `/iam/features` →
      // `socialProviders`, e.g. `microsoft`) for the silent sign-in on the login page. A visitor
      // without an app session is signed in once per tab with `prompt=none` when they have a
      // session at the provider; after "Abmelden" in no tab of this browser until the next
      // completed sign-in. Set, the login page renders
      // "Anmeldung wird geprüft …" instead of the form until it knows the attempt will not run.
      // Empty = off (the default): the login page only shows a button per provider. See
      // app/utils/social-sign-in.ts.
      authSilentProvider: '',
      // API Proxy: Routes client-side /api/* requests through the Vite dev proxy
      // to the backend (localhost:3000). Required for same-origin cookies during
      // local development. Set NUXT_PUBLIC_API_PROXY=true in .env ONLY for local dev.
      // Nuxt auto-maps NUXT_PUBLIC_API_PROXY to this key.
      // See: @lenne.tech/nuxt-extensions → isLocalDevApiProxy()
      apiProxy: false,
    },
  },

  // ============================================================================
  // SEO: Meta inference (nuxt-seo-utils, part of @nuxtjs/seo)
  // ============================================================================
  // Keeps the og:title / og:description inference but drops the `twitter:card` it would add:
  // unhead's own dev validator flags that tag as deprecated on every page (unjs/unhead#842),
  // and X renders cards from Open Graph. `ogImage.includeTwitter` follows this key, so a
  // project that turns OG images on gets no twitter tags either.
  // `tests/unit/seo-dev-console-contract.test.ts` keeps this and `site.description` in place.
  seo: {
    automaticTwitterTags: false,
  },

  // ============================================================================
  // SEO: Site Metadata
  // ============================================================================
  site: {
    // Must match `app.head.htmlAttrs.lang`. Without it the site locale falls back to
    // `en`, and nuxt-seo-utils (applyDefaults) renders `<html lang="en">` over the `de`
    // set above — og:locale, canonical casing and Schema.org follow it. Since 8.5 the
    // module warns about the mismatch at startup; the override itself is older.
    defaultLocale: 'de',
    // Fallback for every page without its own description: the noindex pages under /app,
    // /auth and /admin, link previews and Schema.org's WebSite. Without it the dev validator
    // warned on each of those pages that the description was missing and og:description
    // empty. Public pages still set their own `useSeoMeta({ description })`; the contract
    // test enforces that, so the fallback cannot hide a forgotten one. Replace it per project
    // in app/utils/site.ts, like `name`.
    description: SITE_DESCRIPTION,
    name: SITE_NAME,
    // No `url` here on purpose. nuxt-site-config's own `initSiteConfig()` already
    // reads NUXT_SITE_URL / NUXT_PUBLIC_SITE_URL — at build time with priority
    // `build` (-1) and again per request with priority `runtime` (0). A `url` set
    // in this block lands at priority `config` (-3), so it could never win; writing
    // it here only suggests an authoritative source that isn't one.
    //
    // The per-request read works because the module passes `import.meta.env`, which
    // nitro rewrites to `process.env` for the node preset this template deploys on
    // (`CMD ["node", ".output/server/index.mjs"]`). On an edge/worker preset that
    // object is empty, and the runtime override would silently stop working —
    // relevant only if this template is ever retargeted.
  },

  // ============================================================================
  // SEO: Sitemap
  // ============================================================================
  sitemap: {
    exclude: ['/admin/**', '/app/**', '/auth/**'],
    // The pages come from PUBLIC_PAGES, the list /llms.txt uses too, instead of being collected
    // from app/pages/. Pages with a parameter (`/blog/[slug]`) come from `sources`, as before.
    excludeAppSources: ['nuxt:pages'],
    urls: PUBLIC_PAGES.map((page) => page.path),
  },

  // ============================================================================
  // Rendering Configuration
  // ============================================================================
  spaLoadingTemplate: false,

  ssr: true,

  // ============================================================================
  // Telemetry
  // ============================================================================
  telemetry: false,

  // ============================================================================
  // Vite Configuration
  // ============================================================================
  vite: {
    build: {
      cssMinify: 'esbuild',
    },
    optimizeDeps: {
      exclude: ['@tailwindcss/vite', 'lightningcss', '@vue/devtools-core', '@vue/devtools-kit', '@internationalized/date'],
      // Pre-bundle dependencies that only lazily loaded pages import. Nuxt's dev warmup
      // crawls the whole client graph in the background, but stops at the first browser
      // navigation, so opening the app right after `nuxt dev` / `lt dev up` leaves these
      // to be found when their page is first visited. Vite then re-bundles and, if that
      // changes chunks the browser already holds, forces a full reload: in-flight requests
      // for the old chunk URLs fail ("Failed to fetch dynamically imported module", 502
      // behind the lt dev proxy) and with `ssr: false` the page can stay blank until
      // reloaded by hand.
      //
      // Measured here with a cold cache (Nuxt 4.6, Vite 8.3): valibot (auth forms) arrives
      // in a second pass during the first page load; qrcode (2FA setup on
      // /app/settings/security) arrives on that page and reloads it.
      //
      // Watch the dev log for Nuxt's "Vite discovered new dependencies at runtime" (on later
      // finds: "New dependencies found: …") and add the project dependencies it names. Nuxt
      // hides Vite's "optimized dependencies changed. reloading", so that hint is the only
      // trace of the reload. Nuxt up to 4.6.0 never printed it under Vite 8; there the trace
      // is Vite's own `dependency optimized: <name>` line, which 4.6.1 now swallows.
      // Everything `app/` imports is enforced by `tests/unit/optimize-deps-contract.test.ts`,
      // and so is the nuxt-extensions runtime, which vendor mode moves into `app/core/`: that
      // is where the better-auth entries come from. Other modules' runtime imports stay
      // invisible to it. `@plausible-analytics/tracker` is imported by
      // `app/plugins/plausible.client.ts`; @nuxtjs/plausible added the entry itself up to 4.0.0.
      include: ['@better-auth/passkey/client', '@plausible-analytics/tracker', 'better-auth/client/plugins', 'better-auth/vue', 'qrcode', 'valibot'],
    },
    plugins: [tailwindcss()],
    server: {
      proxy: {
        // API proxy for local development (NUXT_PUBLIC_API_PROXY=true)
        //
        // How it works:
        // 1. Client-side requests go to /api/... (e.g., /api/iam/sign-in, /api/i18n/errors/de)
        // 2. This proxy strips the /api prefix and forwards to the backend
        // 3. Backend receives the original path (e.g., /iam/sign-in, /i18n/errors/de)
        //
        // Why: Frontend (localhost:3001) and backend (localhost:3000) run on different
        // ports. The proxy makes requests same-origin so cookies work correctly.
        //
        // The key is a RegExp (Vite reads a leading `^` that way) so the app's own Nitro
        // routes under /api stay with Nitro: a plain '/api' prefix also forwarded
        // server/api/build-identity.get.ts to the backend, and /app/admin/system logged a
        // 404 on every visit. Add every new file under server/api/ to the lookahead;
        // tests/unit/dev-proxy-nitro-routes.test.ts fails until you do.
        '^/api/(?!build-identity(?:[/?]|$))': {
          target: process.env.NUXT_API_URL || 'http://localhost:3000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
        // Direct IAM proxy for BetterAuth endpoints (SSR Nitro server handler
        // and direct browser redirects, e.g., OAuth callbacks)
        '/iam': {
          target: process.env.NUXT_API_URL || 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
  },
});
