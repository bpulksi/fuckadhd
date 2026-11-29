# Logbuch as an app: current state brief (2026-11-27)

Purpose: hand-off for planning the next version. Goal stated by the owner: **"I want Logbuch as an app"** that gets his
life in place. Current app name: **Carl** (formerly "Fuck ADHD"). Owner's verdict on the current app: not good enough.

## 1. What Logbuch is (the system, independent of any app)
A personal life OS for a master's student (Financial Economics, OVGU) who works Burger King shifts, freelances as a
financial adviser, learns German, and must choose between **quant trading, a second master's, or another path**.
Core loop:
1. **Capture**: he logs by voice in the Claude app with the code word "Logbuch" → one row per activity in a Google Sheet.
2. **Daily** (`/daily`): sync sheet → dashboard → journal entry → ONE concrete if-then adjustment for tomorrow.
3. **Weekly** (`/weekly`): patterns, correlations, excuse audit against data, habit adherence, one plan change.
4. **Quarterly** (`/quarterly`): score OKRs, set next 12-week cycle, review the career **decision gate** with pre-registered criteria.
Coaching lenses: Jung, Stoicism, Osho-style awareness, Blueprint metrics, used only where data supports them.

## 2. What exists today
### Data
- **Google Sheet** "Habit Journal (Logbuch)", tab `Untitled`, columns: Date | Time | Activity | Category | Duration (min) |
  Mood/Energy (1-10) | Notes | Claude Suggestion. Source of truth. Locale en_US (dates M/D/YYYY).
- **Volume**: 3 rows (Day 1: BK shift 9 h, energy 7; 6 h doom scrolling; 6 h sleep, woke 14:00).
- **Upstash Redis** (planner app): day plan, deadlines, reminders, push subscriptions.

### Repo `bpulksi/fuckadhd`, branch `ccr-9eeb24e1-p2at8d`, draft PR #1 (not merged)
| Area | Files | State |
|---|---|---|
| Operating contract | `CLAUDE.md`, `corrections.md` | Done; identity, rules, privacy, coaching style |
| Intake | `questionnaire.md` | **Not filled in** → most targets are placeholders `TBD(Q-…)` |
| Roadmap | `roadmap/life-map.md` (Mermaid flowchart + Gantt), `roadmap/gate.json` | Draft; dates/weights placeholders |
| Goals | `goals/okrs.json`, `goals/2026-C1.md` | Cycle 2026-C1 (2026-11-23 → 2027-02-14), 3 objectives, 9 KRs, several TBD |
| Habits | `habits/plan.md`, `config/habits.json` | 4 habits: wake anchor, 90-min deep block, German 20 min, evening review |
| Categories | `config/categories.json` | goal / income / maintenance / rest / drift mapping |
| Scripts (Python stdlib) | `scripts/sync_sheet.py`, `dashboard.py`, `charts.py`, `weekly_stats.py`, `render_html.py` | Working; tested |
| Outputs | `dashboard.md`, `dashboard.html`, `journal/2026-11-23.md` | Generated; 1 journal entry |
| Claude skills | `.claude/skills/{daily,weekly,quarterly,intake}` | Defined; `/daily` run once (manually) |
| Docs | `docs/system.md` (diagrams), `docs/app.md` (app architecture), `docs/capture-prompt.md` | Done |

### The app ("Carl"), deployed by Vercel from the same repo
- **Stack**: static PWA, plain JavaScript ES modules (`assets/js/`), CSS tokens (`assets/css/`), no build step; Vercel
  serverless functions in `api/` (Node): `chat` (Groq/OpenAI-compatible LLM), `dayplan`, `deadlines`, `reminders`,
  `subscribe`/`check-due` (web push via GitHub Action cron every 5 min), `transcribe` (Whisper), `vapid-public`. Auth: shared PIN.
- **Tabs**: Today (AI day plan from deadlines, wins), Focus (one task at a time), Timer (work/break), **Insights**
  (Logbuch explainer + `dashboard.html` in an iframe), Tools (Break it down, Ask, Remind me, Brain dump, Settings).
- **Design**: calm dark / parchment light, one gold accent, sacred-geometry details; responsive (tab bar → side rail).
- **Quality**: 42-check Playwright test against a mock API, all passing; not tested on a real phone or live API.
- **Install**: Android Chrome → ⋮ → Install app (after PR #1 is merged; production URL `fuckadhd.vercel.app`).

## 3. Honest gaps (why it doesn't feel like "Logbuch as an app")
1. **No logging inside the app.** Capture lives in the Claude app → the app can't show "today" from Logbuch data.
2. **Insights is a document in a frame**, not native UI; tables are cramped on a phone; it updates only when `/daily` runs and is pushed.
3. **The app's core is the old ADHD planner.** Today/Focus/Timer don't know OKRs, habits, categories or the decision gate.
4. **Two data stores** (Sheet for Logbuch, Redis for planner) with no link between them.
5. **Coaching only happens in Claude Code sessions** (`/daily` etc.), not in the app.
6. **Almost no data and no intake**, so even a perfect app would show placeholders today.
7. PR #1 unmerged; preview deployments sit behind Vercel login; production site lacks password protection.

## 4. Decisions for the next version (for discussion)
- **Product core**: what is the one job? (a) daily command center, (b) effortless 2-tap logging, (c) native life dashboard, (d) in-app AI coach.
- **Data home**: keep Google Sheet as truth (needs a Google service account: `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`, `LOGBUCH_SHEET_ID`
  in Vercel) **or** move Logbuch to Redis/a real DB and let voice logging write there.
- **Platform**: keep the PWA, or go native/Expo; keep plain JS or move to a framework (TypeScript, React/Next).
- **Coaching in-app**: port `/daily` logic (metrics in `scripts/dashboard.py` + prompts in `.claude/skills/`) to an API route the app calls.
- **What to keep vs. drop** from the old planner (AI day plan, focus queue, timer, reminders/push, brain dump, wins).

## 5. Reusable assets for any rebuild
- Metric definitions and chart logic: `scripts/dashboard.py`, `scripts/weekly_stats.py`, `scripts/charts.py`.
- Config schemas: `config/*.json`, `goals/okrs.json`, `roadmap/gate.json`.
- Coaching rules/prompts: `CLAUDE.md` §5–6, `.claude/skills/*/SKILL.md`.
- Working backend pieces: push reminders pipeline, Whisper transcription, LLM chat proxy, PIN auth.
- Design tokens: `assets/css/tokens.css`.
