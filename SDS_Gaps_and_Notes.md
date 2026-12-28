# Talent Calibration — SDS Build Notes

**Generated:** 2026-05-13
**Mode:** SDS Mode 3 — Design Output
**SDS Reference:** `EIr5CEfAzgj6zaOS1aDuWV` · catalog as of 2026-04-28
**Source wireframes:** `/Users/raviagarwal/Downloads/calibration-{listing,landing}.html`, `lobby-landing.html`

---

## 1. Requirements Digest

### Screen A — Calibration Process Listing
- **Layout:** Full-width content (12-col), Global Header + Sub-nav + Page Header + Table
- **Zones:** Page header (title + Create New CTA) · Toolbar (search + filters) · Table
- **Fields:** Process Name, Status, Total Users (progress), No. of Lobbies, Distribution Deviation (sparkline + %), Anomalies (count + sparkle)
- **Actions:** Create New (primary), Search, Filter, Settings, Row 3-dot, Row click → landing
- **States:** Creating (greyed), In Progress (amber), Completed (green), Paused (red)

### Screen B — Calibration Process Landing
- **Layout:** Two-pane 9+3 (table + side panel always visible). Page Header with breadcrumb + meta strip + actions.
- **Zones:** Header strip · Meta strip · Tabs (Employees | Lobbies) · Sub-filter pills · Toolbar · Split view (table left, distribution panel right) · Overlay panels (Comments, Audit Log) right-slide
- **Fields:** Per row — checkbox, Name+ID, N rating dropdowns (1–5), action icons (comment, audit, more)
- **Actions:** Import, Export, Mark as Complete (primary, charcoal), 3-dot, row rating edit (inline), open comments, open audit, tab switch, sub-filter switch, post-cal toggle
- **States:** Default · Comment panel open · Audit panel open · Distribution post-/pre-calibration toggle

### Screen C — Lobby Landing
- **Layout:** Identical to Screen B Employees tab but scoped to lobby members
- **Zones:** Adds breadcrumb (Listing › Process › Lobby) and lobby-specific meta (Moderator, Session date)
- **Removed:** Lobbies tab (lobby is a leaf, not a container of lobbies)

---

## 2. SDS Component Mapping

| PRD element | SDS component | node-id | Notes |
|---|---|---|---|
| App shell — top nav | Global Header | `14919-151837` | 56px (engineering value), not 60 |
| Module sub-nav | Local pattern (header tabs) | — | Reuse Page Header tab strip pattern |
| Page heading + actions | Page Header | `31375-9093` | Title + meta strip + button row |
| Breadcrumb | Breadcrumb | `6673-116087` | Listing › Process › Lobby |
| Primary CTAs ("Create New", "Mark as Complete") | Buttons (Primary) | `6673-111632` | **Charcoal** `bg-primary-active` — never blue |
| Secondary CTAs (Import / Export) | Buttons (Secondary) | `6673-111632` | Outlined |
| Icon-only actions (Filter / Settings) | Buttons (Icon) | `6673-111632` | 32px |
| Status (Creating / In progress / Completed / Paused) | Badge | `6673-55779` | `body-s-book`, pill `border-radius-24`, feedback-Low fills |
| Avatar / avatar pile (Shared with) | Avatar | `6673-135192` | 24px (size.s), overlap -2px, +N pill overflow |
| Search input | Search Input | `16424-23138` | Pill `border-radius-full`, 40px (global) / 32px text-field for in-page |
| Filter / Settings icon buttons | Filter | `39768-24423` | Combined toolbar |
| Tabs (Employees / Lobbies) | Segmented Control (or Page Header tabs) | `6673-93780` | Active = charcoal, never blue |
| Sub-filter pills | Pill | `6673-45126` | Active state = `bg-primary-active`, inactive = `bg-neutralWhite-default` |
| Data table | Table | `26561-286370` | 32-row height, alternate row, hover state |
| Inline rating dropdown | Dropdown | `6673-124174` | 32px height, custom overlay on open |
| Comment icon w/ count | Count Badge | `6673-55779` | `caption-medium` 10px |
| Comment thread panel | Comment + Panel-Right | `26560-3899` + `6673-138474` | Right panel = 700px (user spec — wider than SDS default 480px → **SDS Gap** note) |
| Audit log timeline | Timeline | `8718-11985` | Vertical timeline with action + reason chip |
| Distribution overview side panel | Panel-Right (inline variant) | `6673-138474` | Embedded; not slide-in |
| Toggle (Post Calibration) | Toggle | `6673-121156` | |
| Pagination | Pagination | `27598-8536` | Standard footer |
| Info icon w/ tooltip | Tooltip | `6673-99568` | Charcoal bg, 240px max |
| Alert (deviation callout) | Alert (Warning) | `6673-139259` | `sds-alert-warning` mixin |
| Bell curve chart | — | — | 🚩 **SDS Gap** — no chart component documented |
| Mini sparkline (in row) | — | — | 🚩 **SDS Gap** — no sparkline component |
| Distribution deviation % w/ color | Text (feedback colors) | — | text-feedback-success / -warningHigh / -error |
| Anomalies count + sparkle icon | Badge + custom icon | — | Sparkle ✦ icon — verify in SDS icons catalog |
| Attachment chip (PDF preview) | — | — | 🚩 **SDS Gap** — no documented chip variant for file attachments |
| @mention in comment | — | — | 🚩 **SDS Gap** — Comment component spec doesn't cover mention styling |

