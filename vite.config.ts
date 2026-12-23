import { defineConfig, loadEnv, HtmlTagDescriptor, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import glsl from 'vite-plugin-glsl'
import type { OutputBundle, OutputChunk } from 'rollup'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import fs from 'node:fs'
import path from 'node:path'
// The generated content is a BUILD ARTIFACT, and importing it here is safe only
// because `precheck` runs `content:build` before `vite build`. If the sitemap or
// the blog shells ever come out empty, that ordering is the first thing to check.
import { BLOG_POSTS } from './src/content/generated/blogPosts'
import { SITE_SEO } from './src/content/generated/siteSeo'
import { SITE_SETTINGS } from './src/content/generated/siteSettings'
import {
  blogDocuments, blogRewrite, blogTreeProblems, documentCanonical, isBlogDocument, isNotFoundDocument, seoFiles,
} from './scripts/publicationPolicy'
import { picturesFor, TELEPHONE } from './src/city/format'
import { HOME_SCENE } from './src/home/homeScene'
import { platePreloads, plateStyle, WAIT_MARKUP } from './src/home/loading/plates'
import { replaceRegion } from './scripts/blogShell'
import { bareShaders } from './scripts/inlineShaders'
import {
  blogIndexRegion,
  homeHeadline,
  noscriptRegion,
  pageHead,
  replaceFavicon,
  replaceHeadline,
  replaceNoscript,
} from './scripts/siteHead'
import { findSecretLeaks, publicPrefixedSecrets, scannableSecrets } from './scripts/secretScan'
import { buildEnvironmentProblem, resolveBuildEnvironment } from './scripts/buildEnvironment'
import { isPublicAsset, listFiles, stripHtmlComments, stripShaderComments, verifyPublication } from './scripts/publicationHygiene'

// The loading animation is worthless if it is itself waiting on a bundle, so
// the boot entry's standalone-ness is a build-time invariant rather than a
// convention (docs/decisiones/intro/arranque-sin-dependencias.md).
//
// Asserted on the emitted bundle rather than on import statements: a dynamic
// import, a stray global or a side-effectful module would all slip past an
// ESLint path rule while breaking the actual property.
//
// Measured, not guessed: the drawing and isotype path data, the boot state
// machine, readiness, diagnostics and the worker drawing's host. Do not raise it
// without knowing what was added; gzipped is what the user waits for, and the
// build prints both. The worker's own code is a separate file and not counted
// here. The history of each raise is in git (`git log -p -- vite.config.ts`).
const INTRO_BUDGET_BYTES = 18_500
// The intro's drawing worker (`src/intro-draw/drawWorker.ts`), which no other
// budget counts: it is a file of its own, created by `new Worker(...)` during
// the opening, so every cold `/` downloads it. The boot's rule applies to it
// too — no dependencies, and a size somebody chose.
const DRAW_WORKER_BUDGET_BYTES = 11_000
// WHAT A COLD `/` ACTUALLY COSTS: every chunk the modulepreload loop in
// `introEntry` links, plus the app and intro entries.
//
// This is not a budget on the app ENTRY CHUNK alone, because that was the wrong
// thing to measure from the day the modulepreload loop landed. The loop injects
// a link for every chunk `isPreloadedOnIndex` accepts, so a new lazy chunk joins
// the initial load automatically, and a budget on the entry cannot see it. Nor
// can it see bytes that merely move: adding `blog.html` as a second HTML entry
// (adr/013) made Rollup hoist React into a shared chunk, and the entry fell by
// two thirds while what a visitor downloads stayed the same.
//
// So the primary gate is the whole closure, and the request count beside it:
// bytes alone would let a new route chunk onto the initial load in silence, and
// a new REQUEST on `/` is the thing worth a human look regardless of its size.
//
// THIS NUMBER DOES NOT GO UP (since 2026-10-16). It was raised seven times in
// five weeks, each time expecting a selective preload loop to fix it, and the
// loop was the wrong lead: `MurciaExperience` is preloaded at low priority and
// compiled off the main thread, so cutting it would only have moved the city
// later. The weight was three, and the three catalogue below fixed it. When
// something new does not fit, make room for it — take something out of this
// closure — rather than raising the line. When it fires, read the itemised list
// in the message: a NEW chunk in the list is a loading decision, an existing one
// growing is app growth, and they do not have the same fix. Content must not
// spend a code budget either: the legal texts live behind the legal panel's
// chunk (src/content/legal.ts).
//
// One exception since, by the user's decision (2026-10-23): Conócenos, the
// services sheet and the sound effects had grown the closure to 1 478 156B
// after the debug tools were taken out of production, and the line moved to
// that measure plus a small margin. The rule above still holds.
//
// The build prints the measured total on every run; the history of each raise
// is in git.
const INITIAL_JS_BUDGET_BYTES = 1_485_000

// Outside production (Vercel Preview, local builds) the closure also carries the
// debug branches the literal cannot fold away, mostly MurciaExperience's debug
// tools and SceneCanvas's. Measured at 18 008B on 2026-11-24 (preview 1 496 793B,
// production 1 478 785B), by the user's decision (2026-11-24). It is not a way
// round the rule above: the production line is the budget, and this allowance
// is not raised to make room for application growth.
const INITIAL_JS_DEBUG_ALLOWANCE_BYTES = 20_000
// Why the requests are counted, and why this many: the blog's header became a
// SECOND dynamic consumer of the corner logo, and Rollup re-signatures every
// module two dynamic entries share — `utils/easing` and `graphics/decoders`
// stopped being duplicated into their importers and became chunks of their own.
// The 404 document did the same to `useRoute`. Neither was new code on `/`: the
// same bytes, cut differently, each costing a request.
//
// A split like that is worth fixing when there is a static edge to remove:
// `logoMotion` came back inside the corner-logo chunk once `CornerLogoLayer`
// stopped statically importing a constant out of it (a three-importing module
// reached for a plain value — the shape the assertion further down warns
// about). The remaining ones are shared-module hoists with no edge to remove.
//
// There is no headroom: `/` makes exactly this many requests, so any new chunk
// on `/` fails here. That is intended to be a decision, not growth.
const INITIAL_JS_REQUEST_BUDGET = 12

// Secondary, and narrow now that the closure above is the real gate: it only
// answers "did a large dependency or the generated dataset land in the ENTRY".
// three.js is no longer this budget's job — it has its own structural assertion
// below, on the emitted chunk graph rather than on a size.
const ENTRY_BUDGET_BYTES = 60_000

// Outside production (Vercel Preview, local builds) the entry also carries the
// debug glue the literal cannot fold away: the `/debug` path check and the lazy
// mount of its console, and the `?menu3d=1` parser in protoMenu3d.ts. Measured
// at 837B on 2026-11-24 (preview 60353B, production 59516B). This allowance
// covers that and nothing else: the production figure above stays the rule, and
// the allowance is not raised to make room for application growth.
const ENTRY_DEBUG_ALLOWANCE_BYTES = 1_000
/**
 * The blog chunk carries the UI, the serializer and the WHOLE post dataset, so
 * it grows with the article library rather than with the code. At three posts it
 * is a rounding error; at fifty it is the thing a reader waits for.
 *
 * A ceiling rather than a target, and deliberately generous: the point is to
 * notice the day the library became the payload, not to police editorial. When
 * it fires, the fix is to split index metadata from article bodies, not to raise
 * the number without reading it.
 */
const BLOG_BUDGET_BYTES = 120_000

/**
 * The chunk that gates READINESS, and the one large chunk nothing budgeted.
 *
 * Everything a visitor waits for on `/` is behind it: the R3F canvas, the render
 * pipeline, the Earth scene, the sky and the space backdrop. `three` is bigger
 * and is deliberately unbudgeted — it is a pinned dependency that changes on a
 * version bump and nothing else, so a byte count on it would measure npm rather
 * than this repository. This one is OURS, it grows with every scene feature, and
 * it is downloaded before anything is drawn.
 *
 * The ceiling is a measured production build plus about 15%: tight enough that a whole new subsystem landing here fires it,
 * loose enough that ordinary scene work does not. It is a CEILING, not a target
 * — when it fires, read the initial-closure total first (it is the primary gate
 * and it moves for a different set of reasons), then decide whether what was
 * added belongs behind a lazy seam. Raising it is fine; raising it without
 * knowing what was added is how a budget stops meaning anything.
 */
const SCENE_BUDGET_BYTES = 285_000

/**
 * The FPS meter, which `?stats=1` asks for and nothing else ever does.
 *
 * `stats.js` ships as a UMD build whose top level is a side-effectful IIFE, so
 * Rollup cannot tree-shake it out of a chunk that imports it: while
 * MurciaDebugTools held a value import, the library shipped to every production
 * visitor behind a boolean that is false there. It is loaded on demand now, and
 * a production build therefore emits no chunk for it at all — which the
 * assertion in assertChunkBudgets turns into an invariant rather than something
 * verified once by hand.
 *
 * Excluded from the preload loop for the same reason the header logo is: a
 * preview build does emit the chunk, and preloading a debug meter on `/` spends
 * a request out of a budget that exists to protect the first paint.
 *
 * Matched on the module rather than the chunk name for the reason given above
 * HEADER_LOGO_MODULE — Vite derives names and they are not stable enough to
 * hardcode. The name happens to be `stats.min` today; that is not the contract.
 */
const STATS_MODULE = 'stats.js/build/stats.min.js'

function isStatsChunk(chunk: OutputChunk): boolean {
  return chunk.moduleIds.some((id) => id.replace(/\\/g, '/').includes(STATS_MODULE))
}

/**
 * The vantage authoring overlay (`?align=1`), loaded on demand by
 * MurciaExperience on debug builds and absent from production. Excluded from
 * the preload loop for the meter's reason: preloading authoring tools on `/`
 * spends first-paint budget on something no visitor opens.
 */
const OBSERVER_DEBUG_MODULE = 'src/experiences/murcia/observer/observerDebug.ts'

function isObserverDebugChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith(OBSERVER_DEBUG_MODULE) === true
}

