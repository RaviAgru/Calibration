# Talent Calibration — Project Handoff

**Last updated:** 2026-05-19
**Owner:** Product Design — HRMS / Darwinbox
**Purpose:** Single-source reference to resume work on this project in a new session without re-deriving context.

---

## 1. TL;DR

**What this is.** SDS-compliant, browser-renderable design prototypes for the Talent Calibration feature on the Darwinbox HRMS platform. Three screens:

| File | Screen | Status |
|---|---|---|
| `preview/calibration-listing_Preview.html` | Calibration Process Listing | **Wave A + B shipped** (best state of any screen) |
| `preview/calibration-landing_Preview.html` | Calibration Process Landing (Employees + Lobbies tabs) | Sprint 1 + audit panel + tooltips shipped |
| `preview/lobby-landing_Preview.html` | Lobby Landing (single-lobby calibration session) | Sprint 1 + audit panel + tooltips shipped |

**Tech stack.** Single static HTML files per screen. Vanilla HTML + CSS + JS. SDS tokens via CSS custom properties (`var(--sds-*)`). No build step. Open any file directly in a browser via `file://`.

**Where to start in a new session.** Read this doc end to end. Then open `preview/calibration-listing_Preview.html` and the Landing file to ground yourself in the current state. Plan files live in `/Users/raviagarwal/.claude/plans/`.

---

## 2. Project context

### The product
Talent Calibration is the multi-actor process where HRBPs, managers, skip-level leaders, and comp partners adjust manager-submitted performance ratings to ensure consistency, fairness, and strategic alignment across the org. The HRMS module covers: cycle setup, lobby composition, pre-work, the calibration meeting itself, approvals, comp handoff, and employee communication.

**In scope for this project:** Process Listing → Landing → Lobby flow.
**Out of scope (handled elsewhere):** Setup wizard, Comp calculator, Employee delivery surface.

### Source documents (already absorbed; reference if needed)
- `~/Downloads/talent_calibration_ux_research.html` — UX research report (personas, JTBDs, competitor analysis, AI impact, design principles)
- `~/Downloads/Talent_Calibration_Flow_Reference.html` — 7-phase flow reference (Setup → Lobby Creation → Pre-Work → Session → Approval → Publishing → Comp Calculation)
- `~/Downloads/Calibration_UX_Revamp_PRD.pdf` — base PRD (45 pages, AI-flagged)

### Active personas

| Persona | JTBDs they hire the product for |
|---|---|
| **HRBP / HR Admin** *(primary)* | Owns the cycle. Sets up groups, tracks completion, runs the meeting, hands off to comp. Power user, analytics-driven. |
| **People Manager** | Submits pre-work ratings, attends the session, defends their team's ratings, delivers final ratings to reports. Occasional user, time-constrained. |
| **Senior Leader / Skip-Level / VP** | Approves cycles, ensures function-level coherence, surfaces cross-team patterns. Infrequent, decision-focused. |
| **C&B / Comp Partner** | Consumes calibrated ratings downstream; needs locked, clean data for merit cycles. |

### The 9 JTBDs

| ID | JTBD | Persona |
|---|---|---|
| J1 | Set up the right groups fast | HRBP |
| J2 | Show me outliers before the meeting | HRBP, Senior Leader |
| J3 | Defend my team's ratings with evidence | Manager |
| J4 | Record why we changed the rating | HRBP, Manager |
| J5 | Make output flow into comp automatically | C&B |
| J6 | Catch bias in flight, not in post-mortem | Facilitator, HRBP |
| J7 | Land my function coherent, not just locally fair | Senior Leader |
| J8 | Deliver the rating to my report with empathy | Manager |
| J9 | Understand my rating and feel the process was fair | Employee |

---

## 3. File structure

```
calibration-sds/
├── PROJECT_HANDOFF.md                          ← this file
├── SDS_Gaps_and_Notes.md                       ← carry-forward list of SDS component gaps
│
├── fonts/                                       ← DarwinSans Book/Medium/Bold .otf files
│
├── preview/                                     ← three canonical integration files
│   ├── calibration-listing_Preview.html        ← ~3,000+ lines · Wave A + B shipped
│   ├── calibration-landing_Preview.html        ← ~2,900+ lines
│   └── lobby-landing_Preview.html              ← ~1,900+ lines
│
└── angular/                                     ← Angular handoff (Sprint 0, not actively updated since)
    ├── calibration.module.ts
    ├── calibration.models.ts
    ├── pages/
    │   ├── calibration-listing-page/
    │   ├── calibration-landing-page/
    │   └── lobby-landing-page/
    └── components/
        ├── calibration-table/
        ├── distribution-panel/
        ├── comment-panel/
        ├── audit-panel/
        └── lobby-card/
```

