# Wishket Screen Portfolio PPT Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a 12-slide, screenshot-led Korean PowerPoint portfolio for the Wishket application.

**Architecture:** Playwright captures sanitized mobile visitor, mobile coupon, store, and desktop admin states from an isolated production-mode demo. A reproducible HTML slide deck provides the visual reference and preview PNGs. PptxGenJS recreates each slide with native editable text and shapes while embedding only actual web-screen captures as images.

**Tech Stack:** Playwright, HTML/CSS, Node.js, PptxGenJS, Sharp, PowerPoint Open XML

**Spec:** `docs/superpowers/specs/2026-08-31-wishket-screen-portfolio-design.md`

## Global Constraints

- Exactly 12 slides in 16:9 format, written in Korean.
- Screenshots occupy at least 60% of screen-introduction slides.
- Every slide displays: `본 화면과 콘텐츠는 프로젝트 이해를 돕기 위해 임의로 구성한 예시이며, 실제 구축 시 요구사항과 디자인에 따라 모두 변경 가능합니다.`
- Never expose passwords, PIN values, cookies, environment variables, or personal information.
- Describe only implemented security controls as complete.
- Do not redeem a new coupon merely to create a screenshot.

---

### Task 1: Reproducible Screen Capture Set

**Files:**
- Create: `portfolio/scripts/capture-screens.mjs`
- Create: `portfolio/captures/*.png`

**Interfaces:**
- Consumes: `https://zodiac.devfor.link/`, demo credentials from environment, installed Playwright Chromium.
- Produces: `landing-mobile.png`, `wish-mobile.png`, `result-mobile.png`, `coupon-mobile.png`, `store-login.png`, `store-console.png`, `admin-dashboard.png`, `admin-charts.png`.

- [ ] **Step 1: Implement explicit capture-state assertions**

Before every screenshot, use `getByRole`/`getByText` assertions for the expected title and reject any page containing a password, PIN value, or environment key. Set mobile captures to 390×844 and admin captures to 1440×1000.

- [ ] **Step 2: Capture visitor screens without coupon redemption**

Authenticate with a reusable demo visitor, open the existing participation flow, and capture only visitor-owned result/coupon data. Crop browser chrome by using `page.screenshot({ fullPage: true })`; never write cookies or storage state under `portfolio/`.

- [ ] **Step 3: Capture authenticated store and admin screens**

Authenticate through the actual login forms using environment variables, wait for the expected headings, capture the screens, and clear the browser context afterwards.

- [ ] **Step 4: Validate capture dimensions and sensitive text**

Run a Node verifier using Sharp metadata and OCR-independent source checks. Expected: eight non-empty PNGs, widths of 390 or 1440, and no credential strings in filenames or companion metadata.

### Task 2: Twelve-Slide HTML Source

**Files:**
- Create: `portfolio/slides.html`
- Create: `portfolio/slides.css`
- Create: `portfolio/scripts/render-slides.mjs`
- Create: `portfolio/rendered/slide-01.png` through `slide-12.png`

**Interfaces:**
- Consumes: Task 1 PNG captures.
- Produces: twelve `.slide` elements at 1600×900 and twelve rendered PNGs.

- [ ] **Step 1: Create the complete Korean copy and slide structure**

Implement the exact 12-section order from the spec. Use concise headings, one-sentence summaries, 3–5 supporting points, and a visible `.disclaimer` on every slide.

- [ ] **Step 2: Compose screenshots and diagrams**

Use device frames for mobile captures, a three-role flow for slide 2, an arrow flow for slide 3, a security-control grid for slide 11, and an infrastructure flow for slide 12. All diagrams must be HTML/CSS rather than external artwork.

- [ ] **Step 3: Render slides with Playwright**

Open `slides.html`, assert exactly 12 `.slide` elements and 12 disclaimer elements, then screenshot each element at 1600×900 into `portfolio/rendered/`.

- [ ] **Step 4: Run visual overflow checks**

For every slide assert `scrollWidth === clientWidth`, `scrollHeight === clientHeight`, all text bounding boxes remain within the slide, and every referenced image has `naturalWidth > 0`.

### Task 3: PowerPoint Assembly

**Files:**
- Create: `portfolio/scripts/build-pptx.mjs`
- Create: `portfolio/zodiac-event-wishket-portfolio.pptx`
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Consumes: structured slide copy/layout from Task 2 and the eight Task 1 screen captures; rendered slides are visual references only.
- Produces: a 16:9 PowerPoint with native editable authored text/shapes, rasterized web-screen captures only, and document metadata identifying it as a Wishket portfolio.

- [ ] **Step 1: Add PptxGenJS as a development dependency**

Run `npm install --save-dev pptxgenjs`. Do not add runtime application dependencies.

- [ ] **Step 2: Assemble the PowerPoint**

Set `pptx.layout = "LAYOUT_WIDE"`, recreate the twelve layouts with native `addText`/shape elements, embed only the actual application screenshots as images, set Korean title/subject metadata, and write `portfolio/zodiac-event-wishket-portfolio.pptx`. All headings, descriptions, bullets, labels, disclaimers, and demo access details must remain editable.

- [ ] **Step 3: Verify the Open XML package**

Use `unzip -t` and inspect `[Content_Types].xml`, `ppt/presentation.xml`, slide XML count, media count, page size, and text runs. Expected: valid archive, 12 slide XML files, raster media limited to app captures/assets, Korean authored copy present as editable XML text, and 16:9 dimensions.

### Task 4: Final Portfolio QA and Handoff

**Files:**
- Create: `portfolio/README.md`
- Verify: all portfolio files from Tasks 1–3

**Interfaces:**
- Produces: final PPT, capture folder, slide previews, and regeneration instructions.

- [ ] **Step 1: Build from a clean portfolio output state**

Delete only generated files under `portfolio/captures/`, `portfolio/rendered/`, and the target PPT, then run capture, render, and PPT scripts in order.

- [ ] **Step 2: Inspect slide contact sheets**

Generate a 4×3 contact sheet with Sharp, inspect it visually, and separately inspect slides 1, 8, 10, and 11 at original detail.

- [ ] **Step 3: Run final automated checks**

Confirm 12 slides, 12 disclaimers, eight captures, no missing images, no overflow, valid PPT archive, no secrets under `portfolio/`, and `git diff --check` passes.

- [ ] **Step 4: Document regeneration and deliver files**

Document environment-variable names without values, commands, output paths, and that authored PPT text/shapes remain editable while app screenshots remain raster images. Provide clickable links to the PPT and contact sheet.