/**
 * The `/debug` tuning console, loaded on demand by App on that path of a
 * non-production build and absent from production. It used to be a static
 * import, which put it in the app entry of every preview and failed
 * ENTRY_BUDGET_BYTES there. Excluded from the preload loop for the meter's
 * reason: no visitor of `/` opens it.
 */
const DEBUG_PANEL_MODULE = 'src/components/DebugOverlay.tsx'

function isDebugPanelChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith(DEBUG_PANEL_MODULE) === true
}

/**
 * Murcia's ambient traffic (routes, schedule, instancing), imported on demand
 * by MurciaExperience while the city loads during the Earth intro. A cold `/`
 * draws Earth first and has no use for it.
 */
const TRAFFIC_MODULE = 'src/experiences/murcia/traffic/createTraffic.ts'

function isTrafficChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith(TRAFFIC_MODULE) === true
}

/**
 * Chunks that `index.html` modulepreloads: every non-entry chunk in the bundle,
 * except the lazy seams excluded below.
 *
 * ONE PREDICATE, TWO CONSUMERS, and that is the point of extracting it. The
 * loop in `introEntry` emits the links; `assertChunkBudgets` sizes the result.
 * Written twice they could disagree, and a budget that measures a set the HTML
 * does not emit is worse than no budget — it would report a healthy number
 * while the browser downloaded something else.
 *
 * Add `/`'s two entry chunks (the app entry and the intro entry, which are
 * script tags rather than preloads) and this IS the initial JS closure of `/`.
 */
function isPreloadedOnIndex(chunk: OutputChunk): boolean {
  // Legal/preferences UI loads only after a visitor opens a legal document.
  if (isLegalPanelChunk(chunk)) return false
  // The vantage claim loads only for the visitor holding the final vantage point.
  if (isClaimDialogChunk(chunk)) return false
  // The contact form loads on intent: hover or focus on Contacto, or its click.
  if (isContactDialogChunk(chunk)) return false
  if (isHeaderLogoChunk(chunk)) return false
  if (isStatsChunk(chunk)) return false
  if (isObserverDebugChunk(chunk)) return false
  if (isDebugPanelChunk(chunk)) return false
  // The city imports its traffic while it loads, behind the Earth intro.
  if (isTrafficChunk(chunk)) return false
  // The city starts prefetchBlog() on approach; cold / does not need the route.
  if (isBlogRouteChunk(chunk)) return false
  if (isBlogSurfaceChunk(chunk)) return false
  return !chunk.isEntry
}

/**
 * The blog's chrome (`src/blog/BlogSurface.tsx`), shared by the lazy blog route
 * and the 404 entry, so Rollup cuts it as a chunk of its own. `/` reaches it
 * only through `LazyBlog`, the same seam as the route it dresses; preloading it
 * on a cold `/` would spend a request on a header the scene draws its own
 * version of. Excluded for the route's reason, and the static-edge check in
 * assertChunkBudgets keeps this an exclusion of a lazy seam rather than a hole.
 *
 * Matched on the module, not the facade: a chunk Rollup cuts for two importers
 * has no facade, only the modules in it.
 */
function isBlogSurfaceChunk(chunk: OutputChunk): boolean {
  return chunk.moduleIds.some((id) => id.replace(/\\/g, '/').endsWith('src/blog/BlogSurface.tsx'))
}

function isLegalPanelChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith('src/components/LegalPanel.tsx') === true
}

function isClaimDialogChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith('src/components/ClaimDialog.tsx') === true
}

function isContactDialogChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith('src/components/ContactDialog.tsx') === true
}

function isBlogRouteChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith('src/blog/BlogRoute.tsx') === true
}

/**
 * The blog header's 3D mark (`src/blog/headerLogoRuntime.ts`), which `/` has no
 * use for.
 *
 * The scene draws the same logo as an overlay pass on its own canvas (ADR 002)
 * and already preloads the chunks this one shares; the only thing `/` would gain
 * from preloading it is a request. Excluded here rather than raising
 * `INITIAL_JS_REQUEST_BUDGET`, which is what the budget's own failure message
 * tells you to do when a new chunk is genuinely not wanted on `/`.
 *
 * Matched on the source module, like the intro and blog chunks below: Vite
 * derives chunk names and they are not stable enough to hardcode.
 */
const HEADER_LOGO_MODULE = 'src/blog/headerLogoRuntime.ts'

function isHeaderLogoChunk(chunk: OutputChunk): boolean {
  return chunk.facadeModuleId?.replace(/\\/g, '/').endsWith(HEADER_LOGO_MODULE) === true
}

/**
 * No credential may be written to `dist/`.  See `scripts/secretScan.ts` for what
 * is checked and why it is two independent rules rather than one.
 *
 * Placed in `generateBundle` on purpose: it aborts BEFORE anything reaches disk,
 * so a build that would have leaked leaves nothing behind to deploy by accident.
 *
 * It runs in every environment, not only production. A preview deployment is
 * just as public, and a developer who VITE_-prefixes a token should hear about
 * it on the laptop rather than from the build that shipped it.
 */
function assertNoSecrets(): Plugin {
  let env: Record<string, string | undefined> = process.env
  return {
    name: 'vertigo-no-secrets',
    apply: 'build',
    configResolved(config) {
      env = { ...loadEnv(config.mode, config.envDir, ''), ...process.env }
    },
    generateBundle(_options, bundle) {
      const prefixed = publicPrefixedSecrets(env)
      if (prefixed.length > 0) {
        this.error(
          `${prefixed.join(', ')} is VITE_-prefixed, and Vite compiles every VITE_* value ` +
            'into the client bundle. A credential must carry no prefix — read it in ' +
            'scripts/build-content.ts or server/, which run on the build machine.',
        )
        return
      }

      const secrets = scannableSecrets(env)
      if (secrets.length === 0) return

      const files = Object.values(bundle).map((asset) => ({
        name: asset.fileName,
        text:
          asset.type === 'chunk'
            ? asset.code
            : typeof asset.source === 'string'
              ? asset.source
              : Buffer.from(asset.source).toString('latin1'),
      }))

      for (const leak of findSecretLeaks(files, secrets)) {
        // The value is not printed. A build log is not a place to reprint a
        // credential, and the variable name plus the file is the whole fix.
        this.error(
          `the value of ${leak.name} appears in ${leak.file}. It is a credential and this ` +
            'is a public asset — find what put it there (a define, a generated module, an ' +
            'error string that serialized the environment) and stop it. Rotate the value: ' +
            'assume the build that produced this was deployed.',
        )
      }
    },
  }
}