The previous Angular package was generated at Sprint 0 (Mode 3 SDS build) and reflects an earlier prototype state. **Treat Angular as out-of-date until specifically re-synced.**

---

## 4. Resolved product decisions (locked)

| # | Question | Decision |
|---|---|---|
| 1 | Rationale taxonomy ownership | Single org-wide list, one HR admin. Not per-cycle configurable. |
| 2 | Rationale config (how strict?) | **Org-level toggle** in Settings panel — Required · Optional · Off. Persists via `sessionStorage.calibration.rationaleMode`. Drives the rationale modal's behaviour. |
| 3 | Rationale custom comment input | **Rich-text editor** (RTE) — Bold / Italic / UL / OL. `document.execCommand` for prototype. |
| 4 | Bias-mirror privacy | Visible to rater AND HRBP. Same surface. No private-only mode. |
| 5 | Concurrent editing | Last-write-wins. Soft toast notifies displaced rater. No locks. |
| 6 | Visibility transparency on cycle | **Avatar-pile tooltip** with per-person access labels. Hover the "Shared with" pile → list each member + their access (*Owner, Can edit, Comment only, Read-only, Approval routing*). |
| 7 | Mobile / tablet | Out of scope this round. Desktop-only target. |
| 8 | CoI gating | Distribution curve is the source of truth. No per-row recusal gating; soft warnings only. |
| 9 | DE&I slice scope | HRBP only, calibration-process level. **Not surfaced at lobby level.** |
| 10 | Compare-mode pattern | Bulk-selection footer (charcoal strip above pagination). Compare is one of several bulk actions. *(Not yet built — Sprint 2 task T05.)* |
| 11 | Row-level status pattern | **T35** — Freeze / Needs a relook / Discuss with leaders. *(Not yet built — Sprint 2 task T35.)* |
| 12 | Keyboard navigation | Deferred. |
| 13 | Listing — Create New CTA | Intentionally a no-op (Setup module owns that elsewhere). |
| 14 | Listing — sort / group by | Out of scope this round. |
| 15 | Listing — comp handoff date column | Out of scope this round. |
| 16 | Listing — freshness signal | **Activity alert banner at top of page** (not per-row dot). Driven by `localStorage.lastListingVisit`. |

---

## 5. What's shipped (sprint history)

### Sprint 0 — SDS foundation
- 3 SDS-compliant preview HTMLs (listing / landing / lobby)
- Angular package (modules + page + presentational components)
- `SDS_Gaps_and_Notes.md` — initial 6 SDS gaps documented

### Sprint 1 — Trust & meeting essentials (all 3 screens)
| ID | Outcome |
|---|---|
| **T08** | Realistic enterprise dummy data — 8 cycles, 8 lobbies, 10 employees with band/location/manager/last-cycle/gender/tenure. 4 input rating parameters (Competency, Skill, Potential, Promotion) + computed Overall (weighted avg). |
| **T13, T14, T15** | Listing: Owner column, Due Date column with overdue styling, scope tabs (Active / Drafts / Approvals / Closed / My Cycles). |
| **T01b** | Calibration Settings panel — SDS Right Panel medium 480px. Org-level rationale mode toggle (Required / Optional / Off). Persisted via `sessionStorage.calibration.rationaleMode`. Accessible from Listing + Landing settings cog. |
| **T01** | Rationale capture modal triggered on rating change. 9-reason org taxonomy. RTE for custom note. Save disabled until reason picked (Required mode); Skip button in Optional mode; bypassed in Off mode. Rationales log into the comment thread + bump comment count. |
| **T02** | Distribution Panel restructured into 7 components — Header · Pre/Post toggle · (Lobby) My Team / Dept / Org checkboxes · Parameter dropdown · Chart with overlays · Avg Rating + Avg Deviation (tier-colored) · Anomaly Alert Banner. |
| **T04** | DE&I "Slice by" dropdown on Landing only (HRBP scope) — None / Gender / Band / Location. Renders one curve per cohort with legend. |
| **T07** | Distribution parameter selector — switches the chart between Competency / Skill / Potential / Promotion / Overall. |
| **T03** | Inline delta chip in each rating cell — `was: N` muted by default; `↑N` green / `↓N` red on change. Also on the computed Overall column. |
| **T06** | Talent Profile side panel (700px) on employee name click — AI summary, 4-cycle bar chart, goals with progress bars, peer feedback themes (strength + growth chips), development focus list, attrition risk card. |
| **SDS Status Tag** | All workflow states (Creating / In Progress / Awaiting Approval / Completed / Paused / Draft) now use SDS Status Tag (left-border-only) instead of Badge. Categorisation labels (e.g., "X Calibrated" count) stay as Badge. |
| **Audit panel** | Restored on Landing + Lobby — slide-in 700px timeline with seeded audit entries per employee + rationale chips. |
| **SDS Tooltip + visibility tooltip** | Hover info icons + Shared-with avatar pile to see per-person access. |