---

## 3. 🚩 SDS Gaps — Raise with SDS team

### Gap 1 — Bell Curve Distribution Chart
- **Requirement:** Side panel showing Ideal (dashed) vs Current (solid) gaussian curves with shaded area, live-updating from table edits.
- **Closest SDS component:** Progress Bar / Circle — does not cover continuous distributions.
- **Recommended action:** Add a `Chart / Distribution Curve` SDS component, parameterized by `idealData[]`, `currentData[]`, `xAxisLabels[]`. Tokens for line colors, fill opacity, dash pattern.
- **Interim:** Implemented as inline SVG using SDS color tokens (`bg-feedback-successHigh` for current, `bg-secondary-active` for ideal). Tokens-only; no raw hex.

### Gap 2 — Mini Sparkline (table cell)
- **Requirement:** 46×24 inline SVG bell curve in row cell.
- **Closest SDS component:** None — too compact for Chart.
- **Recommended action:** Add a `Chart / Sparkline` SDS variant.
- **Interim:** Inline SVG, SDS color tokens for strokes.

### Gap 3 — Right Panel Width
- **Requirement:** Comment / Audit panels at 700px (per user spec).
- **SDS spec:** `sds-panel-right` mixin = 480px.
- **Recommended action:** Add a `panel-right-large` variant at 700px to the SDS, or expose width as a configurable token.
- **Interim:** Override panel width in `.scss` with comment noting SDS deviation.

### Gap 4 — Threaded Reply Pattern in Comments
- **Requirement:** Each top-level comment supports inline reply input + nested reply list (indented with left rule).
- **SDS spec:** Comment component (`26560-3899`) — no public spec for nested replies.
- **Recommended action:** Extend Comment component with `[replies]` input and reply-input variant.
- **Interim:** Built locally in `comment-panel.component`; tokens-compliant.