function assertChunkBudgets(): Plugin {
  return {
    name: 'vertigo-chunk-budgets',
    apply: 'build',
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter(
        (c): c is OutputChunk => c.type === 'chunk',
      )

      // Escape hatch for inspecting a failing bundle — the assertion aborts the
      // build before anything is written to dist, which is otherwise the one
      // time you most want to look at the output.
      if (process.env.VERTIGO_SKIP_BUDGETS) {
        for (const c of chunks) {
          this.warn(
            `${c.fileName} entry=${c.isEntry} name=${c.name} ` +
              `size=${Buffer.byteLength(c.code, 'utf8')} imports=[${c.imports.join(' ')}]`,
          )
          // WHERE THE BYTES CAME FROM, not just how many there are. A budget
          // that fires tells you a chunk grew; this tells you which module did
          // it, which is the question you actually have next. Rollup already
          // knows — `renderedLength` is the post-treeshake, pre-minify size of
          // each module's contribution — and printing it here means the answer
          // needs no bundle-analyser dependency and no second build.
          const modules = Object.entries(c.modules)
            .map(([id, m]) => [id.replace(/\\/g, '/'), m.renderedLength] as const)
            .filter(([, size]) => size > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
          for (const [id, size] of modules) {
            this.warn(`    ${String(size).padStart(8)}  ${id.replace(process.cwd().replace(/\\/g, '/'), '')}`)
          }
        }
        return
      }

      // Everything below measures the universe: the drawing, the Earth and the
      // model city, none of which is on `/` while it opens on Murcia.
      if (HOME_SCENE === 'murcia') {
        assertHomeBudgets(this, chunks)
        return
      }

      // Matched on the source module rather than the chunk name: Vite derives
      // entry names from the html script tag and they are not stable enough to
      // hardcode.
      const intro = chunks.find(
        (c) => c.isEntry && c.facadeModuleId?.replace(/\\/g, '/').endsWith('src/intro-draw/boot.ts'),
      )
      if (!intro) {
        this.error(
          'intro boot entry not found — is the script tag still in index.html? ' +
            `Entry chunks present: ${chunks
              .filter((c) => c.isEntry)
              .map((c) => `${c.name} (${c.facadeModuleId ?? 'no facade'})`)
              .join(', ')}`,
        )
        return
      }

      const shared = [...intro.imports, ...intro.dynamicImports]
      if (shared.length > 0) {
        this.error(
          `intro entry must be standalone but imports: ${shared.join(', ')}. ` +
            'Either something in src/intro-draw now depends on app code, or app ' +
            'code statically imports intro-draw and Rollup hoisted a shared chunk.',
        )
      }

      const introSize = Buffer.byteLength(intro.code, 'utf8')
      if (introSize > INTRO_BUDGET_BYTES) {
        this.error(`intro entry is ${introSize}B, over the ${INTRO_BUDGET_BYTES}B budget`)
      }

      // Vite emits a worker as an asset of this bundle, not as a chunk.
      const workers = Object.values(bundle).filter((o) => /(^|\/)drawWorker-[^/]+\.js$/.test(o.fileName))
      if (workers.length !== 1) {
        this.error(
          `expected exactly one drawWorker file, found ${workers.length}. If the worker was ` +
            'renamed or removed, update DRAW_WORKER_BUDGET_BYTES and this lookup with it.',
        )
      }
      const worker = workers[0]
      const workerSize =
        worker.type === 'chunk' ? Buffer.byteLength(worker.code, 'utf8') : Buffer.byteLength(worker.source)
      if (workerSize > DRAW_WORKER_BUDGET_BYTES) {
        this.error(`the intro's draw worker is ${workerSize}B, over the ${DRAW_WORKER_BUDGET_BYTES}B budget`)
      }

      const entry = chunks.find((c) => c.isEntry && c.name === 'index')
      if (!entry) {
        // Previously a silent skip: a missing entry left the size at 0 and every
        // check below it passed. A budget that disappears when its subject does
        // is not a budget.
        this.error(
          'app entry chunk not found (expected the chunk named "index"). ' +
            `Entry chunks present: ${chunks
              .filter((c) => c.isEntry)
              .map((c) => c.name)
              .join(', ')}.`,
        )
        return
      }

      // THREE.JS MUST REACH `/` THROUGH A DYNAMIC IMPORT AND NOTHING ELSE.
      //
      // Asserted on the emitted chunk graph, which is the only place the real
      // property is visible. `manualChunks` pins three to its own chunk
      // unconditionally, so the test that used to live here — "is three still a
      // separate chunk", spelled `!entry.code.includes('BufferGeometry')` — was
      // true by construction and could never fire. Meanwhile the entry carried a
      // static `import ... from "./three-*.js"` for three numeric constants, and
      // nothing noticed.
      //
      // A static edge is not a download. Every modulepreload below fetches three
      // either way; what a static edge adds is EVALUATION — the whole library
      // runs on the main thread before the entry's own body does, and therefore
      // before React renders anything. Measured at t=369ms under a 4x CPU
      // throttle, inside the boot long-task cluster.
      const threeChunk = chunks.find((c) => c.name === 'three')
      if (threeChunk && entry.imports.includes(threeChunk.fileName)) {
        this.error(
          `the app entry statically imports ${threeChunk.fileName}, so all of ` +
            'three.js is evaluated during boot, before React renders. It must be ' +
            'reached through a dynamic import only — LazyScene is the seam. To find ' +
            'the edge: VERTIGO_SKIP_BUDGETS=1 npx vite build, then grep the emitted ' +
            'dist/assets/index-*.js for a static import of the three chunk and trace ' +
            'the binding back. The usual cause is a config module reaching a ' +
            'three-importing module for plain constants — galaxyBandConfig.ts is the ' +
            'fix that pattern takes.',
        )
      }

      // The FPS meter must be ABSENT from a production build and PRESENT
      // everywhere else, and both halves matter. Absent is the security-adjacent
      // half: a value import used to put the whole library in the production
      // chunk. Present is the half that keeps the first honest — if the dynamic
      // import in MurciaDebugTools were ever inlined back, this assertion is
      // what notices, rather than a bundle someone remembers to grep.
      const stats = chunks.filter(isStatsChunk)
      if (IS_PRODUCTION && stats.length > 0) {
        this.error(
          `stats.js is in the production bundle (${stats.map((c) => c.fileName).join(', ')}). ` +
            'It is a development FPS meter and reaches production only through a static ' +
            'import — its UMD wrapper is side-effectful, so Rollup cannot shake it out. ' +
            'MurciaDebugTools must keep importing it dynamically, behind DEBUG_TOOLS_ENABLED.',
        )
      }
      if (!IS_PRODUCTION && stats.length !== 1) {
        this.error(
          `expected exactly one stats.js chunk outside production, found ${stats.length}. ` +
            'If the meter was removed, delete this assertion and isStatsChunk with it; if it ' +
            'was merged into another chunk, the exclusion in isPreloadedOnIndex is excluding ' +
            'nothing and / is preloading a debug meter.',
        )
      }

      // The vantage authoring overlay, on the meter's two rules and for a
      // sharper reason: its chunk carries the authoring anchors, which are
      // enough to solve the vantage pose outright.
      const observerDebug = chunks.filter(isObserverDebugChunk)
      if (IS_PRODUCTION && observerDebug.length > 0) {
        this.error(
          `the vantage authoring overlay is in the production bundle ` +
            `(${observerDebug.map((c) => c.fileName).join(', ')}). It carries the authoring ` +
            'anchors. MurciaExperience must keep importing it dynamically, behind DEBUG_TOOLS_ENABLED.',
        )
      }
      if (!IS_PRODUCTION && observerDebug.length !== 1) {
        this.error(
          `expected exactly one chunk faced by ${OBSERVER_DEBUG_MODULE} outside production, ` +
            `found ${observerDebug.length}. If it was merged into another chunk, the exclusion ` +
            'in isPreloadedOnIndex is excluding nothing and / is preloading authoring tools.',
        )
      }

      // The /debug console, on the same two rules: absent from production,
      // and singular elsewhere so its preload exclusion cannot fail open.
      const debugPanel = chunks.filter(isDebugPanelChunk)
      if (IS_PRODUCTION && debugPanel.length > 0) {
        this.error(
          `the /debug console is in the production bundle ` +
            `(${debugPanel.map((c) => c.fileName).join(', ')}). App must keep importing it ` +
            'dynamically, behind DEBUG_TOOLS_ENABLED.',
        )
      }
      if (!IS_PRODUCTION && debugPanel.length !== 1) {
        this.error(
          `expected exactly one chunk faced by ${DEBUG_PANEL_MODULE} outside production, ` +
            `found ${debugPanel.length}. If it was merged into another chunk, the exclusion ` +
            'in isPreloadedOnIndex is excluding nothing and / is preloading the debug console.',
        )
      }

      // A guard on the guard: `isPreloadedOnIndex` excludes the header-logo
      // chunk by its source module, and an exclusion that stops matching fails
      // OPEN — `/` would quietly start preloading the blog's 3D mark and the
      // request budget would absorb it as ordinary growth. Assert the chunk is
      // there and singular instead.
      const headerLogo = chunks.filter(isHeaderLogoChunk)
      if (headerLogo.length !== 1) {
        this.error(
          `expected exactly one chunk faced by ${HEADER_LOGO_MODULE}, found ${headerLogo.length}. ` +
            'If it was renamed, merged away or deleted, isPreloadedOnIndex is excluding ' +
            "nothing and / is preloading the blog header's 3D mark. Fix the path there, or " +
            'remove both if the feature is gone.',
        )
      }

      // Matched on the source module, like every other chunk here: Vite derives
      // the name from the lazy import's specifier and it is not a contract.
      const scene = chunks.find((c) =>
        c.moduleIds.some((id) => id.replace(/\\/g, '/').endsWith('src/components/SceneCanvas.tsx')),
      )
      if (!scene) {
        // A budget that disappears when its subject does is not a budget — the
        // lesson the app-entry lookup above already records.
        this.error(
          'the SceneCanvas chunk was not found. If it was renamed, fix the module path ' +
            'here; if the canvas is no longer lazily loaded, the readiness path changed ' +
            'shape and this budget needs rewriting rather than deleting.',
        )
      } else {
        const sceneSize = Buffer.byteLength(scene.code, 'utf8')
        if (sceneSize > SCENE_BUDGET_BYTES) {
          this.error(
            `the scene chunk (${scene.fileName}) is ${sceneSize}B, over the ` +
              `${SCENE_BUDGET_BYTES}B budget by ${sceneSize - SCENE_BUDGET_BYTES}B. ` +
              'Everything a visitor waits for on / is in here. Read the initial-closure ' +
              'total below first, then decide whether what was added belongs behind a ' +
              'lazy seam rather than raising the number.',
          )
        }
      }

      const entrySize = Buffer.byteLength(entry.code, 'utf8')
      const entryBudget = IS_PRODUCTION
        ? ENTRY_BUDGET_BYTES
        : ENTRY_BUDGET_BYTES + ENTRY_DEBUG_ALLOWANCE_BYTES
      if (entrySize > entryBudget) {
        this.error(
          `app entry is ${entrySize}B, over the ${entryBudget}B budget ` +
            (IS_PRODUCTION
              ? ''
              : `(${ENTRY_BUDGET_BYTES}B plus ${ENTRY_DEBUG_ALLOWANCE_BYTES}B of debug glue outside production) `) +
            `— over by ${entrySize - entryBudget}B. This is a SECONDARY guard: ` +
            'three.js has its own structural assertion above, so what this catches is a ' +
            'large dependency or a generated dataset landing in the entry itself. Read ' +
            'the initial-closure total first — if that is healthy, the bytes only moved ' +
            'into the entry rather than being newly added.',
        )
      }

      // ── THE PRIMARY GATE: what a cold `/` actually downloads ──
      //
      // Not one chunk. The modulepreload loop in `introEntry` emits a link for
      // every chunk `isPreloadedOnIndex` accepts, so the browser has all of them
      // in flight before the app entry has finished evaluating. Add the two
      // script tags `/` carries (the app entry and the intro entry) and this is
      // the whole initial JS closure.
      //
      // Deliberately shares `isPreloadedOnIndex` with the loop that emits the
      // links. Blog-only and debug exclusions are defined in that predicate;
      // the static-edge check below prevents an exclusion from hiding a load.
      const initial = chunks.filter((c) => isPreloadedOnIndex(c) || c === entry || c === intro)
      // Exclusions must remain real lazy seams, not hide a static dependency
      // from the budget. Check every edge in the initial closure.
      const initialFiles = new Set(initial.map((c) => c.fileName))
      for (const chunk of initial) {
        for (const dependency of chunk.imports) {
          if (chunks.some((c) => c.fileName === dependency) && !initialFiles.has(dependency)) {
            this.error(`initial chunk ${chunk.fileName} statically imports excluded ${dependency}`)
          }
        }
      }
      if (chunks.filter(isBlogRouteChunk).length !== 1) {
        this.error('expected exactly one lazy BlogRoute chunk; review the initial preload policy')
      }
      // The other exclusions by source module, guarded the same way: one that
      // stops matching fails OPEN, and `/` starts preloading what was meant to
      // wait for the visitor's intent.
      for (const [label, isExcluded] of [
        ['src/components/LegalPanel.tsx', isLegalPanelChunk],
        ['src/components/ClaimDialog.tsx', isClaimDialogChunk],
        ['src/components/ContactDialog.tsx', isContactDialogChunk],
        ['src/blog/BlogSurface.tsx', isBlogSurfaceChunk],
        [TRAFFIC_MODULE, isTrafficChunk],
      ] as const) {
        const found = chunks.filter(isExcluded).length
        if (found !== 1) {
          this.error(
            `expected exactly one chunk for ${label}, found ${found}. If it was renamed, merged ` +
              'away or deleted, isPreloadedOnIndex is excluding nothing: fix the match there, ' +
              'or remove the exclusion and this entry if the module is gone.',
          )
        }
      }
      const counted = initial
        .map((c) => ({ name: c.fileName, bytes: Buffer.byteLength(c.code, 'utf8') }))
        .sort((a, b) => b.bytes - a.bytes)
      const initialBytes = counted.reduce((n, c) => n + c.bytes, 0)

      // Itemised, because the total alone does not say what to do about it. A
      // NEW name in this list is a loading decision — something became reachable
      // from `/` that was not before — and an existing name growing is app
      // growth. They do not have the same fix, and the list is what tells them
      // apart at a glance.
      const itemised = counted.map((c) => `    ${String(c.bytes).padStart(9)}  ${c.name}`).join('\n')

      const initialBudget = IS_PRODUCTION
        ? INITIAL_JS_BUDGET_BYTES
        : INITIAL_JS_BUDGET_BYTES + INITIAL_JS_DEBUG_ALLOWANCE_BYTES
      if (initialBytes > initialBudget) {
        this.error(
          `initial JS for / is ${initialBytes}B over ${counted.length} requests, past the ` +
            `${initialBudget}B budget ` +
            (IS_PRODUCTION
              ? ''
              : `(${INITIAL_JS_BUDGET_BYTES}B plus ${INITIAL_JS_DEBUG_ALLOWANCE_BYTES}B of debug code outside production) `) +
            `by ${initialBytes - initialBudget}B.\n` +
            `  counted (every non-entry chunk, plus the app and intro entries):\n${itemised}\n` +
            '  A new name here is a loading decision; an existing one growing is app growth.\n' +
            '  Since 2026-10-16 this budget is not raised: make room by taking something out.',
        )
      }

      if (counted.length > INITIAL_JS_REQUEST_BUDGET) {
        this.error(
          `initial JS for / is ${counted.length} requests, past the ` +
            `${INITIAL_JS_REQUEST_BUDGET} allowed (${initialBytes}B total).\n` +
            `  counted (every non-entry chunk, plus the app and intro entries):\n${itemised}\n` +
            '  A chunk joins this set the moment it exists — the modulepreload loop in ' +
            'introEntry takes every non-entry chunk. If the new one is not wanted on / at ' +
            'all, exclude it there rather than raising this number.',
        )
      }

      // The blog rides its own chunk, and its size is the library rather than
      // the code. Matched on the source module, like the intro entry above,
      // because chunk names are derived and not stable enough to hardcode.
      const blog = chunks.find((c) =>
        c.facadeModuleId?.replace(/\\/g, '/').endsWith('src/blog/BlogRoute.tsx'),
      )
      const blogSize = blog ? Buffer.byteLength(blog.code, 'utf8') : 0
      if (blog && blogSize > BLOG_BUDGET_BYTES) {
        this.error(
          `blog chunk is ${blogSize}B, over the ${BLOG_BUDGET_BYTES}B budget. This chunk ` +
            'carries every article body, so it grows with the content: check whether the ' +
            'library outgrew the payload before raising the number.',
        )
      }

      // Compressed is what the user actually waits for, so report that alongside
      // the raw figures the budgets assert on. Raw is what is asserted because it
      // moves only when the payload does; a brotli number also moves when the
      // compressor's view of the text changes, which is noise in a gate.
      const gz = (code: string) => gzipSync(Buffer.from(code, 'utf8')).length
      const initialBr = initial.reduce(
        (n, c) => n + brotliCompressSync(Buffer.from(c.code, 'utf8')).length,
        0,
      )
      this.info(
        `chunk budgets ok — initial JS for / ${initialBytes}B (${initialBr}B br) over ` +
          `${counted.length} requests, budget ${initialBudget}B/` +
          `${INITIAL_JS_REQUEST_BUDGET}; intro ${introSize}B (${gz(intro.code)}B gz), ` +
          `draw worker ${workerSize}B, ` +
          `app entry ${entrySize}B/${entryBudget}B (${gz(entry.code)}B gz)` +
          `${blog ? `, blog ${blogSize}B (${gz(blog.code)}B gz)` : ''}`,
      )
    },
  }
}