### Sprint 2 — Listing page deep iteration (Wave A + B)
The listing page received a dedicated, focused sprint. **It's the best-state screen of the three.**

**Wave A — credibility floor (every control responds):**
- **L01** — `TODAY = new Date()` — overdue math stays current
- **L02** — Search filters live by process name OR owner name + role
- **L04** — Row 3-dot opens SDS Contextual Menu with state-aware items. *Awaiting Approval* rows surface *Mark cycle as done / Request changes / Close cycle* at the top. Destructive actions confirm via modal. Status changes flow back into data and re-render.
- **L05** — Anomaly ✦ opens AI breakdown popover (severity dots + count per type + "Filter to anomaly rows" CTA)
- **L06** — Scope-tab counts derive from data + search + filters
- **L07** — Filter icon opens SDS Filter Panel (Owner / Status / Function / Deadline / Deviation). Active filter chip bar above table. Per-facet counts.
- **L08** — Settings cog opens same Settings panel as Landing (shared `sessionStorage`)
- **L09** — "+ Create New" intentionally no-op

**Wave B — make it useful:**
- **L13** — Anomalies column: severity-tiered chip (Critical / Moderate / Advisory) replacing flat count
- **L14** — Distribution Deviation column is state-aware. Creating / Draft / Paused cycles show *"Pre-work · 73%"* with tinted progress bar. In Progress / Completed keep sparkline.
- ~~**L10** Today's Focus strip~~ — **removed** (2026-05-20). Same signals already clear from the table.
- ~~**L15** Activity alert banner~~ — **removed** (2026-05-20). Same signals already clear from the table.

**SDS Tooltip consolidation** — universal `[data-tooltip]` pattern (single source of truth) replaces duplicated per-class tooltip CSS. Supports `data-tooltip-placement="bottom"` modifier.

---

## 6. Component inventory by file

### `preview/calibration-listing_Preview.html` *(most evolved)*
- Global Header + module sub-nav
- Page header (title + Create New button — no-op)
- Scope tabs (Segmented Control) with derived counts
- Toolbar — search input, filter icon, settings cog
- **Active filter chip bar**
- Table — 9 columns: Process Name, Owner, Status (Status Tag), Total Users (progress bar), No. of Lobbies, Distribution Deviation (sparkline OR pre-work bar), Anomalies (severity chip + ✦), Due Date, ⋮
- **Row Contextual Menu** (state-aware, anchored)
- **Confirmation Modal**
- **Anomaly Breakdown Popover** (anchored)
- **Filter Panel** — SDS Right Panel 400px
- **Settings Panel** — SDS Right Panel medium 480px (shared mode with Landing/Lobby)
- **Toast container**

### `preview/calibration-landing_Preview.html`
- Global Header + sub-nav
- Page Header — back arrow, title, meta strip (Owner / Due / Status / Shared-with avatar pile + visibility tooltip)
- Header actions — Import / Export / Mark As Complete / Settings cog / ⋮
- Main tabs — Employees / Lobbies (Segmented Control)
- Sub-filter pills (All / Pending / Published)
- Employees Tab: toolbar + split view
  - Employee table — 5 rating param columns + Overall + Action
  - Each cell: SDS Dropdown overlay, inline delta chip, comment + audit + more icons
  - **Distribution Panel** — 7 components incl. DE&I slice (HRBP only)
- Lobbies Tab — list of lobby rows
- **Comment Panel** (700px) — threaded replies, attachments, @mentions, RTE composer
- **Audit Panel** (700px) — timeline with reason chips
- **Talent Profile Panel** (700px) — AI summary, performance highlights, goals, peer themes, dev focus, attrition risk
- **Settings Panel** (480px medium)
- **Rationale Modal** (560px) — taxonomy dropdown + RTE
- Avatar-pile visibility tooltip (legacy `.sds-tooltip-wrapper` pattern — not yet on universal `[data-tooltip]`)
- Per-class `.info-icon[data-tooltip]` tooltips

