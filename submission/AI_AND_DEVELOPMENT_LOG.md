# AI & Development Log — ATLAS Hackathon 2026: Prompt to Product

**Competition:** ATLAS Hackathon 2026 ("Prompt. Build. Launch.") — Round 1 (Online 24-Hour Hackathon)  
**Organisers:** ATLAS SkillTech University & uGDX School of Technology, Mumbai  
**Date:** 19 December 2026  
**Problem Statement:** **A. Economics — EC1: Student Budget Coach**  
> *Real-World Problem:* Students overspend on small, recurring expenses and often lack savings habits.  
> *What Teams Can Build:* A chatbot or application that categorizes expenses, helps users set savings goals, and sends weekly reminders.

---

## 1. Hackathon Guidelines & Judging Criteria Checklist
| Criterion | Weight | Planned Evidence & How We Meet It | Status |
| :--- | :---: | :--- | :---: |
| Problem Understanding | 15% | Grounded in Indian student UPI micro-spend behaviors & behavioral economics biases | Done |
| Innovation & Originality | 20% | Original **BuckSave** concept with Hairline isometric figures, minimal Gen Z UI & weeks-reveal onboarding | Done |
| Use of Technology / AI | 20% | Natural-language expense categorization, recurring leak detection, server-side Gemini proxy (`api/coach.ts`) + instant local fallback | Done |
| Prototype Quality | 20% | Responsive React/TS/Vite web app verified via `oxlint`, `tsc -b`, `vite build`, logic suite & Playwright E2E | Done (pending live deploy URL) |
| Design & User Experience | 10% | Monochrome black/charcoal/white + single `#4cc38a` accent, Unslop 4px grid, Hairline interactive figures, streamlined onboarding | Done |
| Research & Evidence | 10% | Cited fintech & behavioral economics studies (`research/economics_research.md`) + LLA 9 habits (`research/core_habits_reference.md`) | Done |
| Pitch & Communication | 5% | Structured submission PDF + 60–90 second pitch video | Planned |

**Mandatory Submission Deliverables:**
- [ ] Publicly accessible working prototype link (live Vercel deploy pending)
- [ ] One PDF document (Problem understanding, Proposed solution, Research & evidence, Prototype link, AI & Development Log)
- [ ] Separate 60–90 second pitch video showcasing the solution & key features
- [x] Originality compliance (no plagiarism or pre-built projects; full AI tool transparency)

---

## 2. AI Tools, Agent Workflows & Developer Tooling Used
| Timestamp (IST) | Tool / Model | Category | Purpose & Output |
| :--- | :--- | :--- | :--- |
| 19 Dec 2026, 10:19 | **Antigravity AI Assistant** (Google DeepMind) | Agentic IDE / Coding Assistant | Requirement breakdown, planning, research synthesis, workspace setup, documentation |
| 19 Dec 2026, 10:21 | **Vite + React + TypeScript** (`create-vite@9.4.1`) | Project Scaffolding | Initial workspace scaffold created in `ATLAS/` (package install paused pending tool setup) |
| 19 Dec 2026, 10:23 | **Graphify** (`graphifyy` via `uv`) | Knowledge Graph Tool | Initialized in `graphify-out/` to map codebase, research docs, and architecture relationships |
| 19 Dec 2026, 10:25 | **Ruflo** (`ruflo v3.88.0`) | Multi-Agent Orchestration | Installed and initialized `.claude/`, `.claude-flow/`, `.swarm/`, and `.mcp.json` |
| 19 Dec 2026, 10:24 | **Web Research** (Agent Search Tool) | Secondary Research | Gathered verified Indian student UPI spending stats & behavioral economics literature |
| 19 Dec 2026, 10:39 | **Unslop Skill** (`heydamir/unslop`, CC BY 4.0) | Design Craft System | Installed in `.agents/skills/unslop` to enforce minimal, non-AI-slop UI (4px grid, neutral ramp, quiet chrome, tabular numbers, Lucide line icons, purposeful motion) |

---

## 3. Chronological Development & Research Log

### 10:19 — Problem Statement & Rules Intake
- Reviewed Round 1 structure (24-hour online sprint, PDF + 60–90s pitch video).
- Locked in problem statement **EC1 – Student Budget Coach** (Economics track).
- Recorded official judging criteria weights, originality rules, scholarship/prize context, and the mandatory AI & Development Log requirement.

### 10:21–10:22 — Course Correction & Tool-First Approach
- Team explicitly paused app-building (`npm install` cancelled) to prioritize **tool setup** and **domain research** before writing application code.
- Base Vite React + TypeScript template files exist in the workspace root; no custom application code has been written yet.

### 10:23 — Knowledge Graph Setup (Graphify)
- Verified `graphify`, `uv`, and Python installation.
- Initialized `graphify-out/.graphify_python` and `graphify-out/.graphify_root` pointing to `/Users/ayushrajeshpoojary/PROJECTS/ATLAS`.

### 10:24 — Student Economics & Behavioral Finance Research
- Saved structured notes in `research/economics_research.md`.
- **Key Verified Findings:**
  - **75%–76%** of UPI transactions by young Indian users are under **₹2,000** (*superSpends* youth fintech study, via Mathrubhumi), peaking 6–11 AM and 6–11 PM+.
  - **70%–75%** of young digital payment users admit to spending more due to reduced *"pain of paying"* (*arXiv / RJWAVE*).
  - **40%–44%** of college students make unplanned purchases triggered by cashback/scratch cards (*IJARSCT*).
  - **50%–60%** of college students do not maintain a formal monthly budget (*IJARSCT*).
  - Behavioral levers mapped directly to product design: **Pain of Paying**, **Present Bias (β–δ discounting)**, **Status Quo Bias & Inertia**, **Ostrich Effect**, and **If-Then Implementation Intentions** (*Washington University CSD, IJSREM*).

### 10:25–10:28 — Multi-Agent Orchestration Setup (Ruflo)
- Installed `ruflo v3.88.0` and completed `ruflo init` (telemetry opted **out**).
- Generated `.claude/`, `.claude-flow/config.yaml`, `.swarm/memory.db`, `.swarm/agentdb-memory.db`, and `.mcp.json`.
- `ruflo doctor` completed: **25 passed, 12 warnings** (SQLite Memory DB & AgentDB integrity OK, MCP server `claude-flow` configured, TypeScript v7.0.2 detected; warnings only for optional items like git init, daemon, and API keys).

### 10:31 — Platform Decision: Web App First
- Team decided to build a **responsive web application** (instead of a native mobile app) so judges get an instant, **publicly accessible browser link** on both desktop and mobile with zero installation friction.
- Stack remains **Vite + React + TypeScript + Tailwind CSS**, easily deployable to Vercel/Netlify for the Round 1 submission URL.

