# Admin Hourly Funnel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record every visitor event-page opening and compare hourly visits, completed participations, coupon issues, and coupon redemptions in the filtered admin dashboard.

**Architecture:** A browser-mounted tracker posts validated QR context to a small API that writes an anonymous `event_page_views` row. Reporting aggregates each funnel event by its own timestamp in Seoul time and returns 24 zero-filled multi-series rows, which the existing dashboard renders as an accessible grouped bar chart.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Drizzle ORM, PostgreSQL, Vitest, Testing Library, CSS

**Spec:** `docs/superpowers/specs/2026-08-31-admin-hourly-funnel-design.md`

## Global Constraints

- Count every browser-mounted `/event` opening, including refreshes.
- Do not store IP address, User-Agent, Device ID, or other personal identifiers in access logs.
- A tracking failure must never block or visibly interrupt visitor participation.
- Use `Asia/Seoul` for period boundaries and hourly grouping.
- Do not add a chart dependency.
- Keep existing KPI and zodiac aggregation semantics unchanged.

---

### Task 1: Anonymous Event Page View Storage and API

**Files:**
- Modify: `src/db/schema.ts`
- Create: `src/features/visits/repository.ts`
- Create: `src/app/api/event/view/route.ts`
- Create: `src/app/api/event/view/route.test.ts`
- Create: `drizzle/0003_*.sql` and Drizzle metadata via `npm run db:generate`

**Interfaces:**
- Produces: `recordEventPageView(input: { eventId: string; sign?: string; spot?: string }): Promise<void>`
- Produces: `POST /api/event/view` accepting `{ sign?: string; spot?: string }`, returning HTTP 204 even when persistence fails after valid input.

- [ ] **Step 1: Write the failing route tests**

Mock only the repository boundary and assert the real route behavior: a valid `{ sign: "leo", spot: "garden-a" }` records the active event and returns 204; an invalid sign returns 400; a rejected repository call still returns 204.

```ts
expect(response.status).toBe(204);
expect(recordEventPageView).toHaveBeenCalledWith({
  eventId: "11111111-1111-4111-8111-111111111111",
  sign: "leo",
  spot: "garden-a",
});
```

- [ ] **Step 2: Run the route tests and verify RED**

Run: `npm test -- src/app/api/event/view/route.test.ts`

Expected: FAIL because the route and visit repository do not exist.

- [ ] **Step 3: Add schema, migration, repository, and minimal route**

Define `eventPageViews` with UUID `id`, event FK, nullable 24-character `sign`, nullable 100-character `spot`, and `viewedAt` defaulting to now. Add `(event_id, viewed_at)` index. Validate sign through `isZodiacSign`, trim/limit `spot`, find the active event, and catch only the persistence call so valid tracking remains non-blocking.

- [ ] **Step 4: Generate and inspect migration**

Run: `npm run db:generate`

Expected: one migration creating `event_page_views`, its foreign key, and `event_page_views_event_viewed_idx`; no unrelated schema changes.

- [ ] **Step 5: Run route and schema tests and verify GREEN**

Run: `npm test -- src/app/api/event/view/route.test.ts tests/integration/database.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit storage/API**

```bash
git add src/db/schema.ts src/features/visits/repository.ts src/app/api/event/view drizzle
git commit -m "feat: record anonymous event visits"
```

### Task 2: Browser Visit Tracker

**Files:**
- Create: `src/app/event/event-visit-tracker.tsx`
- Create: `src/app/event/event-visit-tracker.test.tsx`
- Modify: `src/app/event/page.tsx`

**Interfaces:**
- Consumes: `POST /api/event/view` from Task 1.
- Produces: `<EventVisitTracker sign?: string spot?: string />`, which posts once per mount and ignores network failure.

- [ ] **Step 1: Write failing component tests**

Render the real tracker and assert one POST with the literal JSON body. Add a rejected-fetch case and verify rendering continues without an alert or thrown error.

```ts
expect(fetch).toHaveBeenCalledWith("/api/event/view", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ sign: "leo", spot: "garden-a" }),
  keepalive: true,
});
```

- [ ] **Step 2: Run tracker tests and verify RED**

Run: `npm test -- src/app/event/event-visit-tracker.test.tsx`

Expected: FAIL because the tracker does not exist.

- [ ] **Step 3: Implement tracker and mount it on `/event`**

Use one `useEffect` keyed by `sign` and `spot`; fire-and-forget the request with `.catch(() => undefined)`. Pass the already validated `initialSign` and bounded `initialSpot` from `page.tsx`.

- [ ] **Step 4: Run tracker and wizard tests and verify GREEN**

Run: `npm test -- src/app/event/event-visit-tracker.test.tsx src/app/event/event-wizard.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit tracker**

```bash
git add src/app/event/event-visit-tracker.tsx src/app/event/event-visit-tracker.test.tsx src/app/event/page.tsx
git commit -m "feat: track event page openings"
```

### Task 3: Four-Series Hourly Reporting

