# BuckSave

**Spend less. Manifest more.**

BuckSave is a responsive, monochrome student budget and savings coach built around Indian UPI micro-spending realities (`₹`). It turns scattered daily spends into visible progress toward concrete goals using natural-language expense logging, recurring leak detection, weekly check-ins, and interactive isometric line figures.

---

## Core Capabilities

- **Personalized Onboarding & Goal Manifestation**
  - Captures the user's name on first visit and personalizes headers, nudges, and coach conversations throughout the workspace.
  - Offers **6 preset goals** (**New Phone**, **Trip**, **Study Abroad**, **Laptop**, **Concert Pass**, **Safety Stash**) alongside a **natural-language goal input** (`estimateGoalCost`) that parses conversational phrases, model numbers, and decimal `k` / `L` / `lakh` amounts.
  - Pairs goal selection with a **Weekly Spending Reality Check** slider (`₹200`–`₹4,000/wk`) and editable target to compute estimated target cost, weeks/months to goal, and daily pace before entering the app.
- **Interactive Hairline Isometric Figures**
  - Built on a typed SVG isometric engine (`src/lib/hairlineKernel.ts`, `src/lib/hairlineFigures.ts`, `src/components/HairlineFigure.tsx`):
    - **`savings-pillars`**: A 3×4 stepped plinth of 12 rounded pillars reflecting milestone progress, using stepped-height per-pillar `unproj` hit-testing and spring physics.
    - **`ledger-riffle`**: A 6-card isometric tray mapping each expense category (`Food & Chai`, `Delivery`, `Commute`, `Subscriptions`, `Study`, `Fun`) with staggered lift tweens.
  - Respects `prefers-reduced-motion` and pauses offscreen rendering via `IntersectionObserver`.
- **Monochrome Dark Graphite Interface**
  - Designed on a strict black, charcoal, and white surface ramp (`#09090b` canvas, `#131316` card, `#1c1c21` raised surface, `#fafafa` primary ink) with a single functional accent (`#4cc38a`) for savings progress and highlights.
  - Uses `DM Sans` and `JetBrains Mono` (`tabular-nums`), Lucide `1.5` stroke line icons, and `cubic-bezier(0.22, 1, 0.36, 1)` motion without decorative gradients, glows, or emojis.
- **Small Recurring Expense Categorization & Silent Leak Detector**
  - Auto-categorizes expenses across `Food & Chai`, `Delivery`, `Commute`, `Subscriptions`, `Study`, and `Fun`, with inline recategorization, recurring toggles, and a Recharts category breakdown.
  - **Silent Leak Detector** (`detectLeaks`) identifies repeated micro-spends and active subscriptions, calculates weekly average, annualized `₹/yr` cost, and `% of goal`, and provides a one-tap **Log skip** action that converts skipped repeats directly into logged savings.
- **Savings Progress, Weekly Reminder Banner & Check-Ins**
  - Quick-save actions (`+₹100`, `+₹250`, `+₹500`) and custom saves immediately update `savedTotal`, the `scaleX` progress bar, and the Hairline vault.
  - Tracks spending and savings over a **rolling 7-day window** alongside local-timezone **ISO-8601 week** keys (`YYYY-Www`) for weekly check-ins, habit focus selection (`1–9`), and persistent in-app reminder banner snoozing (`Later` / `Check in`).
- **Local Multi-Profile Persistence**
  - Stores profiles, transactions, chat history, reminders, and weekly check-ins in `localStorage` (`bucksave_profiles_v1`, `bucksave_active_id_v1`) with schema normalization on hydration, instant profile switching, and a one-click **Arjun** demo mode—zero login walls.
- **Server-Side AI Coach with Local Fallback**
  - Routes chat requests to `POST /api/coach` (Vercel Serverless Function) using a developer-configured `GEMINI_API_KEY` (`gemini-2.0-flash` → `gemini-1.5-flash` with a 5.5s timeout).
  - Never asks users for an API key in the UI. When no key is configured, offline, or running in local Vite dev/preview, `/api/coach` returns a clean HTTP `200` `{ fallback: true }` response and seamlessly delegates to the deterministic local NLP coach (`src/lib/coachEngine.ts`).

---

## Behavioral Economics Foundation

BuckSave translates behavioral finance research and practical personal-finance habits into concrete product loops:

- **9 Money-Saving Habits (`research/core_habits_reference.md`)**: Adapts Labour Law Advisor's *9 Simple Habits to Save Money in 2025* (Borrow Wisely, Keep Track of Spending, Cut Out Bad Spending, Organize Financial Records, Spend Smartly on Big Purchases, Invest Wisely, Buy in Bulk, Invest in Your Health, Never Stop Learning) into rotating **Habit Pulse** nudges, weekly check-in focus tags, and coach tips.
- **Student UPI Micro-Spending Research (`research/economics_research.md`)**: Addresses reduced *pain of paying*, *present bias* (reframing ₹140 repeats into annualized `₹/yr` leak totals), *status quo inertia* on subscriptions, and the *ostrich effect* through calm, non-judgmental weekly digests and one-tap *If-Then* skip-to-save sweeps.

---

## Tech Stack

- **Build & Runtime:** Vite 8, React 19, TypeScript (`verbatimModuleSyntax` + strict checks)
- **Styling & Motion:** Tailwind CSS v4 (`@tailwindcss/vite`), custom monochrome tokens, Hairline SVG isometric kernel
- **Data Visualization & Icons:** Recharts, Lucide React
- **Serverless Coach Proxy:** Vercel Serverless Function (`api/coach.ts`) + local Vite dev/preview fallback middleware (`vite.config.ts`)

---

## Local Development

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Run linter (oxlint)
npm run lint

# Typecheck and build for production
npm run build

# Preview the production build locally
npm run preview
```

### Optional Server-Side Gemini Configuration

BuckSave works out of the box using the local NLP coach engine (`src/lib/coachEngine.ts`). To enable live Gemini responses on the server route:

1. Copy `.env.example` to `.env.local` (never commit `.env.local` or real keys).
2. Set `GEMINI_API_KEY` in `.env.local` for Vercel dev deployments, or configure `GEMINI_API_KEY` in your Vercel Project Settings → Environment Variables.
3. No API key field is exposed or requested anywhere in the client UI.