### 10:36 — Core Money-Habits Reference Added
- Team selected **Labour Law Advisor — "9 Simple Habits to Save Money in 2025"** (`https://www.youtube.com/watch?v=kywWhBXyFg0`) as the **core habit framework**.
- Mapped all 9 habits (Borrow Wisely, Track Spending, Cut Bad Spending, Organize Records, Smart Big Purchases, Invest Wisely, Buy in Bulk, Health, Never Stop Learning) directly to student-focused web app features in `research/core_habits_reference.md`.

### 10:38–10:39 — Product Vision, Gen Z Tone & Unslop Design Skill Installed
- **Onboarding & Personalization Blueprint (Team Idea):**
  1. Ask user's **name** on first visit and use it naturally across the experience.
  2. **Goal-first setup** (*"What are you manifesting?"*): 6 default choices (**New Phone**, **Trip with Friends**, **Study Abroad**, **Laptop / Tech Upgrade**, **Concert / Fest Pass**, **Emergency Stash**) + free-text **chatbot input** for any custom goal.
  3. Ask **expected weekly waste baseline** (*"Roughly how much disappears in a week on random stuff?"*).
  4. **Manifestation Progress Bar:** Grows with every saved rupee so progress feels visual, rewarding, and motivating.
  5. **Natural Gen Z voice** across UI copy — relatable, direct, calm, never cringey or overly corporate.
- Cloned and installed **Unslop** (`https://github.com/heydamir/unslop`, CC BY 4.0 by Damir Sokolovsky `@heydamir`) into `.agents/skills/unslop`.
- Extracted core design tokens (`tokens.md` & `SKILL.md`): 4px spacing grid, warm/graphite neutral ramp, single accent, Lucide line icons (16–18px, stroke 1.5), sentence case, `tabular-nums` for all ₹ figures, nested radius, quiet chrome, and purposeful motion (`cubic-bezier(0.22, 1, 0.36, 1)`).

### 10:42–10:43 — Finalized Brand, Minimal Visual Direction & Local Storage Persistence
- **Brand Name:** **BuckSave** (tagline: *"Spend less. Manifest more."*)
- **Visual-First Rule:** Minimal text, zero random filler words, bold clear key words & ₹ numbers, clean geometric shapes and visual progress bars doing the talking.
- **No Firebase for Round 1:** Decided to skip Firebase in favor of instant `localStorage` persistence + multi-profile switcher ("Continue as [Name]" / "Switch Profile" / "Demo Mode"). Gives judges zero-friction access with zero auth walls; **Firebase Auth + Firestore** documented as V2 cross-device roadmap.
- **Documentation Requirement:** Full `README.md` + updated `AI_AND_DEVELOPMENT_LOG.md` + submission PDF & 60–90s pitch script.

### 10:49–10:50 — Secure Server-Side Gemini Proxy + Local Fallback
- Team decided **users should never be asked for an API key**; only the developer supplies `GEMINI_API_KEY` for the competition via environment variables (`.env.local` / Vercel).
- Added **`api/coach.ts`** (Vercel Serverless Function) so the API key stays strictly on the server (never exposed in browser JS or GitHub), with `gemini-2.0-flash` → `gemini-1.5-flash` fallback and 5.5s timeout.
- Added **`.env.example`** template (no secrets committed).
- Wired **`requestCoachReply()`** in `src/lib/coachEngine.ts` with automatic fallback to the instant local NLP coach if offline, unconfigured, or rate-limited.

---

## 4. What Makes Our Planned Solution Special (To Expand During Ideation)
- Built specifically for **Indian student realities** (₹ INR, UPI micro-spends, chai/coffee/auto/delivery leaks, allowances vs. part-time budgets).
- Grounded in **behavioral economics**, not just passive expense charts: targets the *psychology* behind small recurring leaks.
- *(Update this section as YouTube research insights, feature ideas, and user feedback are added.)*

---

## 5. Sources Referenced
1. Mathrubhumi / *superSpends* — Youth UPI micro-transaction patterns in India
2. IJARSCT — Empirical studies on Indian college students' digital payment & budgeting habits
3. arXiv & RJWAVE — Research on frictionless digital payments and overspending
4. Washington University (CSD) — Field evidence on reminder-based savings nudges
5. IJSREM — Consumer awareness of recurring subscription costs
6. **Labour Law Advisor (YouTube):** *9 Simple Habits to Save Money in 2025* — https://www.youtube.com/watch?v=kywWhBXyFg0 (Core habit reference; mapped in `research/core_habits_reference.md`)

---

## 6. Implementation, Spec Alignment & Verification Log (Milestones 1–4)

### 11:00–11:25 — Spec & Architecture Alignment (`SPEC.md` + Stage-1 Audit)
- Conducted a full pre-build audit of the repository (`src/`, `api/`, `vite.config.ts`, `index.html`) against all product, visual, and privacy requirements and documented the unified contract in `SPEC.md`:
  - **Cross-milestone navigation contract (`TabId`):** Aligned `TabId` in `src/types.ts` to `'home' | 'expenses' | 'leaks' | 'weekly' | 'coach'` so sidebar/bottom-tab navigation and view state share a single source of truth.
  - **`/api/coach` zero-error fallback contract:** Identified that returning HTTP `503` from `api/coach.ts` when `GEMINI_API_KEY` is unset—or lacking a `/api/coach` handler during `vite` dev/preview—triggers browser `console.error` failures. Standardized both `api/coach.ts` and a Vite `configureServer`/`configurePreviewServer` middleware plugin (`vite.config.ts`) to return HTTP `200` `{ fallback: true, reason: ... }` cleanly without touching `.env.local`.
  - **Hairline stepped-height hit-testing contract:** Designed `savings-pillars` so each pillar tests pointer coordinates against its own rest-top plane (`unproj(C, p[0], p[1], pillar.restZ)`) rather than a single flat plane, preventing parallax mis-hits between filled (raised) and unfilled (lowered) pillars.
  - **Rolling 7-day weekly window + ISO-8601 week key:** Paired a rolling 7-day calculation (`now - 6 days` through `now`) for weekly spend/save metrics with local-timezone ISO-8601 week keys (`YYYY-Www`) for persistent weekly check-in completion and reminder banner snoozing.

### 11:30–11:36 — Milestones 1–3 Implementation Decisions
- **Milestone 1 (Types, Presets, Store, Server/Preview Fallback, Theme Foundation):**
  - Fixed all **14 `TS1484` `verbatimModuleSyntax` errors** across `GoalIcon.tsx`, `Onboarding.tsx`, `presets.ts`, `coachEngine.ts`, and `useBuckSaveStore.ts` by converting type imports to `import type`.
  - Refactored `src/index.css` to the **Unslop Dark Graphite** monochrome ramp (`#09090b` canvas, `#131316` card, `#1c1c21` raised, `#fafafa` primary ink, `#a1a1aa` secondary, `#8a8a93` muted) with strictly **one functional accent** (`#4cc38a` muted emerald) and zero decorative gradients, glows, or secondary chromatic hues.
  - Trimmed `DM Sans` weights in `index.html` to `400;500;600`.
  - Extended `src/types.ts` and `src/store/useBuckSaveStore.ts` with `WeeklyCheckIn`, `unitAmount` on `DetectedLeak`, `updateTransaction`, `dismissWeeklyBanner`, `completeWeeklyCheckIn`, `appendMessagesToProfile`, `makeId` monotonic + UUID suffixing, and `lastSaveDate` daily streak guarding.
