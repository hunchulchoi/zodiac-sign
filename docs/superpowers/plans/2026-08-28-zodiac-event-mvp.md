# Zodiac Event MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first, database-backed zodiac event demo covering visitor participation, generated result cards, one-time coupons, store redemption, and live admin totals.

**Architecture:** One Next.js TypeScript application owns UI, server actions, and route handlers. PostgreSQL stores transactional data through Drizzle ORM; MinIO stores generated PNG cards through the S3 API. Domain modules isolate identity, participation, card rendering, coupon redemption, and reporting.

**Tech Stack:** Next.js, TypeScript, React, Tailwind CSS, Drizzle ORM, PostgreSQL, AWS SDK S3 client, Sharp SVG-to-PNG rendering, Zod, Vitest, Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-08-28-zodiac-event-mvp-design.md`

## Global Constraints

- Wish text has a server-enforced maximum of 40 characters.
- One participation exists per `(event_id, user_identity_key)`.
- One coupon exists per participation and coupon code is globally unique.
- Coupon redemption succeeds only while coupon status is `ISSUED`.
- Kakao member IDs are stored only as server-secret HMAC values.
- Development demo authentication is unavailable in production.
- Storage code uses only the S3-compatible API so MinIO can become Amazon S3 by changing environment variables.
- UI is mobile-first, Korean-language, and usable without staff guidance.
- `.env` is never committed.

---

### Task 1: Application Foundation and Environment Validation

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/page.tsx`
- Create: `src/lib/env.ts`
- Create: `src/lib/env.test.ts`
- Modify: `.env.example`

**Interfaces:**
- Produces: `env`, a validated server configuration object containing `DATABASE_URL`, S3 settings, `IDENTITY_HMAC_SECRET`, `SESSION_SECRET`, and optional Kakao settings.

- [ ] **Step 1: Create package and tool configuration**

Define scripts `dev`, `build`, `lint`, `test`, `test:watch`, `test:e2e`, `db:generate`, `db:migrate`, and `db:seed`. Add runtime dependencies for Next.js, React, Drizzle, PostgreSQL, Zod, AWS S3, Sharp, jose, bcryptjs, and nanoid. Add TypeScript, ESLint, Vitest, Testing Library, jsdom, Playwright, Tailwind, and Drizzle Kit as development dependencies.

- [ ] **Step 2: Write failing environment tests**

```ts
import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("rejects a missing database URL", () => {
    expect(() => parseEnv({ S3_BUCKET: "cards" })).toThrow("DATABASE_URL");
  });

  it("accepts MinIO path-style configuration", () => {
    const value = parseEnv({
      DATABASE_URL: "postgres://user:pass@localhost:5432/zodiac",
      S3_ENDPOINT: "http://localhost:9000",
      S3_PUBLIC_URL: "http://localhost:9000/cards",
      S3_BUCKET: "cards",
      S3_ACCESS_KEY_ID: "minio",
      S3_SECRET_ACCESS_KEY: "secret",
      S3_REGION: "ap-northeast-2",
      S3_FORCE_PATH_STYLE: "true",
      IDENTITY_HMAC_SECRET: "12345678901234567890123456789012",
      SESSION_SECRET: "12345678901234567890123456789012",
      NODE_ENV: "test",
    });
    expect(value.S3_FORCE_PATH_STYLE).toBe(true);
  });
});
```

- [ ] **Step 3: Run test and verify failure**

Run: `npm test -- src/lib/env.test.ts`

Expected: FAIL because `src/lib/env.ts` does not exist.

- [ ] **Step 4: Implement validated environment module and base shell**

Export `parseEnv(input: Record<string, string | undefined>)` and lazy `env()`. Use Zod transformations for booleans. Render a Korean landing page with links to visitor, store, and admin demos; add global color tokens for night navy, warm gold, ivory, and zodiac accent colors.

- [ ] **Step 5: Run foundation checks**

Run: `npm test -- src/lib/env.test.ts && npm run lint && npm run build`