/**
 * Serves `/blog` and `/blog/<slug>` from `blog.html` in dev and preview, the way
 * `vercel.json` does in production.
 *
 * Without this the two disagree about the one thing the blog depends on: the
 * PATHNAME. `parseRoute` reads `/blog` and `/blog/<slug>`; a dev server handing
 * back `/blog.html` parses as the site route and the blog renders nothing. That
 * failure is silent — a blank page, no console error — and it would also mean
 * every e2e assertion ran against a URL production never serves.
 *
 * Deliberately a REWRITE and not a redirect, again matching Vercel: the address
 * bar must keep saying `/blog/<slug>`, because that is what the application
 * routes on and what a reader copies.
 *
 * ── And it defers to a real file, which is the half that is easy to miss ──
 *
 * Vercel resolves a request against the filesystem BEFORE applying a rewrite, so
 * a prerendered `dist/blog/<slug>/index.html` wins and the rewrite fires only for
 * slugs that have no shell. Middleware runs BEFORE static serving, so a rewrite
 * that did not check would shadow every shell in `vite preview` — the shells
 * would be dead files locally, e2e would assert against the unfilled document,
 * and the difference would only appear in production.
 *
 * In dev there is no `dist/`, so nothing is found and everything rewrites, which
 * is correct: there are no shells to defer to.
 */