### `preview/lobby-landing_Preview.html`
- Same as Landing but lobby-scoped
- Breadcrumb (Listing › Process › Lobby)
- Distribution Panel uses **My Team / Department / Organisation checkboxes** (instead of DE&I slice — by decision)
- Same overlay panels: Comment, Audit, Talent Profile, Rationale Modal
- No Settings cog (rationale config is org-level; configured from Landing or Listing)

---

## 7. Design tokens + SDS components in use

**Tokens are inline in each preview's `<style>` `:root` block** — duplicated (~120 lines per file). Extraction to `shared/sds-base.css` is deferred.

**SDS components used (with node-ids):**
- Global Header (`14919-151837`)
- Page Header (`31375-9093`)
- Breadcrumb (`6673-116087`)
- Buttons primary/secondary/icon/tertiary (`6673-111632`)
- Badge (`6673-55779`) — categorisation labels only
- **Status Tag (`6673-105785`)** — workflow states
- Avatar (`6673-135192`)
- Search Input (`16424-23138`)
- Segmented Control (`6673-93780`)
- Dropdown (`6673-124174`) — via `upgradeSelects()` overlay
- Toggle (`6673-121156`)
- Pagination (`27598-8536`)
- Panel-Right (`6673-138474`) — 480px medium, 700px large variants
- Modal (`7727-16658`)
- Alert variants (`6673-139259`)
- **Tooltip (`6673-99568`)** — universal `[data-tooltip]` pattern
- Contextual Menu (`7654-9190`) — row 3-dot menu on Listing
- Filter Panel (`39768-24423`) — on Listing
- Toast — via toast-container pattern
- Table (`26561-286370`)
- Timeline (`8718-11985`) — used inside Audit panel

---

## 8. SDS gaps (carry-forward — raise with SDS team)

Track in `SDS_Gaps_and_Notes.md`. Active gaps:

1. SDS Chart component (distribution curve)
2. SDS Sparkline component
3. Right-panel-large variant (700px) — currently overridden inline
4. Right-panel-XL variant (960px) — for future Compare panel
5. Threaded replies in Comment component
6. Attachment chip pattern
7. `@mention` token + styling
8. Avatar-pile tooltip pattern with per-person access labels
9. Bias-mirror callout component
10. Talent Profile overlay pattern
11. Meeting-mode chrome (timer, presence, case queue)
12. Rationale capture popover with RTE
13. Bulk-selection footer (charcoal strip)
14. Row-status menu + Status Tag chip
15. Anomaly Alert banner inside Distribution Panel
16. State-aware column pattern (pre-work bar vs sparkline)
17. Today's Focus / AI-ranked attention strip pattern
18. Activity alert banner — "what changed since last visit" pattern
19. Anomaly severity tier chip
20. Anomaly breakdown popover

Will be batched into one SDS escalation post-Sprint 2.

---

## 9. Data model (mental model when editing)

### Process (Listing row)
```js
{
  id: 'cyc-eng', name: '...', created: '2026-04-20', due: '2026-05-18',
  function: 'Engineering',
  owner: { name, role, img },
  status: 'In Progress',
  statusVariant: 'warning',   // for Status Tag variant
  addedLabel: 'Calibrated' | 'Added',
  added: 247, total: 320,
  lobbies: 8, lobbiesCalibrated: 3,
  deviation: 12 | null,        // null → triggers pre-work bar
  anomalies: 18 | null,
  anomalyTier: 'critical' | 'moderate' | 'advisory',
  preWorkPct: 73 | null,       // shown when deviation === null
  scopes: ['active', 'mine']   // drives tab filtering
}
```

### Employee (Landing / Lobby row)
```js
{
  id: 'DBHQ-2410', name, img, role, jobCode, band, location, manager,
  lastCycle: 3,                    // prior overall — drives delta chip
  competency: 3, skill: 3, potential: 4, promotion: 3,  // 4 input params
  // overall computed via computeOverall(e) — weighted avg
  gender: 'M' | 'F',               // for DE&I slice on Landing
  tenure: 3.0,
  commentCount: 3
}
```

### Lobby (Landing → Lobbies tab)
```js
{
  id, name, created, status, statusVariant,
  added, total, calibrated,
  moderator, moderatorImg,
  deviation, anomalies
}
```

