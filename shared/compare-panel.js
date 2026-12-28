/* ============================================================================
 * ComparePanel — Side-by-side employee comparison overlay
 * Figma ref: DSFTAoWloYDdFS1F0v64h5 / 7040-95755 (Talent Search · Compare view)
 *
 * Usage
 * ─────
 * ComparePanel.open({
 *   cycleId    : 'cyc-eng',
 *   employeeIds: ['EMP-001', 'EMP-008', 'EMP-012'],  // 1–4
 *   lobbyName? : 'Engineering — Staff & Above'
 * });
 * ComparePanel.close();
 *
 * Self-contained: injects its own CSS scoped to #cmp-root, exposes a single
 * `window.ComparePanel` global with open/close + internal callbacks. Looks up
 * employee data from `window.ORG` / `window.ORG_DATA`; synthesises the rest of
 * the talent-profile fields (history, comp, goals, etc.) deterministically from
 * empId so values stay stable across renders.
 * ========================================================================== */

(function (global) {
  'use strict';

  /* ─── CSS (scoped to #cmp-root) ─── */
  const _CSS = `
#cmp-backdrop {
  position:fixed; inset:0; background:rgba(32,32,32,0.34);
  z-index:1200; opacity:0; pointer-events:none;
  transition:opacity 0.22s ease;
}
#cmp-backdrop.cmp-open { opacity:1; pointer-events:auto; }

#cmp-panel {
  position:fixed; top:0; right:0; bottom:0; left:0;
  background:var(--sds-bg-neutralWhite-default,#fff);
  z-index:1201; display:flex; flex-direction:column;
  transform:translateX(100%);
  transition:transform 0.28s cubic-bezier(0.22,1,0.36,1);
  font-family:var(--sds-font-family-darwin-sans,'DarwinSans','Segoe UI',sans-serif);
}
#cmp-panel.cmp-open { transform:translateX(0); }

/* ── Sticky header (close + title) ───────────────────────────── */
.cmp-head {
  flex:0 0 auto; height:56px; padding:0 24px;
  display:flex; align-items:center; gap:12px;
  border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  background:#fff; position:relative; z-index:50;
}
.cmp-back {
  width:32px; height:32px; border-radius:6px; border:none;
  background:transparent; cursor:pointer; display:flex; align-items:center; justify-content:center;
  color:var(--sds-icon-neutral-default,#4d4d4d); flex-shrink:0;
}
.cmp-back:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
.cmp-title {
  font-size:16px; font-weight:700; color:var(--sds-text-neutral-title,#131313);
  display:flex; align-items:center; gap:8px;
}
.cmp-title-count {
  display:inline-flex; align-items:center; justify-content:center;
  min-width:20px; height:20px; padding:0 7px;
  font-size:11px; font-weight:600; color:var(--sds-text-neutral-label,#4d4d4d);
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0); border-radius:10px;
}
/* Context chunk next to the title — mirrors the Activity Log panel header */
.cmp-head-context {
  flex:1; min-width:0; display:flex; align-items:center;
  font-size:13px; color:var(--sds-text-neutral-label,#4d4d4d); overflow:hidden;
}
.cmp-head-emp-text { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.cmp-head-emp-text strong { font-weight:600; color:var(--sds-text-neutral-title,#131313); }
.cmp-head-scope-label { color:var(--sds-text-neutral-ghost,#a6a6a6); margin-right:4px; }
.cmp-head-actions { display:flex; align-items:center; gap:8px; }
.cmp-head-btn {
  display:inline-flex; align-items:center; gap:6px;
  padding:6px 12px; border-radius:6px;
  background:#fff; border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  font:inherit; font-size:13px; font-weight:500;
  color:var(--sds-text-neutral-label,#4d4d4d); cursor:pointer;
}
.cmp-head-btn:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); color:var(--sds-text-neutral-title,#131313); }
.cmp-head-btn svg { color:var(--sds-icon-neutral-default,#4d4d4d); }

/* Filter dropdown */
.cmp-filter-wrap { position:relative; }
.cmp-filter-menu {
  position:absolute; top:calc(100% + 6px); right:0;
  min-width:240px; max-height:60vh; overflow-y:auto;
  background:#fff; border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:8px; box-shadow:0 8px 24px rgba(32,32,32,0.12);
  z-index:80; padding:6px 0;
  opacity:0; pointer-events:none; visibility:hidden;
  transition:opacity 0.14s ease;
}
.cmp-filter-menu.is-open { opacity:1; pointer-events:auto; visibility:visible; }
.cmp-filter-head {
  padding:8px 14px 4px;
  font-size:11px; font-weight:600; color:var(--sds-text-neutral-ghost,#a6a6a6);
  text-transform:uppercase; letter-spacing:.04em;
}
.cmp-filter-item {
  display:flex; align-items:center; gap:10px;
  padding:8px 14px;
  font-size:13px; color:var(--sds-text-neutral-label,#4d4d4d);
  cursor:pointer; user-select:none;
}
.cmp-filter-item:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
.cmp-filter-item input { margin:0; cursor:pointer; }

/* ── Scroll container ──────────────────────────────────────────── */
.cmp-scroll {
  flex:1 1 auto; overflow:auto;
  background:var(--sds-bg-neutralGrey-light1,#fafafa);
}

/* Grid base — first column 220px (labels), rest equal employee columns */
.cmp-grid {
  display:grid;
  grid-template-columns:var(--cmp-cols, 220px repeat(3, minmax(280px, 1fr)));
  background:#fff;
  margin:16px 24px;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:8px;
  /* overflow:clip (not hidden) keeps the rounded-corner clipping WITHOUT
   * establishing a scroll container — so the sticky employee-header row pins to
   * .cmp-scroll instead of being trapped by the grid. */
  overflow:clip;
}

/* ── Sticky top row: employee headers ─────────────────────────── */
.cmp-emp-row {
  display:contents; /* children join the parent grid */
}
.cmp-emp-row > .cmp-cell {
  position:sticky; top:0; z-index:3;
  background:var(--sds-bg-neutralBlue-light1,#eef5ff);
  border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
}
.cmp-emp-label { padding:16px 16px; font-size:12px; font-weight:600; color:var(--sds-text-neutral-ghost,#a6a6a6); text-transform:uppercase; letter-spacing:.05em; }
.cmp-emp-card {
  padding:14px 16px; display:flex; gap:12px; align-items:flex-start;
  border-left:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
}
.cmp-emp-av {
  width:40px; height:40px; border-radius:50%; flex-shrink:0;
  background-size:cover; background-position:center;
  background-color:var(--sds-bg-neutralGrey-light2,#f0f0f0);
}
.cmp-emp-info { flex:1; min-width:0; }
.cmp-emp-name { font-size:14px; font-weight:700; color:var(--sds-text-neutral-title,#131313); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.cmp-emp-role { font-size:12px; color:var(--sds-text-neutral-ghost,#a6a6a6); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.cmp-emp-meta { font-size:11px; color:var(--sds-text-neutral-label,#4d4d4d); margin-top:4px; }
.cmp-emp-x {
  width:24px; height:24px; border-radius:4px; border:none; background:transparent; cursor:pointer;
  color:var(--sds-icon-neutral-default,#4d4d4d); flex-shrink:0; display:flex; align-items:center; justify-content:center;
}
.cmp-emp-x:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }

/* ── Section accordion ────────────────────────────────────────── */
/* Indentation rhythm: the chevron occupies the leftmost 18px + 8px gap = 26px.
 * Row labels and section titles both start their TEXT at that same x-position,
 * so the rail reads as a clean vertical column with chevrons in their own gutter. */
.cmp-section { display:contents; }
.cmp-section-head {
  grid-column:1 / -1;
  padding:12px 16px;
  background:var(--sds-bg-neutralGrey-light1,#fafafa);
  border-top:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  display:flex; align-items:center; gap:8px;
  cursor:pointer; user-select:none;
  font-size:13px; font-weight:700; color:var(--sds-text-neutral-title,#131313);
}
.cmp-section-head:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
.cmp-section-chev {
  display:inline-flex; align-items:center; justify-content:center;
  width:18px; height:18px; transform:rotate(0); transition:transform .18s ease;
  color:var(--sds-icon-neutral-default,#4d4d4d);
  flex-shrink:0;
}
.cmp-section.is-collapsed .cmp-section-chev { transform:rotate(-90deg); }
.cmp-section.is-collapsed > .cmp-row { display:none; }
.cmp-section-title { flex:1; min-width:0; }

/* ── Rows inside sections ──────────────────────────────────────── */
.cmp-row { display:contents; }
.cmp-row > .cmp-cell {
  padding:12px 16px;
  border-top:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  font-size:13px;
  background:#fff;
  display:flex; align-items:center;
  min-height:48px;
}
/* Row label sits in the rail; padding-left aligns its text with the section
 * title text above (which starts AFTER the chevron + gap).
 * Specificity-bumped selector beats the generic cell-padding rule. */
.cmp-row > .cmp-cell.cmp-row-label {
  font-weight:500; color:var(--sds-text-neutral-label,#4d4d4d);
  background:var(--sds-bg-neutralGrey-light1,#fafafa);
  /* 16px (cell padding) + 18px (chevron width) + 8px (gap) = 42px */
  padding-left:42px;
}
.cmp-row > .cmp-cell + .cmp-cell {
  border-left:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
}

/* Value styles */
.cmp-val { color:var(--sds-text-neutral-body,#202020); }
.cmp-val-muted { color:var(--sds-text-neutral-ghost,#a6a6a6); }
.cmp-val-strong { font-weight:600; color:var(--sds-text-neutral-title,#131313); }
.cmp-val-multi { display:flex; flex-direction:column; gap:2px; }
.cmp-val-multi .cmp-sub { font-size:12px; color:var(--sds-text-neutral-ghost,#a6a6a6); }

/* Pills (Talent Indicators / status) */
.cmp-pill {
  display:inline-flex; align-items:center; padding:3px 10px; border-radius:12px;
  font-size:12px; font-weight:600; line-height:1.3;
}
.cmp-pill--low     { background:var(--sds-bg-feedback-successLow,#e9f6ee);  color:var(--sds-text-feedback-success,#15803d); }
.cmp-pill--medium  { background:var(--sds-bg-feedback-warningLow,#fdebcf);  color:var(--sds-text-feedback-warning,#b26a00); }
.cmp-pill--high    { background:var(--sds-bg-feedback-errorLow,#fee2e2);    color:var(--sds-text-feedback-error,#dc2626); }
.cmp-pill--good    { background:var(--sds-bg-feedback-successLow,#e9f6ee);  color:var(--sds-text-feedback-success,#15803d); }
.cmp-pill--neutral { background:var(--sds-bg-neutralGrey-light2,#f0f0f0);    color:var(--sds-text-neutral-label,#4d4d4d); }
.cmp-pill--info    { background:var(--sds-bg-neutralBlue-light1,#eef5ff);   color:var(--sds-text-neutralBlue-active,#0183ff); }

/* Inline avatar (manager / reportee mini) */
.cmp-mini-av-row { display:inline-flex; align-items:center; gap:8px; }
.cmp-mini-av {
  width:24px; height:24px; border-radius:50%;
  background-size:cover; background-position:center;
  background-color:var(--sds-bg-neutralGrey-light2,#f0f0f0);
}
.cmp-av-stack { display:inline-flex; align-items:center; }
.cmp-av-stack .cmp-mini-av { box-shadow:0 0 0 2px #fff; margin-left:-8px; }
.cmp-av-stack .cmp-mini-av:first-child { margin-left:0; }
.cmp-av-stack .cmp-av-more {
  display:inline-flex; align-items:center; justify-content:center;
  min-width:24px; height:24px; padding:0 6px; border-radius:12px;
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
  font-size:11px; font-weight:600; color:var(--sds-text-neutral-label,#4d4d4d);
  margin-left:-8px; box-shadow:0 0 0 2px #fff;
}

/* Score circle (Employee Snapshot, role-match%) */
.cmp-score {
  --p:50; --c:var(--sds-bg-feedback-successHigh,#16a34a);
  display:inline-flex; align-items:center; gap:8px;
}
.cmp-score-dial {
  width:28px; height:28px; border-radius:50%;
  background:conic-gradient(var(--c) calc(var(--p) * 1%), var(--sds-bg-neutralGrey-light2,#f0f0f0) 0);
  position:relative;
}
.cmp-score-dial::after {
  content:''; position:absolute; inset:4px; border-radius:50%; background:#fff;
}
.cmp-score-val { font-weight:600; color:var(--sds-text-neutral-title,#131313); }

/* Trend arrow */
.cmp-trend { display:inline-flex; align-items:center; gap:4px; font-weight:600; }
.cmp-trend--up   { color:var(--sds-text-feedback-success,#15803d); }
.cmp-trend--down { color:var(--sds-text-feedback-error,#dc2626); }
.cmp-trend--flat { color:var(--sds-text-neutral-ghost,#a6a6a6); }

/* Mini N-grid */
.cmp-ngrid { display:grid; grid-template-columns:repeat(3,16px); grid-template-rows:repeat(3,16px); gap:2px; }
.cmp-ngrid div {
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0); border-radius:2px;
}
.cmp-ngrid div.is-active { background:var(--sds-bg-feedback-successHigh,#16a34a); box-shadow:0 0 0 2px rgba(22,163,74,0.18); }
.cmp-ngrid-wrap { display:inline-flex; flex-direction:column; gap:4px; }
.cmp-ngrid-label { font-size:11px; font-weight:600; color:var(--sds-text-neutral-label,#4d4d4d); }

/* Skill bar */
.cmp-bar-list { display:flex; flex-direction:column; gap:6px; width:100%; }
.cmp-bar-item { display:flex; flex-direction:column; gap:2px; }
.cmp-bar-row { display:flex; justify-content:space-between; font-size:12px; }
.cmp-bar-name { color:var(--sds-text-neutral-label,#4d4d4d); }
.cmp-bar-val  { color:var(--sds-text-neutral-title,#131313); font-weight:600; }
.cmp-bar {
  height:4px; background:var(--sds-bg-neutralGrey-light2,#f0f0f0); border-radius:2px; overflow:hidden;
}
.cmp-bar > span { display:block; height:100%; background:var(--sds-bg-neutralBlue-active,#0183ff); border-radius:2px; }

/* AI text block */
.cmp-ai-text { font-size:13px; line-height:1.55; color:var(--sds-text-neutral-body,#202020); }
.cmp-ai-text em { font-style:normal; color:var(--sds-text-neutralBlue-active,#0183ff); }

/* Smart AI synthesis block */
.cmp-ai {
  width:100%; display:flex; flex-direction:column; gap:10px;
  padding:12px 14px; border-radius:10px;
  background:linear-gradient(100deg,#eaf0ff 0%,#f4f7ff 48%,#ece9ff 100%);
}
.cmp-ai-head { display:flex; gap:8px; align-items:flex-start; }
.cmp-ai-head svg { flex:0 0 auto; width:18px; height:18px; margin-top:1px; }
.cmp-ai-headline { font-size:13px; font-weight:700; line-height:1.45; color:var(--sds-text-neutral-title,#131313); }
.cmp-ai-lines { display:flex; flex-direction:column; gap:8px; }
.cmp-ai-line { display:flex; flex-direction:column; gap:2px; font-size:12.5px; line-height:1.5; color:var(--sds-text-neutral-body,#202020); }
.cmp-ai-tag { font-size:10px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:var(--sds-text-neutral-ghost,#8a8a8a); }
.cmp-ai em { font-style:normal; font-weight:700; color:var(--sds-text-neutralBlue-active,#0183ff); }

/* AI recommendation callout */
.cmp-rec {
  width:100%; display:flex; flex-direction:column; gap:4px;
  padding:10px 12px; border-radius:8px; border-left:3px solid transparent;
}
.cmp-rec-action { display:flex; align-items:center; gap:6px; font-size:13px; font-weight:700; }
.cmp-rec-action svg { flex:0 0 auto; }
.cmp-rec-why { font-size:12px; line-height:1.5; color:var(--sds-text-neutral-body,#202020); }
.cmp-rec--positive { background:var(--sds-bg-feedback-successLow,#e9f6ee); border-left-color:var(--sds-bg-feedback-successHigh,#16a34a); }
.cmp-rec--positive .cmp-rec-action { color:var(--sds-text-feedback-success,#15803d); }
.cmp-rec--caution  { background:var(--sds-bg-feedback-warningLow,#fdebcf); border-left-color:var(--sds-bg-feedback-warningHigh,#e08600); }
.cmp-rec--caution .cmp-rec-action { color:var(--sds-text-feedback-warning,#b26a00); }
.cmp-rec--warn     { background:var(--sds-bg-feedback-errorLow,#fee2e2); border-left-color:var(--sds-bg-feedback-errorHigh,#dc2626); }
.cmp-rec--warn .cmp-rec-action { color:var(--sds-text-feedback-error,#dc2626); }
.cmp-rec--neutral  { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); border-left-color:var(--sds-border-neutralGrey-light3,#cfcfcf); }
.cmp-rec--neutral .cmp-rec-action { color:var(--sds-text-neutral-title,#131313); }

/* AI rows are tall blocks → top-align their cells */
.cmp-row:has(.cmp-ai) > .cmp-cell,
.cmp-row:has(.cmp-rec) > .cmp-cell { align-items:flex-start; }

/* Empty state */
.cmp-empty {
  padding:48px 24px; text-align:center; color:var(--sds-text-neutral-ghost,#a6a6a6);
}

/* ── Empty slot: "No Employee selected" header + in-column picker card ──
 * A removed column keeps its place (slot count is fixed at open time). Its
 * sticky header reads "No Employee selected" (grey avatar + muted label) and a
 * "Select Employee to Compare" card drops just below it — a tall rounded search
 * over a scoped candidate list; each row's Add button refills that slot. */
.cmp-emp-empty { align-items:center; }
.cmp-emp-av--ghost { background-color:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
.cmp-emp-name--ghost { color:var(--sds-text-neutral-ghost,#a6a6a6); font-weight:600; }

/* ── Collapsed add slot — narrow column, single avatar-add button ──
 * Before the user opts to add an employee, the slot is a compact 96px column so
 * it stays out of the way of the real comparison. A dashed circle with a + reads
 * as the conventional "add to this slot" affordance; clicking it widens the
 * column and reveals the search picker. */
.cmp-emp-add { justify-content:center; align-items:center; padding:14px 8px; }
.cmp-add-av {
  width:44px; height:44px; border-radius:50%; flex:0 0 auto;
  display:flex; align-items:center; justify-content:center;
  background:var(--sds-bg-neutralGrey-light1,#fafafa);
  border:1.5px dashed var(--sds-border-neutralGrey-light3,#d2d2d2);
  color:var(--sds-icon-neutral-default,#4d4d4d);
  cursor:pointer;
  transition:border-color .15s ease, background-color .15s ease, color .15s ease;
}
.cmp-add-av:hover {
  border-color:var(--sds-border-neutralGrey-default,#a6a6a6);
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
  color:var(--sds-text-neutral-title,#131313);
}
.cmp-add-av:focus-visible { outline:2px solid var(--sds-border-neutralBlue-active,#0183ff); outline-offset:2px; }

.cmp-picker {
  position:absolute; top:calc(100% + 8px); left:12px; right:12px; z-index:6;
  display:flex; flex-direction:column; gap:12px;
  padding:14px;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:12px;
}
.cmp-picker-title { font-size:14px; font-weight:700; color:var(--sds-text-neutral-title,#131313); }
.cmp-picker-search {
  display:flex; align-items:center; gap:8px;
  height:44px; padding:0 14px;
  background:var(--sds-bg-neutralGrey-light1,#fafafa);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:10px;
}
.cmp-picker-search:focus-within {
  border-color:var(--sds-border-neutralBlue-active,#0183ff);
  background:var(--sds-bg-neutralWhite-default,#fff);
}
.cmp-picker-search > svg { flex:0 0 auto; color:var(--sds-icon-neutral-default,#4d4d4d); }
.cmp-picker-input {
  flex:1; min-width:0; border:none; outline:none; background:transparent;
  font:inherit; font-size:14px; color:var(--sds-text-neutral-title,#131313);
}
.cmp-picker-input::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }

/* Tall list so the card fills most of the panel height — the scoped pool is
 * large, so surface many candidates at once and scroll internally past that. */
.cmp-picker-list { display:flex; flex-direction:column; max-height:calc(100vh - 330px); overflow-y:auto; }
.cmp-pick-item {
  display:flex; align-items:center; gap:12px;
  padding:10px 2px;
  border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
}
.cmp-pick-item:last-child { border-bottom:none; }
.cmp-pick-av {
  width:44px; height:44px; border-radius:50%; flex:0 0 auto;
  background-size:cover; background-position:center;
  background-color:var(--sds-bg-neutralGrey-light2,#f0f0f0);
}
.cmp-pick-info { flex:1; min-width:0; }
.cmp-pick-name {
  font-size:14px; font-weight:700; color:var(--sds-text-neutralBlue-active,#0183ff);
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.cmp-pick-id { font-size:12px; color:var(--sds-text-neutral-ghost,#a6a6a6); margin-top:2px; }
.cmp-pick-add {
  flex:0 0 auto; display:inline-flex; align-items:center; justify-content:center;
  padding:7px 18px; border-radius:8px;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  font:inherit; font-size:13px; font-weight:600;
  color:var(--sds-text-neutral-label,#4d4d4d); cursor:pointer;
}
.cmp-pick-add:hover {
  border-color:var(--sds-border-neutralGrey-active,#4d4d4d);
  color:var(--sds-text-neutral-title,#131313);
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
}
.cmp-pick-empty { padding:20px; text-align:center; font-size:13px; color:var(--sds-text-neutral-ghost,#a6a6a6); }

/* Data cells under an empty slot — faint tint so the eye tracks the open column */
.cmp-cell-empty { background:var(--sds-bg-neutralGrey-light1,#fafafa); }

/* ── Skeleton loading — simulates the employee-data fetch (~1s) ──
 * A loading column swaps its header + value cells for calm pulsing grey blocks
 * so the layout holds its shape while data resolves. */
@keyframes cmp-skel-pulse { 0%,100% { opacity:1; } 50% { opacity:.45; } }
.cmp-skel {
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
  border-radius:6px;
  animation:cmp-skel-pulse 1.2s ease-in-out infinite;
}
.cmp-skel-av { width:40px; height:40px; border-radius:50%; flex:0 0 auto; }
.cmp-skel-line { height:12px; }
@media (prefers-reduced-motion: reduce) { .cmp-skel { animation:none; } }
`;

  /* ─── Icons ─── */
  const IC = {
    back   : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    close  : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    chev   : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    collapseAll: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    expandAll  : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    filter : `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
    search : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    plus   : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    up     : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`,
    down   : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    flat   : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>`
  };

  const _esc = s => { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
  /* Display a rating per the org-wide scale (number ↔ text label). Falls back to the raw value. */
  const _fmtR = (v, dec) => {
    if (v == null || v === '—' || v === '') return '—';
    return (window.ORG && ORG.fmtRating) ? ORG.fmtRating(v, dec != null ? { decimals: dec } : undefined) : String(v);
  };

  /* ─── Deterministic pseudo-random — same value for same empId+key every time ─── */
  function _seed(empId, key) {
    let h = 0;
    const s = empId + ':' + key;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function _pick(empId, key, arr) { return arr[_seed(empId, key) % arr.length]; }
  function _range(empId, key, min, max) { return min + (_seed(empId, key) % (max - min + 1)); }

  /* ─── Resolve employee from various sources ─── */
  /* Ratings cache keyed by lobbyId (preferred) or cycleId. An employee may be
   * enrolled in multiple lobbies under one cycle with different ratings, so
   * we resolve against the most specific scope available. */
  let _ratingsCache = null;
  function _ratingsForScope(cycleId, lobbyId) {
    const key = lobbyId ? 'lob:' + lobbyId : 'cyc:' + cycleId;
    if (_ratingsCache && _ratingsCache._key === key) return _ratingsCache;
    const map = { _key: key };
    const ORG = global.ORG;
    if (!ORG) { _ratingsCache = map; return map; }
    let rows = [];
    if (lobbyId && typeof ORG.employeesForLobby === 'function') {
      rows = ORG.employeesForLobby(lobbyId);
    } else if (cycleId && typeof ORG.employeesForCycle === 'function') {
      rows = ORG.employeesForCycle(cycleId);
      // Same employee may appear once per lobby — keep the enrollment with the
      // strongest signal (highest sum of ratings) so multi-enrolled folks don't
      // get clobbered by a 3-3-3-3 placeholder row.
      const best = {};
      rows.forEach(r => {
        const score = (r.competency||0)+(r.skill||0)+(r.potential||0)+(r.promotion||0);
        if (!(r.id in best) || best[r.id]._score < score) best[r.id] = Object.assign({}, r, { _score: score });
      });
      rows = Object.values(best);
    }
    rows.forEach(r => {
      map[r.id] = { competency:r.competency, skill:r.skill, potential:r.potential, promotion:r.promotion };
    });
    _ratingsCache = map;
    return map;
  }
  function _resolveEmp(empId, cycleId, lobbyId) {
    const ORG_DATA = global.ORG_DATA || {};
    const rec = (ORG_DATA.employees && ORG_DATA.employees[empId]) || null;
    if (!rec) return { id: empId, name: empId, role: '—', img: '' };

    // Try page-level `employees` (script-scoped on landing pages — may not be on window)
    let ratings = null;
    if (Array.isArray(global.employees)) {
      const e = global.employees.find(x => x.id === empId);
      if (e) ratings = { competency:e.competency, skill:e.skill, potential:e.potential, promotion:e.promotion };
    }
    // Fall back to ORG (always reachable as window.ORG)
    if (!ratings && (cycleId || lobbyId)) {
      const cache = _ratingsForScope(cycleId, lobbyId);
      if (cache[empId]) ratings = cache[empId];
    }
    return Object.assign({}, rec, ratings || {});
  }

  /* ─── Synthesise talent-profile fields (deterministic per empId) ─── */
  function _profile(empId, cycleId, lobbyId) {
    const e = _resolveEmp(empId, cycleId, lobbyId);
    const overall = ((e.competency || 3) + (e.skill || 3) + (e.potential || 3) + (e.promotion || 3)) / 4;
    const roleMatch = Math.round(55 + ((e.competency || 3) + (e.skill || 3)) * 5);  // 65–105 clamped
    const nextRoleMatch = Math.round(40 + (e.potential || 3) * 10);                 // 50–90
    const boxYi = Math.min(2, Math.max(0, Math.round((e.potential || 3) - 2)));     // 0,1,2 = Low/Med/High
    const boxXi = Math.min(2, Math.max(0, Math.round(((e.competency || 3) + (e.skill || 3)) / 2 - 2)));
    const BOX_LABEL = [
      ['Under Performing','Solid Performer','Outstanding Performer'],
      ['New to Role','Core Talent','Emerging Talent'],
      ['Unassigned Talent','Ready for Opportunity','Top Talent']
    ];
    return {
      e, overall, roleMatch: Math.min(100, roleMatch), nextRoleMatch: Math.min(100, nextRoleMatch),
      boxYi, boxXi, boxLabel: BOX_LABEL[boxYi][boxXi],
      lastPromotion : _pick(empId, 'lp', ['Mar 2024', 'Sep 2023', 'Jun 2024', 'Jan 2024', 'Nov 2023', 'Dec 2024']),
      tenureMonths  : _range(empId, 'tm', 14, 76),
      engagement    : ['Low','Medium','High'][_seed(empId,'eng') % 3],
      risk          : ['Low','Medium','High'][_seed(empId,'risk') % 3],
      mobility      : ['Low','Medium','High'][_seed(empId,'mob') % 3],
      promoReadiness: ['Low','Medium','High'][Math.min(2, Math.max(0, (e.promotion || 3) - 2))],
      reportees     : _range(empId, 'rep', 0, 7),
      historyAvg    : (function () {
        // Per-employee history that lands on the current rating, with natural
        // deterministic variation so the trend reads genuinely (up / down / flat)
        // rather than everyone appearing to decline off a fixed 3.8.
        const cl = v => Math.max(1.8, Math.min(5, v));
        const d  = k => ((_seed(empId, k) % 9) - 4) / 10; // -0.4 … +0.4
        return [cl(overall + d('h1')), cl(overall + d('h2')), cl(overall + d('h3')), overall].map(v => v.toFixed(1));
      })(),
      historyCycles : ['FY24 Q4','FY25 Q2','FY25 Q4','FY26 Q4'],
      skills        : [
        { name: 'System Design',     level: 60 + _seed(empId,'s1') % 40 },
        { name: 'Communication',     level: 50 + _seed(empId,'s2') % 45 },
        { name: 'Leadership',        level: 40 + _seed(empId,'s3') % 50 },
        { name: 'Problem Solving',   level: 55 + _seed(empId,'s4') % 40 }
      ],
      goalTotal     : _range(empId, 'gt', 4, 8),
      goalOnTrack   : _range(empId, 'got', 50, 90),
      compCTC       : 'INR ' + (_range(empId, 'ctc', 26, 64)) + ' LPA',
      lastRaisePct  : _range(empId, 'raise', 6, 18) + '%',
      msfPeer       : (3.2 + (_seed(empId,'mp') % 18) / 10).toFixed(1),
      msfManager    : (3.0 + (_seed(empId,'mm') % 22) / 10).toFixed(1),
      msfReportee   : (3.4 + (_seed(empId,'mr') % 14) / 10).toFixed(1),
      msfSelf       : (3.6 + (_seed(empId,'ms') % 12) / 10).toFixed(1),
      devActive     : _range(empId, 'dev', 2, 6),
      devCompleted  : _range(empId, 'devc', 3, 12),
      awardsCount   : _range(empId, 'aw', 0, 5),
      appreciations : _range(empId, 'app', 4, 20),
      aiInsight     : _pick(empId, 'ai', [
        'Consistent high performer with strong technical depth. Trending up across recent cycles; ready for stretch assignments.',
        'Steady contributor at expected band. Engagement signals are positive; consider growth into a coaching role.',
        'Outstanding cross-functional impact this cycle. Watch for capacity stretch — high goal count + sustained pace.',
        'Strong communicator and culture-add. Performance is on band; ensure promotion criteria are clear within 6 months.',
        'Rising talent — second consecutive cycle above peer median. Suggest opportunity scoping for L+1.'
      ]),
      reflection    : _pick(empId, 'ref', [
        '"Focused on system reliability this year — proud of the migration outcome and team alignment."',
        '"I want to expand my product instincts and partner more closely with PM and design counterparts."',
        '"Took on more mentorship in H2; learned that scaling impact through others is energising."',
        '"Built confidence in steady-state ops. Next: drive a 0→1 initiative end-to-end."'
      ]),
      feedback      : _pick(empId, 'fb', [
        '"Reliable, calm under pressure, and brings cross-team clarity in design reviews." — Sarah Chen',
        '"Strong sense of ownership and consistent follow-through on commitments." — Priya Sharma',
        '"Energetic mentor for junior engineers and a thoughtful technical reviewer." — Rajesh Kumar',
        '"Drives clarity in ambiguous problems and writes excellent specs." — Aisha Iyer'
      ])
    };
  }

  /* ─── Smart AI synthesis — turn the raw profile into a decision-useful read ───
     Pulls performance, trend, MSF/peer alignment and skills into one crisp
     narrative, then derives a rating recommendation + rationale. All deterministic
     off the same profile, so it's stable per employee. */
  function _num(v) { return parseFloat(v) || 0; }

  function _aiSynth(p) {
    const e = p.e;
    // Round once so the tier label and every displayed figure agree (a raw 3.75
    // must not read as "solid contributor" while the line shows rating 3.8).
    const overall = Math.round(p.overall * 10) / 10;
    const h = p.historyAvg.map(_num);
    const self = _num(p.msfSelf), mgr = _num(p.msfManager), peer = _num(p.msfPeer);
    const first = _esc((e.name || 'This employee').split(' ')[0]);

    // Performance tier
    let tier;
    if (overall >= 4.3)      tier = 'an exceptional performer';
    else if (overall >= 3.8) tier = 'a strong performer';
    else if (overall >= 3.2) tier = 'a solid, on-band contributor';
    else if (overall >= 2.6) tier = 'tracking just below band';
    else                     tier = 'underperforming this cycle';

    // Trend across cycles
    const up = h[3] > h[2] + 0.05, down = h[3] < h[2] - 0.05;
    const rising3 = h[3] >= h[2] && h[2] >= h[1] && h[3] > h[1] + 0.05;
    let trend, trendShort;
    if (rising3)   { trend = 'on a sustained upward trajectory across three cycles'; trendShort = 'momentum building'; }
    else if (up)   { trend = 'trending up versus last cycle';                        trendShort = 'momentum building'; }
    else if (down) { trend = 'down versus last cycle';                               trendShort = 'recent dip to watch'; }
    else           { trend = 'holding steady';                                       trendShort = 'consistent placement'; }

    const headline = `${first} reads as ${tier}, ${trend}.`;
    const perf = `Talent rating <em>${overall.toFixed(1)}</em> · ${_esc(p.boxLabel)} on the 9-box · ${trendShort}.`;

    // MSF / peer alignment vs the rating on record
    const peerGap = peer - overall;
    let peerBit;
    if (peerGap >= 0.4)       peerBit = `peers rate <em>${peer.toFixed(1)}</em>, above the ${overall.toFixed(1)} on record`;
    else if (peerGap <= -0.4) peerBit = `peers rate <em>${peer.toFixed(1)}</em>, below the current rating`;
    else                      peerBit = `peers (<em>${peer.toFixed(1)}</em>) echo the current rating`;
    const selfGap = self - mgr;
    let selfBit;
    if (selfGap >= 0.5)       selfBit = `self-view ${self.toFixed(1)} runs ahead of manager ${mgr.toFixed(1)}`;
    else if (selfGap <= -0.5) selfBit = `modest self-view ${self.toFixed(1)} vs manager ${mgr.toFixed(1)}`;
    else                      selfBit = `self &amp; manager aligned near ${mgr.toFixed(1)}`;
    const feedback = `${peerBit}; ${selfBit}.`;

    // Skills strength + development area
    const sorted = [...p.skills].sort((a, b) => b.level - a.level);
    const top = sorted[0], low = sorted[sorted.length - 1];
    const skills = `Strongest in <em>${_esc(top.name)}</em> (${top.level}%); develop <em>${_esc(low.name)}</em> (${low.level}%).`;

    // Recommendation engine — first matching rule wins
    const liftCand = [{ label: 'Competency', v: e.competency || 3 }, { label: 'Skill', v: e.skill || 3 }]
      .sort((a, b) => a.v - b.v)[0];
    const liftTo = Math.min(5, liftCand.v + 1);
    const highRisk = p.risk === 'High';
    const peerAbove = peerGap >= 0.4, peerBelow = peerGap <= -0.4;
    const selfInflated = selfGap >= 0.5;
    const topTalent = overall >= 4.0;
    const lowPerf = overall < 3.0;

    let rec;
    if (down && highRisk)
      rec = { tone: 'caution', action: 'Hold & retain',
              why: 'Rating slipped and flight-risk is high — keep it steady, act on engagement, and revisit next cycle.' };
    else if (peerAbove && (up || rising3) && liftCand.v < 5)
      rec = { tone: 'positive', action: `Consider raising ${liftCand.label} ${liftCand.v}→${liftTo}`,
              why: `Peer feedback (${peer.toFixed(1)}) and an upward trend both sit above the current calibration — an uplift is well-supported.` };
    else if (selfInflated && !peerAbove)
      rec = { tone: 'caution', action: 'Validate before any uplift',
              why: `Self-rating ${self.toFixed(1)} outpaces manager ${mgr.toFixed(1)} and peers ${peer.toFixed(1)} — confirm evidence before increasing.` };
    else if (peerBelow && overall >= 3.8)
      rec = { tone: 'caution', action: 'Pressure-test the rating',
              why: `Current ${overall.toFixed(1)} sits above the peer signal ${peer.toFixed(1)} — sanity-check against the cohort before locking.` };
    else if (lowPerf && down)
      rec = { tone: 'warn', action: 'Performance watch',
              why: 'Below band and declining — agree a clear improvement plan and ensure the rating reflects the gap.' };
    else if (topTalent && p.promoReadiness === 'High')
      rec = { tone: 'positive', action: 'Hold & fast-track',
              why: 'Broad-based strength with high promotion-readiness — hold the rating and scope an L+1 conversation.' };
    else
      rec = { tone: 'neutral', action: 'Hold — well-supported',
              why: 'Ratings, MSF and peer feedback are mutually consistent; no change indicated this cycle.' };

    return { headline, perf, feedback, skills, rec };
  }

  /* Purple gradient sparkle — unique gradient id per employee to avoid collisions */
  function _sparkle(uid) {
    const gid = 'cmpSpark_' + String(uid || '').replace(/[^a-zA-Z0-9_]/g, '');
    return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#6a4bff"/>
      </linearGradient></defs>
      <path d="M12 2.5l1.9 5.2 5.2 1.9-5.2 1.9L12 16.7l-1.9-5.2L4.9 9.6l5.2-1.9L12 2.5z" fill="url(#${gid})"/>
      <path d="M19 14.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" fill="url(#${gid})" opacity="0.7"/>
    </svg>`;
  }

  const REC_IC = {
    positive: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`,
    caution:  `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    warn:     `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    neutral:  `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
  };

  function _renderAiBlock(p) {
    const s = _aiSynth(p);
    return `<div class="cmp-ai">
      <div class="cmp-ai-head">${_sparkle(p.e.id)}<span class="cmp-ai-headline">${s.headline}</span></div>
      <div class="cmp-ai-lines">
        <div class="cmp-ai-line"><span class="cmp-ai-tag">Performance</span><span>${s.perf}</span></div>
        <div class="cmp-ai-line"><span class="cmp-ai-tag">Peer &amp; MSF</span><span>${s.feedback}</span></div>
        <div class="cmp-ai-line"><span class="cmp-ai-tag">Skills</span><span>${s.skills}</span></div>
      </div>
    </div>`;
  }

  function _renderRecBlock(p) {
    const s = _aiSynth(p);
    const ic = REC_IC[s.rec.tone] || REC_IC.neutral;
    return `<div class="cmp-rec cmp-rec--${s.rec.tone}">
      <div class="cmp-rec-action">${ic}<span>${_esc(s.rec.action)}</span></div>
      <div class="cmp-rec-why">${_esc(s.rec.why)}</div>
    </div>`;
  }

  /* ─── State ─── */
  let _opts = null;
  /* Comparison slots. Length is fixed at open time (= number of employees the
   * user selected). Each entry is an employeeId or null (a removed → "add"
   * slot). Slots keep their position so a removed column doesn't shuffle. */
  let _slots = [];
  let _slotCount = 0;
  /* Slot indices whose employee data is "loading" — those columns render a
   * skeleton until the simulated fetch resolves (~1s). Populated on open (all
   * columns) and when a picked employee is added to a slot (that one column). */
  let _loading = new Set();
  /* Slot indices whose empty "add" column is expanded into the search picker.
   * A null slot NOT in this set renders as a narrow avatar-add affordance; once
   * its picker is opened (click, or auto on reaching the 2-employee minimum) the
   * column widens and shows the "Select Employee to Compare" search + list. */
  let _openPickers = new Set();
  let _loadTimer = null;
  const _LOAD_MS = 1000;
  /* Section ids → collapsed flag (defaults to expanded except some long ones) */
  const _collapsed = {};
  /* Section ids that the user has hidden via the Filter dropdown */
  const _hidden = new Set();
  let _filterOpen = false;

  /* ─── Section registry: each returns the HTML for one row's value cells ───
     Each entry is { id, title, rows: [ { label, render(profile) } ] }
     `render` returns the HTML content for ONE employee cell. */
  const SECTIONS = [
    { id: 'ai-insights', title: 'AI Insights', rows: [
      { label: 'Summary',        render: p => _renderAiBlock(p) },
      { label: 'Recommendation', render: p => _renderRecBlock(p) }
    ]},

    { id: 'snapshot', title: 'Employee Snapshot', rows: [
      { label: 'Current Role Match',
        render: p => {
          const pct = p.roleMatch;
          const color = pct >= 75 ? 'var(--sds-bg-feedback-successHigh,#16a34a)' : pct >= 55 ? 'var(--sds-bg-feedback-warningHigh,#e08600)' : 'var(--sds-bg-feedback-errorHigh,#dc2626)';
          return `<div class="cmp-score"><div class="cmp-score-dial" style="--p:${pct};--c:${color}"></div><span class="cmp-score-val">${pct}%</span></div>`;
        }
      },
      { label: 'Latest Talent Rating',
        render: p => `<span class="cmp-val-strong">${_fmtR(p.overall, 2)}</span>`
      },
      { label: 'N-Grid Box',
        render: p => {
          let grid = '';
          for (let yi = 2; yi >= 0; yi--) {
            for (let xi = 0; xi < 3; xi++) {
              grid += `<div class="${yi === p.boxYi && xi === p.boxXi ? 'is-active' : ''}"></div>`;
            }
          }
          return `<div class="cmp-ngrid-wrap"><div class="cmp-ngrid">${grid}</div><span class="cmp-ngrid-label">${_esc(p.boxLabel)}</span></div>`;
        }
      },
      { label: 'Last Promotion',          render: p => `<span class="cmp-val">${_esc(p.lastPromotion)}</span>` },
      { label: 'Next Role Match',
        render: p => {
          const pct = p.nextRoleMatch;
          const color = pct >= 70 ? 'var(--sds-bg-feedback-successHigh,#16a34a)' : pct >= 50 ? 'var(--sds-bg-feedback-warningHigh,#e08600)' : 'var(--sds-bg-feedback-errorHigh,#dc2626)';
          return `<div class="cmp-score"><div class="cmp-score-dial" style="--p:${pct};--c:${color}"></div><span class="cmp-score-val">${pct}%</span></div>`;
        }
      },
      { label: 'Engagement',               render: p => `<span class="cmp-pill cmp-pill--${p.engagement.toLowerCase()}">${p.engagement}</span>` },
      { label: 'Reporting Manager',
        render: p => `<div class="cmp-mini-av-row"><div class="cmp-mini-av" style="background-image:url('https://i.pravatar.cc/64?img=44');"></div><span class="cmp-val">${_esc(p.e.manager || 'Priya Sharma')}</span></div>`
      },
      { label: 'Direct Reportees',
        render: p => {
          if (!p.reportees) return `<span class="cmp-val-muted">None</span>`;
          const avs = Array.from({ length: Math.min(p.reportees, 4) }, (_, i) =>
            `<div class="cmp-mini-av" style="background-image:url('https://i.pravatar.cc/64?img=${(i+12) % 70 + 1}');"></div>`).join('');
          const more = p.reportees > 4 ? `<span class="cmp-av-more">+${p.reportees - 4}</span>` : '';
          return `<div class="cmp-av-stack">${avs}${more}</div>`;
        }
      },
      { label: 'Location',                 render: p => `<span class="cmp-val">${_esc(p.e.location || '—')}</span>` },
      { label: 'Department',               render: p => `<span class="cmp-val">${_esc(p.e.function || '—')}</span>` }
    ]},

    { id: 'talent-indicators', title: 'Talent Indicators', rows: [
      { label: 'Risk of Leaving',          render: p => `<span class="cmp-pill cmp-pill--${p.risk.toLowerCase()}">${p.risk}</span>` },
      { label: 'Mobility',                 render: p => `<span class="cmp-pill cmp-pill--${p.mobility.toLowerCase()}">${p.mobility}</span>` },
      { label: 'Promotion Readiness',      render: p => `<span class="cmp-pill cmp-pill--${p.promoReadiness.toLowerCase()}">${p.promoReadiness}</span>` },
      { label: 'Engagement Score',         render: p => `<span class="cmp-pill cmp-pill--${p.engagement.toLowerCase()}">${p.engagement}</span>` },
      { label: 'Performance Trend',
        render: p => {
          const last = parseFloat(p.historyAvg[3]), prev = parseFloat(p.historyAvg[2]);
          const cls = last > prev ? 'up' : (last < prev ? 'down' : 'flat');
          const ic  = cls === 'up' ? IC.up : (cls === 'down' ? IC.down : IC.flat);
          const lbl = cls === 'up' ? 'Trending Up' : (cls === 'down' ? 'Trending Down' : 'Stable');
          return `<span class="cmp-trend cmp-trend--${cls}">${ic}${lbl}</span>`;
        }
      }
    ]},

    { id: 'performance-history', title: 'Performance History', rows: [
      { label: 'FY24 Q4',                  render: p => `<span class="cmp-val-strong">${p.historyAvg[0]}</span>` },
      { label: 'FY25 Q2',                  render: p => `<span class="cmp-val-strong">${p.historyAvg[1]}</span>` },
      { label: 'FY25 Q4',                  render: p => `<span class="cmp-val-strong">${p.historyAvg[2]}</span>` },
      { label: 'FY26 Q4 (current)',        render: p => `<span class="cmp-val-strong">${p.historyAvg[3]}</span>` }
    ]},

    { id: 'ratings', title: 'Latest Cycle Ratings', rows: [
      { label: 'Competency Overall',       render: p => `<span class="cmp-val-strong">${_fmtR(p.e.competency)}</span>` },
      { label: 'Skill Overall',            render: p => `<span class="cmp-val-strong">${_fmtR(p.e.skill)}</span>` },
      { label: 'Potential',                render: p => `<span class="cmp-val-strong">${_fmtR(p.e.potential)}</span>` },
      { label: 'Promotion Readiness',      render: p => `<span class="cmp-val-strong">${_fmtR(p.e.promotion)}</span>` }
    ]},

    { id: 'skills', title: 'Skills & Competencies', rows: [
      { label: 'Top Skills',
        render: p => {
          const html = p.skills.map(s =>
            `<div class="cmp-bar-item"><div class="cmp-bar-row"><span class="cmp-bar-name">${_esc(s.name)}</span><span class="cmp-bar-val">${s.level}%</span></div><div class="cmp-bar"><span style="width:${s.level}%"></span></div></div>`
          ).join('');
          return `<div class="cmp-bar-list">${html}</div>`;
        }
      }
    ]},

    { id: 'goal-plan', title: 'Goal Plan', rows: [
      { label: 'Total Goals',              render: p => `<span class="cmp-val-strong">${p.goalTotal}</span>` },
      { label: 'On Track',                 render: p => `<span class="cmp-pill cmp-pill--good">${p.goalOnTrack}% on track</span>` },
      { label: 'At Risk',                  render: p => `<span class="cmp-pill cmp-pill--medium">${Math.max(0, 100 - p.goalOnTrack - 10)}%</span>` },
      { label: 'Achieved',                 render: p => `<span class="cmp-val-strong">${100 - p.goalOnTrack - Math.max(0, 100 - p.goalOnTrack - 10)}%</span>` }
    ]},

    { id: 'compensation', title: 'Compensation', rows: [
      { label: 'Current CTC',              render: p => `<span class="cmp-val-strong">${_esc(p.compCTC)}</span>` },
      { label: 'Last Raise',               render: p => `<span class="cmp-pill cmp-pill--good">+${p.lastRaisePct}</span>` },
      { label: 'Last Raise Date',          render: p => `<span class="cmp-val">${_esc(p.lastPromotion)}</span>` },
      { label: 'Band',                     render: p => `<span class="cmp-val-strong">${_esc(p.e.band || '—')}</span>` }
    ]},

    { id: 'experience', title: 'Experience', rows: [
      { label: 'Tenure at Company',
        render: p => {
          const m = p.tenureMonths;
          const yrs = Math.floor(m/12), mos = m % 12;
          return `<span class="cmp-val">${yrs}y ${mos}m</span>`;
        }
      },
      { label: 'Years in Current Role',
        render: p => `<span class="cmp-val">${(p.tenureMonths / 18).toFixed(1)}y</span>`
      },
      { label: 'Total Experience',
        render: p => `<span class="cmp-val">${(p.e.tenure || 5).toFixed(1)}y</span>`
      }
    ]},

    { id: 'msf', title: 'MSF Summary', rows: [
      { label: 'Self',                     render: p => `<span class="cmp-val-strong">${_fmtR(p.msfSelf)}</span>` },
      { label: 'Manager',                  render: p => `<span class="cmp-val-strong">${_fmtR(p.msfManager)}</span>` },
      { label: 'Peers',                    render: p => `<span class="cmp-val-strong">${_fmtR(p.msfPeer)}</span>` },
      { label: 'Reportees',                render: p => `<span class="cmp-val-strong">${_fmtR(p.msfReportee)}</span>` }
    ]},

    { id: 'reflection', title: 'Self Reflection', rows: [
      { label: 'Year Summary', render: p => `<div class="cmp-ai-text">${_esc(p.reflection)}</div>` }
    ]},

    { id: 'feedback', title: 'Latest Feedback', rows: [
      { label: 'Recent Comment', render: p => `<div class="cmp-ai-text">${_esc(p.feedback)}</div>` }
    ]},

    { id: 'dev-plan', title: 'Development Plan', rows: [
      { label: 'Active Items',             render: p => `<span class="cmp-val-strong">${p.devActive}</span>` },
      { label: 'Completed (this year)',    render: p => `<span class="cmp-val-strong">${p.devCompleted}</span>` }
    ]},

    { id: 'awards', title: 'Awards & Appreciations', rows: [
      { label: 'Awards Earned',            render: p => `<span class="cmp-val-strong">${p.awardsCount}</span>` },
      { label: 'Appreciations Received',   render: p => `<span class="cmp-val-strong">${p.appreciations}</span>` }
    ]},

    { id: 'personal', title: 'Personal Details', rows: [
      { label: 'Gender',                   render: p => `<span class="cmp-val">${p.e.gender === 'M' ? 'Male' : (p.e.gender === 'F' ? 'Female' : '—')}</span>` },
      { label: 'Function',                 render: p => `<span class="cmp-val">${_esc(p.e.function || '—')}</span>` },
      { label: 'Job Code',                 render: p => `<span class="cmp-val">${_esc(p.e.jobCode || '—')}</span>` },
      { label: 'Employee ID',              render: p => `<span class="cmp-val-muted">${_esc(p.e.id || '—')}</span>` }
    ]}
  ];

  /* Sections collapsed by default (long ones) */
  const _COLLAPSED_DEFAULT = new Set(['compensation','dev-plan','awards','personal']);

  /* ─── DOM bootstrap ─── */
  function _boot() {
    if (document.getElementById('cmp-root')) return;
    const style = document.createElement('style');
    style.id = 'cmp-styles';
    style.textContent = _CSS;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'cmp-root';
    root.innerHTML = `
      <div id="cmp-backdrop"></div>
      <aside id="cmp-panel" role="dialog" aria-label="Compare employees"></aside>`;
    document.body.appendChild(root);
    document.getElementById('cmp-backdrop').addEventListener('click', () => CMP.close());
    document.addEventListener('keydown', e => { if (e.key === 'Escape') CMP.close(); });
    // Outside-click closes the Filter dropdown
    document.addEventListener('click', e => {
      if (!_filterOpen) return;
      const menu = document.getElementById('cmp-filter-menu');
      const wrap = menu ? menu.parentElement : null;
      if (wrap && !wrap.contains(e.target)) {
        _filterOpen = false;
        menu.classList.remove('is-open');
      }
    });
  }

  /* ─── Candidate pool for an empty "add" slot ───
     Employees in the current scope (lobby if given, else cycle) that are not
     already placed in a slot. Deduped by id; resolved to display fields. */
  function _candidates(query) {
    const ORG = global.ORG, ORG_DATA = global.ORG_DATA || {};
    const placed = new Set(_slots.filter(Boolean));
    let rows = [];
    if (_opts && _opts.lobbyId && ORG && typeof ORG.employeesForLobby === 'function') {
      rows = ORG.employeesForLobby(_opts.lobbyId);
    } else if (_opts && _opts.cycleId && ORG && typeof ORG.employeesForCycle === 'function') {
      rows = ORG.employeesForCycle(_opts.cycleId);
    }
    const seen = new Set(); const out = [];
    rows.forEach(r => {
      if (!r || !r.id || seen.has(r.id) || placed.has(r.id)) return;
      seen.add(r.id);
      const rec = (ORG_DATA.employees && ORG_DATA.employees[r.id]) || {};
      out.push({ id: r.id, name: rec.name || r.name || r.id, role: rec.role || r.role || '', img: rec.img || r.img || '' });
    });
    const q = (query || '').toLowerCase();
    const list = q
      ? out.filter(c => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
      : out;
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  /* Candidate rows for one empty slot's picker card: avatar + name + id + Add. */
  function _pickerItemsHTML(slotIdx, query) {
    const list = _candidates(query).slice(0, 100);
    if (!list.length) return `<div class="cmp-pick-empty">No employees found</div>`;
    return list.map(c => `
      <div class="cmp-pick-item">
        <div class="cmp-pick-av" style="background-image:url('${_esc(c.img)}');"></div>
        <div class="cmp-pick-info">
          <div class="cmp-pick-name">${_esc(c.name)}</div>
          <div class="cmp-pick-id">${_esc(c.id)}</div>
        </div>
        <button type="button" class="cmp-pick-add" onclick="ComparePanel._addEmp(${slotIdx},'${_esc(c.id)}')">Add</button>
      </div>`).join('');
  }

  /* Skeleton for a loading column's header cell (avatar + name/role lines). */
  function _skelHeaderHTML() {
    return `
      <div class="cmp-cell cmp-emp-card">
        <div class="cmp-skel cmp-skel-av"></div>
        <div class="cmp-emp-info">
          <div class="cmp-skel cmp-skel-line" style="width:72%"></div>
          <div class="cmp-skel cmp-skel-line" style="width:48%;height:10px;margin-top:8px"></div>
          <div class="cmp-skel cmp-skel-line" style="width:58%;height:10px;margin-top:6px"></div>
        </div>
      </div>`;
  }
  /* Skeleton for a loading column's value cell — width cycles for a natural feel. */
  const _SKEL_W = ['64%', '52%', '70%', '46%', '58%'];
  function _skelCellHTML(rowIdx) {
    return `<div class="cmp-cell"><div class="cmp-skel cmp-skel-line" style="width:${_SKEL_W[rowIdx % _SKEL_W.length]}"></div></div>`;
  }

  /* ─── Render ─── */
  function _render() {
    // Slots are fixed-length; a null entry is a removed → "add employee" column.
    const slotProfiles = _slots.map(id => id ? _profile(id, _opts.cycleId, _opts.lobbyId) : null);
    const filledCount = _slots.filter(Boolean).length;
    // A collapsed empty (add) slot — no employee, not loading, picker closed — is a
    // NARROW column holding just the avatar-add button. Filled columns, loading
    // columns and open pickers get the full flexible track.
    const _isCollapsedAdd = (id, i) => !id && !_loading.has(i) && !_openPickers.has(i);
    const colTracks = _slots.map((id, i) => _isCollapsedAdd(id, i) ? '96px' : 'minmax(280px, 1fr)');
    const colsCss = `220px ${colTracks.join(' ')}`;

    // Scope context next to the title (Lobby / Calibration) — same UI as the
    // Activity Log panel header. Empty span still acts as the flex spacer.
    const ORG_DATA = global.ORG_DATA || {};
    let scopeHTML = '';
    if (_opts.lobbyName) {
      scopeHTML = `<span class="cmp-head-emp-text"><span class="cmp-head-scope-label">Lobby:</span><strong>${_esc(_opts.lobbyName)}</strong></span>`;
    } else {
      const cyc = (ORG_DATA.cycles && _opts.cycleId) ? ORG_DATA.cycles[_opts.cycleId] : null;
      const cycleName = _opts.cycleName || (cyc && cyc.name) || '';
      if (cycleName) scopeHTML = `<span class="cmp-head-emp-text"><span class="cmp-head-scope-label">Calibration:</span><strong>${_esc(cycleName)}</strong></span>`;
    }

    // Top employee header row. Filled slot → employee card; empty slot → picker.
    // The remove (X) is withheld on the last remaining employee so the comparison
    // never empties out (with 3 selected you can therefore swap up to 2).
    const empHeaders = _slots.map((id, i) => {
      if (_loading.has(i)) return _skelHeaderHTML();
      const p = slotProfiles[i];
      if (!p) {
        // Collapsed add slot — narrow column, a single avatar-add button. Clicking
        // it expands this column into the search picker (below).
        if (!_openPickers.has(i)) {
          return `
      <div class="cmp-cell cmp-emp-card cmp-emp-add">
        <button type="button" class="cmp-add-av" title="Add employee to compare" aria-label="Add employee to compare" onclick="ComparePanel._openPicker(${i})">${IC.plus}</button>
      </div>`;
        }
        // Expanded add slot — full-width column with the search + candidate list
        // dropped in upfront. The X collapses it back to the avatar-add affordance.
        return `
      <div class="cmp-cell cmp-emp-card cmp-emp-empty">
        <div class="cmp-emp-av cmp-emp-av--ghost"></div>
        <div class="cmp-emp-info">
          <div class="cmp-emp-name cmp-emp-name--ghost">No Employee selected</div>
        </div>
        <button class="cmp-emp-x" title="Cancel" aria-label="Cancel adding employee" onclick="ComparePanel._closePicker(${i})">${IC.close}</button>
        <div class="cmp-picker">
          <div class="cmp-picker-title">Select Employee to Compare</div>
          <div class="cmp-picker-search">
            ${IC.search}
            <input class="cmp-picker-input" id="cmp-picker-input-${i}" type="text" placeholder="Search by employee name or ID" autocomplete="off"
                   oninput="ComparePanel._pickerFilter(${i}, this)">
          </div>
          <div class="cmp-picker-list" id="cmp-picker-list-${i}">${_pickerItemsHTML(i, '')}</div>
        </div>
      </div>`;
      }
      const xBtn = filledCount > 1
        ? `<button class="cmp-emp-x" title="Remove from comparison" onclick="ComparePanel._removeEmp('${_esc(p.e.id)}')">${IC.close}</button>`
        : '';
      return `
      <div class="cmp-cell cmp-emp-card">
        <div class="cmp-emp-av" style="background-image:url('${_esc(p.e.img || '')}');"></div>
        <div class="cmp-emp-info">
          <div class="cmp-emp-name">${_esc(p.e.name)}</div>
          <div class="cmp-emp-role">${_esc(p.e.role || '')}</div>
          <div class="cmp-emp-meta">${_esc(p.e.location || '')}${p.e.band ? ' · ' + _esc(p.e.band) : ''}</div>
        </div>
        ${xBtn}
      </div>`;
    }).join('');

    // Sections — skip ones hidden via Filter
    const visibleSecs = SECTIONS.filter(s => !_hidden.has(s.id));
    const sectionsHTML = visibleSecs.map(sec => {
      const isCollapsed = sec.id in _collapsed ? _collapsed[sec.id] : _COLLAPSED_DEFAULT.has(sec.id);
      const rowsHTML = sec.rows.map((row, ri) => {
        const cells = _slots.map((id, i) => {
          if (_loading.has(i)) return _skelCellHTML(ri);
          const p = slotProfiles[i];
          return p ? `<div class="cmp-cell">${row.render(p)}</div>`
                   : `<div class="cmp-cell cmp-cell-empty"></div>`;
        }).join('');
        return `<div class="cmp-row"><div class="cmp-cell cmp-row-label">${_esc(row.label)}</div>${cells}</div>`;
      }).join('');
      return `
        <div class="cmp-section ${isCollapsed ? 'is-collapsed' : ''}" data-sec="${sec.id}">
          <div class="cmp-section-head" onclick="ComparePanel._toggleSection('${sec.id}')">
            <span class="cmp-section-chev">${IC.chev}</span>
            <span class="cmp-section-title">${_esc(sec.title)}</span>
          </div>
          ${rowsHTML}
        </div>`;
    }).join('');

    // Are all sections currently collapsed? toggles button label icon between
    // "Collapse all" and "Expand all".
    const allCollapsed = visibleSecs.every(s => s.id in _collapsed ? _collapsed[s.id] : _COLLAPSED_DEFAULT.has(s.id));

    // Filter menu (one row per section, with checkbox)
    const filterMenu = `
      <div class="cmp-filter-menu ${_filterOpen ? 'is-open' : ''}" id="cmp-filter-menu" onclick="event.stopPropagation()">
        <div class="cmp-filter-head">Show Sections</div>
        ${SECTIONS.map(s => `
          <label class="cmp-filter-item">
            <input type="checkbox" ${_hidden.has(s.id) ? '' : 'checked'} onchange="ComparePanel._toggleSecVisibility('${s.id}')">
            <span>${_esc(s.title)}</span>
          </label>`).join('')}
      </div>`;

    const panel = document.getElementById('cmp-panel');
    panel.innerHTML = `
      <div class="cmp-head">
        <button class="cmp-back" aria-label="Close compare" onclick="ComparePanel.close()">${IC.back}</button>
        <div class="cmp-title"><span>Compare</span><span class="cmp-title-count">${filledCount}</span></div>
        <div class="cmp-head-context">${scopeHTML}</div>
        <div class="cmp-head-actions">
          <button class="cmp-head-btn" onclick="ComparePanel._toggleAll()" title="${allCollapsed ? 'Expand all' : 'Collapse all'}">
            ${allCollapsed ? IC.expandAll : IC.collapseAll}
            <span>${allCollapsed ? 'Expand all' : 'Collapse all'}</span>
          </button>
          <div class="cmp-filter-wrap">
            <button class="cmp-head-btn" onclick="event.stopPropagation();ComparePanel._toggleFilter()" title="Filter sections">
              ${IC.filter}
              <span>Filter</span>
              ${_hidden.size ? `<span class="cmp-title-count">${SECTIONS.length - _hidden.size}/${SECTIONS.length}</span>` : ''}
            </button>
            ${filterMenu}
          </div>
        </div>
      </div>
      <div class="cmp-scroll">
        <div class="cmp-grid" style="--cmp-cols:${colsCss};">
          <div class="cmp-emp-row">
            <div class="cmp-cell cmp-emp-label">Employees</div>
            ${empHeaders}
          </div>
          ${sectionsHTML}
        </div>
      </div>`;
  }

  /* ─── Public + internal API ─── */
  const CMP = {
    _debug(empId, cycleId) {
      return { resolved: _resolveEmp(empId, cycleId), cache: _ratingsCache };
    },
    // Inject the compare-panel stylesheet without opening the overlay, so the
    // AI/recommendation blocks (.cmp-ai / .cmp-rec — global rules) can be
    // reused inline by other surfaces (e.g. the side-panel Employee → Rating tab).
    ensureStyles() {
      if (document.getElementById('cmp-styles')) return;
      const style = document.createElement('style');
      style.id = 'cmp-styles';
      style.textContent = _CSS;
      document.head.appendChild(style);
    },
    // Deterministic AI summary + recommendation HTML for one employee, decoupled
    // from the compare overlay. Returns { ai, rec } strings ready to inject.
    insightBlocksFor(empId, cycleId, lobbyId) {
      const p = _profile(empId, cycleId, lobbyId);
      return { ai: _renderAiBlock(p), rec: _renderRecBlock(p) };
    },
    open(opts) {
      _boot();
      _opts = Object.assign({}, opts);
      if (!_opts.employeeIds || !_opts.employeeIds.length) return;
      // Always present exactly THREE comparison columns. Take up to three from the
      // initial selection and pad the remainder with null "add employee" slots.
      // Slots keep their position; a removed one becomes an add slot in place.
      _slots = _opts.employeeIds.slice(0, 3);
      while (_slots.length < 3) _slots.push(null);
      _slotCount = _slots.length; // 3
      _openPickers = new Set();   // empty slots start collapsed (narrow avatar-add)
      // Only the FILLED columns start in a skeleton "loading" state (resolved after
      // ~1s to mimic the data fetch); empty slots show their add affordance at once.
      if (_loadTimer) clearTimeout(_loadTimer);
      _loading = new Set();
      _slots.forEach((id, i) => { if (id) _loading.add(i); });
      _render();
      // setTimeout (not rAF) — rAF can be throttled when the tab is backgrounded,
      // and we still want the slide-in to fire reliably. Two ticks so the browser
      // commits the initial off-screen state before flipping to the on-screen one.
      setTimeout(() => {
        document.getElementById('cmp-backdrop').classList.add('cmp-open');
        document.getElementById('cmp-panel').classList.add('cmp-open');
      }, 0);
      _loadTimer = setTimeout(() => { _loading.clear(); _loadTimer = null; _render(); }, _LOAD_MS);
    },
    close() {
      if (_loadTimer) { clearTimeout(_loadTimer); _loadTimer = null; }
      _loading.clear();
      const bd = document.getElementById('cmp-backdrop');
      const pn = document.getElementById('cmp-panel');
      if (bd) bd.classList.remove('cmp-open');
      if (pn) pn.classList.remove('cmp-open');
    },
    _toggleSection(id) {
      _collapsed[id] = !(id in _collapsed ? _collapsed[id] : _COLLAPSED_DEFAULT.has(id));
      _render();
    },
    _toggleAll() {
      const visibleSecs = SECTIONS.filter(s => !_hidden.has(s.id));
      const allCollapsed = visibleSecs.every(s => s.id in _collapsed ? _collapsed[s.id] : _COLLAPSED_DEFAULT.has(s.id));
      visibleSecs.forEach(s => { _collapsed[s.id] = !allCollapsed; });
      _render();
    },
    _toggleFilter() {
      _filterOpen = !_filterOpen;
      const m = document.getElementById('cmp-filter-menu');
      if (m) m.classList.toggle('is-open', _filterOpen);
    },
    _toggleSecVisibility(id) {
      if (_hidden.has(id)) _hidden.delete(id); else _hidden.add(id);
      // Re-render keeps the filter menu open so user can toggle multiple.
      _render();
      _filterOpen = true;
      const m = document.getElementById('cmp-filter-menu');
      if (m) m.classList.add('is-open');
    },
    _removeEmp(id) {
      if (!_opts) return;
      const idx = _slots.indexOf(id);
      if (idx === -1) return;
      const filled = _slots.filter(Boolean).length;
      // Never remove the last remaining employee — keep at least one anchor so the
      // comparison (and its add slots) still has context.
      if (filled <= 1) return;
      _loading.delete(idx);  // if it was mid-load, drop it — it's an add slot now
      _slots[idx] = null;    // becomes an "add employee" slot, position preserved
      // A comparison wants at least TWO employees. If this removal drops us to the
      // last one, immediately re-open THIS just-vacated column into its search
      // picker so the user is prompted to restore the pair; otherwise leave it as a
      // collapsed avatar-add affordance.
      if (filled - 1 <= 1) _openPickers.add(idx);
      else _openPickers.delete(idx);
      _render();
    },
    // Expand an empty slot's narrow avatar-add into the full search picker.
    _openPicker(slotIdx) {
      if (!_opts || slotIdx == null) return;
      if (_slots[slotIdx]) return;   // filled — nothing to add
      _openPickers.add(slotIdx);
      _render();
      const inp = document.getElementById('cmp-picker-input-' + slotIdx);
      if (inp) inp.focus();
    },
    // Collapse an open picker back to the narrow avatar-add affordance.
    _closePicker(slotIdx) {
      if (!_openPickers.has(slotIdx)) return;
      _openPickers.delete(slotIdx);
      _render();
    },
    // Fill an empty slot with a chosen candidate. The column shows a skeleton for
    // ~1s (simulated profile fetch) before its real data resolves.
    _addEmp(slotIdx, empId) {
      if (!_opts || slotIdx == null || !empId) return;
      if (_slots[slotIdx]) return;               // slot already filled
      if (_slots.indexOf(empId) !== -1) return;  // already in the comparison
      _slots[slotIdx] = empId;
      _openPickers.delete(slotIdx);              // picker consumed → column is filled
      _loading.add(slotIdx);
      _render();
      setTimeout(() => { _loading.delete(slotIdx); _render(); }, _LOAD_MS);
    },
    // Live-filter one empty slot's picker list. Updates only that list's DOM
    // (no full re-render) so the search input keeps focus while typing.
    _pickerFilter(slotIdx, inputEl) {
      const list = document.getElementById('cmp-picker-list-' + slotIdx);
      if (!list) return;
      list.innerHTML = _pickerItemsHTML(slotIdx, (inputEl && inputEl.value ? inputEl.value : '').trim());
    }
  };

  global.ComparePanel = CMP;
})(window);
