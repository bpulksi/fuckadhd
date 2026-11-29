# Logbuch app: open-source teardown and spec (2026-11-29)

Method: read the source code of open-source apps that each solve one part of Logbuch, extract the *mechanism*
(the idea, the formula, the data model), and design Logbuch's own implementation. **No code is copied.** Loop, Habo and
Habitica are GPL-3 (copying code would force Carl to be GPL-3); ActivityWatch is MPL-2.0. Ideas, formulas and data
models are not protected; we re-implement them ourselves. Sources were cloned on 2026-11-29 (shallow, default branch).

## 1. What each app teaches

### Loop Habit Tracker (`iSoron/uhabits`, Kotlin, GPL-3): habit *strength*, not streaks
- **Mechanism:** each habit has a score in [0, 1], updated daily as an exponential moving average
  (`uhabits-core/.../models/Score.kt`):
  `multiplier = 0.5 ^ (sqrt(frequency) / 13)`; `score = previous × multiplier + done × (1 − multiplier)`.
  `frequency` = repetitions / interval (daily = 1.0; 3× per 8 days = 0.375). One missed day dents the score, it does not zero it.
- **Numerical habits** with a target and a direction: `AT_LEAST` (study ≥ 90 min) or **`AT_MOST`** (drift ≤ 60 min), with
  partial credit = value / target (`ScoreList.kt`).
- **Entry states:** `YES_MANUAL`, `YES_AUTO`, `NO`, `SKIP`, `UNKNOWN` (`Entry.kt`). *Skip* (sick, travel) neither helps nor hurts.
- **Take for Logbuch:** replace "streak" as the headline metric with **habit strength %**; keep streak as secondary.
  Model drift as an AT_MOST habit. Distinguish "missed" from "not logged" from "skipped" (Logbuch already separates
  ■ done / □ missed / ┄ not logged).

### Habo (`xpavle00/Habo`, Flutter, GPL-3): the habit loop in the data model
- **Mechanism:** each habit stores `cue`, `routine`, `reward`, `sanction`, `accountant` (accountability person),
  `twoDayRule`, `notification` time, `habitType` with `targetValue`/`partialValue`/`unit` (`lib/model/habit_data.dart`).
- **Day states:** `clear, check, fail, skip, progress` (`lib/constants.dart`). One tap cycles the state.
- **Two-day rule** (`lib/statistics/statistics.dart`): the first fail does not break the streak; a second consecutive
  fail (or skip after a fail) does. This is "never miss twice".
- **Take for Logbuch:** the habit editor *is* `habits/plan.md`: cue, routine, reward, friction, if-then, plus
  sanction and accountability partner as optional fields. Streak logic = never-miss-twice. One-tap day cycling.

### ActivityWatch (`aw-server-rust`, `aw-webui`, Rust/Vue, MPL-2.0): where the time goes
- **Categories are a hierarchy** (`['Work','Programming']`) assigned by **regex rules**; deepest match wins;
  unmatched → `Uncategorized` (`aw-webui/src/util/classes.ts`).
- **Category score:** each category carries a numeric weight → "productivity" = Σ time × score (`categoryScore.ts`).
- **Alert goals:** "at least N minutes in category X today" (`util/alerts.ts`).
- **Stopwatch view:** type a label, tap start, tap stop → an event with duration (`views/Stopwatch.vue`): manual time logging.
- **Views worth studying:** Timeline (swimlane of the day), Trends, Report, Timespiral (day as a spiral).
- **Take for Logbuch:** auto-categorise free-text activities with editable regex rules
  (`"thesis|BAM|exam" → Study`, `"youtube|reels|scroll" → Drift`); a class weight per category (goal +1, income 0,
  drift −1) gives one daily **alignment score**; KR minutes targets become live "at least N min today" goals;
  a start/stop timer that writes a log entry; a day timeline.

### Habitica (`HabitRPG/habitica-android`, Kotlin, GPL-3): motivation mechanics
- **Task types:** `HABIT` (counted up **and down**: `counterUp`/`counterDown`), `DAILY` (due on a schedule, has a streak),
  `TODO`, `REWARD` (`shared/.../models/tasks/TaskType.kt`).
- **Take for Logbuch (selectively):** "+/−" counters are a 1-tap way to log urges resisted vs. given in to (phone, snooze).
  Skip the RPG layer: it competes with the Stoic/Jungian tone and adds noise.

### Diary (`billthefarmer/diary`, Java, GPL-3, unmaintained): journal by date
- **Mechanism:** one plain Markdown file per day, calendar navigation, templates, search.
- **Take for Logbuch:** already matches `journal/YYYY-MM-DD.md`. Add a calendar view and the evening-review template in-app.

## 2. Logbuch app spec (synthesis)

### Core job
**Capture the day in seconds, see the truth about it, get one next step.** Everything else is secondary.

### Screens (mobile first)
1. **Now** (home): current timer or "Start something" field; today's alignment score; the one adjustment from last night;
   the 4 habits as one-tap circles (strength % under each).
2. **Log**: quick entry (activity text → auto category via rules; duration from timer or chips 15/30/60/90; energy 1–10
   slider; note); today's timeline (ActivityWatch-style swimlane); edit/delete own entries.
3. **Habits**: Loop-style strength curves, never-miss-twice streaks, habit editor with cue/routine/reward/friction/if-then.
4. **Insights**: native charts (not the iframe): KR progress vs. time elapsed, sleep/energy, goal vs. drift per week,
   energy by category (decision-gate evidence), decision-gate quadrant.
5. **Review**: evening Abendprüfung (3 questions), weekly review reader, journal calendar.

### Data model (one store)
- `Entry { id, start, durationMin, activity, category, energy?, note?, source: voice|app|timer }`
- `Category { path[], regex, class: goal|income|maintenance|rest|drift, weight }`
- `Habit { id, name, kind: boolean|atLeast|atMost, target?, unit?, frequency, cue, routine, reward, friction, ifThen,
  twoDayRule, reminderTime? }` + `HabitDay { habitId, date, state: done|missed|skipped|partial, value? }`
- `KR { id, objective, metric: minutes|days|manual, categories?, habitId?, target, cycleId }`
- Store: keep the Google Sheet as the user-visible log *or* move to Redis/Postgres and export to the sheet.
  Decision pending (see `docs/logbuch-app-brief.md` §4).

### Algorithms
- Habit strength: Loop EMA above, daily, per habit; AT_MOST uses inverted partial credit.
- Streak: never-miss-twice (Habo rule).
- Categorisation: ordered regex rules, deepest/most specific wins, else `Unclassified` (prompt user once).
- Alignment score (day): Σ minutes × class weight / logged waking minutes, shown −100…+100.
- Gate evidence: mean energy and voluntary hours per path category, n shown, n < 15 flagged.

### Build order
1. Data store + Log screen + timer (nothing else works without data).
2. Habits with strength + one-tap day cycling.
3. Native Insights charts from the same data.
4. Evening review + one-adjustment generation (port `/daily`).
5. Migrate the useful planner pieces (reminders/push, focus queue) and retire the rest.
