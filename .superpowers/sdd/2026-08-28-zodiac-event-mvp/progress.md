# SDD ledger — plan: docs/superpowers/plans/2026-08-28-zodiac-event-mvp.md

## Pre-flight scan

| Scope | Producer / consumer check | Result |
|---|---|---|
| Task 1 | Environment contract, app shell, tooling, tests and listed files agree | Clean |
| Task 2 | Schema names, catalog contract, repositories, migration and integration test agree | Clean |
| Task 3 | HMAC identity and participation input feed transactional participation flow | Clean |
| Task 4 | Card wrapper, renderer, storage service and result route use defined participation IDs | Clean |
| Task 5 | Coupon issuance and redemption contracts match store and visitor routes | Clean |
| Task 6 | Reporting result shape matches dashboard groups and seeded admin authentication | Clean |
| Task 7 | E2E selectors rely on visitor, coupon, store, and admin outputs from Tasks 3–6 | Clean; selectors may require small accessibility labels during implementation |
| Task 8 | Reset guard, seed reuse, package script and delivery checks agree | Clean |
| Tasks 1 / 2 | Task 2 consumes environment and scripts created by Task 1 | Clean |
| Tasks 1 / 7 | Both modify `src/app/globals.css`; Task 7 only polishes observed accessibility gaps | Clean |
| Tasks 1 / 8 | Both modify `package.json`; Task 8 adds `demo:reset` without replacing earlier scripts | Clean |
| Tasks 2 / 3 | Task 3 consumes schema, catalog, and participation repository created by Task 2 | Clean |
| Tasks 2 / 4 | Task 4 consumes participation and result-card persistence from Task 2 | Clean |
| Tasks 2 / 5 | Task 5 consumes coupon/store tables and coupon repository created by Task 2 | Clean |
| Tasks 2 / 6 | Task 6 consumes reporting repository and seeded admin created by Task 2 | Clean |
| Tasks 2 / 8 | Task 8 reuses Task 2 seed module and fixed demo event slug | Clean |
| Tasks 3 / 4 | Task 4 result page begins after Task 3 creates or restores participation | Clean |
| Tasks 3 / 7 | Visitor E2E depends on Task 3 labels and demo authentication | Clean |
| Tasks 4 / 7 | Visitor E2E depends on Task 4 image alt text and retry behavior | Clean |
| Tasks 5 / 7 | Store and visitor E2E depend on coupon code test ID and redemption states | Clean |
| Tasks 6 / 7 | Admin E2E depends on Task 6 live stats | Clean |
| Tasks 7 / 8 | Task 8 invokes Task 7 smoke suite and updates README | Clean |

Ruling: Use actual installed dependency versions selected during Task 1 rather than pinning versions absent from the approved spec — avoids inventing stale versions; if wrong, dependency compatibility may require a later lockfile adjustment.

## AGY UX/copy audit

- Carry to Task 3: explain authentication as card/coupon preservation; keep development-demo disclosure visible without developer jargon.
- Carry to Task 3: show live `0/40자` wish counter, example placeholder, and friendly over-limit copy.
- Carry to Task 3: vary landing headline for sign-specific QR versus generic entry.
- Carry to Task 4: make coupon CTA visually primary after card generation; provide hashtag copy action.
- Carry to Task 5: fix store name and `[매장 전용] 현장 직원 확인 화면` label at top; distinguish redeemed, already-used, and invalid states.
- Carry to Task 5: word restored participation positively and link directly to existing card/coupon.
- Carry to Task 7: verify all above copy and transitions in mobile E2E.

Ruling: Adopt AGY findings as task-level UX acceptance details where they clarify approved flows, but omit emoji as mandatory copy — preserves brand flexibility; if wrong, proposal screens may feel less expressive than the audit recommendation.

Ruling: Visitor screens use rich proposal-demo motion: ambient star particles, zodiac line drawing, wizard transitions, result-card reveal, and coupon reveal. Implement with CSS-first motion tokens, disable through `prefers-reduced-motion`, and reduce work on low-capability devices. Store/admin motion remains minimal — maximizes proposal impact without risking field usability; if wrong, extra animation may distract from task completion.

Task 1: fix round 1/5 (1 addressed, 0 open — empty optional Kakao environment values normalized; commits 0f80f15..8cf6e3e)
Task 1: complete (commits 0383fa3..8cf6e3e, review clean)
Task 2: complete (commits 8cf6e3e..ad6f469, review clean)

Ruling: Add an out-of-plan deployment task before Task 3 using a production Next.js container on external network `traefik_default`, router/service `zodiac`, host `zodiac.devfor.link`, HTTPS entrypoint, and existing external PostgreSQL/MinIO — fulfills explicit deployment request; if wrong, local Traefik naming or DNS may require a compose-label adjustment.
Deployment task: complete (commits ad6f469..a754fed, Cursor review clean; public HTTPS 200; container healthy)
Task 3: fix round 1/5 (1 addressed, 0 open — authenticated UI now requires verified signed identity cookie; commits b4f2635..dd785f8)
Task 3: complete (commits a754fed..dd785f8, review clean)

## AGY RFP compliance audit after Task 3