Expected: all commands exit 0.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts playwright.config.ts src/app src/lib/env.ts src/lib/env.test.ts .env.example
git commit -m "feat: scaffold zodiac event application"
```

### Task 2: PostgreSQL Schema, Seed Data, and Repository Boundaries

**Files:**
- Create: `drizzle.config.ts`
- Create: `src/db/client.ts`
- Create: `src/db/schema.ts`
- Create: `src/db/migrate.ts`
- Create: `src/db/seed.ts`
- Create: `src/features/zodiac/catalog.ts`
- Create: `src/features/zodiac/catalog.test.ts`
- Create: `src/features/participation/repository.ts`
- Create: `src/features/coupons/repository.ts`
- Create: `src/features/reporting/repository.ts`
- Create: `tests/integration/database.test.ts`

**Interfaces:**
- Produces: Drizzle tables `events`, `users`, `participations`, `consents`, `resultCards`, `coupons`, `stores`, `redemptions`, `adminUsers`.
- Produces: `ZODIAC_SIGNS`, `isZodiacSign(value)`, transactional participation and coupon repositories.

- [ ] **Step 1: Write catalog and schema contract tests**

```ts
import { describe, expect, it } from "vitest";
import { isZodiacSign, ZODIAC_SIGNS } from "./catalog";

describe("zodiac catalog", () => {
  it("contains exactly twelve unique signs", () => {
    expect(new Set(ZODIAC_SIGNS.map((item) => item.slug)).size).toBe(12);
  });

  it("rejects unknown QR values", () => {
    expect(isZodiacSign("unknown")).toBe(false);
  });
});
```

Add an integration test that inserts one event and user, then asserts a second participation with the same event and identity fails the unique constraint.

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/features/zodiac/catalog.test.ts tests/integration/database.test.ts`

Expected: FAIL because catalog and schema modules do not exist.

- [ ] **Step 3: Implement schema and catalog**

Use UUID primary keys, timestamptz audit columns, enums for card and coupon status, foreign keys, and unique indexes required by the spec. Catalog entries contain Korean name, date range, short fortune, accent color, and icon coordinates.

- [ ] **Step 4: Implement seed data**

Seed one active event, twelve zodiac descriptions, three demo stores with bcrypt PIN hashes, and one admin with a bcrypt password hash. Read demo credentials from environment variables; never hard-code production credentials.

- [ ] **Step 5: Run migration and tests**

Run: `npm run db:generate && npm run db:migrate && npm run db:seed && npm test -- src/features/zodiac/catalog.test.ts tests/integration/database.test.ts`

Expected: migration completes; both test files pass.

- [ ] **Step 6: Commit**

```bash
git add drizzle.config.ts src/db src/features/zodiac src/features/participation/repository.ts src/features/coupons/repository.ts src/features/reporting/repository.ts tests/integration/database.test.ts
git commit -m "feat: add event database schema"
```

### Task 3: Visitor Wizard and Identity Boundary

**Files:**
- Create: `src/features/identity/hmac.ts`
- Create: `src/features/identity/hmac.test.ts`
- Create: `src/features/identity/demo-session.ts`
- Create: `src/features/identity/kakao.ts`
- Create: `src/features/participation/input.ts`
- Create: `src/features/participation/input.test.ts`
- Create: `src/features/participation/service.ts`
- Create: `src/app/event/page.tsx`
- Create: `src/app/event/event-wizard.tsx`
- Create: `src/app/api/auth/demo/route.ts`
- Create: `src/app/api/auth/kakao/start/route.ts`
- Create: `src/app/api/auth/kakao/callback/route.ts`
- Create: `src/app/api/participations/route.ts`

**Interfaces:**
- Consumes: schema, repositories, zodiac catalog, validated environment.
- Produces: `identityKey(provider, subject, secret): string`, `participationInputSchema`, and `createOrRestoreParticipation(input, identity)`.

- [ ] **Step 1: Write identity and input tests**

```ts
it("creates stable non-reversible identity keys", () => {
  expect(identityKey("kakao", "123", "x".repeat(32))).toBe(
    identityKey("kakao", "123", "x".repeat(32)),
  );
  expect(identityKey("kakao", "123", "x".repeat(32))).not.toContain("123");
});

it("rejects wishes longer than 40 characters", () => {
  expect(() => participationInputSchema.parse({
    sign: "aries",
    wish: "가".repeat(41),
    requiredConsent: true,
    optionalConsent: false,
  })).toThrow();
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/features/identity/hmac.test.ts src/features/participation/input.test.ts`

Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement identity and participation service**