- **Milestone 2 (Hairline Kernel & Custom Isometric Figures):**
  - Implemented `src/lib/hairlineKernel.ts` (typed isometric projection, rounded prism/fillet/ring geometry, springs, staggered tweens, `IntersectionObserver` pause, `prefers-reduced-motion` support, and clean `disposer` teardown).
  - Built `src/lib/hairlineFigures.ts` and `src/components/HairlineFigure.tsx` with two purpose-built interactive figures:
    - **`savings-pillars`**: 3×4 stepped vault plinth of 12 rounded pillars proportional to goal savings progress, keeping pillar `0` highlighted with `.hi` at `0%` rest and using per-pillar `restZ` `unproj` hit-testing.
    - **`ledger-riffle`**: 6-card isometric ledger tray mapping the 6 spending categories (`Food & Chai`, `Delivery`, `Commute`, `Subscriptions`, `Study`, `Fun`) with staggered lift tweens and category filter selection.
- **Milestone 3 (Onboarding Polish & Main App Views):**
  - Removed the geometric logo tile from `Onboarding.tsx` (using wordmark-only **BuckSave**) and deleted unused Vite starter assets (`src/App.css`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`, `public/icons.svg`, `public/favicon.svg`).
  - Added `goalMode: 'preset' | 'custom'` and `onBlur` target clamping in `Onboarding.tsx`, plus `savings-pillars` isometric preview in Step 3 (`Reality Check`).
  - Built the responsive shell (`src/App.tsx`, `ProfileMenu.tsx`) and 5 workspace views (`DashboardHome.tsx`, `ExpensesView.tsx`, `LeaksView.tsx`, `WeeklyView.tsx`, `CoachView.tsx`) supporting inline goal/pace editing, `scaleX` progress bar motion, Recharts category chart (`height={220} minWidth={0}`), one-tap `Log skip (+₹unitAmount)`, weekly check-ins, and zero API key inputs in UI.

### 11:36–11:45 — Verification & Targeted Defect Repairs
- **Goal cost regex word-boundary fix (`src/data/presets.ts`):** Corrected `estimateGoalCost()` regex handling and conversational prefix stripping so decimal suffixes (`2.5k`, `1.5L`) and model numbers (`iPhone 16` → `₹75,000`) resolve accurately while preserving the `>= 500` guard.
- **Browser favicon 404 fix (`index.html`):** Gate 1 Playwright E2E initially flagged a `404 Not Found` `console.error` for `/favicon.ico` after `public/favicon.svg` removal; resolved by adding `<link rel="icon" href="data:," />` in `index.html` (no logo asset, zero console errors).
- **Partial legacy `localStorage` profile hydration (`src/store/useBuckSaveStore.ts`):** Added `normalizeProfile`, `normalizeTransaction`, `normalizeMessage`, `normalizeCheckIn`, and `normalizeReminders` so malformed or partial legacy `localStorage` records hydrate safely with valid defaults instead of crashing on render.
- **Coach double-submit & profile-switch isolation (`src/components/CoachView.tsx`):** Added synchronous `sendingRef` concurrency guard alongside `isSending` state, optimistic post-entry profile snapshot calculation, and `targetProfileId` capture (`onAppendMessagesToProfile(targetProfileId, ...)`) so rapid submissions or profile switches mid-request never drop or cross-contaminate messages.
- **Static & Browser E2E Verification:** Confirmed `npm run lint` (`oxlint`, 0 errors), `npm run build` (`tsc -b && vite build`, 0 errors), 0 forbidden competition terms or Firebase/Neon references in `index.html`/`src/`, and clean Playwright E2E execution across laptop (`1440x900`) and mobile (`390x844`) viewports with zero horizontal overflow and full persistence across reloads.

### Post-Build — Graphify Repository Map & Git Hygiene
- Regenerated the Graphify knowledge graph in `graphify-out/` against the completed BuckSave codebase and docs (`README.md`, `research/`, `submission/`, `src/`, `api/`).
- Added `graphify-out/` to `.gitignore` because `graphify-out/.graphify_root` and report metadata reference local filesystem paths, ensuring `.env.local` and `graphify-out/` remain excluded from git commits.

---

## 7. Revision Pass — Minimal Onboarding & Technical Cleanups

### 12:33 — Onboarding Simplification & Weeks Reveal Animation (`src/components/Onboarding.tsx`)
- **Footer removed:** Deleted `Saved locally` and `9 habits · zero clutter` footer across all onboarding steps.
- **Step labels simplified:** Changed `01 / Setup`, `02 / Goal`, and `03 / Reality Check` to `01`, `02`, and `03`.
- **Step 2 (`Pick what you are saving for`):** Removed estimated ₹ cost text from all 6 preset cards and hid the custom-goal `Parsed goal / Est` preview pill so Step 2 stays purely visual; enlarged goal icons (`w-12 h-12` container, `w-6 h-6` icon) with centered bold labels.
- **Step 3 (`Weekly spend leak`):** Removed *Time to goal*, *Daily pace*, *Manifesting* header, and the `savings-pillars` Hairline panel so only the **weekly spending leak slider** and **estimated cost** (with adjustable ₹ input) remain.
- **Step 4 (Dedicated weeks reveal screen):** Clicking `Start [Goal]` plays a smooth, eased counting-up animation (`0` → estimated weeks, `requestAnimationFrame`, `1100ms`, respects `prefers-reduced-motion`) showing **only** the bold week number and `week`/`weeks` label before auto-entering the dashboard after `2200ms` (tap or press Enter/Space to skip immediately).

### 12:33 — Technical Cleanups (`package.json`, `src/App.tsx`, Dev Log)
- **Scoped lint script (`package.json`):** Updated `"lint"` to `"oxlint src/ api/ vite.config.ts"` so pre-existing `.claude/helpers/*` scripts no longer produce unrelated warnings.
- **Package rename (`package.json`):** Renamed `"name"` from `"atlas"` to `"bucksave"` for complete brand hygiene.
- **Route/tab code splitting (`src/App.tsx`):** Converted `ExpensesView`, `LeaksView`, `WeeklyView`, and `CoachView` to `React.lazy` + `Suspense` so `recharts` and secondary tabs split into separate chunks for faster mobile loads.
- **Checklist updated:** Synced Section 1 status table and originality checkbox with completed build state (remaining open items: live Vercel URL, PDF, and 60–90s pitch video).

### 12:43 — Gen Z Copy Pass & Two-Beat Weeks Reveal Choreography
- **Two-beat reveal animation (`src/components/Onboarding.tsx`):** Beat 1 counts up `0` → estimated weeks (`1100ms` eased). At `1150ms`, the number block glides smoothly upward (`-translate-y-3.5`) while `"till your {goalLabel} hits"` (or `"drops"` for `≤ 4` weeks) fades and rises cleanly underneath (`3000ms` total auto-enter, tap/click/Enter to skip).
- **Consistent natural Gen Z voice across every view** (minimal, bold, zero emojis, zero exclamation marks):
  - `Onboarding.tsx`: `"Yo {firstName}, what's the flex"`, `"Real talk, {firstName}. Weekly burn?"`, `"Gone every week"`, `"Lock in {goalLabel}"`, `"Peep demo"`, `"Or drop your own goal"`.
  - `DashboardHome.tsx`: `"Yo {firstName} · {goalLabel}"`, `"Week check-in"`, `"Run it"`, `"Stacked so far"`, `"% locked"`, `"Manifested"`, `"Tweak goal"`, `"Quick stash"`, `"No cap, instant"`, `"Playbook"`, `"Next play"`, `"Latest moves"`.
  - `ExpensesView.tsx`, `LeaksView.tsx`, `WeeklyView.tsx`, `CoachView.tsx`, `presets.ts`, `useBuckSaveStore.ts`: aligned to the same natural Gen Z tone (`"Where it went"`, `"Log it"`, `"Leak Radar"`, `"Lowkey drains that add up"`, `"Skipped it"`, `"Yo {firstName}, weekly check"`, `"Grinding"`, `"Cleared"`, `"Yo {firstName}, talk money"`, `"hype me up"`, `"Cooking"`).

### 12:45 — Nav Reorder & Queued AI Categorizer Bug (Root Cause Found)
- **Nav reorder (`src/App.tsx`):** Moved **Coach** directly after **Home** (`Home → Coach → Expenses → Leaks → Weekly`) on both laptop sidebar and mobile bottom bar.
- **Queued for next AI pass (completed below):**
  - **Root cause found in `src/lib/coachEngine.ts` (`detectCategory`):** Substring matching (`lower.includes('pen')`) caused `"s**pen**t"` in `"200 spent on a doll"` to falsely classify as **`Study`**. Same substring hazard affected `'tea'`, `'bus'`, `'plan'`, etc.
- **Voice input upgraded (`src/components/VoiceOverlay.tsx`):** Full-screen monochrome reactive orb that smoothly **grows and shrinks in real time** with RMS voice amplitude (`AudioContext` + `AnalyserNode` time-domain waveform) + soft outer echo ring, streaming live speech-to-text transcript right above the orb (`Web Speech API`, `en-IN`). Note: `rea-tool-design` applies to REA CLI/MCP tool contracts rather than UI styling, so this was built as an original BuckSave implementation inspired by modern live voice UIs.

### 12:50 — Smart Categorizer Fix & Personalized Gen Z Coach (`src/lib/coachEngine.ts`, `api/coach.ts`)
- **Word-boundary regex categorization:** Replaced naive substring `.includes()` with strict `\b...\b` regex patterns + action-verb stripping (`spent`, `paid`, `bought`, `a`, `an`, `the`, etc.) so `"200 spent on a doll"` cleanly logs as **`Doll` · `₹200` · `Fun`** (never `Study`). Added comprehensive student & entertainment keywords (toys, dolls, gifts, movies, gaming, shopping, delivery apps, chai/coffee, transit, subscriptions, study gear).
- **Personalized, varied Coach replies:** Upgraded `buildCoachReply()` to pull live user context (`firstName`, `goalLabel`, `% locked`, `remaining ₹`, `weeks left`, `weeklySpend` vs `weeklySpendCap`, `streakDays`, `topLeak`) and rotate varied natural Gen Z replies by category and spend tier (tiny impulse vs mid spend vs big buy vs guilt-free fun vs save hype).
- **Richer Gemini proxy (`api/coach.ts`):** Forwards full live profile + parsed entry summary with a tuned Gen Z friend prompt (`temperature: 0.78`, max 2 crisp sentences, zero emojis, zero exclamation marks) while preserving instant local fallback.

### 13:31 — BuckSave Wrapped (Vibrant Multi-Color Story Player + Particle Canvas + Story Share)
- **Status:** Built and verified (`src/lib/wrapped.ts`, `src/components/WrappedModal.tsx`, wired into `DashboardHome.tsx` & `WeeklyView.tsx`).
- **Zero nav clutter:** No dedicated tab — triggers directly from the weekly notification banner on **Home** (`BuckSave Wrapped is ready` / `Play Wrapped`), with a replay button inside **Weekly**.
- **Vibrant multi-color themes + real-time particle engine:** Per explicit user direction, **BuckSave Wrapped** breaks out of the monochrome app palette with 5 bold gradient themes (cobalt/violet, acid lime/emerald, coral/orange, magenta/rose, midnight/cyan) and a live HTML5 `<canvas>` particle system (`circle`, `pill`, `diamond`, `ring` confetti) that bursts outward on every slide transition and drifts smoothly at 60fps (respecting `prefers-reduced-motion`).
- **5-Slide Flow:** Intro Hook → Counting-up Total Stacked → Loudest Leak (annualized ₹) → Dynamic Money Persona (`Locked-In Legend`, `Stealth Saver`, `Chai Loyalist`, `Late-Night Snacker`, `Impulse Arc`, `Momentum Builder`) + `🔥` streak → Manifestation Countdown Share Card.
- **Instagram Story Share (`1080×1920` PNG):** Rendered locally via HTML5 `<canvas>` with vibrant gradient orbs, scattered geometric confetti, stacked ₹, weeks countdown, persona, and `🔥` streak — shares via native **Web Share API** on supported mobile browsers or downloads immediately as PNG on desktop.

### 13:38 — Unified Live Leaks Counter & Sync Fix
- **Root causes found:**
  1. `parseMessageEntries()` did not recognize leak/frequency words (`leak`, `daily`, `weekly`, `monthly`, `recurring`, `waste`) as `recurring: true` or strip them from titles, so Coach/Voice leaks didn't match or trigger `detectLeaks()`.
  2. `profile.subscriptions` logged in **Subs & Bills** were invisible to `detectLeaks()`, `WeeklyView`, `DashboardHome`, and **BuckSave Wrapped**.
  3. **DashboardHome** and **WeeklyView** had no live leak counter, and **LeaksView** didn't display live `Skipped Nx` counts after tapping `Skipped it`.
- **Unified fix (`src/lib/coachEngine.ts`, `src/types.ts`, `src/lib/wrapped.ts`, `DashboardHome.tsx`, `WeeklyView.tsx`, `LeaksView.tsx`):**
  - Added `detectAllLeaks(profile)` merging recurring/repeat/subscription transactions **and** active `sub`/`internet` or `audit` bills (excluding fixed `living` costs unless flagged `Maybe drop`).
  - Normalized leak keys (punctuation/whitespace) and tracked live `skippedCount` per leak from `"Skipped {title}"` save entries.
  - Wired `detectAllLeaks(profile)` everywhere: **Home** top stats (`{N} leaks` clickable to Leaks), **Weekly** 3-card summary (`Active leaks` + weekly drain + `N skipped`), **Leaks** (`Skipped Nx` badge + total skipped), **Coach**, and **BuckSave Wrapped**.

### 13:50 — Comparison / Trade-Off Fix & Comma-Number Protection
- **Root causes found on real test prompt (`"buy a cycle 17,000 today or bus 10 per day for 4 years"`):**
  1. `parseMessageEntries()` split on every comma, breaking `"17,000"` into `"17"` and `"000"`.
  2. Hypothetical / comparison prompts not starting with a WH-word or ending with `?` bypassed the question guard and logged the whole sentence as a fake `₹17` expense.
  3. `vite.config.ts` had a hardcoded mock stub returning `{ fallback: true }` even when `GEMINI_API_KEY` was configured in `.env.local` (note: `.env.local` currently has an empty `GEMINI_API_KEY=`).
- **Fixes (`src/lib/coachEngine.ts`, `vite.config.ts`, `api/coach.ts`):**
  - Protected digit commas (`17,000`, `1,20,000`) before splitting multi-item messages.
  - Added `isComparisonOrHypothetical()` + long-sentence guard so decision/trade-off prompts **never** log fake expenses.
  - Added `parseTradeoffComparison()` built-in math engine (handles word numbers like `"four years"`, `₹/day|week|month` vs lump sum) returning exact totals and difference offline (e.g. `₹10/day × 4 yrs = ₹14,600` vs `₹17,000` today → saves `₹2,400`).
  - Upgraded `vite.config.ts` to read `GEMINI_API_KEY` via `loadEnv` strictly server-side during `dev`/`preview`, with clean HTTP `200` fallback when unset.

### 13:58–14:01 — Live Localhost Gemini Activation & Consecutive-Day Streak Fix
- **Live Gemini activated on `http://localhost:5173/`:**
  - Discovered `gemini-2.5-flash` / `gemini-2.5-flash-lite` returned `HTTP 404` (deprecated for new Google AI Studio keys) and `gemini-flash-latest` exceeded the timeout.
  - Updated model fallback chain in both `vite.config.ts` and `api/coach.ts` to **`['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-flash-latest']`** with `maxOutputTokens: 256` and `10s` client timeout.
  - Restarted Vite dev server so `.env.local` `GEMINI_API_KEY` loads strictly server-side; verified live `POST /api/coach` returned **`source: "gemini", model: "gemini-flash-lite-latest"`** (~859ms) answering the cycle-vs-bus math question accurately.
- **Consecutive-day streak counter fixed (`src/data/presets.ts`, `src/store/useBuckSaveStore.ts`):**
  - **Root cause:** New profiles started with `streakDays: 1` and `lastSaveDate: undefined`, so the very first save on Day 1 jumped `1 → 2`, and missed days never reset the streak.
  - **Fix:** Added `computeConsecutiveStreak(transactions)` — derives streak strictly from unique local calendar days with `save`/`skip` entries (`0d` with zero saves, `1d` after saving once or multiple times on Day 1, increments only on consecutive days, automatically resets to `0d` after a missed day, recalculates cleanly on edit/delete/hydrate). Added consecutive daily demo saves so Arjun's demo profile shows a real consecutive streak.

### 16:06 — Full Code Audit, Mobile Overhaul & README Sync
- **Static & Hygiene Audit:** `npm run lint` (`0` warnings, `0` errors), `npm run build` (`tsc -b && vite build` in `473ms`), `tsc --noEmit` strict checks green; `0` forbidden competition terms, `0` Firebase/Neon references, `0` password/API key inputs in `src/`.
- **Mobile Responsiveness Overhaul (`390×844` / notched phones):**
  - `index.html` & `src/index.css`: Added `viewport-fit=cover`, `-webkit-tap-highlight-color: transparent`, and `.no-scrollbar` utility for smooth horizontal pill strips.
  - `src/App.tsx`: Safe-area inset padding on mobile header and bottom nav bar (`pb-[env(safe-area-inset-bottom)]`), taller `48px` touch targets with active pill highlight, and `pb-28` main padding so content never clips behind bottom tabs.
  - `src/components/Onboarding.tsx`: `min-h-dvh` safe-area layout, compact `min-h-[116px]` goal cards so all 6 fit cleanly on mobile, balanced 2-up `Continue` / `Peep demo` buttons, and full-width `Next` / `Lock in` primary actions beside compact icon-only `Back` buttons.
  - `src/components/DashboardHome.tsx`: Pill-styled top stat strip (`🔥`, `🏃`, live `{N} leaks`), clean mobile banner button grid (`Play Wrapped` full-width on row 1, `Run it` + `Later` balanced 2-up on row 2), and `12`-col mobile Quick Stash form with `44px` inputs/buttons.
  - `src/components/CoachView.tsx`: Fixed mobile viewport height (`h-[calc(100dvh-11rem)] min-h-0`) so the message stream scrolls cleanly and the composer stays pinned above bottom nav; single-row scrollable quick prompt chips; `44px` Mic & Send touch targets.
  - `src/components/ExpensesView.tsx` & `src/components/SubscriptionsPanel.tsx`: Paired Amount/Category (and Amount/Type) side-by-side on mobile (`grid-cols-2`), full-width `Log it` / `Add bill` (`44px`), and horizontal scroll filter pill strips.
  - `src/components/LeaksView.tsx` & `src/components/WeeklyView.tsx`: Full-width mobile `Skipped it` and `Lock week` buttons (`40–44px`), scrollable habit selector strip on mobile.
  - `src/components/VoiceOverlay.tsx` & `src/components/WrappedModal.tsx`: Switched to `h-dvh` + safe-area top/bottom insets and `56px` Cancel/Send orb controls.
- **Logic Bug Fixed (`src/components/WrappedModal.tsx`):** Replaced stale closure `progress` dependency in the slide auto-advance timer with `progressRef.current` (removed `eslint-disable-next-line react-hooks/exhaustive-deps`) so pause/resume is exact.
- **Mobile Browser Verification (`390×844`) — 6 Real Bugs Caught & Fixed:**
  1. **Critical portal fix (`WrappedModal.tsx`, `VoiceOverlay.tsx`):** Ancestor `.animate-rise` (`transform: translateY(0)`) trapped `position: fixed` overlays inside the scrolling container (`height: 1596px`), clipping Wrapped controls off-screen on mobile. Moved both overlays to `createPortal(..., document.body)` so they lock cleanly to the true viewport (`100dvh`).
  2. **Home (`DashboardHome.tsx`):** Changed goal target container to `flex-wrap` so `/ ₹28,000` never truncates to `/ ₹...` next to `Tweak goal`.
  3. **Expenses (`ExpensesView.tsx`):** Shortened x-axis labels (`Deliv`, `Ride`), set `interval={0}`, `fontSize: 10`, and wrapped category filter pills cleanly (`flex-wrap`).
  4. **Weekly (`WeeklyView.tsx`):** Switched habit focus pills to `flex-wrap` so pills `2–9` never clip horizontally.
  5. **Coach (`CoachView.tsx`):** Wrapped quick-prompt chips so `hype me up` never clips on narrow phones.
  6. **Leaks & Subs (`LeaksView.tsx`, `SubscriptionsPanel.tsx`):** Removed title truncation on leak cards and removed dangling `·` separators in wrapped `Subs & Bills` summary totals.
- **Documentation Sync (`README.md`):** Updated `README.md` to accurately document BuckSave Wrapped, live Voice Orb, Subs & Bills tracker, unified `detectAllLeaks()`, consecutive-day streak, trade-off math engine, and active Gemini model chain (`gemini-flash-lite-latest` → `gemini-3-flash-preview` → `gemini-flash-latest`), removing outdated `ledger-riffle` and `gemini-2.0-flash` references.

### 18:50 — Final Deep Audit & All-Green Mobile Verification
- **2 additional subtle bugs fixed:**
  1. **`api/coach.ts` parity & safe parsing:** Stopped early-breaking on `HTTP 400` (so model fallback continues cleanly like `vite.config.ts`), added safe `JSON.parse` for string `req.body`, raised serverless timeout to `6500ms`, and surfaced exact `lastReason` status tags on fallback.
  2. **`src/components/CoachView.tsx` optimistic streak:** Updated `optimisticProfile` to recompute `streakDays` via `computeConsecutiveStreak()` before calling Coach so a user's first save reflects `1d streak` immediately in the reply.
- **Verification Results:**
  - `npm run lint` (`oxlint src/ api/ vite.config.ts`): **0 warnings, 0 errors**.
  - `npm run build` (`tsc -b && vite build`) + strict `tsc --noEmit`: **PASS**.
  - Compiled logic test suite (21 assertions across `presets.ts`, `coachEngine.ts`, `wrapped.ts`): **21/21 PASS**.
  - Live **`390×844` mobile browser re-check** across `Home`, `BuckSave Wrapped` (`390×844` exact viewport portal), `Coach`, `Expenses`, `Leaks & Subs`, and `Weekly`: **ALL PASS** (`0` console errors, `0` horizontal overflow).
  - Static hygiene: `0` forbidden competition terms, `0` Firebase/Neon refs, `0` API key/password inputs in UI.

### 19:10 — Deployed Mobile Fixes: Wrapped Sizing & Mobile Speech-to-Text
- **Why Vercel showed older bugs:** Deployed Vercel build was still serving commit `e9eab54` (before `createPortal` + mobile overhaul).
- **Wrapped mobile overflow hardening (`src/components/WrappedModal.tsx`):**
  - Replaced `w-screen` (`100vw`) with `w-full max-w-full overscroll-none` and added `document.body.style.overflow = 'hidden'` scroll lock while open.
  - Added fluid `clamp(...)` typography (`break-words` / `break-all` for large `₹` figures) so all 5 slides fit crisply on narrow `360–390px` phones.
- **Mobile speech-to-text overhaul (`src/components/VoiceOverlay.tsx`):**
  - **Root cause on mobile:** Holding `getUserMedia({ audio: true })` open simultaneously with `SpeechRecognition.start()` conflicted over the hardware microphone lock on Android Chrome / iOS Safari, and `continuous = true` caused stalled/dropped transcripts.
  - **Fix:** Dedicated mic exclusively to `SpeechRecognition` on mobile (`continuous = false` with smart pause/restart and orb pulse driven by speech events); kept desktop Web Audio RMS waveform intact.
  - **Zero-dead-end UX:** Added explicit error messaging (`mic blocked`, `mic busy`, `speech unavailable`), tap-orb-to-retry/resume, and a built-in **Keyboard / Type instead** fallback input inside the overlay so users can always send input on every browser (including in-app WebViews).

### 19:28 — Full-Screen Mobile Coach & Contextual `ThinkingPill` Integration
- **Full-screen mobile Coach (`src/components/CoachView.tsx`, `src/App.tsx`):** Switched mobile Coach (`< 768px`) to `fixed inset-0 z-40 h-dvh` with safe-area padding and a compact **Back (`←`)** button returning to `Home`, giving 100% of the mobile screen to the chat stream and composer while keeping desktop sidebar layout unchanged.
- **Liquid Aurora `ThinkingPill` (`src/components/ui/thinking-pill.tsx`):** Integrated Louis Studios' WebGL frosted-glass aurora pill (with CSS fallback and `prefers-reduced-motion` support, zero extra dependencies) and wired it contextually into `CoachView.tsx`:
  - Save messages → **`Stacking`** (emerald/lime, `speed={1.2}`)
  - Trade-off / math questions → **`Doing math`** (cool blue/cyan, `speed={1.4}`)
  - Spend / leak logging → **`Logging`** (warm coral/amber, `speed={1.0}`)
  - General chat / tips → **`Cooking`** (default aurora sweep, `speed={1.0}`)

### 19:41 — Research Knowledge Grounding & Mobile Bottom Nav in Coach
- **Grounded AI Coach in project research (`api/coach.ts`, `vite.config.ts`, `src/lib/coachEngine.ts`):** Embedded the verified Indian student UPI & behavioral economics findings (`research/economics_research.md`: 75–76% youth UPI spends < ₹2,000, 70–75% lower pain of paying, 40–44% cashback impulse triggers, 50–60% no formal budget, present bias, status quo inertia, ostrich effect, if-then skips) plus all **9 core student money habits** (`research/core_habits_reference.md`) directly into both Gemini prompts and the local fallback coach.
- **Mobile bottom nav visible in Coach (`src/components/CoachView.tsx`):** Adjusted mobile Coach container from `fixed inset-0 z-40 h-dvh` to `fixed inset-x-0 top-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20` so it remains full-screen above the footer while keeping the mobile tab bar visible and tappable at all times.

### 19:55 — Desktop-Only Personalized Originkit UserCursor
- **Component added via Originkit CLI (`src/components/originkit/ui/usercursor-custom-style.tsx`):** Installed `usercursor` (`custom-style` preset, `#4CC38A` accent matching BuckSave) and its `framer-motion` dependency.
- **Adapted for full-screen desktop use (`src/components/originkit/ui/usercursor-custom-style.tsx`, `src/App.tsx`):** Enabled `fullScreen` portal mode (`position: fixed; inset: 0; pointer-events: none; z-index: 60`) and `desktopOnly` gating (`(min-width: 768px) and (pointer: fine)` + touch exclusion) so mobile/touch devices keep native touch behavior. Wired `name={firstName}` from `activeProfile.name` so the trailing pill shows the user's onboarding first name; keeps `cursor: text` on inputs/textareas for usability.
- **Tag tuning (`20:01`):** Made the name pill smaller (`fontSize: size * 0.34`, tighter padding & offset) and stiffer (`labelSpringCfg` stiffness `220 → 460`, damping `26 → 38`, `labelTiltStrength` `17 → 7`). Added `labelDurationMs={3500}` so the name pill greets the user for `3.5s` on login/profile switch and smoothly fades out (`450ms ease`) while keeping the custom arrow active.
- **Directional arrow animation (`20:07`):** Added shortest-arc velocity rotation (`atan2(vy, vx)` relative to the arrow's resting `-124.7°` angle, spring `{ stiffness: 340, damping: 26, mass: 0.45 }`) so the arrow points toward the direction of motion and smoothly eases back to its normal resting angle `160ms` after movement pauses.

### 20:17 — Coach Save Sync & Clean Keyword Title Extraction (`src/lib/coachEngine.ts`)
- **Single-amount sentence preservation:** Avoids splitting on commas when a message contains only one monetary amount, so `"I saved up 400, is not going auto rickshaw, not taking auto rickshaw"` keeps the save verb, amount, and item together instead of losing the item keyword across fragments.
- **Expanded save intent detection:** Recognizes natural phrasing (`saved up`, `saving`, `avoided`, `put ... in savings`, `added ... to savings`) so Coach saves reliably update `savedTotal` and streak on the Dashboard.
- **Short keyword titles:** Replaced the small verb stripper with `extractItemKeywords()` + `formatEntryTitle()` (compound-phrase matching + `CATEGORY_RULES` extraction + deduplicated stopword fallback capped at 3 words). Logs concise labels like **`Skipped auto rickshaw`** (`+₹400`) or **`Doll`** (`-₹200`) instead of dumping full sentences into Expenses.
- **Spend-beats-skip priority (`20:22`):** Fixed `"If I messed up I skipped my bus somehow I need to pay 400 for the auto now"` misclassifying as a `+₹400` save. Split `EXPLICIT_SAVE_RE` from `WEAK_SKIP_RE`, added `STRONG_SPEND_RE` (`need to pay`, `have to pay`, `had to pay`, `messed up`, `missed my`, etc.), and preferred the category keyword immediately after the amount for spends (logs **`Auto` · `-₹400` · `Commute`** instead of `Skipped bus auto`). Also filtered `point/points/pts/star/mark/score` counts from `TIME_UNIT_NUM_RE`.

### 20:30 — Milestone Confetti Celebrations & 100% Victory Note (`src/components/MilestoneCelebration.tsx`, `src/App.tsx`)
- **25% / 50% / 75% / 100% triggers:** Automatically detects upward threshold crossings during the session (no popup spam on reload or profile switch) and launches a portal-mounted 60fps HTML5 `<canvas>` confetti engine (respecting `prefers-reduced-motion`).
- **Escalating celebration:** 25% emerald single burst, 50% teal/blue dual wave, 75% violet/gold dual wave, and **100% multi-wave fireworks shower** with a bigger gradient hero card.
- **One-sentence Victory Note (100%):** Summarizes the user's real journey in one natural Gen Z sentence combining their biggest save/skip win, streak, and the biggest leak or spend category they navigated.
- **Minimal monochrome redesign (`20:40`):** Removed rainbow gradients, heavy card box, and stat micro-cards. Strictly black/charcoal/white + BuckSave green (`#4CC38A`) confetti and floating bold text. Backdrop blurs in smoothly first (`350ms`), then confetti bursts and the percentage + minimal text fade up (clean fade-out on dismiss).

### 20:33 — Gate BuckSave Wrapped Until After Week 1 (`src/data/presets.ts`, `DashboardHome.tsx`, `WeeklyView.tsx`)
- **Root cause:** `showReminderBanner` only checked `lastCheckInWeek` and `dismissedWeek`, so brand-new users saw **"BuckSave Wrapped is ready"** on Day 1.
- **Fix:** Added `getWrappedUnlockStatus(profile)` requiring **7 full days** since `createdAt` (or a completed weekly check-in, or the seeded Demo Arjun profile). Hides the Home notification banner until unlocked and shows a clean `Wrapped in {N}d` countdown badge inside Weekly.

### 20:35 — Smooth Onboarding Reveal Exit Transition (`src/components/Onboarding.tsx`)
- Replaced the abrupt unmount cut after the weeks countdown with a `480ms` eased fade + subtle upward scale-out (`opacity: 0`, `translateY(-18px) scale(0.96)`, respecting `prefers-reduced-motion`) before handing off to the Dashboard's rise-in entrance.

### 20:44 — Rolling 7-Day Cashflow & "Net this week" (`src/components/DashboardHome.tsx`)
- Kept `savedTotal` (goal vault) protected from everyday spends per user decision, and added a compact 3-column rolling 7-day strip right below the goal bar showing **`Saved 7d`**, **`Spent 7d`**, and **`Net this week`** (`savedThisWeek - spentThisWeek`).

### 20:48 — Final Pre-Submission Audit & Clutter Cleanup
- **Fake-leak bug fixed (`src/components/ExpensesView.tsx`):** `recurring` previously defaulted to `true`, flagging every normal one-off manual expense as a recurring leak. Changed default and post-submit reset to `false`, and reset auto-suggested category when the title input is cleared.
- **Gemini output sanitization & parity (`api/coach.ts`, `vite.config.ts`):** Aligned `entrySummary` comparison phrasing between serverless and local dev proxies, and stripped accidental markdown (`**`, `__`, `#`) and exclamation marks from live Gemini replies for crisp typography.
- **Saved summary intent (`src/lib/coachEngine.ts`):** Added offline Coach intent for `"how much have I saved"` / `"total saved"` / `"my savings"`.
- **UI/UX clutter trim (`DashboardHome.tsx`, `ExpensesView.tsx`, `WeeklyView.tsx`, `LeaksView.tsx`, `SubscriptionsPanel.tsx`):** Removed redundant `No cap, instant` subtitle, tightened vertical spacing in the Home hero card, trimmed verbose empty states/placeholders, and updated outdated Weekly reminder copy to reflect the day-7 Wrapped unlock.
- **Full verification:** `oxlint` (`0` warnings, `0` errors), `tsc --noEmit` (`0` errors), `vite build` (`437ms`), `0_FORBIDDEN` brand hygiene, `0_SECRETS`, and `ALL_AUDIT_TESTS_PASSED`. Feature freeze complete; ready for PDF & 60–90s pitch video.

### 23:47 — Weekly Net Vault Hairline Upgrade (`hairlineFigures.ts`, `HairlineFigure.tsx`, `DashboardHome.tsx`)
- Switched the 12 isometric Hairline pillars on **Home** from `savedTotal / goalTarget` to **`Net this week` vs `weeklySaveTarget`** (evenly divided across all 12 blocks, e.g., ₹850/wk → `71, 142, … 850`).
- Added crisp mono threshold numbers hovering above every block that glide up dynamically as each block rises (accent green/white when reached, muted grey when locked).
- Renamed the top-left label to **`Weekly net vault`**, updated rest readout to **`₹{net} · {hit}/12`**, and hover readout to **`₹{threshold} · hit`** or **`₹{threshold} · left`**.

### 00:02 — App-Wide Shorthand Money Parsing (`k`, `l`, `lakh`, `cr`)
- Added shared `parseINRInput()` in `src/data/presets.ts` supporting normal numbers (`5000`, `5,000`) and Gen Z shorthand (`20k`, `2.5k`, `1.5L`, `2 lac`, `1 lakh`, `1.2cr`).
- Updated `parseMessageEntries()` in `src/lib/coachEngine.ts` so AI Coach parses `"spent 20k on phone"` as `₹20,000` (not `₹20`) and `"saved 2.5k"` as `₹2,500`.
- Upgraded all 7 money inputs across `Onboarding.tsx`, `DashboardHome.tsx`, `ExpensesView.tsx`, `WeeklyView.tsx`, and `SubscriptionsPanel.tsx` from `type="number"` to `type="text"` backed by `parseINRInput()`.

### 00:08 — Anti-Repetition & Varied AI Coach Openers (`api/coach.ts`, `vite.config.ts`, `coachEngine.ts`, `useBuckSaveStore.ts`)
- Passed the last 3 Coach replies (`recentReplies`) to Gemini with explicit anti-repetition guidance (never start every turn with `"Real talk"`, `"Yo"`, or `"Logged"`), raised temperature `0.72 → 0.92`, and varied the initial profile welcome message across 3 natural openers.

### 07:16 — Rebrand: BuckSave → StackBucks
- Renamed all user-facing brand strings (`index.html`, `package.json`, `package-lock.json`, `README.md`, `App.tsx`, `Onboarding.tsx`, `DashboardHome.tsx`, `CoachView.tsx`, `WeeklyView.tsx`, `WrappedModal.tsx`, `src/lib/wrapped.ts`, `api/coach.ts`, `vite.config.ts`) to **StackBucks** / **StackBucks Wrapped** (`stackbucks-wrapped-*.png`).
- Kept existing `localStorage` keys (`bucksave_profiles_v1`, `bucksave_active_id_v1`) unchanged so previously saved local profiles stay intact.

### 17:18 — Final Submission PDF & 88.8s Pitch Video
- Generated 6-page minimal Submission PDF (`submission/StackBucks_Submission.pdf`, **DEZINE LABS · Ayush Rajesh Poojary**, Hairline-style visuals, portrait cover, live link `https://stackbucks.vercel.app`, key features, and major milestones log).
- Edited raw `2:37` screen recording into an **88.77s `1920×1080` 30fps pitch video** (`submission/StackBucks_Pitch.mp4`) using **Remotion**: removed stumbles/pauses across 9 tight clips, normalized voice (`-19.6 dB` mean / `-1.6 dB` peak), added synthesized minimal ambient music + soft UI SFX, `#4CC38A` feature pills, clean bottom captions, subtle zooms, and Hairline intro/outro cards.
- **Secret hygiene:** Originkit CLI API key was passed transiently via environment variable only; never hardcoded or committed. `.originkit/` remains gitignored.

### 12:59 — Expenses Cleanup & Streak Indicator
- **Removed Hairline `ledger-riffle` category cards (`src/components/ExpensesView.tsx`):** Deleted the decorative isometric category-card panel and expanded the Recharts **Spend split** bar chart to full width for cleaner, faster scanning.
- **Streak badge (`src/components/DashboardHome.tsx`):** Added the fire emoji (`🔥`) directly beside the streak counter and running emoji (`🏃`) beside weekly pace per team request.
- **Plain-English Playbook (`src/data/presets.ts`):** Removed finance jargon across all 9 habit tips (e.g., replaced `BNPL` with `"buy-now-pay-later and EMIs"`, `"48-hour cool-off"` with `"Sleep on big purchases for 2 days"`, `"Audit unused apps"` with `"Cancel apps and subs you forgot about"`).

### 13:03 — Leaks Tab Fix (`src/lib/coachEngine.ts`, `src/components/LeaksView.tsx`)
- **Root cause:** `detectLeaks()` only checked `items.length >= 2 || isSub`, ignoring `tx.recurring === true` — so single spends flagged as **Repeat leak** showed *"Clean slate, no leaks yet"*.
- **Fix:** Updated `detectLeaks()` to surface any spend with `items.length >= 2 || isSub || isRecurring`, normalized multi-space titles, simplified swap tips to plain English, and clarified the empty state in `LeaksView.tsx`.

### 13:04 — Conversational Coach Fix (`src/lib/coachEngine.ts`, `api/coach.ts`)
- **Root cause:** `parseMessageEntries()` treated numbers inside normal questions/sentences (e.g., `"2 months"`, `"3 tips"`, `"50%"`) as fake expenses and echoed them back, while casual chat fell through to a single repetitive prompt.
- **Fix:** Added question/small-talk/time-unit guards in `parseMessageEntries()`, added real conversational intents in `buildCoachReply()` (greetings, acknowledgments, spend summaries, affordability checks, feeling broke/stressed, and live-data fallbacks), and instructed Gemini in `api/coach.ts` never to parrot user input verbatim.
- **Leaks → Coach sync (`src/components/LeaksView.tsx`, `src/App.tsx`):** Tapping `Skipped it` on any leak card now also appends a live Coach confirmation message to `profile.messages` showing the stashed ₹, days shaved off the goal, and updated `% locked`.

### 13:16 — Subs & Bills Tracker (`src/components/SubscriptionsPanel.tsx`, `src/types.ts`, `src/data/presets.ts`, `src/store/useBuckSaveStore.ts`)
- **Added inside Leaks tab (zero new nav tab):** Dedicated **Subs & Bills** log covering **Subscriptions (`Sub`)**, **Internet (`Internet`)**, and **Hostel / PG / Home bills (`Living`)**.
- **Flexible billing cycles:** Supports **Monthly**, **Yearly**, and **Custom** intervals (every `N` `days` / `weeks` / `months` — e.g., 28-day mobile recharge or quarterly plan) with automatic `₹/mo` and `₹/yr` normalization.
- **Audit status & Coach sync:** Mark any bill as **Keep**, **Maybe drop**, or **Dropped**; marking a bill **Dropped** removes it from active burn and posts a celebratory Coach note with the yearly ₹ freed up. Pre-seeded realistic bills in Demo Mode (`Spotify`, `OTT Bundle`, `Mobile Data Pack`, `Hostel / PG`) and hardened `localStorage` normalization for legacy profiles.