**Files:**
- Modify: `src/features/reporting/repository.ts`
- Modify: `src/features/reporting/service.ts`
- Modify: `src/features/reporting/service.integration.test.ts`
- Modify: `src/app/api/admin/stats/route.test.ts`

**Interfaces:**
- Consumes: `eventPageViews` from Task 1 and existing participation/coupon/redemption timestamps.
- Produces: `DashboardStats.hourly: Array<{ hour: number; visits: number; participations: number; couponsIssued: number; couponsRedeemed: number }>`.

- [ ] **Step 1: Extend the integration fixture and write failing assertions**

Insert page views and give coupon/redemption fixtures timestamps that fall in different KST hours. Assert literal counts for all four series and assert the selected range excludes rows according to each row's own timestamp.

```ts
expect(stats.hourly.find((row) => row.hour === 9)).toEqual({
  hour: 9,
  visits: 2,
  participations: 2,
  couponsIssued: 1,
  couponsRedeemed: 0,
});
```

- [ ] **Step 2: Run reporting tests and verify RED**

Run: `npm test -- src/features/reporting/service.integration.test.ts src/app/api/admin/stats/route.test.ts`

Expected: FAIL because `hourly` still exposes only participation `count`.

- [ ] **Step 3: Aggregate each timestamp independently**

Add four grouped queries using `timezone('Asia/Seoul', timestamp)` and the selected range against `viewedAt`, `createdAt`, `issuedAt`, and `redeemedAt` respectively. Keep event ownership joins for coupon and redemption queries. In the service, map each result to Maps and produce exactly 24 zero-filled rows.

- [ ] **Step 4: Run reporting tests and verify GREEN**

Run: `npm test -- src/features/reporting/service.integration.test.ts src/app/api/admin/stats/route.test.ts`

Expected: PASS with 24 hourly rows.

- [ ] **Step 5: Commit reporting**

```bash
git add src/features/reporting/repository.ts src/features/reporting/service.ts src/features/reporting/service.integration.test.ts src/app/api/admin/stats/route.test.ts
git commit -m "feat: report hourly visitor funnel"
```

### Task 4: Accessible Grouped Hourly Chart

**Files:**
- Modify: `src/app/admin/dashboard.tsx`
- Modify: `src/app/admin/dashboard.test.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: the five-field `DashboardStats.hourly` rows from Task 3.
- Produces: legend and grouped bars for visits, participations, issued coupons, and redeemed coupons.

- [ ] **Step 1: Write failing dashboard tests**

Provide a literal multi-series fixture. Assert the four legend labels, a graph accessible name mentioning all series, and the 09-hour group accessible label `09시 접속 10건, 참여 6건, 쿠폰 발급 4건, 쿠폰 사용 2건`.

- [ ] **Step 2: Run dashboard test and verify RED**

Run: `npm test -- src/app/admin/dashboard.test.tsx`

Expected: FAIL because only a single participation bar is rendered.

- [ ] **Step 3: Implement grouped bars and responsive styling**

Use a constant series definition for labels, keys, and colors. Compute one maximum across all four values. Render four bars within each hour group, an explicit legend, and screen-reader labels. Preserve the existing empty state when every value is zero and set a mobile minimum chart width with horizontal scrolling.

- [ ] **Step 4: Run dashboard test and verify GREEN**

Run: `npm test -- src/app/admin/dashboard.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit dashboard**

```bash
git add src/app/admin/dashboard.tsx src/app/admin/dashboard.test.tsx src/app/globals.css
git commit -m "feat: show hourly funnel chart"
```

### Task 5: Migration, Full Verification, and Deployment

**Files:**
- Verify all files above plus the previously approved visitor demo banner files.

**Interfaces:**
- Produces: migrated and healthy deployment at `https://zodiac.devfor.link/`.

- [ ] **Step 1: Verify banner behavior**

Run: `npm test -- src/app/event/demo-banner.test.tsx`

Expected: two tests pass: visible warning and persistent dismissal.

- [ ] **Step 2: Run complete quality gates**

Run lint/typecheck, all Vitest tests in the font-enabled Docker builder, `git diff --check`, and a production Docker build. Expected: every command exits 0.

- [ ] **Step 3: Commit the demo banner and final integration changes**

```bash
git add src/app/event/demo-banner.tsx src/app/event/demo-banner.test.tsx src/app/event/layout.tsx src/app/globals.css
git commit -m "feat: label visitor flow as demo"
```

- [ ] **Step 4: Apply database migration**

Run: `docker compose run --rm zodiac npm run db:migrate` using the freshly built image and production database network.

Expected: migration exits 0 before the new app container receives traffic.

- [ ] **Step 5: Push, deploy, and verify live behavior**

Push `feat/mvp`, run `docker compose up -d zodiac`, wait for `healthy`, open `/event?sign=leo`, and verify authenticated `/api/admin/stats` returns 24 rows with all four numeric series.

- [ ] **Step 6: Record final state**

Confirm `git status --short --branch` is clean and synchronized with `origin/feat/mvp`; report commit hashes, test totals, migration result, container health, and live URL.