### Comments (per employee, keyed by emp.id)
```js
{
  id, author, img, time, edited?, badge?,
  text,             // contains @mentions
  attachments: [{ name, ext }],
  replies: [ /* recursive */ ]
}
```

### Audit log entries
```js
{ action, detail, reason?, actor, time }
```

### Activity log (Listing)
```js
{ processId, type, minutesAgo }  // synthesized to relative timestamps
```

---

## 10. Sprint 2 backlog (not yet started)

From the JTBD-driven plan, ordered by impact:

| ID | Task | Notes |
|---|---|---|
| **T35** | Row-level status — Freeze / Needs a relook / Discuss with leaders | Highest-value table-row feature. Frozen rows have read-only ratings. *Needs a relook* + *Discuss* surface in sub-filter "Needs attention". Lobby cannot submit (T11) until *Discuss* rows resolve. |
| **T05** | Bulk-selection footer + Compare | Black strip above pagination when ≥1 row selected. Compare requires exactly 2. |
| **T11** | Approval submission flow | Mark Lobby as Complete → modal with distribution preview + approver chip → Submit. Lobby moves to Awaiting Approval. |
| **T09** | Bias-mirror nudge (Lobby) | Card in right panel: *"4 of 5 women rated below cohort avg"*. Visible to rater + HRBP. |
| **T10** | Last-write-wins toast (Lobby) | "Sarah just changed Aisha's rating 4 → 3" with Discuss / Undo. |
| **T12** | Function rollup card on Lobbies tab | Aggregate curve across all lobbies in the cycle. |
| **T22 + T21** | Meeting modes (Prep / Live / Wrap) + case queue (Lobby) | Reframes lobby from table → meeting room. |
| **T17** | Sub-filter narrows the distribution chart | When user selects "Pending Calibrations", chart restricts to that subset. |
| **T16-extend** | Universal `[data-tooltip]` to Landing + Lobby | Mirror what shipped on Listing. Replace duplicated per-class tooltips. |

### Listing Wave C polish (also pending)
- L18 Owner column click → small popover (DM owner / filter to their cycles)
- L21 Saved views — persisted filter sets
- L22 Empty states per scope tab
- L23 Sparkline drill-in popover (lobby-level breakdown)
- L25 Status Tag color rebalance — "In Progress" currently amber; consider info-blue

---

## 11. How to add a new component (cheat-sheet)

### Inside a preview file
1. **CSS** — add to the file's `<style>` block. Use SDS tokens only (`var(--sds-*)`). No raw hex.
2. **HTML** — add markup where it lives in the document flow (or near the bottom for overlays).
3. **JS** — add to the `<script>` block at the bottom. Use the established function-naming pattern (`openX`, `closeX`, `renderX`).
4. **Wire up** — add a call to `renderX()` in the init sequence; add a trigger element somewhere visible.

### Tooltip on any element
- Just add `data-tooltip="text"` to any element. Universal `[data-tooltip]` rule does the rest (listing only currently — Landing/Lobby still use per-class tooltips).
- For bottom-placement (near top of viewport): `data-tooltip-placement="bottom"`.

### Status Tag for a workflow state
```html
<span class="sds-status-tag sds-status-tag--info">In Progress</span>
<span class="sds-status-tag sds-status-tag--success">Completed</span>
<span class="sds-status-tag sds-status-tag--warning">Awaiting Approval</span>
<span class="sds-status-tag sds-status-tag--error">Paused</span>
<span class="sds-status-tag sds-status-tag--neutral">Creating...</span>
```

### Right Panel (slide-in)
```html
<div class="overlay-backdrop" id="xBackdrop" onclick="closeX()"></div>
<aside class="overlay-panel" id="xPanel" hidden>...</aside>
```
- 700px default (`.overlay-panel`)
- 480px (`.overlay-panel--medium`)
- 400px (`.overlay-panel--filter` on Listing)

JS pattern:
```js
function openX() {
  document.getElementById('xPanel').hidden = false;
  requestAnimationFrame(() => {
    document.getElementById('xPanel').classList.add('is-open');
    document.getElementById('xBackdrop').classList.add('is-open');
  });
}
function closeX() {
  document.getElementById('xPanel').classList.remove('is-open');
  document.getElementById('xBackdrop').classList.remove('is-open');
  setTimeout(() => { document.getElementById('xPanel').hidden = true; }, 280);
}
```