function blogRouting(): Plugin {
  interface RequestLike {
    url?: string
  }
  interface ServerLike {
    middlewares: {
      use: (fn: (req: RequestLike, res: unknown, next: () => void) => void) => void
    }
  }
  const middleware =
    (deferToFiles: boolean) =>
    (server: ServerLike): void => {
      server.middlewares.use((req, _res, next) => {
        const target = blogRewrite(req.url, (fileName) =>
          deferToFiles && fs.existsSync(path.join('dist', fileName)),
        )
        if (target !== null) req.url = target
        next()
      })
    }
  return {
    name: 'vertigo-blog-routing',
    // Dev has no dist/ and therefore no shells; preview must defer to them.
    configureServer: middleware(false),
    configurePreviewServer: middleware(true),
  }
}

/**
 * Serves `POST /api/audit` and `POST /api/contact` in dev and preview, the way
 * Vercel serves `api/*.ts` in production.
 *
 * ── Why this has to exist ──
 *
 * `playwright.config.ts` runs `npm run preview` — `vite preview`, not
 * `vercel dev`. Without this middleware the e2e suite could only ever stub the
 * endpoint with `page.route`, which proves the client can parse a fixture and
 * proves nothing about the handler. With it, the same `server/endpoint.ts` that
 * answers in production answers the suite, and `npm run dev` exercises the real
 * validation instead of a mock.
 *
 * ── Why it does no path parsing whatsoever ──
 *
 * Unlike blogRouting's validated shell candidates, API routes need no slug
 * parsing: two literal strings, compared with `===`, after the query is
 * dropped. No request path ever touches the filesystem here.
 *
 * The handler is imported DYNAMICALLY, so loading this config never depends on
 * `src/content/generated/` existing — and a failure inside it surfaces as a
 * request that failed rather than as a dev server that would not start.
 */
