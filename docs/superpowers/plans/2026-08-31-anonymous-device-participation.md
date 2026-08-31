# Anonymous Device Participation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove visitor login from the event funnel while preserving server-side ownership, one-participation restoration, and same-browser result recovery.

**Architecture:** A signed anonymous identity cookie becomes the visitor ownership credential when no legacy Kakao/demo identity exists. The client stores a random browser `deviceId` for first-request idempotency and the returned participation ID for recovery; all result, card, and coupon access still verifies the signed identity against PostgreSQL.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, jose JWT, PostgreSQL/Drizzle, Vitest, Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-08-31-anonymous-device-participation-design.md`

## Global Constraints

- Duplicate prevention is scoped to the same browser identity, not a human being.
- Clearing cookies/site storage or changing browser/device creates a new visitor.
- Never trust `localStorage`; store only random `deviceId` and `participationId`, never wishes, coupon codes, or personal data.
- Preserve existing Kakao/demo server code for future reactivation, but remove it from the default visitor UI.
- Preserve PostgreSQL reporting, consent history, card generation, coupon issuance, and atomic coupon redemption.
- A participation URL alone must not grant result, image, or coupon access.

## File Map

- Create `src/features/identity/anonymous-session.ts`: create and verify anonymous visitor identities and expose cookie settings.
- Create `src/features/identity/anonymous-session.test.ts`: signed-session and tamper tests.
- Modify `src/app/api/participations/route.ts`: issue an anonymous identity only after valid input and return its cookie on successful participation.
- Create `src/app/api/participations/route.test.ts`: anonymous creation, cookie, and existing-identity behavior.
- Modify `src/app/event/event-wizard.tsx`: remove auth UI, enable direct participation, persist/restore participation ID.
- Modify `src/app/event/event-wizard.test.tsx`: direct CTA, local persistence, storage failure, and restore tests.
- Modify `src/app/event/page.tsx`: remove auth props and pass invalid-restore state.
- Modify `src/app/event/result/[id]/page.tsx`, `src/app/event/coupon/[participationId]/page.tsx`, and card API routes: accept legacy or anonymous signed identity and redirect invalid restores safely.
- Modify `tests/e2e/helpers.ts` and `tests/e2e/visitor.spec.ts`: complete a visitor flow without authentication and verify same-browser restoration.

---

### Task 1: Signed Anonymous Visitor Identity

**Files:**
- Create: `src/features/identity/anonymous-session.ts`
- Create: `src/features/identity/anonymous-session.test.ts`
- Modify: `src/features/identity/demo-session.ts`

**Interfaces:**
- Produces: `ANONYMOUS_SESSION_COOKIE`, `createAnonymousIdentity(): Identity`, `createAnonymousSession(identity: Identity): Promise<string>`, `readVisitorIdentity(legacy?: string, anonymous?: string): Promise<Identity | undefined>`, `anonymousCookieOptions`.
- Consumes: `createIdentitySession`, `readIdentitySession`, `identityKey`, `env().IDENTITY_HMAC_SECRET`.

- [ ] **Step 1: Write the failing anonymous identity tests**

```ts
import { describe, expect, it } from "vitest";
import { createAnonymousIdentity, createAnonymousSession, readVisitorIdentity } from "./anonymous-session";