Use SHA-256 HMAC over `${provider}:${subject}`. Validate sign, wish, required consent, optional consent, and optional spot. In one DB transaction, insert user and participation or return the existing participation selected by the event-and-identity unique key. Record both consent rows with version `2026-01`.

- [ ] **Step 4: Implement mobile visitor wizard**

Build four focused steps: zodiac selection, event guidance, consent/wish, identity. Persist only non-sensitive draft values in sessionStorage. Display progress `1/4` through `4/4`, keep the primary action in the lower thumb zone, and show inline validation in Korean.

- [ ] **Step 5: Implement auth routes**

Demo auth accepts one of three fixed demo personas only when `NODE_ENV !== "production"`. Kakao start route creates signed OAuth state in an HTTP-only cookie. Callback verifies state, exchanges code server-side, calls `/v2/user/me`, and stores only the HMAC identity key in a signed session.

- [ ] **Step 6: Run checks**

Run: `npm test -- src/features/identity/hmac.test.ts src/features/participation/input.test.ts && npm run lint && npm run build`

Expected: all commands exit 0.

- [ ] **Step 7: Commit**

```bash
git add src/features/identity src/features/participation src/app/event src/app/api/auth src/app/api/participations
git commit -m "feat: add visitor participation flow"
```

### Task 4: Korean Result Card Rendering and S3-Compatible Storage

**Files:**
- Create: `src/features/cards/wrap-korean.ts`
- Create: `src/features/cards/wrap-korean.test.ts`
- Create: `src/features/cards/render.ts`
- Create: `src/features/cards/render.test.ts`
- Create: `src/features/cards/storage.ts`
- Create: `src/features/cards/service.ts`
- Create: `src/app/api/participations/[id]/card/route.ts`
- Create: `src/app/event/result/[id]/page.tsx`
- Create: `src/assets/fonts/NotoSansKR-Bold.woff2`

**Interfaces:**
- Consumes: participation repository, result card table, S3 environment.
- Produces: `wrapKorean(text, maxColumns, maxLines): string[]`, `renderResultCard(input): Promise<Buffer>`, `ensureResultCard(participationId): Promise<ResultCard>`.

- [ ] **Step 1: Write wrapping and rendering tests**

```ts
it("wraps Korean text without losing characters", () => {
  expect(wrapKorean("새로운 도전을 시작하고 싶어요", 8, 3)).toEqual([
    "새로운 도전을",
    "시작하고",
    "싶어요",
  ]);
});

it("adds an ellipsis when lines overflow", () => {
  expect(wrapKorean("가".repeat(20), 5, 2)).toEqual(["가가가가가", "가가가가…"]);
});
```

