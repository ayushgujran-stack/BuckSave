# StackBucks

**Spend less. Manifest more.** · Live: https://stackbucks.vercel.app

StackBucks is a responsive student budget and savings coach built around Indian UPI micro-spending realities (`₹`). It turns scattered daily spends into visible progress toward concrete goals using natural-language and voice logging, recurring leak & subscription tracking, a weekly check-in habit loop, and **StackBucks Wrapped** shareable recaps.

---

## Core Capabilities

- **Streamlined Onboarding & Two-Beat Weeks Reveal**
  - Captures the user's name on first visit and personalizes every screen and Coach reply in a natural Gen Z tone.
  - Offers **6 preset goals** (**New Phone**, **Trip**, **Study Abroad**, **Laptop**, **Concert Pass**, **Safety Stash**) with large clean icons (no cost clutter on selection cards) plus a custom goal input.
  - **Weekly Spend Leak** slider + adjustable estimated target leads into a smooth **two-beat animated reveal** showing estimated weeks to goal (`0 → N weeks`, then `"till your {goal} hits"`).
- **Monochrome Dark Graphite Workspace (Mobile + Laptop)**
  - Black, charcoal, and white surface ramp (`#09090b`, `#131316`, `#1c1c21`, `#fafafa`) with a single functional accent (`#4cc38a`), `DM Sans` + `JetBrains Mono` (`tabular-nums`), and safe-area-aware responsive navigation across phones and laptops.
  - Includes an interactive Hairline isometric **Weekly net vault** on **Home** whose 12 blocks rise as **`Net this week`** crosses each per-block `₹` threshold, alongside a rolling 7-day `Saved / Spent / Net` strip.
  - **Minimal Milestone Celebrations:** Monochrome + green confetti blur reveals at `25%`, `50%`, `75%`, and `100%` (with a personalized one-sentence **Victory Note** at 100%).
  - **Desktop Personalized Cursor:** Fine-pointer-only custom arrow with auto-hiding first-name tag and directional velocity rotation.
- **AI Coach with Live Voice Orb & Trade-Off Math**
  - Routes chat through a server-side Gemini proxy (`POST /api/coach` using `GEMINI_API_KEY` via `gemini-flash-lite-latest` → `gemini-3-flash-preview` → `gemini-flash-latest`), with **zero API key inputs in the UI** and instant local fallback.
  - **Live Voice Mode (`VoiceOverlay.tsx`):** Full-screen monochrome orb that grows and shrinks in real time with Web Audio RMS amplitude, streaming live speech-to-text (`Web Speech API`, `en-IN`) directly above the orb.
  - **Smart Word-Boundary Categorizer, Shorthand & Trade-Off Calculator:** Understands `5k`, `20k`, `2.5k`, `1.5L`, `lakh`, and `cr` across Coach and all money inputs; extracts concise keyword titles (e.g., `Skipped auto rickshaw +₹400`); handles spend-vs-skip priority; protects digit commas (`17,000`); solves lump-sum vs. recurring comparisons; and prevents repeated openers with a contextual WebGL **`ThinkingPill`**.
- **Unified Leak Radar & Subs & Bills Tracker**
  - `detectAllLeaks(profile)` merges repeated/recurring/subscription transactions **and** active bills from **Subs & Bills** (`Sub`, `Internet`, `Living` with `Monthly`, `Yearly`, or `Custom` cycles and `Keep` / `Maybe drop` / `Dropped` audit status).
  - Live leak counters stay synced across **Home**, **Leaks**, **Weekly**, **Coach**, and **StackBucks Wrapped**, with one-tap **`Skipped it`** savings logging and live `Skipped Nx` badges.
- **Consecutive-Day Streak & Plain-English Playbook**
  - `computeConsecutiveStreak()` derives streaks strictly from unique calendar days with saves or leak skips (`0d` at start, never double-counts same-day saves, resets on missed days).
  - Plain-English **Playbook** adapts 9 practical money habits with zero jargon.
- **StackBucks Wrapped (Vibrant Multi-Color Story Recap)**
  - Launches from the weekly notification banner on **Home** after **day 7** (immediately available in **Demo Arjun**), with a countdown badge in **Weekly** before unlock.
  - 5 animated slides with bold multi-color gradients and a real-time 60fps HTML5 `<canvas>` particle system, culminating in a downloadable/shareable **1080×1920 PNG** Instagram Story card.
- **Local Multi-Profile Persistence**
  - Saves profiles, transactions, chat history, subscriptions, reminders, and weekly check-ins in `localStorage` with schema normalization, instant profile switching, and a one-click **Arjun** demo mode.

---

## Tech Stack

- **Build & Runtime:** Vite 8, React 19, TypeScript (strict + `verbatimModuleSyntax`), route/tab code splitting (`React.lazy` + `Suspense`)
- **Styling & Motion:** Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, WebGL (`ThinkingPill`), Hairline SVG isometric kernel, HTML5 `<canvas>` particle & share-card renderer
- **Data Visualization & Icons:** Recharts, Lucide React
- **Voice:** Web Speech API (`SpeechRecognition`) + Web Audio API (`AnalyserNode`)
- **Serverless Coach Proxy:** Vercel Serverless Function (`api/coach.ts`) + Vite dev/preview proxy (`vite.config.ts` via `loadEnv`)

---

## Local Development

```bash
npm install
npm run dev      # Local server + /api/coach Gemini proxy (reads GEMINI_API_KEY from .env.local)
npm run lint     # Scoped oxlint (src/, api/, vite.config.ts)
npm run build    # Strict tsc -b && vite build
npm run preview  # Preview production build
```

### Server-Side Gemini Setup

1. Copy `.env.example` to `.env.local` (never commit `.env.local`).
2. Add `GEMINI_API_KEY=your_key` in `.env.local` (and in **Vercel → Settings → Environment Variables** when deploying).
3. Restart `npm run dev` so Vite loads `.env.local` server-side. No API key input is ever shown in the browser UI.