describe("anonymous visitor session", () => {
  it("round-trips a non-reversible anonymous identity", async () => {
    const identity = createAnonymousIdentity();
    expect(identity.provider).toBe("anonymous");
    expect(identity.identityKey).not.toMatch(/^[0-9a-f-]{36}$/i);
    await expect(readVisitorIdentity(undefined, await createAnonymousSession(identity))).resolves.toEqual(identity);
  });

  it("rejects a tampered anonymous session", async () => {
    const token = await createAnonymousSession(createAnonymousIdentity());
    await expect(readVisitorIdentity(undefined, `${token}tampered`)).resolves.toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the tests and verify RED**

Run: `npm test -- src/features/identity/anonymous-session.test.ts`

Expected: FAIL because `anonymous-session.ts` does not exist.

- [ ] **Step 3: Implement the anonymous session boundary**

```ts
import { randomUUID } from "node:crypto";
import { createIdentitySession, identityCookieOptions, readIdentitySession, type Identity } from "./demo-session";
import { identityKey } from "./hmac";
import { env } from "@/lib/env";

export const ANONYMOUS_SESSION_COOKIE = "zodiac_anonymous";
export const anonymousCookieOptions = { ...identityCookieOptions, maxAge: 60 * 60 * 24 * 60 };

export function createAnonymousIdentity(): Identity {
  return { provider: "anonymous", identityKey: identityKey("anonymous", randomUUID(), env().IDENTITY_HMAC_SECRET) };
}

export function createAnonymousSession(identity: Identity) {
  return createIdentitySession(identity, "60d");
}

export async function readVisitorIdentity(legacy?: string, anonymous?: string) {
  return (await readIdentitySession(legacy)) ?? (await readIdentitySession(anonymous));
}
```

Change `createIdentitySession` to accept an optional expiration while keeping existing callers unchanged:

```ts
export function createIdentitySession(identity: Identity, expiration = "2h") {
  return sign({ identityKey: identity.identityKey, provider: identity.provider }, expiration);
}
```

Update the private `sign` helper to accept `expiration` and pass it to `.setExpirationTime(expiration)`. The anonymous JWT and cookie both last 60 days; legacy Kakao/demo sessions remain two hours.

- [ ] **Step 4: Run focused and identity regression tests**

Run: `npm test -- src/features/identity/anonymous-session.test.ts src/features/identity/demo-session.test.ts src/features/identity/hmac.test.ts`

Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/identity/anonymous-session.ts src/features/identity/anonymous-session.test.ts src/features/identity/demo-session.ts
git commit -m "feat: add signed anonymous visitor identity"
```

---

### Task 2: Anonymous Participation API

**Files:**
- Modify: `src/app/api/participations/route.ts`
- Create: `src/app/api/participations/route.test.ts`

**Interfaces:**
- Consumes: Task 1 anonymous identity/session helpers and existing `createOrRestoreParticipation(input, identity)`.
- Produces: successful participation responses with `Set-Cookie: zodiac_anonymous=...` only when a new anonymous identity was needed.

- [ ] **Step 1: Write failing route tests**

Mock only `cookies()` and `createOrRestoreParticipation`; exercise the real route handler and schema. Cover these literal outcomes:

```ts
it("creates an anonymous identity for a valid unauthenticated participation", async () => {
  const response = await POST(validParticipationRequest());
  expect(response.status).toBe(201);
  expect(response.headers.get("set-cookie")).toContain("zodiac_anonymous=");
  expect(createOrRestoreParticipationMock).toHaveBeenCalledWith(
    expect.objectContaining({ sign: "aries", wish: "건강한 하루" }),
    expect.objectContaining({ provider: "anonymous" }),
  );
});

it("does not mint a visitor cookie for invalid input", async () => {
  const response = await POST(requestWithMissingRequiredConsent());
  expect(response.status).toBe(400);
  expect(response.headers.get("set-cookie")).toBeNull();
});
```

Cover the legacy path explicitly:

```ts
it("preserves a valid legacy identity without creating an anonymous cookie", async () => {
  cookiesMock.mockResolvedValue(cookieStoreWithLegacyIdentity());
  const response = await POST(validParticipationRequest());
  expect(response.status).toBe(201);
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(createOrRestoreParticipationMock).toHaveBeenCalledWith(
    expect.any(Object),
    expect.objectContaining({ provider: "demo" }),
  );
});
```

- [ ] **Step 2: Run the route test and verify RED**

Run: `npm test -- src/app/api/participations/route.test.ts`

Expected: unauthenticated valid request returns the current 401.

- [ ] **Step 3: Implement parse-first anonymous participation**

In `POST`:

```ts
const cookieStore = await cookies();
const existingIdentity = await readVisitorIdentity(
  cookieStore.get(IDENTITY_SESSION_COOKIE)?.value,
  cookieStore.get(ANONYMOUS_SESSION_COOKIE)?.value,
);
const parsed = participationInputSchema.safeParse(await request.json().catch(() => undefined));
if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "입력 내용을 확인해 주세요." }, { status: 400 });

const identity = existingIdentity ?? createAnonymousIdentity();
const result = await createOrRestoreParticipation(parsed.data, identity);
const response = NextResponse.json({ participationId: result.participation.id, created: result.created }, { status: result.created ? 201 : 200 });
if (!existingIdentity) response.cookies.set(ANONYMOUS_SESSION_COOKIE, await createAnonymousSession(identity), anonymousCookieOptions);
return response;
```

- [ ] **Step 4: Run route, participation, and database tests**

Run: `npm test -- src/app/api/participations/route.test.ts src/features/participation/input.test.ts tests/integration/database.test.ts`

Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/participations/route.ts src/app/api/participations/route.test.ts
git commit -m "feat: allow anonymous event participation"
```

---

### Task 3: Login-Free Visitor UI and Local Recovery

**Files:**
- Modify: `src/app/event/event-wizard.tsx`
- Modify: `src/app/event/event-wizard.test.tsx`
- Modify: `src/app/event/page.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: participation response `{ participationId: string }`.
- Produces: local keys `zodiac-event-device-id` and `zodiac-event-participation`, each containing a UUID.

- [ ] **Step 1: Write failing component tests**

Add tests that assert the visitor sees no identity panel and can submit without auth:

```ts
it("submits without login and stores only the participation id", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ participationId: "participation-1" }), { status: 201 })));
  render(<EventWizard initialSign="aries" />);
  expect(screen.queryByRole("heading", { name: "내 혜택을 보관할게요" })).toBeNull();
  fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "건강한 하루" } });
  fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));
  fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));
  await waitFor(() => expect(localStorage.getItem("zodiac-event-participation")).toBe("participation-1"));
  expect(pushMock).toHaveBeenCalledWith("/event/result/participation-1");
});
```

Add these concrete recovery cases:

```ts
it("keeps the CTA disabled until wish and required consent are present", () => {
  render(<EventWizard initialSign="aries" />);
  const button = screen.getByRole("button", { name: /이벤트 참여하기/ });
  expect(button.hasAttribute("disabled")).toBe(true);
  fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "건강" } });
  fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));
  expect(button.hasAttribute("disabled")).toBe(false);
});