function apiRouting(): Plugin {
  const ROUTES: Record<string, 'audit' | 'contact' | 'view' | 'claim'> = {
    '/api/audit': 'audit',
    '/api/contact': 'contact',
    '/api/view': 'view',
    '/api/claim': 'claim',
  }
  /** Mirrors BODY_LIMIT_BYTES in server/endpoint.ts. */
  const BODY_LIMIT = 16 * 1024

  interface RequestLike {
    url?: string
    method?: string
    headers: Record<string, string | string[] | undefined>
    on: (event: string, listener: (chunk: Buffer) => void) => void
    destroy: () => void
  }
  interface ResponseLike {
    statusCode: number
    setHeader: (name: string, value: string) => void
    end: (body?: string) => void
  }
  interface ServerLike {
    middlewares: {
      use: (fn: (req: RequestLike, res: ResponseLike, next: () => void) => void) => void
    }
  }

  /** Collects the body, refusing past the cap rather than buffering it all. */
  function readBody(req: RequestLike): Promise<string | null> {
    return new Promise((resolve) => {
      const chunks: Buffer[] = []
      let size = 0
      req.on('data', (chunk) => {
        size += chunk.length
        if (size > BODY_LIMIT) {
          req.destroy()
          resolve(null)
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
      req.on('error', () => resolve(null))
    })
  }

  const middleware = (server: ServerLike): void => {
    server.middlewares.use((req, res, next) => {
      const [pathname] = (req.url ?? '').split('?')
      const kind = ROUTES[pathname]
      if (kind === undefined) {
        next()
        return
      }

      void (async () => {
        const body = req.method === 'POST' ? await readBody(req) : null
        if (req.method === 'POST' && body === null) {
          res.statusCode = 400
          res.setHeader('content-type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ ok: false, code: 'malformed' }))
          return
        }

        const headers = new Headers()
        for (const [name, value] of Object.entries(req.headers)) {
          if (typeof value === 'string') headers.set(name, value)
          else if (Array.isArray(value)) headers.set(name, value.join(', '))
        }

        const request = new Request('http://localhost' + (req.url ?? '/'), {
          method: req.method ?? 'GET',
          headers,
          ...(body === null ? {} : { body }),
        })
        let response: Response
        if (kind === 'view' || kind === 'claim') {
          const { respondView, respondClaim } = await import('./server/view/respond')
          response = await (kind === 'view' ? respondView : respondClaim)(request, process.env)
        } else {
          const { respond } = await import('./server/endpoint')
          response = await respond(kind, request, process.env)
        }

        res.statusCode = response.status
        response.headers.forEach((value, name) => res.setHeader(name, value))
        res.end(await response.text())
      })()
    })
  }

  return {
    name: 'vertigo-api-routing',
    configureServer: middleware,
    configurePreviewServer: middleware,
  }
}

const INTRO_ENTRY = 'src/intro-draw/boot.ts'

/** The two entries `/` can have (`src/home/homeScene.ts`). */
const HOME_ENTRIES = { universe: '/src/main.tsx', murcia: '/src/home/main.tsx' } as const
const UNIVERSE_REGION = /[ \t]*<!--vertigo:universe:start-->[\s\S]*?<!--vertigo:universe:end-->\n/

/**
 * Points index.html at the world `/` opens on. The document is one, with the
 * same head, h1 and noscript: only the entry changes, and with Murcia the
 * Earth's preloads give way to the loading plates (`src/home/loading/plates.ts`),
 * painted by the document itself before any script arrives.
 */
function homeScene(): Plugin {
  return {
    name: 'vertigo-home-scene',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (HOME_SCENE === 'universe' || isBlogDocument(ctx.path) || isNotFoundDocument(ctx.path)) return html
        if (!UNIVERSE_REGION.test(html) || !html.includes(HOME_ENTRIES.universe)) {
          throw new Error('[vertigo-home-scene] index.html lost its universe markers or its entry script')
        }
        return html
          .replace(UNIVERSE_REGION, () => `${platePreloads()}    <style>${plateStyle()}</style>\n`)
          // Seen until React's first commit clears the root and puts the same picture in its place.
          .replace('<div id="root">', `<div id="root">\n    <div class="home-first">${WAIT_MARKUP}</div>`)
          .replace(HOME_ENTRIES.universe, HOME_ENTRIES.murcia)
      },
    },
  }
}

const CITY_MODULE = 'src/city/createCity.ts'
const isCityChunk = (chunk: OutputChunk): boolean =>
  chunk.moduleIds.some((id) => id.replace(/\\/g, '/').endsWith(CITY_MODULE))

/** three and the city, fetched while the page's own entry runs and evaluated only when it asks for them. */
function cityPreloads(bundle: OutputBundle | undefined): HtmlTagDescriptor[] {
  const code = Object.values(bundle ?? {})
    .filter((chunk): chunk is OutputChunk => chunk.type === 'chunk' && (chunk.name === 'three' || isCityChunk(chunk)))
    .map((chunk): HtmlTagDescriptor => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${chunk.fileName}` }, injectTo: 'head' }))
  if (!code.length) return []
  // The two pictures of the screen it opens on. The packed city is asked for by its worker, which this could not serve.
  const narrow = `(max-device-width: ${TELEPHONE - 0.02}px), (max-device-height: ${TELEPHONE - 0.02}px)`
  const pictures = [true, false].flatMap((small) => picturesFor('/city/', small).map((href): HtmlTagDescriptor => (
    { tag: 'link', attrs: { rel: 'preload', as: 'image', type: 'image/webp', media: small ? narrow : `(min-device-width: ${TELEPHONE}px) and (min-device-height: ${TELEPHONE}px)`, href }, injectTo: 'head' }
  )))
  return [...code, ...pictures]
}

/** What `/` may weigh while it opens on Murcia. Raw bytes, like every budget here. */
const HOME_BUDGETS = { entry: 260_000, city: 430_000, initial: 1_340_000 } as const

function assertHomeBudgets(context: { error(message: string): never; info(message: string): void }, chunks: OutputChunk[]): void {
  const entry = chunks.find((c) => c.isEntry && c.name === 'index')
  const three = chunks.find((c) => c.name === 'three'), city = chunks.find(isCityChunk)
  if (!entry || !three || !city) {
    return context.error(`home budgets: expected the index entry, three and ${CITY_MODULE}; one of them is gone or was merged away`)
  }
  // Everything the entry pulls in statically runs before the page paints.
  const byName = new Map(chunks.map((c) => [c.fileName, c]))
  const closure = new Set<OutputChunk>()
  const walk = (chunk: OutputChunk): void => {
    if (closure.has(chunk)) return
    closure.add(chunk)
    for (const file of chunk.imports) { const next = byName.get(file); if (next) walk(next) }
  }
  walk(entry)
  if (closure.has(three) || closure.has(city)) {
    return context.error('home budgets: the entry reaches three.js or the city statically. They are for a dynamic import in MurciaHome.tsx.')
  }
  const size = (list: Iterable<OutputChunk>): number => [...list].reduce((n, c) => n + Buffer.byteLength(c.code, 'utf8'), 0)
  const sizes = { entry: size(closure), city: size([city]), initial: size(new Set([...closure, three, city])) }
  for (const key of ['entry', 'city', 'initial'] as const) {
    if (sizes[key] > HOME_BUDGETS[key]) {
      return context.error(`home budgets: ${key} is ${sizes[key]}B, over ${HOME_BUDGETS[key]}B. Take something out or behind a lazy seam.`)
    }
  }
  context.info(`home budgets ok: entry ${sizes.entry}B, city ${sizes.city}B, initial ${sizes.initial}B`)
}

// The boot script cannot simply sit in index.html: Vite concatenates every
// module script in a document into ONE entry chunk, which would bundle the
// drawing together with the app and defeat the whole point. So it is a separate
// Rollup input, and its tag is injected — head-prepend, because module scripts
// execute in document order and this one must define window.__vertigoIntro
// before the app chunk runs.
function introEntry(): Plugin {
  return {
    name: 'vertigo-intro-entry',
    config: () => ({
      build: {
        rollupOptions: {
          // Four inputs. The blog one is the whole of adr/013: /blog is its
          // own document, so a cold reader never receives the intro script, the
          // scene modulepreloads or 2.43 MB of Earth textures. Making that an
          // absence rather than a set of guards is the point. The 404 document
          // is the same shape for the same reason, and Vercel serves it by
          // name for any path nothing else answers.
          input: {
            index: 'index.html',
            blog: 'blog.html',
            notFound: '404.html',
            // The drawing opens the universe, and nothing else.
            ...(HOME_SCENE === 'universe' ? { intro: INTRO_ENTRY } : {}),
          },
        },
      },
    }),
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        // blog.html gets NONE of this: no intro script, and no modulepreload for
        // three, the scene or Murcia. It is a 2D document and the reader is
        // here to read. The build asserts the result — see assertChunkBudgets.
        // 404.html is the same kind of document.
        if (isBlogDocument(ctx.path) || isNotFoundDocument(ctx.path)) return []
        if (HOME_SCENE === 'murcia') return cityPreloads(ctx.bundle)

        // LINKED, not inlined — and that was measured rather than assumed.
        //
        // Inlining the chunk into the document is the obvious next move here:
        // the standalone assertion above means it has no imports to resolve, so
        // it would cost one fewer request for the one asset whose entire job is
        // to be first. It was built and A/B'd, 5 runs a side, median time to the
        // first drawn frame, 4x CPU throttle:
        //
        //     wifi   30Mbps  40ms RTT    linked  362ms   inlined  355ms
        //     4G      9Mbps 170ms RTT    linked  630ms   inlined  633ms
        //     Fast3G 1.6Mbps 150ms RTT   linked  714ms   inlined  731ms
        //     Slow3G  400kbps 400ms RTT  linked 1789ms   inlined 1841ms
        //
        // It loses, and it loses hardest on the connections it was meant to
        // help. The reasoning it was based on — "6KB took 313ms to arrive, so
        // the request is the bottleneck" — misreads the waterfall: the preload
        // scanner finds this tag while the document is still parsing and fetches
        // it in parallel at High priority, so it lands at about the moment the
        // HTML finishes anyway. What IS on the critical path is the document,
        // and inlining adds ~6KB gzipped to it.
        //
        // Dev has no bundle and serves from source; build looks up the hash.
        let src = `/${INTRO_ENTRY}`
        if (ctx.bundle) {
          const chunk = Object.values(ctx.bundle).find(
            (c): c is OutputChunk =>
              c.type === 'chunk' &&
              c.isEntry &&
              !!c.facadeModuleId?.replace(/\\/g, '/').endsWith(INTRO_ENTRY),
          )
          if (!chunk) throw new Error(`[vertigo] ${INTRO_ENTRY} produced no entry chunk`)
          src = `/${chunk.fileName}`
        }

        const tags: HtmlTagDescriptor[] = [
          { tag: 'script', attrs: { type: 'module', src }, injectTo: 'head-prepend' },
        ]

        // modulepreload the scene chunks.
        //
        // This is the ONLY tool that separates the two concerns properly:
        // it fetches and compiles without evaluating. Starting the dynamic
        // import earlier would not do it — `import()` evaluates as soon as the
        // graph resolves, so awaiting its promise later defers your USE of the
        // module, not all of three.js executing on the main thread.
        //
        // So: the network request happens here, at first parse, in parallel
        // with the app chunk; evaluation still happens when LazyScene calls
        // import(), two frames after the drawing has painted.
        if (ctx.bundle) {
          for (const chunk of Object.values(ctx.bundle)) {
            if (chunk.type !== 'chunk' || !isPreloadedOnIndex(chunk)) continue
            // Not all of these are wanted equally soon. modulepreload is High
            // priority by default, so the chunks for a world the visitor cannot
            // reach until they click a marker were competing for bandwidth with
            // the ones the first frame after the intro actually needs. Nothing
            // here is needed DURING P0 at all — the point of the split is to
            // fetch without evaluating — but the queue still has an order.
            // BlogRoute is excluded entirely: the city prefetches it on approach.
            const deferred = /MurciaExperience|disposal/.test(chunk.fileName)
            tags.push({
              tag: 'link',
              attrs: {
                rel: 'modulepreload',
                crossorigin: true,
                href: `/${chunk.fileName}`,
                ...(deferred ? { fetchpriority: 'low' } : {}),
              },
              injectTo: 'head',
            })
          }
        }
        return tags
      },
    },
  }
}

// Where this build is going, decided here and nowhere else.
//
// VERCEL_ENV is 'production' | 'preview' | 'development' and is available at
// BUILD time (Vercel: System environment variables). Vite projects get the
// VITE_-prefixed copy, so both are read — the unprefixed one is what a `vercel
// build` locally provides, the prefixed one is what the docs promise for Vite.
// Anything else, including a plain `npm run build` on a laptop, is development.
//
// Except on Vercel itself, where guessing is refused: VERCEL=1 is always set,
// and a missing VERCEL_ENV means system environment variables are not exposed —
// a production deployment would ship the debug console and a Disallow robots.
if (process.env.VERCEL && !process.env.VERCEL_ENV) {
  throw new Error(
    '[vertigo] VERCEL is set but VERCEL_ENV is not — enable "Automatically expose System ' +
      'Environment Variables" in the Vercel project settings.',
  )
}

// The budget escape hatch is for inspecting a failing bundle locally. It skips
// every assertion in assertChunkBudgets, the structural ones included, and still
// writes dist/ — on Vercel that is a deployment nothing checked.
if (process.env.VERCEL && process.env.VERTIGO_SKIP_BUDGETS) {
  throw new Error(
    '[vertigo] VERTIGO_SKIP_BUDGETS is set on Vercel. It skips every bundle assertion and ' +
      "is for local inspection only — remove it from the project's environment variables.",
  )
}

// And an unrecognised value is refused as well, because the comparison below is
// `=== 'production'` and anything else — `Production`, `prod` — reads as "not
// production" and ships the debug console with a Disallow robots.txt out of a
// deployment that believed it was live. So is a build environment written in a
// `.env` file, which this config cannot see but content:build and
// check:publication can. The rule is shared with both (scripts/buildEnvironment.ts).
const ENV_PROBLEM = buildEnvironmentProblem(process.env, process.cwd())
if (ENV_PROBLEM) throw new Error(`[vertigo] Refusing to build: ${ENV_PROBLEM}`)
const BUILD_ENV = resolveBuildEnvironment(process.env).value
const IS_PRODUCTION = BUILD_ENV === 'production'

// The canonical origin. VERCEL_PROJECT_PRODUCTION_URL is set on every
// deployment INCLUDING previews and always names the production domain, which
// is exactly what a canonical link and og:url need — a preview must point at
// production, never at itself, or it competes with the real page in the index.
// It follows a custom domain automatically once one is attached, so this needs
// no edit at that point.
const PRODUCTION_ORIGIN = `https://${
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'vertigo-marketing-web.vercel.app'
}`

/**
 * Search-engine surface: robots.txt, sitemap.xml, canonical, og:url, and a
 * noindex on anything that is not production.
 *
 * robots.txt has to be GENERATED rather than committed to public/, because it
 * must differ between production and preview and a static file cannot. Preview
 * deployments are shared as links and would otherwise be crawled, indexed, and
 * left competing with the real site — which is slow and awkward to undo.
 *
 * The meta noindex is deliberate duplication: robots.txt is a crawl directive,
 * not an index directive, and a preview URL that gets linked from anywhere can
 * be indexed without ever being crawled. The meta tag is what actually says no.
 */
function seoAssets(): Plugin {
  return {
    name: 'vertigo-seo-assets',
    apply: 'build',
    generateBundle() {
      for (const file of seoFiles(BLOG_POSTS, { origin: PRODUCTION_ORIGIN, production: IS_PRODUCTION })) {
        this.emitFile({ type: 'asset', ...file })
      }
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        // The 404 document is canonical for nothing and carries its own
        // `noindex` in the source; a canonical of `/` on it would tell a crawler
        // the home page is what it found at a dead URL.
        if (isNotFoundDocument(ctx.path)) return []
        // Each document declares its own canonical. blog.html's is /blog, and
        // the per-post shells rewrite it to /blog/<slug> in blogRoutes below —
        // which is why the exact string emitted here is also an anchor there.
        const self = documentCanonical(ctx.path, PRODUCTION_ORIGIN)
        const tags: HtmlTagDescriptor[] = [
          { tag: 'link', attrs: { rel: 'canonical', href: self }, injectTo: 'head' },
          { tag: 'meta', attrs: { property: 'og:url', content: self }, injectTo: 'head' },
        ]
        if (!IS_PRODUCTION) {
          tags.push({
            tag: 'meta',
            attrs: { name: 'robots', content: 'noindex, nofollow' },
            injectTo: 'head',
          })
        }
        return tags
      },
    },
  }
}

/**
 * The title, description, share image and favicon of `/` and `/blog`, from
 * «Ajustes del sitio» (`content/collections/siteSeo.collection.ts`), and the
 * home page's static h1 (`homeHeadline`, from `SITE_SETTINGS`).
 *
 * Both documents mark the block with the seo markers, and the whole block is
 * replaced rather than tag by tag, so an edit that breaks the anchor fails the
 * build instead of shipping the fallback copy unnoticed. blog.html keeps its
 * markers: blogRoutes cuts every post's head from the same region afterwards.
 * The favicon swap lands in blog.html before blogRoutes copies it, so every
 * post shell inherits it.
 */
function siteHead(): Plugin {
  return {
    name: 'vertigo-site-head',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const seo = SITE_SEO[0]
        if (seo === undefined) throw new Error('[site head] SITE_SEO is empty; run npm run content:build')
        const urls = { origin: PRODUCTION_ORIGIN }
        // The 404 document has no seo region (its head is fixed and noindex),
        // and replaceRegion fails loudly on a document without markers. Only
        // the favicon is the site's to swap there.
        let out = isNotFoundDocument(ctx.path)
          ? html
          : isBlogDocument(ctx.path)
            ? replaceRegion(html, blogIndexRegion(seo.blog, urls), ctx.path)
            : replaceRegion(html, pageHead(seo.home, urls), ctx.path)
        // The home page's h1, in its body. From SITE_SETTINGS rather than
        // SITE_SEO because React renders the same two strings at runtime.
        if (!isNotFoundDocument(ctx.path) && !isBlogDocument(ctx.path)) {
          const settings = SITE_SETTINGS[0]
          if (settings === undefined) throw new Error('[site head] SITE_SETTINGS is empty; run npm run content:build')
          out = replaceHeadline(out, homeHeadline(settings), ctx.path)
        }
        // The body a reader or crawler without JavaScript gets (G2): the blog
        // and every post, by title. blog.html carries it into every post shell.
        if (!isNotFoundDocument(ctx.path)) out = replaceNoscript(out, noscriptRegion(BLOG_POSTS), ctx.path)
        if (seo.favicon !== undefined) out = replaceFavicon(out, seo.favicon, ctx.path)
        return out
      },
    },
  }
}

/**
 * Emits one static document per blog post, so a crawler and a social scraper get
 * a correct `<head>` without running any JavaScript.
 *
 * ── The emitted tree mirrors the public URLs ──
 *
 *   dist/blog.html                     the SPA document; the rewrite fallback
 *   dist/blog/index.html               /blog
 *   dist/blog/<slug>/index.html        /blog/<slug>
 *
 * Vercel resolves a request against the filesystem BEFORE applying a rewrite, so
 * a known slug is served its own prerendered head and the `/blog/:slug` rewrite
 * never fires for it. The rewrite survives only for slugs that do not exist,
 * which is exactly the case that should reach the SPA and render "Entrada no
 * encontrada" at HTTP 200.
 *
 * An earlier revision of this emitted `dist/blog/<slug>.html` while the rewrite
 * pointed at `blog.html`; the two designs never met, so every shell was a dead
 * file and every article silently fell through to the unfilled document. Hence
 * the assertion below that every post has a directory and nothing else does.
 *
 * ── closeBundle, not generateBundle ──
 *
 * Vite's own HTML transform runs inside its `generateBundle`, and racing it is
 * the single thing here most likely to work on one machine and fail on Vercel.
 * `closeBundle` runs after everything is on disk. Boring and predictable.
 */
function blogRoutes(): Plugin {
  return {
    name: 'vertigo-blog-routes',
    apply: 'build',
    closeBundle() {
      const outDir = 'dist'
      const shellPath = path.join(outDir, 'blog.html')
      if (!fs.existsSync(shellPath)) {
        // An ABORTED build looks exactly like a missing input from here, and
        // this hook runs either way — Vite closes the bundle in a finally. When
        // a budget assertion upstream stopped the build, nothing was written at
        // all, and erroring here replaced that plugin's message with a question
        // about Rollup inputs. The real failure was invisible in the log.
        //
        // index.html is the tell: it comes from the same write, so if it is
        // missing too the build produced nothing and something upstream has
        // already reported why.
        if (!fs.existsSync(path.join(outDir, 'index.html'))) return
        this.error('[blog shells] dist/blog.html was not emitted — is blog.html still a Rollup input?')
        return
      }
      const shell = fs.readFileSync(shellPath, 'utf8')

      try {
        const documents = blogDocuments(shell, BLOG_POSTS, PRODUCTION_ORIGIN)
        for (const document of documents) {
          const target = path.join(outDir, document.fileName)
          fs.mkdirSync(path.dirname(target), { recursive: true })
          fs.writeFileSync(target, document.source)
        }
        const actual = fs.readdirSync(path.join(outDir, 'blog'), { withFileTypes: true })
          .filter((entry) => entry.isDirectory()).map((entry) => entry.name)
        const problems = blogTreeProblems(BLOG_POSTS, actual)
        if (problems.length) throw new Error('[blog shells] ' + problems.join('; '))
      } catch (error) {
        this.error(String(error instanceof Error ? error.message : error))
        return
      }

      this.info(`blog shells ok — ${BLOG_POSTS.length} post(s) + /blog`)
    },
  }
}

function publicationHygiene(): Plugin {
  let output = ''
  let publicDir = ''
  let env: Record<string, string | undefined> = process.env
  let written = false
  return {
    name: 'vertigo-publication-hygiene',
    apply: 'build',
    configResolved(config) {
      output = path.resolve(config.root, config.build.outDir)
      publicDir = config.publicDir || ''
      env = { ...loadEnv(config.mode, config.envDir, ''), ...process.env }
    },
    buildStart() { written = false },
    // Public assets join the bundle BEFORE assertNoSecrets inspects it.
    // Vite's default copy bypasses generateBundle and ignores .gitignore.
    generateBundle() {
      if (!publicDir || !fs.existsSync(publicDir)) return
      for (const file of listFiles(publicDir)) {
        const fileName = path.relative(publicDir, file).replace(/\\/g, '/')
        if (isPublicAsset(fileName)) this.emitFile({ type: 'asset', fileName, source: fs.readFileSync(file) })
      }
    },
    writeBundle() { written = true },
    closeBundle: {
      sequential: true,
      handler() {
        // Never inspect or rewrite an old dist after an aborted/no-write build.
        if (!written) return
        for (const file of listFiles(output).filter((file) => file.endsWith('.html'))) {
          const html = fs.readFileSync(file, 'utf8')
          fs.writeFileSync(file, stripHtmlComments(html))
        }
        verifyPublication(output, env, IS_PRODUCTION)
        this.info('publication hygiene ok — HTML, public assets and credentials checked')
      },
    },
  }
}

// R3F's `<Canvas>` registers the whole three namespace on mount — `extend(THREE)`,
// with no option to turn it off — and that one reference kept all of three in
// the `three` chunk, used or not. The app registers what its JSX uses instead
// (src/graphics/threeCatalogue.ts); the saving is in git (2026-10-16).
//
// Removed in the dev server's dependency pre-bundle too, not only in the build:
// an element missing from the catalogue then throws in dev, where it is seen,
// rather than only in production. A changed line after an R3F update fails the
// build and the dev server instead of quietly keeping the whole namespace.
const R3F_CANVAS_MODULE = /[\\/]@react-three[\\/]fiber[\\/]dist[\\/]react-three-fiber\.esm\.js$/
const R3F_EXTEND_ALL = 'React.useMemo(() => extend(THREE), []);'

function withoutR3fExtendAll(code: string, id: string): string {
  if (!code.includes(R3F_EXTEND_ALL)) {
    throw new Error(
      `[vertigo-three-catalogue] ${id} no longer contains \`${R3F_EXTEND_ALL}\`. ` +
        'R3F changed how <Canvas> registers three: re-check the removal against the new version.',
    )
  }
  return code.replace(R3F_EXTEND_ALL, '')
}

function threeCatalogue(): Plugin {
  return {
    name: 'vertigo-three-catalogue',
    enforce: 'pre',
    config: () => ({
      optimizeDeps: {
        esbuildOptions: {
          plugins: [
            {
              name: 'vertigo-three-catalogue',
              setup(build) {
                build.onLoad({ filter: R3F_CANVAS_MODULE }, async (args) => ({
                  contents: withoutR3fExtendAll(await fs.promises.readFile(args.path, 'utf8'), args.path),
                  loader: 'js',
                }))
              },
            },
          ],
        },
      },
    }),
    transform(code, id) {
      if (R3F_CANVAS_MODULE.test(id.split('?')[0])) return withoutR3fExtendAll(code, id)
    },
  }
}

// three's `KTX2Loader` imports a Zstandard decoder (`libs/zstddec.module.js`,
// about 40 KB minified, most of it inlined WASM) for one path only: a KTX2
// whose vkFormat is a raw GPU format AND whose supercompression is Zstd. Basis
// files, UASTC with Zstd included, never touch it: the Basis transcoder
// inflates Zstd itself. Every KTX2 this site ships is Basis, so the build swaps
// the decoder for a stub that fails loudly if that path is ever reached (2026-11-18).
// Two guards keep the stub honest: the build fails if `KTX2Loader` stops
// importing that module (the swap would silently stop applying), and
// publication hygiene refuses a raw-format Zstd KTX2 (`assetMetadata`).
// Build only: the dev server keeps three's decoder, which costs nothing there.
const KTX2_LOADER_MODULE = /[\\/]three[\\/]examples[\\/]jsm[\\/]loaders[\\/]KTX2Loader\.js$/
const KTX2_ZSTD_IMPORT = "import { ZSTDDecoder } from '../libs/zstddec.module.js';"
const ZSTD_STUB_ID = '\0vertigo-zstddec-stub'

function threeWithoutZstd(): Plugin {
  return {
    name: 'vertigo-three-without-zstd',
    apply: 'build',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === '../libs/zstddec.module.js' && importer && KTX2_LOADER_MODULE.test(importer.split('?')[0])) {
        return ZSTD_STUB_ID
      }
    },
    load(id) {
      if (id !== ZSTD_STUB_ID) return
      return [
        'export class ZSTDDecoder {',
        '  init() { return Promise.resolve() }',
        '  decode() {',
        "    throw new Error('[vertigo] A KTX2 with a raw vkFormat and Zstd supercompression reached KTX2Loader. " +
          "This build ships no Zstd decoder for it (threeWithoutZstd in vite.config.ts): encode the texture as Basis.')",
        '  }',
        '}',
      ].join('\n')
    },
    transform(code, id) {
      if (KTX2_LOADER_MODULE.test(id.split('?')[0]) && !code.includes(KTX2_ZSTD_IMPORT)) {
        throw new Error(
          `[vertigo-three-without-zstd] ${id} no longer contains \`${KTX2_ZSTD_IMPORT}\`. ` +
            'three changed how KTX2Loader loads Zstd: re-check the stub against the new version.',
        )
      }
    },
  }
}

