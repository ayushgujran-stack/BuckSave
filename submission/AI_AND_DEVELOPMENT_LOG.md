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
| Problem Understanding | 15% | Grounded in Indian student UPI micro-spend behaviors & behavioral economics biases | In Progress |
| Innovation & Originality | 20% | Original product concept designed specifically for Grades 11–12 & college students (no pre-built template) | Planned |
| Use of Technology / AI | 20% | Natural-language expense categorization, recurring leak detection, smart weekly nudges | Planned |
| Prototype Quality | 20% | Deployed, publicly accessible, working end-to-end web/app prototype | Planned |
| Design & User Experience | 10% | Clean, mobile-first, low-friction UI built around reducing logging & budgeting anxiety | Planned |
| Research & Evidence | 10% | Cited fintech & behavioral economics studies (`research/economics_research.md`) | Logged |
| Pitch & Communication | 5% | Structured submission PDF + 60–90 second pitch video | Planned |

**Mandatory Submission Deliverables:**
- [ ] Publicly accessible working prototype link
- [ ] One PDF document (Problem understanding, Proposed solution, Research & evidence, Prototype link, AI & Development Log)
- [ ] Separate 60–90 second pitch video showcasing the solution & key features
- [ ] Originality compliance (no plagiarism or pre-built projects; full AI tool transparency)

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