Render a card and assert the output starts with PNG signature bytes and has dimensions 1080×1350.

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/features/cards/wrap-korean.test.ts src/features/cards/render.test.ts`

Expected: FAIL because card modules do not exist.

- [ ] **Step 3: Implement renderer**

Measure text by grapheme clusters, prefer whitespace breaks, and truncate only the final allowed line. Generate SVG with XML-escaped wish and fortune, embed the Korean font as base64, and convert to 1080×1350 PNG using Sharp.

- [ ] **Step 4: Implement idempotent storage service**

Use object key `events/{eventId}/cards/{participationId}.png`. Return an existing successful card without regenerating. On failure, store `FAILED`; retry changes it to `PROCESSING`, uploads PNG with `image/png`, then marks `READY` only after upload succeeds.

- [ ] **Step 5: Implement result page**

Show generated image, download button, coupon continuation button, retry state, and Instagram guidance with prewritten hashtags. Use native Web Share API when file sharing is supported; otherwise download image and copy caption.

- [ ] **Step 6: Run checks**

Run: `npm test -- src/features/cards && npm run lint && npm run build`

Expected: all commands exit 0.

- [ ] **Step 7: Commit**

```bash
git add src/features/cards src/app/api/participations src/app/event/result src/assets/fonts
git commit -m "feat: generate Korean zodiac result cards"
```

### Task 5: Coupon Issuance and Atomic Store Redemption

**Files:**
- Create: `src/features/coupons/code.ts`
- Create: `src/features/coupons/code.test.ts`
- Create: `src/features/coupons/service.ts`
- Create: `src/features/coupons/service.integration.test.ts`
- Create: `src/features/store/session.ts`
- Create: `src/app/event/coupon/[participationId]/page.tsx`
- Create: `src/app/store/[slug]/page.tsx`
- Create: `src/app/store/[slug]/store-console.tsx`
- Create: `src/app/api/store/[slug]/login/route.ts`
- Create: `src/app/api/store/[slug]/redeem/route.ts`

**Interfaces:**
- Produces: `generateCouponCode(): string`, `issueCoupon(participationId)`, `redeemCoupon(storeId, code)` returning `REDEEMED`, `ALREADY_REDEEMED`, or `NOT_FOUND`.

- [ ] **Step 1: Write code and concurrency tests**

```ts
it("generates readable uppercase coupon codes", () => {
  expect(generateCouponCode()).toMatch(/^STAR-[A-HJ-NP-Z2-9]{8}$/);
});
```

Create one issued coupon, call `redeemCoupon` twice concurrently, and assert exactly one result is `REDEEMED` and exactly one redemption row exists.

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- src/features/coupons/code.test.ts src/features/coupons/service.integration.test.ts`

Expected: FAIL because coupon service does not exist.

- [ ] **Step 3: Implement issuance and redemption**

Exclude ambiguous characters `0`, `1`, `I`, and `O`. Issue inside a transaction and recover from the participation unique conflict by returning the existing coupon. Redeem with one conditional SQL update and insert redemption record in the same transaction.

- [ ] **Step 4: Implement coupon and store UI**

Coupon page displays readable grouped code, issuance state, result-card link, and usage warning. Store page authenticates PIN to a signed HTTP-only session, accepts code entry, disables duplicate submits, and clearly distinguishes success, already used with store/time, and invalid code.

- [ ] **Step 5: Run checks**

Run: `npm test -- src/features/coupons && npm run lint && npm run build`

Expected: all commands exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/features/coupons src/features/store src/app/event/coupon src/app/store src/app/api/store
git commit -m "feat: add one-time coupon redemption"
```

### Task 6: Admin Authentication and Live Reporting

**Files:**
- Create: `src/features/admin/session.ts`
- Create: `src/features/reporting/service.ts`
- Create: `src/features/reporting/service.integration.test.ts`
- Create: `src/app/admin/login/page.tsx`
- Create: `src/app/admin/page.tsx`
- Create: `src/app/admin/dashboard.tsx`
- Create: `src/app/api/admin/login/route.ts`
- Create: `src/app/api/admin/stats/route.ts`

**Interfaces:**
- Consumes: reporting repository and seeded admin user.
- Produces: `getDashboardStats(eventId)` with totals, zodiac rows, hourly rows, and store rows.

- [ ] **Step 1: Write reporting integration test**

Seed two signs, three participations, three coupons, and one redemption. Assert totals equal `participants: 3`, `issued: 3`, `redeemed: 1`; assert zodiac and store groups preserve zero-value catalog entries where relevant.

- [ ] **Step 2: Run test and verify failure**

Run: `npm test -- src/features/reporting/service.integration.test.ts`

Expected: FAIL because reporting service does not exist.

- [ ] **Step 3: Implement reporting and admin session**

Use PostgreSQL aggregate queries grouped by local Seoul date/hour, zodiac sign, and store. Verify admin password with bcrypt and issue a short-lived signed HTTP-only session. Reject stats requests without a valid admin session.

- [ ] **Step 4: Implement responsive dashboard**

Render four KPI cards, zodiac distribution bars, hourly activity list, and store redemption table. Poll stats every 15 seconds while visible; pause polling on hidden tabs. Provide last-updated time and retry action.

- [ ] **Step 5: Run checks**

Run: `npm test -- src/features/reporting && npm run lint && npm run build`

Expected: all commands exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/features/admin src/features/reporting src/app/admin src/app/api/admin
git commit -m "feat: add live event dashboard"
```

