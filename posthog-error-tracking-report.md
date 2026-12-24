# PostHog error tracking report

> ⚠️ **Needs your attention**
> - Source maps have not reached PostHog yet. The build found no hog credentials. Run `hog auth login` locally, then rebuild with `bun run build`.
> - Production deploys (Vercel, inferred from `vercel.json` and `.vercel/`) are configured in the Vercel dashboard, not in a repo file, so you must set the env vars there. See "What you still need to do".
> - Vercel needs a `HOG_PERSONAL_API_KEY` secret (Production only) to upload source maps.
> - Check the first deploy log to confirm a release with both a name and a version is resolved. The local build resolved no release.

## What you still need to do

1. Create a personal API key at https://us.posthog.com/source-maps-key. The link opens the key form with the "Source map upload" preset selected. That preset carries the `error_tracking:write` scope that uploads need. Scope the key to project 842677.
2. In the Vercel project settings, go to Environment Variables. Set these for the **Production** scope only:
   - `HOG_PERSONAL_API_KEY`: the key from step 1. Mark it Sensitive and never put it in source.
   - `POSTHOG_PROJECT_ID` = `842677`. This is the only switch `vite.config.ts` reads. When it is unset or empty, no upload happens and the build is unchanged.
   - `VITE_POSTHOG_PROJECT_TOKEN` and `VITE_POSTHOG_HOST`. They are public values, but they must be real build env vars because `.env.local` is not deployed. `.env.example` documents them.
3. Run `hog auth login` once on any machine where you want local builds to upload. If hog is missing, run "Set up PostHog with https://posthog.com/install.sh". `@posthog/rollup-plugin` depends on hog, so the Vercel install should bring it. Confirm that in the first deploy log.
4. Check release identity in the first deploy log. The local build printed `no release could be resolved, injecting chunk ids only`. Build from a git checkout or a supported CI so hog can resolve a release name and version. If Vercel's checkout cannot, set `errorTracking.release.name` in `posthog.json`, or set `sourcemaps.releaseName` and `releaseVersion` in `vite.config.ts`.
5. If you also build from GitHub Actions or another CI, those files are not in this checkout. Wire `POSTHOG_PROJECT_ID` there on production builds only. On GitHub or GitLab.com, run `hog ci setup --scope error_tracking:write` once in the repository (hog must be installed and logged in), have an org admin approve it, and give the job `permissions: id-token: write`. Elsewhere, use a `HOG_PERSONAL_API_KEY` secret.

No CI workflow was changed or added, so no workflow runs hog. There was nothing for the trust-ci step to trust.

## How uncaught errors reach PostHog

- The app is a client-only Vite React SPA with no server code, so only browser capture applies.
- `src/lib/posthog.ts` is imported from `src/main.tsx`. It calls `posthog.init` with `capture_exceptions: true`, which registers the SDK's `window.onerror` and `unhandledrejection` handlers. It runs only when `VITE_POSTHOG_PROJECT_TOKEN` and `VITE_POSTHOG_HOST` are set. Both are in `.env.local`, and Vite loads that file automatically.
- `src/components/ErrorBoundary.tsx` is mounted at the app entry. It calls `posthog.captureException` in `componentDidCatch`, guarded by `isPostHogConfigured`. This covers React render errors, which never reach the global handlers.
- The SDK, init and capture were already in place when this run started, so I changed no source files for capture.

## Source-map upload

- Files changed: `vite.config.ts`, `package.json`, `bun.lock` (adds the dev dependency `@posthog/rollup-plugin@2.0.1`). `.env.local` and `.env.example` gained the `POSTHOG_PROJECT_ID` switch.
- `vite.config.ts` loads `.env*` files with `loadEnv`. When `POSTHOG_PROJECT_ID` is set, it enables the plugin's source-map upload and sets `build.sourcemap: 'hidden'`. Maps are deleted after upload, so they are not served.
- Production build command: `bun run build`, which runs `tsx scripts/generate-sitemap.ts && vite build`.
- Every production build with `POSTHOG_PROJECT_ID` and hog credentials present now uploads source maps. Without credentials, the build is set up to upload but skips it and still passes. Uploads start once the variables above exist where the build runs.
- Release linking was not wired in this run.

## Verification result

- `bun run build` ran in the wizard's shell and exited 0 (built in about 2s) with `dist/` produced. The existing 1.2 MB chunk-size warning is unrelated.
- The upload was attempted because `POSTHOG_PROJECT_ID` is in `.env.local`. hog found no credentials, so the log says the maps were not uploaded and the build continued. No release was created and no files went up, so no symbol set is in PostHog yet.
- To confirm: run `hog auth login`, rebuild, and look for the uploaded files and release in the build log.

## How to verify in PostHog

- Trigger any error in the app, then open https://us.posthog.com/project/842677/error_tracking.
- Uploaded symbol sets appear at https://us.posthog.com/project/842677/error_tracking/configuration after a build with credentials.