### Toast
```js
showToast('Message here', 'success');  // 'success' | 'error' | undefined
```
*(Listing only.)*

---

## 12. Verification checklist for a new session

Open all three preview files in browser. Confirm:

**Listing**
- [ ] Activity banner shows on first load with 3 chips
- [ ] Today's Focus strip shows 3 cards
- [ ] Type in search → table narrows
- [ ] Click filter icon → SDS Filter Panel slides in with 5 facets
- [ ] Apply a filter → chip bar appears above the table
- [ ] Click 3-dot on any row → SDS Contextual Menu; on *Awaiting Approval* rows the approver actions appear at top
- [ ] Hover anomaly chip → SDS Tooltip with severity breakdown
- [ ] Click ✦ button → Anomaly breakdown popover
- [ ] Click cog → Calibration Settings panel
- [ ] Toggle rationale mode → close → state persisted in `sessionStorage`

**Landing**
- [ ] Header avatar pile hover → access list tooltip
- [ ] Click employee name → Talent Profile slides in
- [ ] Click 💬 icon → Comment Panel
- [ ] Click 🕐 icon → Audit Panel (with rationale chips)
- [ ] Change a rating → Rationale modal appears (mode = Required/Optional)
- [ ] Switch Parameter dropdown in distribution → chart + stats recompute
- [ ] Switch DE&I slice → cohort curves overlay
- [ ] Toggle Employees / Lobbies tab

**Lobby**
- [ ] Same as Landing but lobby-scoped
- [ ] Distribution panel shows My Team / Department / Organisation checkboxes (instead of DE&I)
- [ ] Toggle each checkbox → cohort overlay renders

---

## 13. Quick start for a brand new session

1. **Read this file** (15 min).
2. **Open `preview/calibration-listing_Preview.html`** in browser — get a feel for the most evolved screen.
3. **Open `preview/calibration-landing_Preview.html`** — note Sprint 1 work + pending Sprint 2 gaps.
4. **Open `preview/lobby-landing_Preview.html`** — see the lobby-scoped variant.
5. **Skim `SDS_Gaps_and_Notes.md`** to know what's been raised with SDS.
6. **Pick a task** from §10 (Sprint 2 backlog). Recommended order: T35 (row status) → T11 (approval flow) → T17 (filter ↔ chart binding). All three touch Landing + Lobby.
7. **Before implementing**, write a quick plan (3–5 lines) so the user can react.
8. **Implement, verify per §12**, update this file's *"Sprint history"* section when shipping.

---

## 14. Known issues / intentional no-ops

- "+ Create New" on Listing does nothing (by decision — Setup module elsewhere)
- Column sort / group-by on Listing — out of scope this round
- Comp handoff date column — out of scope
- Mobile / tablet — out of scope
- Tooltip universal pattern is **listing-only** for now. Landing + Lobby still use per-class tooltip CSS (works, but duplicates).
- Angular package in `angular/` is **stale** — reflects Sprint 0 state.
- Distribution chart is a Gaussian fit, not a real histogram. Honest approximation for demo; production should render an actual rating-band histogram.

---

## 15. Conventions

- **Tokens-only.** Never raw hex. Always `var(--sds-*)`. Even in inline `style=""`.
- **State-aware columns.** Empty cells signal nothing; use a tier-colored chip or contextually-appropriate alternative (e.g., pre-work bar for cycles in pre-work).
- **AI moments must show reasoning.** A "why" line, a breakdown, a chip — never a raw "✨ AI suggests…" without context.
- **Severity scales use three tiers:** Critical (red) · Moderate (amber) · Advisory (grey). Don't introduce more granular tiers without product approval.
- **Dismissable banners persist for the session only.** Use `sessionStorage` for "dismissed for now"; `localStorage` only for cross-visit state (e.g., `lastListingVisit`).
- **Status Tag for workflow states. Badge for categorisation.** Don't mix them.
- **All overlay panels use a shared backdrop.** Backdrop click closes the active panel.

---

## 16. Pointers

- Plan files (per-iteration) live in `~/.claude/plans/`
- Latest active plan: `users-raviagarwal-downloads-calibration-streamed-aurora.md`
- SDS reference (skill): `~/Library/Application Support/Claude/local-agent-mode-sessions/skills-plugin/.../skills/sds/`
- Research source: `~/Downloads/talent_calibration_ux_research.html`
- Flow reference: `~/Downloads/Talent_Calibration_Flow_Reference.html`