### Task 7: End-to-End Flow, Accessibility, and Failure Verification

**Files:**
- Create: `tests/e2e/visitor.spec.ts`
- Create: `tests/e2e/store.spec.ts`
- Create: `tests/e2e/admin.spec.ts`
- Create: `tests/e2e/mobile-layout.spec.ts`
- Create: `tests/smoke.sh`
- Create: `README.md`
- Modify: `src/app/globals.css`
- Modify: pages and components found by accessibility tests

**Interfaces:**
- Consumes: all previous application routes and seeded data.
- Produces: repeatable local setup, smoke verification, and complete proposal demo journey.

- [ ] **Step 1: Write failing visitor E2E test**

```ts
test("visitor receives and restores one coupon", async ({ page }) => {
  await page.goto("/event?sign=aries&spot=tunnel-a");
  await page.getByRole("button", { name: "시작하기" }).click();
  await page.getByLabel("소원").fill("새로운 도전을 시작하고 싶어요");
  await page.getByLabel("필수 동의").check();
  await page.getByRole("button", { name: "데모로 계속하기" }).click();
  await expect(page.getByRole("img", { name: "별자리 결과 카드" })).toBeVisible();
  const code = await page.getByTestId("coupon-code").textContent();
  await page.reload();
  await expect(page.getByTestId("coupon-code")).toHaveText(code!);
});
```

Add store redemption, admin count update, 375×812 layout, keyboard focus, invalid QR, and card retry tests.

- [ ] **Step 2: Run E2E tests and verify failures**

Run: `npm run test:e2e`

Expected: at least one test fails on selector, accessibility, or flow mismatch before final polish.

- [ ] **Step 3: Fix only observed flow and accessibility gaps**

Ensure visible focus, 44px minimum touch targets, sufficient contrast, semantic headings, Korean error messages, `aria-live` status regions, and no horizontal overflow at 375px.

- [ ] **Step 4: Add smoke script and README**

`tests/smoke.sh` must run migration, seed, unit/integration tests, production build, and Playwright tests with `set -euo pipefail`. README documents prerequisites, environment variables, local commands, demo URLs, seeded credential variables, MinIO bucket requirements, and RDS/S3 migration mapping.

- [ ] **Step 5: Run full verification**

Run: `bash tests/smoke.sh`

Expected: all unit, integration, build, and E2E checks pass.

- [ ] **Step 6: Commit**

```bash
git add tests README.md src/app
git commit -m "test: verify complete zodiac event journey"
```

### Task 8: Proposal Demo Data and Final Delivery Check

**Files:**
- Create: `src/db/demo-reset.ts`
- Create: `src/db/demo-reset.test.ts`
- Modify: `package.json`
- Modify: `README.md`

**Interfaces:**
- Consumes: schema and seed modules.
- Produces: `npm run demo:reset`, which restores predictable non-production proposal data.

- [ ] **Step 1: Write failing reset guard test**

```ts
it("refuses to reset production data", async () => {
  await expect(resetDemoData({ nodeEnv: "production" })).rejects.toThrow(
    "Demo reset is disabled in production",
  );
});
```

- [ ] **Step 2: Run test and verify failure**

Run: `npm test -- src/db/demo-reset.test.ts`

Expected: FAIL because reset module does not exist.

- [ ] **Step 3: Implement guarded demo reset**

Delete only rows belonging to the fixed demo event inside a transaction, rerun seed logic, and refuse execution whenever `NODE_ENV === "production"` or event slug differs from `zodiac-wish-2026-demo`.

- [ ] **Step 4: Run final verification and inspect secrets**

Run: `npm run demo:reset && bash tests/smoke.sh && git diff --check && git status --short`

Expected: demo reset succeeds locally; smoke suite passes; no whitespace errors; `.env` remains untracked and ignored.

- [ ] **Step 5: Commit**

```bash
git add src/db/demo-reset.ts src/db/demo-reset.test.ts package.json README.md
git commit -m "chore: add safe proposal demo reset"
```