### Gap 5 — Attachment Chip
- **Requirement:** Inline file attachment (PDF icon + name + view/download icons).
- **Closest SDS component:** Document Viewer (`26561-22015`) is too heavy for inline chip use.
- **Recommended action:** Add an `Attachment Chip` SDS component.
- **Interim:** Built using `bg-feedback-errorLow` (#ffe9e9) + `text-feedback-error` for PDF icon; SDS-compliant tokens but custom anatomy.

### Gap 6 — @Mention Token
- **Requirement:** Inline mention highlighted in comment body (blue chip).
- **SDS spec:** Not covered.
- **Recommended action:** Add `mention-link` typography + bg token (`bg-neutralBlue-light1` + `text-neutralBlue-active`).
- **Interim:** Tokens used as-is; no new tokens invented.

---

## 4. Assumptions (engineering confirm before ship)

1. **Calibration parameter columns are dynamic** — actual columns come from the cycle config. Demo uses 3 fixed columns (Performance / Potential / Overall Rating).
2. **Rating scale is 1–5 numeric** — config supports custom labels and weighted scales but UI demo uses unlabeled numeric.
3. **Row click on Lobby card** navigates to `lobby-landing` route. Replace `routerLink` placeholder.
4. **Comment + audit data** comes from `CalibrationService.getComments(empId)` / `.getAuditLog(empId)` — replace `TODO_DATA` Observable placeholders.
5. **Distribution curve math** — current implementation uses simple Gaussian fit (mean + sd). Replace with backend-computed actual histogram if available.
6. **Avatar images** — using placeholder service URLs in preview HTML. Angular components expect `imageUrl: string | null` and fall back to SDS gradient (`linear-gradient(135deg, #0183ff 0%, #0052c5 100%)`).
7. **Permissions** — `[disabled]` on rating select / `[hidden]` on action icons should be driven by `permissions$` observable per row. Demo enables all.
8. **Sub-pixel positioning** — none used; all spacing on 4px grid.

---

## 5. File index

```
calibration-sds/
├── preview/
│   ├── calibration-listing_Preview.html
│   ├── calibration-landing_Preview.html
│   └── lobby-landing_Preview.html
└── angular/
    ├── calibration.module.ts
    ├── pages/
    │   ├── calibration-listing-page/{ts,html,scss}
    │   ├── calibration-landing-page/{ts,html,scss}
    │   └── lobby-landing-page/{ts,html,scss}
    └── components/
        ├── calibration-table/{ts,html,scss}
        ├── distribution-panel/{ts,html,scss}
        ├── comment-panel/{ts,html,scss}
        ├── audit-panel/{ts,html,scss}
        └── lobby-card/{ts,html,scss}
```

---

## 6. Integration checklist

| Item | What to do |
|---|---|
| `_sds-tokens.scss` | Confirm imported globally via `angular.json` styles array |
| Font assets | Ensure `DarwinSans-Book/Medium/Bold.otf` in `src/assets/fonts/` |
| SDS module imports | Add `SdsButtonModule`, `SdsBadgeModule`, `SdsDropdownModule`, `SdsAvatarModule`, `SdsToggleModule`, `SdsPaginationModule`, `SdsPanelRightModule`, `SdsTabsModule` |
| Routing | Wire `<router-outlet>` and `routerLink` for /calibration, /calibration/:id, /calibration/:id/lobby/:lobbyId |
| Data services | Replace `TODO_DATA` with real `CalibrationService` Observable methods |
| AuthZ | Wire `permissions$` to row action visibility |
| 🚩 Gaps | Raise with SDS team before merging — see Section 3 |

---

## 7. Quality gates (passed)

- [x] All colors via `var(--sds-*)` tokens — zero raw hex
- [x] All typography via `@include sds.sds-*` mixins (Angular) or expanded var triplet (Preview)
- [x] All spacing via `var(--sds-padding-*)` / `var(--sds-gap-*)`
- [x] Primary CTAs charcoal `bg-primary-active`, never blue
- [x] No disabled primary CTAs — Error Framework pattern available where validation applies
- [x] Segmented control active state chained with `:active`/`:focus`/`:focus-visible`
- [x] Dropdown overlay geometry: `border-radius: 4px 4px 0 0` (trigger open), list `border-top: none`, `border-radius: 0 0 8px 8px`
- [x] 4px grid — no fractional positioning
- [x] No banned namespaces (`--greyscale/*`, `--colours/cobaltblue/*`, `--colours/gunmetal/*`, `--themeillustration/*` outside SdsIllustration)
- [x] Avatar fallback uses SDS gradient
