# Task 1 Capture Report

status: DONE_WITH_CONCERNS

commit hash: db48666

## Commands and results

- `npm run build` — passed: optimized production build, type checking, static generation, and build traces completed.
- The project has no `npm start` script; the installed production server binary, `./node_modules/.bin/next start`, started the built application successfully. No development server was used.
- Isolated temporary Postgres/MinIO stack with process-only local settings; `npm run db:migrate`, `npm run db:seed`, bucket creation, production server startup, then `node portfolio/scripts/capture-screens.mjs` — passed with `status: ok`.
- PNG-header validation in the capture script — passed for all eight files.
- `sha256sum portfolio/captures/admin-dashboard.png portfolio/captures/admin-charts.png` — passed; checksums differ, confirming the chart capture is distinct.
- The temporary stack was stopped and removed with `docker compose down -v --remove-orphans`; no temporary containers remain.

## Captures

| File | Pixels |
| --- | --- |
| landing-mobile.png | 1170×2532 (390×844 viewport at DPR 3) |
| wish-mobile.png | 1170×2532 (390×844 viewport at DPR 3) |
| result-mobile.png | 1170×2532 (390×844 viewport at DPR 3) |
| coupon-mobile.png | 1170×2532 (390×844 viewport at DPR 3) |
| store-login.png | 2160×3000 (720×1000 viewport at DPR 3) |
| store-console.png | 2160×3000 (720×1000 viewport at DPR 3) |
| admin-dashboard.png | 1440×1000 |
| admin-charts.png | 1440×1000 |

Final local URLs were recorded by the script: `/`, `/event?sign=aries&spot=portfolio-capture`, the owned result/coupon paths, `/store/seoul-garden`, and `/admin`.

## State mutations and risks

- The final run created the fixed `demo-starlight` participation and issued its coupon; it did not redeem a coupon.
- Store authentication returned HTTP 200; the store-login capture is taken before PIN entry, so it contains only blank fields. Admin and store captures occur after their respective secret fields leave the screen.
- The run used process-only public demo credentials and random infrastructure/session values. It wrote no browser storage state, trace, HAR, video, cookies, or secrets to the repository.
- Concern: captures are from an isolated local stack rather than the deployed production demo because the checkout environment intentionally lacked the production session and login values. This was necessary to avoid modifying the shared environment.
- The final local server started after the concurrent result/coupon UI changes reported during this task, from the production build.

## Self-review findings

- Every capture call asserts a visible accessible heading before its screenshot and scans rendered text for actual secret values.
- QR entry overlay is awaited before the wish capture. The demo banner is dismissed using its accessible button; the representative wish, character counter, required consent, and submit CTA are asserted inside the mobile viewport before capture.
- The chart capture explicitly scrolls to `.admin-grid`; its checksum differs from the dashboard capture.
- The script uses raw Chromium contexts, DPR 3 for mobile/store, a 1440×1000 admin viewport, closes every context, and validates non-empty PNG signatures and exact pixel dimensions.