- Verdict: `ON_TRACK`; no blocker in completed foundation.
- Current OK: QR/12-sign routing, versioned consent and 40-char wish validation, HMAC identity and DB uniqueness, PostgreSQL/MinIO portability, atomic repository boundaries.
- Roadmap covered: result/share UI in Task 4, coupon/store console in Task 5, live admin in Task 6, unmanned mobile E2E in Task 7.
- Acceptance checks carried forward: invalid QR fallback; 41-char server rejection and two consent rows; repeated identity restores participation/coupon; 1080×1350 Korean card bounds; concurrent redeem exactly one success; result download/share fallback; 375px staff-free completion; dashboard update within 15 seconds; RDS/S3 environment-only switch; duplicate card generation idempotency.

Ruling: Treat AGY's ten RFP acceptance checks as mandatory review evidence for Tasks 4–7 even where the plan described them less explicitly — strengthens proposal fidelity; if wrong, extra tests may increase MVP implementation time.

Ruling: Task 4 coupon CTA must not navigate to the Task 5 route before that route exists; show a disabled “쿠폰 준비 중” state, then Task 5 replaces it — removes a current dead end while preserving task boundaries; if wrong, reviewers may expect coupon issuance inside Task 4.
Task 4: fix round 1/5 (8 addressed, 0 original open — ownership, private proxy, atomic retry, stale lease, blob download, clipboard fallback, dead CTA, generic errors; commits 29f2223..bfe17f0)
Task 4: fix round 2/5 (1 addressed, 0 open — claim-token fencing and token-scoped object keys; commits bfe17f0..b5aac43)
Task 4: complete (commits dd785f8..b5aac43, Cursor review clean, AGY RFP/UX PASS)
Task 5 carry-forward: replace disabled `쿠폰 준비 중` CTA with active issuance/view route.
Task 5: fix round 1/5 (5 addressed — spoofable proxy headers, unbounded limiter, shared unknown bucket, stale active-store session, scheme-blind Origin; commits 545f835..0a3800e)
Task 5: fix round 2/5 (1 addressed — store-wide hard-lock DoS replaced with Traefik source rate limiting; commits 0a3800e..a2d5605)
Task 5: complete (commits b5aac43..a2d5605, Cursor security review PASS, AGY RFP/UX PASS)
Task 6: fix round 1/5 (3 addressed — shared current-event selection, repeatable-read reporting snapshot, polling abort/sequence fencing; commits c7366cb..2f542d6)
Task 6: fix round 2/5 (1 addressed — post-JSON stale response fencing; commits 2f542d6..ef1d83b)
Task 6: complete (commits a2d5605..ef1d83b, Cursor code/security PASS, AGY RFP/UX PASS)
Task 6: deployment fix round 3/5 (2 addressed — fixed public Origin behind TLS termination and container-network PostgreSQL/MinIO endpoints; commits ef1d83b..43455d5; Cursor PASS; live admin/store auth 200)
Task 7: fix round 1/5 (observed store hydration race addressed by disabling inputs/actions before hydration and removing native button submission; commit 28f1dcb)
Task 7: complete (commit 28f1dcb, smoke chain PASS: 20 files/40 tests + build + 6 Playwright E2E; Cursor security PASS, AGY RFP/UX PASS)
Task 8: implementation complete (commit 450bfec, 21 files/42 tests + lint/type/build PASS; production and fixed-slug guards tested; Cursor safety PASS, AGY operations PASS)
Task 8: actual `npm run demo:reset` executed after explicit user approval; read-only post-reset audit PASS (event retained, participations 0, result cards 0, coupons 0, redemptions 0, stores 3, admins 1).

## Anonymous device participation simplification — 2026-08-31

- Approved design: remove Kakao/demo authentication from the default visitor funnel; use a signed anonymous browser identity and store random `deviceId` plus `participationId` in `localStorage`.
- Accepted MVP limitation: duplicate prevention and recovery are scoped to the same browser. Clearing cookies/site storage or changing browser/device creates a new visitor.
- Security boundary: anonymous UUID source is converted to an HMAC identity key; the source identifier is not stored in PostgreSQL or exposed to browser JavaScript. Result, image, and coupon access retain server-side ownership checks.
- Compatibility: Kakao/demo server routes remain available for future reactivation. A valid legacy session takes precedence over an anonymous session.
- Storage failure behavior: participation and current result navigation continue even if `localStorage` is unavailable; only later automatic recovery is lost.
- Implementation commits: `610fb9f` signed anonymous visitor identity; `407ea52` anonymous participation API; `61a516e` login-free visitor UI/local recovery; `292012e` anonymous result/card/coupon ownership.
- Verification: focused identity/API/UI/ownership tests PASS; login-free Playwright suite PASS (7/7), including same-browser restoration and cross-browser URL-only rejection.
- Cursor review P1 addressed: cookie-less parallel first requests now send the same browser `deviceId`, producing the same HMAC identity and converging on the existing event/user uniqueness constraint.
- Cursor follow-up P1 addressed: Web Locks serializes first participation across simultaneous tabs through cookie receipt; focused component coverage verifies the lock boundary.
- Deployment: commit `0f401f5` pushed to `feat/mvp`; container rebuilt healthy; public 375×812 smoke PASS at `https://zodiac.devfor.link/event?sign=leo` (auth UI absent, CTA enabled after wish/required consent, no horizontal overflow, Leo guidance art present).