/** The shaders that the city and the loading screen carry in their code, without what only whoever writes them reads. */
function inlineShaders(): Plugin {
  return {
    name: 'vertigo-inline-shaders',
    apply: 'build',
    enforce: 'pre',
    transform: (code, id) => (/\/src\/(city|home)\/.*\.ts$/.test(id.split('?')[0]) && code.includes('glsl') ? { code: bareShaders(code), map: null } : null),
  }
}

// `command` distinguishes built assets from the dev server independently of
// the deployment environment (local/preview builds also generate dist/).
// The covers of the blog, asked for as the site's own: vercel.json does the same where it is published.
const COVERS = {
  '/media/cover': { target: 'https://cdn.sanity.io', changeOrigin: true, rewrite: (url: string) => url.replace('/media/cover', '/images/azno30x6/production') },
}

export default defineConfig(({ command }) => ({
  server: { proxy: COVERS },
  preview: { proxy: COVERS },
  // A worker is compiled apart: the loading screen draws from one.
  worker: { plugins: () => [inlineShaders()] },
  plugins: [
    react(),
    glsl({ compress: command === 'build' ? stripShaderComments : false }),
    inlineShaders(),
    threeCatalogue(),
    threeWithoutZstd(),
    // Before blogRouting, which rewrites `req.url`: the API paths must be
    // matched against what the client actually asked for.
    apiRouting(),
    blogRouting(),
    homeScene(),
    introEntry(),
    siteHead(),
    seoAssets(),
    // Shells consume HTML markers before the final cleanup removes comments.
    blogRoutes(),
    publicationHygiene(),
    assertNoSecrets(),
    assertChunkBudgets(),
  ],
  define: {
    // Compile-time literal, so `DEBUG_TOOLS_ENABLED` folds to a constant and
    // the whole /debug panel becomes unreachable code the minifier removes.
    __VERTIGO_ENV__: JSON.stringify(BUILD_ENV),
    // True whenever the browser is talking to a BUILT `dist/` — a production
    // deploy, a Vercel preview, or a local `vite preview` — and false only under
    // the dev server. See the docblock on the export below, and `buildFlags.ts`
    // for why this is a define rather than `import.meta.env`.
    __VERTIGO_BUILT__: JSON.stringify(command === 'build'),
  },
  build: {
    sourcemap: false,
    copyPublicDir: false,
    rollupOptions: {
      output: {
        // three.js is pinned to its own chunk deliberately. With a single
        // dynamic-import consumer, Rollup would inline all of it into the
        // SceneCanvas chunk.
        //
        // Separate is better on its own merits: three is the one dependency that essentially never changes between
        // deploys, so keeping it separately hashed is what lets a returning
        // visitor skip re-downloading it after an app-code change. Both
        // chunks are modulepreloaded together, so the split costs nothing on
        // a cold load.
        manualChunks(id) {
          const path = id.replace(/\\/g, '/')
          if (/\/node_modules\/three\//.test(path)) return 'three'
          // NOT `src/corner-logo/`, and the failed attempt is worth recording.
          // Naming that directory as a manual chunk made Rollup place the
          // modules it shares with its neighbours there too — `utils/easing`
          // among them, which the app entry uses. The entry therefore gained a
          // static import of a chunk that imports three, and the assertion above
          // fired. A manual chunk is not a fence; it is a magnet.
        },
      },
    },
  },
}))