it("navigates even when local storage is unavailable", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ participationId: "participation-1" }), { status: 201 })));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  render(<EventWizard initialSign="aries" />);
  fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "건강한 하루" } });
  fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));
  fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));
  await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/event/result/participation-1"));
});

it("restores a valid locally stored participation", () => {
  localStorage.setItem("zodiac-event-participation", "11111111-1111-4111-8111-111111111111");
  render(<EventWizard />);
  expect(replaceMock).toHaveBeenCalledWith("/event/result/11111111-1111-4111-8111-111111111111");
});

it("clears a rejected local restoration without redirecting again", () => {
  localStorage.setItem("zodiac-event-participation", "11111111-1111-4111-8111-111111111111");
  render(<EventWizard restoreInvalid />);
  expect(localStorage.getItem("zodiac-event-participation")).toBeNull();
  expect(replaceMock).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run component tests and verify RED**

Run: `npm test -- src/app/event/event-wizard.test.tsx`

Expected: FAIL because auth UI remains and the component requires `authenticated`.

- [ ] **Step 3: Remove auth UI and implement storage recovery**

Change props to:

```ts
type EventWizardProps = {
  initialSign?: ZodiacSign["slug"];
  initialSpot?: string;
  restoreInvalid?: boolean;
};
```

Use `DEVICE_STORAGE_KEY = "zodiac-event-device-id"` and `PARTICIPATION_STORAGE_KEY = "zodiac-event-participation"`. Generate the device UUID once, send it as `X-Zodiac-Device-Id`, and derive the anonymous HMAC identity from it so concurrent first requests converge. Wrap the first-ID/read, POST, and cookie-response sequence in Web Locks under `zodiac-event-participation` to serialize simultaneous tabs, with a direct-call fallback for unsupported browsers. On mount, clear the participation key when `restoreInvalid`; otherwise validate it before `router.replace`. On successful POST, wrap storage writes in `try/catch` and always navigate. Remove `demoPersonas`, `authenticateDemo`, `isAuthenticated`, the identity panel, Kakao/demo UI, and auth-dependent validation. Disable CTA with:

```tsx
disabled={isSubmitting || !draft.wish.trim() || !draft.requiredConsent}
```

Update `event/page.tsx` to stop reading identity cookies and pass `restoreInvalid={query.restoreInvalid === "1"}`.

- [ ] **Step 4: Run component, lint, and type checks**

Run: `npm test -- src/app/event/event-wizard.test.tsx && npm run lint`

Expected: all PASS with no unused authentication CSS selectors or imports.

- [ ] **Step 5: Commit**

```bash
git add src/app/event/event-wizard.tsx src/app/event/event-wizard.test.tsx src/app/event/page.tsx src/app/globals.css
git commit -m "feat: simplify visitor flow with local recovery"
```

---

### Task 4: Anonymous Ownership Across Results, Cards, and Coupons

**Files:**
- Modify: `src/app/event/result/[id]/page.tsx`
- Modify: `src/app/event/coupon/[participationId]/page.tsx`
- Modify: `src/app/api/participations/[id]/card/route.ts`
- Modify: `src/app/api/participations/[id]/card/image/route.ts`
- Create: `src/features/identity/request-identity.ts`
- Create: `src/features/identity/request-identity.test.ts`

**Interfaces:**
- Produces: `identityFromCookieValues(legacy?: string, anonymous?: string)` as the single ownership lookup used by pages and APIs.
- Consumes: Task 1 `readVisitorIdentity` and both cookie constants.

- [ ] **Step 1: Write failing ownership lookup tests**

```ts
it("accepts a signed anonymous visitor when no legacy identity exists", async () => {
  const identity = createAnonymousIdentity();
  await expect(identityFromCookieValues(undefined, await createAnonymousSession(identity))).resolves.toEqual(identity);
});

it("prefers a valid legacy identity over an anonymous visitor", async () => {
  const legacyIdentity = { provider: "demo", identityKey: "legacy-owner" };
  const anonymousIdentity = createAnonymousIdentity();
  const legacyToken = await createIdentitySession(legacyIdentity);
  const anonymousToken = await createAnonymousSession(anonymousIdentity);
  await expect(identityFromCookieValues(legacyToken, anonymousToken)).resolves.toEqual(legacyIdentity);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npm test -- src/features/identity/request-identity.test.ts`

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement and apply ownership lookup**

Implement the focused helper as a thin call to `readVisitorIdentity`. In each page/API, read both `IDENTITY_SESSION_COOKIE` and `ANONYMOUS_SESSION_COOKIE`. Preserve 401 for APIs. For result and coupon pages, replace missing identity or ownership `notFound()` with:

```ts
redirect("/event?restoreInvalid=1");
```

This lets Task 3 clear stale local state and prevents redirect loops. Do not weaken repository ownership predicates.

- [ ] **Step 4: Run card and coupon ownership regressions**

Run: `npm test -- src/features/identity/request-identity.test.ts src/features/cards/repository.test.ts src/features/coupons/service.integration.test.ts`

Expected: all PASS, including stranger identity rejection.

- [ ] **Step 5: Commit**

```bash
git add src/features/identity/request-identity.ts src/features/identity/request-identity.test.ts src/app/event/result/[id]/page.tsx src/app/event/coupon/[participationId]/page.tsx src/app/api/participations/[id]/card/route.ts src/app/api/participations/[id]/card/image/route.ts
git commit -m "feat: protect anonymous visitor results and coupons"
```

---

### Task 5: Login-Free Browser Flow and Deployment Verification

**Files:**
- Modify: `tests/e2e/helpers.ts`
- Modify: `tests/e2e/visitor.spec.ts`
- Modify: `.superpowers/sdd/2026-08-28-zodiac-event-mvp/progress.md`

**Interfaces:**
- Consumes: complete Tasks 1–4 behavior.
- Produces: end-to-end proof of login-free completion and same-browser recovery.

- [ ] **Step 1: Update the failing E2E flow**

Remove `authenticateUniqueVisitor`. `completeVisitorFlow` must start with `page.goto("/event?sign=aries&spot=tunnel-a")`, fill wish, check required consent, click the CTA, and wait for the result image. Extend the visitor test:

```ts
const participationId = await completeVisitorFlow(page);
await page.goto("/event");
await expect(page).toHaveURL(`/event/result/${participationId}`);
await page.getByRole("link", { name: "현장 쿠폰 받기" }).click();
const code = await page.getByTestId("coupon-code").textContent();
await page.reload();
await expect(page.getByTestId("coupon-code")).toHaveText(code!);
```

Add a second browser context that navigates directly to the first context's result URL and expects redirection to `/event?restoreInvalid=1`.

- [ ] **Step 2: Run the updated E2E flow**

Run: `npm run test:e2e`

Expected: PASS. The behavior already has lower-level RED/GREEN coverage in Tasks 1–4; this test verifies the composed browser flow.

- [ ] **Step 3: Update the SDD ledger**

Append the anonymous visitor flow decisions, same-browser limitation, commits, verification commands, and deployment status to `.superpowers/sdd/2026-08-28-zodiac-event-mvp/progress.md`.

- [ ] **Step 4: Run full verification**

Run:

```bash
npm test
npm run lint
npm run build
npm run test:e2e
git diff --check
```

Expected: all unit/integration tests and 7+ Playwright tests PASS; lint, typecheck, build, and diff check exit 0.

- [ ] **Step 5: Commit, push, deploy, and verify public mobile flow**

```bash
git add tests/e2e/helpers.ts tests/e2e/visitor.spec.ts .superpowers/sdd/2026-08-28-zodiac-event-mvp/progress.md
git commit -m "test: verify anonymous visitor completion"
git push origin feat/mvp
docker compose up -d --build
docker compose up -d --wait
```

Use Chromium at 375×812 on `https://zodiac.devfor.link/event?sign=leo` and verify:

- no “내 혜택을 보관할게요”, Kakao, or demo account UI;
- wish + required consent enables participation;
- result card and coupon load;
- returning to `/event` restores the result;
- `document.documentElement.scrollWidth === document.documentElement.clientWidth`.
