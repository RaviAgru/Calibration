/**
 * box-view-panel.js  v1.0
 * ────────────────────────────────────────────────────────────────────────────
 * Self-contained 9-box (N-grid) view of employees for Calibration SDS.
 * Plots employees on a configurable X × Y grid driven by rating parameters.
 *
 * ┌─ Add to any page ──────────────────────────────────────────────────────────┐
 * │  <script src="../shared/box-view-panel.js"></script>                       │
 * └────────────────────────────────────────────────────────────────────────────┘
 *
 * ┌─ API ───────────────────────────────────────────────────────────────────────┐
 * │  BoxViewPanel.mount(containerEl, {                                          │
 * │    employees: [...],          // full employee list                          │
 * │    ratingParams: [            // [{id, label}, ...] for axis dropdowns       │
 * │      {id:'competency', label:'Competency'},                                  │
 * │      {id:'skill',      label:'Skill'},                                       │
 * │      {id:'potential',  label:'Potential'},                                   │
 * │      {id:'promotion',  label:'Promotion Readiness'},                         │
 * │      {id:'overall',    label:'Overall'},                                     │
 * │    ],                                                                        │
 * │    defaultX: 'competency',                                                   │
 * │    defaultY: 'potential',                                                    │
 * │    computeOverall: emp => …,  // optional, used when an axis = 'overall'     │
 * │    onEmployeeClick: emp => {} // optional                                    │
 * │  });                                                                         │
 * │                                                                              │
 * │  BoxViewPanel.update({ employees });   // refresh data                       │
 * │  BoxViewPanel.unmount();               // tear down                          │
 * └────────────────────────────────────────────────────────────────────────────┘
 *
 * Bucket mapping: 1–5 rating → 3 buckets
 *   1-2  → Low      (col/row index 0)
 *   3    → Medium   (col/row index 1)
 *   4-5  → High     (col/row index 2)
 *
 * Box archetypes (Y rows × X cols) follow the classic 9-box framework.
 */
(function (global) {
  'use strict';

  /* ─── CSS (scoped under #bv-root) ─────────────────────────────────────── */
  const _CSS = `
#bv-root, #bv-root * { box-sizing:border-box; }
#bv-root {
  font-family:var(--sds-font-family-darwin-sans,'DarwinSans','Segoe UI',sans-serif);
  color:var(--sds-text-neutral-title,#131313);
}
.bv-controls {
  display:grid; grid-template-columns:480px 480px; gap:16px;
  padding:16px 0 20px;
  justify-content:center;
}
.bv-field { display:flex; flex-direction:column; gap:6px; }
.bv-field-label {
  font-size:var(--sds-body-s-medium-font-size,12px); font-weight:600;
  color:var(--sds-text-neutral-label,#4d4d4d);
}
.bv-field-label::after { content:" *"; color:var(--sds-text-feedback-error,#ff2323); }
/* SDS-style custom dropdown (matches page-level SDS dropdowns) */
.bv-dd { position:relative; }
.bv-dd-trigger {
  width:100%; height:36px; padding:0 10px;
  border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6);
  border-radius:var(--sds-border-radius-4,4px);
  background:#fff; cursor:pointer; font-family:inherit;
  font-size:var(--sds-body-m-book-font-size,14px);
  color:var(--sds-text-neutral-title,#131313);
  display:flex; align-items:center; justify-content:space-between; gap:8px;
  text-align:left; transition:border-color 0.15s, box-shadow 0.15s;
}
.bv-dd-trigger:hover { border-color:var(--sds-border-neutralGrey-active,#4d4d4d); }
.bv-dd-trigger.is-open {
  border-color:var(--sds-border-neutralBlue-active,#0183ff);
  box-shadow:0 0 0 2px rgba(1,131,255,0.10);
}
.bv-dd-trigger-label { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.bv-dd-trigger-icon { flex-shrink:0; color:var(--sds-icon-neutral-default,#4d4d4d);
  transition:transform 0.15s; }
.bv-dd-trigger.is-open .bv-dd-trigger-icon { transform:rotate(180deg); }
.bv-dd-list {
  position:absolute; left:0; right:0; top:calc(100% + 4px);
  background:#fff;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:6px;
  box-shadow:0 6px 24px rgba(32,32,32,0.13);
  z-index:1000; display:none; max-height:260px; overflow-y:auto;
  padding:4px 0;
}
.bv-dd.is-open .bv-dd-list { display:block; }
.bv-dd-item {
  display:flex; align-items:center; gap:10px;
  padding:9px 14px; font-size:13px; cursor:pointer;
  color:var(--sds-text-neutral-title,#131313);
  transition:background 0.1s;
}
.bv-dd-item:hover:not(.is-disabled) { background:var(--sds-bg-neutralGrey-hover,#f4f4f4); }
.bv-dd-item.is-selected {
  background:var(--sds-bg-neutralBlue-light1,#eef5ff);
  color:var(--sds-text-neutralBlue-active,#0183ff); font-weight:600;
}
.bv-dd-item.is-disabled { opacity:0.45; cursor:not-allowed; }
.bv-dd-item-check { width:14px; flex-shrink:0; color:var(--sds-text-neutralBlue-active,#0183ff); }

/* ── Grid layout ── */
.bv-board {
  display:grid;
  /* minmax(0,1fr) lets the data columns shrink so cells clip instead of overflowing the board */
  grid-template-columns:48px 64px minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);
  grid-template-rows:1fr 1fr 1fr 64px;          /* 3 rows + x-bucket-label */
  gap:8px;
  min-height:560px;
}
/* Y axis (vertical label on far left) */
.bv-y-axis {
  grid-column:1; grid-row:1 / span 3;
  display:flex; align-items:center; justify-content:center;
}
.bv-y-axis-label {
  writing-mode:vertical-rl; transform:rotate(180deg);
  font-size:var(--sds-body-m-medium-font-size,14px); font-weight:600;
  color:var(--sds-text-neutral-title,#131313);
}
/* Y bucket labels (Low/Medium/High in middle column) */
.bv-y-bucket {
  grid-column:2;
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:var(--sds-border-radius-4,4px);
  font-size:var(--sds-body-s-medium-font-size,12px); font-weight:600;
  color:var(--sds-text-neutral-title,#131313);
  padding:8px 0;
}
/* Vertical text lives on the inner span so a (horizontal) avatar pile can sit beside it. */
.bv-y-bucket .bv-bucket-label { writing-mode:vertical-rl; transform:rotate(180deg); }

/* The 9 boxes */
.bv-box {
  position:relative;
  border-radius:var(--sds-border-radius-8,8px);
  padding:14px 16px;
  display:flex; flex-direction:column;       /* stats (top) · avatars (middle) · label (bottom) */
  min-height:160px; min-width:0;             /* min-width:0 lets the grid track shrink */
  overflow:visible;                          /* allow SDS tooltips to escape the cell */
  cursor:default;
  transition:filter 0.15s;
}
/* Top row: employee count + actual % (left) · ideal % (right) */
.bv-box-head { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:8px; }
.bv-box-stat { display:inline-flex; align-items:center; gap:4px; white-space:nowrap;
  font-size:var(--sds-body-s-medium-font-size,13px); font-weight:600;
  color:var(--sds-text-neutral-title,#131313); }
.bv-box-stat svg { width:14px; height:14px; flex-shrink:0; opacity:0.55; }
.bv-box-pct { color:var(--sds-text-neutral-ghost,#a6a6a6); font-weight:500; }
.bv-box-ideal { color:var(--sds-text-feedback-success,#15803d); }
.bv-box-ideal svg { opacity:1; }
/* Middle: avatar pile, centered. overflow:hidden clips any pile spill in narrow cells
   (kept here, not on .bv-box, so the box can still show tooltips). */
.bv-box-mid { flex:1 1 auto; display:flex; align-items:center; justify-content:center; min-height:0; overflow:hidden; }
/* Bottom: archetype label, centered */
.bv-box-label { flex:0 0 auto; text-align:center; line-height:1.3; margin-top:8px;
  font-size:var(--sds-body-m-medium-font-size,14px); font-weight:500;
  color:var(--sds-text-neutral-label,#4d4d4d); }
.bv-box-empty { color:var(--sds-text-neutral-ghost,#a6a6a6); font-size:14px; }

/* Box color variants (light tints, per Figma) */
.bv-box--green-light { background:#ecf6e8; }
.bv-box--cyan-light  { background:#d8f0ec; }
.bv-box--blue-light  { background:#e0eef9; }
.bv-box--amber-light { background:#fbf3e0; }
.bv-box--red-light   { background:#fae0e0; }
.bv-box--green-dim   { background:#f3f8ee; }

/* Avatar stack — centered in the middle of the box */
.bv-avs { display:flex; align-items:center; justify-content:center; gap:0; margin:0; cursor:pointer; border-radius:999px; outline:none; }
.bv-avs:hover .bv-av, .bv-avs:focus-visible .bv-av { box-shadow:0 0 0 2px #fff, 0 0 0 3px var(--sds-border-neutralBlue-active,#0183ff); }
.bv-av {
  width:32px; height:32px; border-radius:50%;
  background-color:#f0f0f0; background-size:cover; background-position:center;
  border:2px solid #fff;
  margin-left:-8px;
  display:flex; align-items:center; justify-content:center;
  font-weight:600; color:#fff; font-size:11px;
  flex-shrink:0; cursor:pointer; transition:transform 0.1s;
}
.bv-av:first-child { margin-left:0; }
.bv-av:hover { transform:translateY(-2px); z-index:5; }
.bv-av--more {
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
  color:var(--sds-text-neutral-label,#4d4d4d);
  font-size:11px; font-weight:600;
  border:2px solid #fff;
  cursor:pointer;
}

/* X axis bucket labels (Low/Medium/High at the bottom) */
.bv-x-bucket {
  grid-row:4;
  display:flex; align-items:center; justify-content:center; gap:8px;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:var(--sds-border-radius-4,4px);
  font-size:var(--sds-body-s-medium-font-size,12px); font-weight:600;
  color:var(--sds-text-neutral-title,#131313);
  padding:0 8px;
}
.bv-x-axis-label {
  grid-column:3 / span 3; grid-row:5;
  text-align:center; padding-top:8px;
  font-size:var(--sds-body-m-medium-font-size,14px); font-weight:600;
  color:var(--sds-text-neutral-title,#131313);
}

/* ── Unrated-employee edges: single-axis piles on bucket labels + "Not placed" corner ── */
/* "Not placed" corner (col 2, row NY+1) — a plain black-on-white box, ALWAYS present so the grid
   always shows where unplaced (unrated) employees go. Count only; "Not placed" tooltip on hover. */
.bv-corner {
  grid-column:2;
  display:flex; align-items:center; justify-content:center;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);   /* match the Low/Med/High bucket boxes */
  border-radius:var(--sds-border-radius-4,4px);
  font-size:var(--sds-body-s-medium-font-size,13px); font-weight:700;
  color:var(--sds-text-neutral-title,#131313);
  padding:0 6px; min-width:0;
}
/* Empty (0 unplaced): still a visible black/white box, just quieter weight. Colour stays a
   readable mid-charcoal (label token, ≈8.9:1 on white) — ghost (#a6a6a6) fails the 4.5:1 gate. */
.bv-corner.is-empty { font-weight:600; color:var(--sds-text-neutral-label,#4d4d4d); }
/* Mini pile on an edge bucket: 1 avatar + "+N" (row on the X label, column on the Y label). */
.bv-edge-pile { display:inline-flex; align-items:center; }
.bv-edge-pile--row { flex-direction:row; }
.bv-edge-pile--col { flex-direction:column; }
.bv-edge-pile .bv-av { width:22px; height:22px; font-size:10px; border-width:1.5px; margin:0; cursor:inherit; }
.bv-edge-pile--row .bv-av + .bv-av { margin-left:-6px; }
.bv-edge-pile--col .bv-av + .bv-av { margin-top:-6px; }
.bv-edge-pile .bv-av--more { color:var(--sds-text-neutral-label,#4d4d4d); }
/* Clickable edge/corner → same charcoal-ish hover + blue active as the 9 boxes */
.bv-x-bucket.is-clickable, .bv-y-bucket.is-clickable, .bv-corner.is-clickable { cursor:pointer; transition:background 0.12s, border-color 0.12s; }
.bv-x-bucket.is-clickable:hover, .bv-y-bucket.is-clickable:hover, .bv-corner.is-clickable:hover {
  background:var(--sds-bg-neutralGrey-hover,#f4f4f4);
  border-color:var(--sds-border-neutralGrey-active,#4d4d4d);
}
.bv-x-bucket.is-active, .bv-y-bucket.is-active, .bv-corner.is-active {
  border-style:solid;
  border-color:var(--sds-border-neutralBlue-active,#0183ff);
  box-shadow:inset 0 0 0 1px var(--sds-border-neutralBlue-active,#0183ff);
}

/* Tooltip (portal) for avatar hover */
#bv-tip {
  position:fixed; pointer-events:none; z-index:9999;
  background:#fff; color:var(--sds-text-neutral-title,#131313);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:6px; box-shadow:0 8px 24px rgba(0,0,0,0.14);
  padding:8px 12px; font-size:12px; line-height:1.4;
  opacity:0; transition:opacity 0.12s;
  max-width:240px;
}
#bv-tip.is-open { opacity:1; }
#bv-tip .name { font-weight:600; }
#bv-tip .meta { color:var(--sds-text-neutral-ghost,#a6a6a6); font-size:11px; margin-top:2px; }

/* ── Clickable cell (filters a host table directly) ── */
.bv-box.is-clickable { cursor:pointer; }
.bv-box.is-clickable:hover { filter:brightness(0.95); box-shadow:inset 0 0 0 2px rgba(32,32,32,0.10); }
.bv-box.is-active { box-shadow:inset 0 0 0 2px var(--sds-border-neutralBlue-active,#0183ff); }
/* Suppress the box's "Filter table…" tooltip while a stat or the avatar pile is hovered,
   so the more specific Current/Ideal/avatar tooltip shows instead (mimics native title behaviour). */
.bv-box:has([data-tooltip]:hover)::before,
.bv-box:has([data-tooltip]:hover)::after,
.bv-box:has(.bv-avs:hover)::before,
.bv-box:has(.bv-avs:hover)::after { display:none !important; }

/* ── Compact mode (renders inside a ~360px side panel) ── */
.bv-compact .bv-controls { grid-template-columns:1fr 1fr; gap:10px; padding:2px 0 14px; justify-content:stretch; }
.bv-compact .bv-field { min-width:0; }
.bv-compact .bv-field-label { font-size:11px; }
.bv-compact .bv-dd-trigger { height:34px; font-size:13px; }
.bv-compact .bv-board {
  grid-template-columns:14px 20px minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);
  grid-template-rows:1fr 1fr 1fr 24px;
  gap:5px; min-height:0;
}
.bv-compact .bv-box { min-height:118px; padding:8px 9px; border-radius:6px; }   /* taller to fit stats · avatars · label */
.bv-compact .bv-box-head { gap:4px; }
.bv-compact .bv-box-stat { font-size:10px; gap:2px; }
.bv-compact .bv-box-stat svg { width:11px; height:11px; }
/* Drop the people icon in the narrow cell so count + ideal sit on one row */
.bv-compact .bv-box-head .bv-box-stat:not(.bv-box-ideal) svg { display:none; }
.bv-compact .bv-box-label { font-size:10px; line-height:1.2; margin-top:5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.bv-compact .bv-box-empty { font-size:12px; }
.bv-compact .bv-avs { margin:0; }
.bv-compact .bv-av { width:24px; height:24px; font-size:10px; margin-left:-7px; border-width:1.5px; }
.bv-compact .bv-av--more { width:24px; height:24px; font-size:10px; }
.bv-compact .bv-y-axis-label { font-size:11px; }
.bv-compact .bv-y-bucket { font-size:10px; padding:4px 0; gap:3px; }
.bv-compact .bv-x-bucket { font-size:10px; padding:0 4px; gap:4px; }
.bv-compact .bv-x-axis-label { font-size:11px; padding-top:4px; }
/* Compact edges: tiny avatars fit the 20px Y column / 24px X row */
.bv-compact .bv-corner { font-size:11px; padding:0 3px; }
.bv-compact .bv-edge-pile .bv-av { width:15px; height:15px; font-size:8px; border-width:1px; }
.bv-compact .bv-edge-pile--row .bv-av + .bv-av { margin-left:-5px; }
.bv-compact .bv-edge-pile--col .bv-av + .bv-av { margin-top:-5px; }

/* ── Cycle-trajectory overlay (opts.trajectory) ──────────────────────────────
   One avatar per cycle dropped into its N-grid cell, connected oldest→newest by
   an arrowed line so the calibrator reads the employee's movement at a glance.
   Purely additive: only renders when the host passes opts.trajectory. */
.bv-board { position:relative; }                       /* containing block for the absolute overlay */
.bv-has-traj .bv-box-head,
.bv-has-traj .bv-box-empty { visibility:hidden; }      /* single-employee view drops per-cell stats/'--' */
.bv-traj-layer { position:absolute; inset:0; z-index:6; pointer-events:none; }
.bv-traj-svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none; }
.bv-traj-seg { fill:none; stroke:var(--sds-icon-neutral-default,#797979); stroke-width:2; stroke-dasharray:4 4; }
.bv-traj-arrow { fill:var(--sds-icon-neutral-default,#797979); }
.bv-traj-av {
  position:absolute; transform:translate(-50%,-50%); padding:0;
  width:34px; height:34px; border-radius:50%;
  background-color:#f0f0f0; background-size:cover; background-position:center;
  border:2px solid var(--sds-bg-neutralWhite-default,#fff);
  box-shadow:0 1px 4px rgba(0,0,0,0.22);
  display:flex; align-items:center; justify-content:center;
  font-weight:600; color:#fff; font-size:12px;
  pointer-events:auto; cursor:pointer;
}
.bv-traj-av--current { box-shadow:0 0 0 2px var(--sds-border-neutralBlue-active,#0183ff), 0 1px 4px rgba(0,0,0,0.22); }
.bv-traj-av-step {
  position:absolute; right:-4px; bottom:-4px;
  min-width:15px; height:15px; padding:0 3px; border-radius:999px;
  background:var(--sds-bg-primary-active,#202020); color:#fff;
  border:1.5px solid var(--sds-bg-neutralWhite-default,#fff);
  font-size:9px; font-weight:700; line-height:1;
  display:flex; align-items:center; justify-content:center;
}
.bv-compact .bv-traj-av { width:28px; height:28px; font-size:10px; }
.bv-compact .bv-traj-av-step { min-width:13px; height:13px; font-size:8px; right:-3px; bottom:-3px; }
`;

  /* ─── Utilities ──────────────────────────────────────────────────────── */
  const _AV_COLORS = ['#6366f1','#8b5cf6','#ec4899','#14b8a6','#f59e0b','#0ea5e9','#10b981','#f97316','#3b82f6','#a78bfa'];
  function _avColor(name) {
    const n = (name || '?').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return _AV_COLORS[n % _AV_COLORS.length];
  }
  function _initials(name) {
    return (name || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  }
  function _esc(s) { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }

  /* rating value → bucket index in [0, nBuckets-1].
     Default nBuckets=3 preserves the original Low/Medium/High thresholds exactly (≤2 / ≤3 / else).
     Other counts use an even linear split of the 1–5 range (host opts.rows/cols drive nBuckets). */
  function _bucket(v, nBuckets) {
    const x = Number(v);
    const nb = nBuckets || 3;
    if (!isFinite(x)) return Math.floor(nb / 2);
    if (nb === 3) {                 // unchanged 3×3 behaviour
      if (x <= 2) return 0;
      if (x <= 3) return 1;
      return 2;
    }
    return Math.max(0, Math.min(nb - 1, Math.floor((x - 1) / 4 * nb)));
  }

  /* Bucket axis labels: 3 → Low/Medium/High (default, unchanged), 2 → Low/High, else numbered tiers. */
  function _axisLabels(n) {
    if (n === 3) return ['Low', 'Medium', 'High'];
    if (n === 2) return ['Low', 'High'];
    return Array.from({ length: n }, (_, i) => String(i + 1));
  }

  /* Demo (non-3×3) cell tint — low→high vertical ramp over existing SDS box variants. */
  function _demoVariant(yi, ny) {
    const ramp = ['red-light', 'amber-light', 'cyan-light', 'green-light', 'blue-light'];
    return ramp[Math.round(yi / Math.max(1, ny - 1) * (ramp.length - 1))];
  }

  /* Get rating value for an employee on a given axis id (handles 'overall' specially) */
  function _empValue(emp, axisId, computeOverall) {
    if (axisId === 'overall' && typeof computeOverall === 'function') {
      return computeOverall(emp);
    }
    return emp[axisId];
  }

  /* Box archetype labels matching Figma 9-box framework.
     Indexed [yIndex][xIndex] where yIndex 0=Low Y bucket, 2=High Y bucket (top of grid). */
  /* `ideal` = default ideal % of the population for that box (used for N-grid-based
     normalization). Sums to 100. A host can override per box via opts.idealPct. */
  const _BOX_LABELS = {
    // y=High (top), x=Low,Med,High
    '2,0': { label: 'Unassigned Talent',     variant: 'green-light', ideal: 5  },
    '2,1': { label: 'Ready for Opportunity', variant: 'cyan-light',  ideal: 10 },
    '2,2': { label: 'Top Talent',            variant: 'blue-light',  ideal: 10 },
    // y=Med, x=Low,Med,High
    '1,0': { label: 'New to Role',           variant: 'amber-light', ideal: 10 },
    '1,1': { label: 'Core Talent',           variant: 'cyan-light',  ideal: 20 },
    '1,2': { label: 'Emerging Talent',       variant: 'cyan-light',  ideal: 10 },
    // y=Low (bottom), x=Low,Med,High
    '0,0': { label: 'Under Performing',      variant: 'red-light',   ideal: 5  },
    '0,1': { label: 'Solid Performer',       variant: 'amber-light', ideal: 20 },
    '0,2': { label: 'Outstanding Performer', variant: 'green-light', ideal: 10 },
  };

  /* Small inline icons for the per-box stats row */
  const IC_PEOPLE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
  const IC_TREND  = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`;

  /* ─── State ─────────────────────────────────────────────────────────── */
  let _container = null;
  let _opts = null;
  let _xAxis = null, _yAxis = null;
  let _cells = {};  // "yi,xi" → { key, label, variant, employees, xLabel, yLabel, xBucket, yBucket }
  let _trajData = null;  // opts.trajectory (cycle points) held for resize-repaint of the overlay

  /* ─── DOM bootstrap ─────────────────────────────────────────────────── */
  function _bootStyles() {
    if (document.getElementById('bv-styles')) return;
    const style = document.createElement('style');
    style.id = 'bv-styles';
    style.textContent = _CSS;
    document.head.appendChild(style);
    // Tooltip portal
    if (!document.getElementById('bv-tip')) {
      const tip = document.createElement('div');
      tip.id = 'bv-tip';
      document.body.appendChild(tip);
    }
  }

  /* ─── Render ────────────────────────────────────────────────────────── */
  function _render() {
    if (!_container || !_opts) return;
    const ratingParams = _opts.ratingParams || [];
    const employees = _opts.employees || [];
    // Trajectory mode: plot one avatar per cycle via an overlay instead of the normal
    // employee piles, so the grid shows a single employee's movement across cycles.
    const trajectory = (Array.isArray(_opts.trajectory) && _opts.trajectory.length) ? _opts.trajectory : null;
    const plotList = trajectory ? [] : employees;
    const compact = !!_opts.compact;
    const clickMode = typeof _opts.onCellClick === 'function';   // whole cell filters a host table
    const activeKey = _opts.activeCellKey || null;
    // Host can override value resolution (e.g. pre/post-calibration snapshot).
    const valOf = (e, axis) => (typeof _opts.valueFn === 'function')
      ? _opts.valueFn(e, axis) : _empValue(e, axis, _opts.computeOverall);

    // Grid dimensions — config-driven; defaults to the original 3×3 when host omits rows/cols.
    const NX = Math.max(1, _opts.cols || 3);
    const NY = Math.max(1, _opts.rows || 3);
    const isDefaultGrid = (NX === 3 && NY === 3);
    // Non-default grids keep a minimum cell size and scroll WITHIN the board (never force-fit/squish);
    // 3×3 gets no inline override so the static CSS template renders byte-identically.
    const yLabW = compact ? '14px' : '48px', yBucW = compact ? '20px' : '64px', xRowH = compact ? '24px' : '64px';
    const cellMinW = compact ? '118px' : '150px', cellMinH = compact ? '110px' : '150px';
    const boardStyle = isDefaultGrid ? '' :
      `grid-template-columns:${yLabW} ${yBucW} repeat(${NX},minmax(${cellMinW},1fr));`
      + `grid-template-rows:repeat(${NY},minmax(${cellMinH},1fr)) ${xRowH};`
      + `overflow:auto;min-height:0;` + (compact ? 'max-height:460px;' : '');

    // Build bucket grid: NY rows × NX cols of arrays.
    // Employees missing a rating on a selected axis can't be plotted in the NxM grid, so partition
    // them out: rated on exactly one axis → that axis's edge bucket (a mini pile on its Low/Med/High
    // label); rated on neither → the bottom-left "Not placed" corner. Fully-rated path is unchanged.
    const _hasVal = v => v != null && isFinite(Number(v));
    const grid     = Array.from({ length: NY }, () => Array.from({ length: NX }, () => []));
    const xOnly    = Array.from({ length: NX }, () => []);   // rated on X, missing Y → bottom X-axis label
    const yOnly    = Array.from({ length: NY }, () => []);   // rated on Y, missing X → left  Y-axis label
    const unplaced = [];                                     // rated on neither → corner box
    plotList.forEach(e => {
      const xv = valOf(e, _xAxis), yv = valOf(e, _yAxis);
      const hx = _hasVal(xv), hy = _hasVal(yv);
      if (hx && hy) grid[_bucket(yv, NY)][_bucket(xv, NX)].push(e);
      else if (hx)  xOnly[_bucket(xv, NX)].push(e);
      else if (hy)  yOnly[_bucket(yv, NY)].push(e);
      else          unplaced.push(e);
    });
    // Total placed employees — denominator for each box's actual %.
    const gridTotal = grid.reduce((s, row) => s + row.reduce((a, c) => a + c.length, 0), 0);

    // Build SDS-style axis-selector dropdowns
    const ICON_CHEVRON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>`;
    const ICON_CHECK   = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>`;
    const ddHtml = (axisKey, selected, excluded) => {
      const sel = ratingParams.find(p => p.id === selected);
      const items = ratingParams.map(p => {
        const isSel = p.id === selected;
        const isExc = p.id === excluded;
        return `<div class="bv-dd-item${isSel ? ' is-selected' : ''}${isExc ? ' is-disabled' : ''}"
          data-axis="${axisKey}" data-value="${_esc(p.id)}"
          ${isExc ? '' : `onclick="BoxViewPanel._selectDd('${axisKey}','${_esc(p.id)}')"`}>
          <span class="bv-dd-item-check">${isSel ? ICON_CHECK : ''}</span>
          <span>${_esc(p.label)}</span>
        </div>`;
      }).join('');
      return `
        <div class="bv-dd" id="bvDd-${axisKey}">
          <button type="button" class="bv-dd-trigger" id="bvTrig-${axisKey}"
            onclick="BoxViewPanel._toggleDd('${axisKey}')" aria-haspopup="listbox" aria-expanded="false">
            <span class="bv-dd-trigger-label">${_esc(sel ? sel.label : '')}</span>
            <span class="bv-dd-trigger-icon">${ICON_CHEVRON}</span>
          </button>
          <div class="bv-dd-list" role="listbox">${items}</div>
        </div>`;
    };

    const controlsHtml = `
      <div class="bv-controls">
        <div class="bv-field">
          <label class="bv-field-label">X Axis</label>
          ${ddHtml('x', _xAxis, _yAxis)}
        </div>
        <div class="bv-field">
          <label class="bv-field-label">Y Axis</label>
          ${ddHtml('y', _yAxis, _xAxis)}
        </div>
      </div>
    `;

    const yLabel = (ratingParams.find(p => p.id === _yAxis) || {}).label || _yAxis;
    const xLabel = (ratingParams.find(p => p.id === _xAxis) || {}).label || _xAxis;
    const yBuckets = _axisLabels(NY);
    const xBuckets = _axisLabels(NX);

    // box cells — top row of grid is the highest yIndex (NY-1), bottom is 0
    _cells = {};  // rebuild the cell index for _openCell()
    let cellsHtml = '';
    // y rows top→bottom: NY-1 … 0 ; x cols left→right: 0 … NX-1
    const _yOrder = Array.from({ length: NY }, (_, k) => NY - 1 - k);
    const _xOrder = Array.from({ length: NX }, (_, k) => k);

    // ── Edge placements (single-axis) + corner (no-axis) ──
    // Route their clicks through the SAME host hooks the 9 boxes use, so filtering/opening is identical.
    const hasCellOpen   = typeof _opts.onCellOpen === 'function';
    const edgeInteractive = clickMode || hasCellOpen;
    const edgeHandler   = clickMode ? '_clickCell' : '_openCell';
    // Mini pile for an edge bucket: one avatar + "+N". dir = 'row' (X label) | 'col' (Y label).
    const edgePile = (list, dir) => {
      if (!list.length) return '';
      const e0 = list[0];
      const styleBg = e0.img ? `background-image:url('${e0.img}')` : `background-color:${_avColor(e0.name)}`;
      const av = `<span class="bv-av" style="${styleBg}">${e0.img ? '' : _initials(e0.name)}</span>`;
      const more = list.length > 1 ? `<span class="bv-av bv-av--more">+${list.length - 1}</span>` : '';
      return `<span class="bv-edge-pile bv-edge-pile--${dir}">${av}${more}</span>`;
    };
    // Register a pseudo-cell so _clickCell/_openCell can hand it to the host exactly like a real box.
    const edgeCell = (key, label, list, xB, yB) => {
      _cells[key] = { key, label, variant: 'grey', employees: list,
        xLabel, yLabel, xBucket: xB, yBucket: yB };
    };

    _yOrder.forEach((yi, rowIdx) => {
      // Y bucket label cell (column 2). Y-only employees (rated on Y, missing X) sit here as a pile.
      const yList = yOnly[yi], yKey = 'y:' + yi;
      if (yList.length) edgeCell(yKey, `${yBuckets[yi]} · ${yLabel} only`, yList, 'Not rated', yBuckets[yi]);
      const yLive = yList.length && edgeInteractive;
      const yCls = 'bv-y-bucket' + (yList.length ? ' has-pile' : '')
        + (yLive ? ' is-clickable' : '') + (activeKey === yKey ? ' is-active' : '');
      const yAttrs = yLive
        ? `role="button" tabindex="0"`
          + ` data-tooltip="Only rated on ${_esc(yLabel)}: ${_esc(yBuckets[yi])} (${yList.length})" data-tooltip-size="sm" data-tooltip-placement="right"`
          + ` onclick="BoxViewPanel.${edgeHandler}('${yKey}')"`
          + ` onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();BoxViewPanel.${edgeHandler}('${yKey}')}"`
        : '';
      cellsHtml += `<div class="${yCls}" style="grid-row:${rowIdx + 1};" ${yAttrs}>`
        + `<span class="bv-bucket-label">${yBuckets[yi]}</span>${edgePile(yList, 'col')}</div>`;
      _xOrder.forEach((xi, colIdx) => {
        // Archetype labels apply only to the canonical 3×3; other configs use uniform tinted cells
        // (blank label + low→high colour ramp + even ideal split) so the grid reads as a clean NxM.
        const meta = isDefaultGrid
          ? (_BOX_LABELS[`${yi},${xi}`] || { label: '', variant: 'green-dim' })
          : { label: '', variant: _demoVariant(yi, NY), ideal: Math.round(100 / (NX * NY)) };
        const list = grid[yi][xi];
        // Stash the cell so the host can open a side panel for the whole group
        _cells[`${yi},${xi}`] = {
          key: `${yi},${xi}`, label: meta.label, variant: meta.variant,
          employees: list, xLabel, yLabel, xBucket: xBuckets[xi], yBucket: yBuckets[yi]
        };
        const SHOW = 3;
        const visible = list.slice(0, SHOW);
        const overflow = Math.max(0, list.length - SHOW);
        const avHtml = visible.map(emp => {
          const img = emp.img;
          const initials = _initials(emp.name);
          const styleBg = img
            ? `background-image:url('${img}')`
            : `background-color:${_avColor(emp.name)}`;
          return `<button class="bv-av" style="${styleBg}"
            onmouseenter="BoxViewPanel._showTip(event,'${_esc((emp.name || '').replace(/'/g,"\\'"))}','${_esc((emp.role || '').replace(/'/g,"\\'"))}','${_esc(emp.id || '')}')"
            onmouseleave="BoxViewPanel._hideTip()"
            aria-label="${_esc(emp.name)}">${img ? '' : initials}</button>`;
        }).join('');
        const moreHtml = overflow > 0
          ? `<span class="bv-av bv-av--more" title="${overflow} more">+${overflow}</span>`
          : '';
        // Avatar pile: in full-board mode it's the clickable "group" (opens a side panel).
        // In click-mode the WHOLE cell is the click target, so the pile is purely visual.
        const pileClickable = !clickMode && list.length > 0;
        const pile = list.length === 0
          ? ''
          : (pileClickable
              ? `<div class="bv-avs" role="button" tabindex="0" title="View all ${list.length} employees"
                   onclick="BoxViewPanel._openCell('${yi},${xi}')"
                   onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();BoxViewPanel._openCell('${yi},${xi}')}">${avHtml}${moreHtml}</div>`
              : `<div class="bv-avs">${avHtml}${moreHtml}</div>`);

        // Per-box data points: employee count · actual % of placed population · configurable ideal %
        const count = list.length;
        const pct = gridTotal ? Math.round(count / gridTotal * 100) : 0;
        const ideal = (_opts.idealPct && _opts.idealPct[`${yi},${xi}`] != null)
          ? _opts.idealPct[`${yi},${xi}`]
          : (meta.ideal != null ? meta.ideal : 0);
        // SDS tooltips (data-tooltip) label the two figures (Current / Ideal).
        const countStat = `<span class="bv-box-stat" data-tooltip="Current" data-tooltip-size="sm" data-tooltip-placement="bottom">${IC_PEOPLE}${count} <span class="bv-box-pct">(${pct}%)</span></span>`;
        const idealStat = `<span class="bv-box-stat bv-box-ideal" data-tooltip="Ideal" data-tooltip-size="sm" data-tooltip-placement="bottom">${IC_TREND}${ideal}%</span>`;

        const cellClickable = clickMode && list.length > 0;
        const boxCls = `bv-box bv-box--${meta.variant}`
          + (cellClickable ? ' is-clickable' : '')
          + (activeKey === `${yi},${xi}` ? ' is-active' : '');
        // "Filter table…" tooltip on the whole clickable box; a stat/avatar hover suppresses it
        // via the :has() rule in CSS, so it never double-fires with the Current/Ideal tooltips.
        const boxAttrs = cellClickable
          ? `role="button" tabindex="0"
             data-tooltip="Filter table: ${_esc(meta.label)} (${list.length})" data-tooltip-size="sm" data-tooltip-placement="top"
             onclick="BoxViewPanel._clickCell('${yi},${xi}')"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();BoxViewPanel._clickCell('${yi},${xi}')}"`
          : '';
        // Layout: stats row (count · ideal) on top, avatar pile centered, archetype label at the bottom.
        cellsHtml += `<div class="${boxCls}" data-cell="${yi},${xi}" style="grid-row:${rowIdx + 1}; grid-column:${colIdx + 3};" ${boxAttrs}>
          <div class="bv-box-head">${countStat}${idealStat}</div>
          <div class="bv-box-mid">${count === 0 ? '<div class="bv-box-empty">--</div>' : pile}</div>
          <div class="bv-box-label">${_esc(meta.label)}</div>
        </div>`;
      });
    });
    // X bucket labels — row just below the cells (row NY+1; =4 for the default 3×3).
    // X-only employees (rated on X, missing Y) sit on their bucket label as a mini pile.
    xBuckets.forEach((label, i) => {
      const xList = xOnly[i], xKey = 'x:' + i;
      if (xList.length) edgeCell(xKey, `${label} · ${xLabel} only`, xList, label, 'Not rated');
      const xLive = xList.length && edgeInteractive;
      const xCls = 'bv-x-bucket' + (xList.length ? ' has-pile' : '')
        + (xLive ? ' is-clickable' : '') + (activeKey === xKey ? ' is-active' : '');
      const xAttrs = xLive
        ? `role="button" tabindex="0"`
          + ` data-tooltip="Only rated on ${_esc(xLabel)}: ${_esc(label)} (${xList.length})" data-tooltip-size="sm" data-tooltip-placement="top"`
          + ` onclick="BoxViewPanel.${edgeHandler}('${xKey}')"`
          + ` onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();BoxViewPanel.${edgeHandler}('${xKey}')}"`
        : '';
      cellsHtml += `<div class="${xCls}" style="grid-column:${i + 3}; grid-row:${NY + 1};" ${xAttrs}>`
        + `<span class="bv-bucket-label">${label}</span>${edgePile(xList, 'row')}</div>`;
    });
    // "Not placed" corner (col 2, row NY+1): employees rated on neither axis. ALWAYS rendered — even
    // at 0 — so the grid always exposes the off-grid holding area; count + "Not placed" tooltip.
    // Clickable (→ filter) only when it actually holds people.
    const cLive = edgeInteractive && unplaced.length > 0;
    if (unplaced.length) edgeCell('unplaced', 'Not placed', unplaced, 'Not rated', 'Not rated');
    const cCls = 'bv-corner' + (unplaced.length ? '' : ' is-empty')
      + (cLive ? ' is-clickable' : '') + (activeKey === 'unplaced' ? ' is-active' : '');
    const cAttrs = cLive
      ? `role="button" tabindex="0"`
        + ` onclick="BoxViewPanel.${edgeHandler}('unplaced')"`
        + ` onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();BoxViewPanel.${edgeHandler}('unplaced')}"`
      : '';
    cellsHtml += `<div class="${cCls}" style="grid-column:2; grid-row:${NY + 1};"`
      + ` data-tooltip="Not placed" data-tooltip-size="sm" data-tooltip-placement="top" ${cAttrs}>${unplaced.length}</div>`;

    // Inline placement for the axis titles tracks NY/NX (equals the static CSS at 3×3, so default is unchanged).
    _container.innerHTML = `
      <div id="bv-root" class="${compact ? 'bv-compact' : ''}${trajectory ? ' bv-has-traj' : ''}">
        ${controlsHtml}
        <div class="bv-board" style="${boardStyle}">
          <div class="bv-y-axis" style="grid-row:1 / span ${NY};"><span class="bv-y-axis-label">${_esc(yLabel)}</span></div>
          ${cellsHtml}
          <div class="bv-x-axis-label" style="grid-column:3 / span ${NX}; grid-row:${NY + 2};">${_esc(xLabel)}</div>
        </div>
      </div>
    `;

    // Paint the cycle-trajectory overlay after layout settles (needs measured cell centers).
    _trajData = trajectory;
    if (trajectory) requestAnimationFrame(_paintTrajectory);
  }

  /* Draw the cycle-trajectory overlay: resolve each cycle point to its N-grid cell, place an
     avatar at the cell center (fanning shared cells), and connect them oldest→newest with an
     arrowed line. Re-runs on resize; a no-op unless the host passed opts.trajectory. */
  function _paintTrajectory() {
    if (!_trajData || !_trajData.length || !_container || !_opts) return;
    const root = _container.querySelector('#bv-root');
    const board = root && root.querySelector('.bv-board');
    if (!board) return;
    const prev = board.querySelector('.bv-traj-layer');
    if (prev) prev.remove();
    const boardRect = board.getBoundingClientRect();
    if (!boardRect.width || !boardRect.height) return;      // hidden / not laid out yet
    const NX = Math.max(1, _opts.cols || 3);
    const NY = Math.max(1, _opts.rows || 3);
    const isDefaultGrid = (NX === 3 && NY === 3);
    const compact = !!_opts.compact;
    const R = compact ? 14 : 18;                            // avatar radius (px) for line trimming

    // 1) Resolve each cycle to a cell + pixel center (points carry their own axis values).
    const pts = _trajData.map(p => {
      const xi = _bucket(_empValue(p, _xAxis, _opts.computeOverall), NX);
      const yi = _bucket(_empValue(p, _yAxis, _opts.computeOverall), NY);
      const cellEl = board.querySelector('.bv-box[data-cell="' + yi + ',' + xi + '"]');
      let cx = boardRect.width / 2, cy = boardRect.height / 2;
      if (cellEl) {
        const cr = cellEl.getBoundingClientRect();
        cx = cr.left - boardRect.left + cr.width / 2;
        cy = cr.top - boardRect.top + cr.height / 2;
      }
      const meta = isDefaultGrid ? (_BOX_LABELS[yi + ',' + xi] || { label: '' }) : { label: '' };
      return { p, xi, yi, cx, cy, position: meta.label };
    });

    // 2) Fan out cycles that share a cell so every avatar stays visible.
    const byCell = {};
    pts.forEach(pt => { (byCell[pt.yi + ',' + pt.xi] = byCell[pt.yi + ',' + pt.xi] || []).push(pt); });
    Object.keys(byCell).forEach(k => {
      const group = byCell[k];
      if (group.length < 2) return;
      const spread = compact ? 13 : 17, mid = (group.length - 1) / 2;
      group.forEach((pt, i) => { pt.cx += (i - mid) * spread; pt.cy += (i - mid) * spread; });
    });

    // 3) SVG connectors (oldest→newest, arrow forward) + avatar buttons.
    const W = boardRect.width, H = boardRect.height;
    let segs = '';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.cx - a.cx, dy = b.cy - a.cy;
      const len = Math.hypot(dx, dy);
      if (len < R * 1.7) continue;                          // same/overlapping cell → skip the stub
      const ux = dx / len, uy = dy / len;
      const x1 = (a.cx + ux * R).toFixed(1), y1 = (a.cy + uy * R).toFixed(1);
      const x2 = (b.cx - ux * (R + 3)).toFixed(1), y2 = (b.cy - uy * (R + 3)).toFixed(1);
      segs += '<line class="bv-traj-seg" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" marker-end="url(#bvTrajArrow)"/>';
    }
    const svg = '<svg class="bv-traj-svg" viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) + '" preserveAspectRatio="none" aria-hidden="true">'
      + '<defs><marker id="bvTrajArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
      + '<path class="bv-traj-arrow" d="M0,0 L10,5 L0,10 z"/></marker></defs>' + segs + '</svg>';
    const q = s => _esc(String(s == null ? '' : s).replace(/'/g, "\\'"));
    const avs = pts.map((pt, i) => {
      const e = pt.p;
      const bg = e.img ? "background-image:url('" + e.img + "')" : 'background-color:' + _avColor(e.name);
      const cur = e.current ? ' bv-traj-av--current' : '';
      return '<button class="bv-traj-av' + cur + '" style="left:' + pt.cx.toFixed(1) + 'px;top:' + pt.cy.toFixed(1) + 'px;' + bg + '"'
        + ' onmouseenter="BoxViewPanel._showTrajTip(event,\'' + q(e.cycleLabel) + '\',\'' + q(pt.position) + '\')"'
        + ' onmouseleave="BoxViewPanel._hideTip()"'
        + ' aria-label="' + _esc(e.cycleLabel) + (pt.position ? ': ' + _esc(pt.position) : '') + '">'
        + (e.img ? '' : _initials(e.name)) + '<span class="bv-traj-av-step">' + (i + 1) + '</span></button>';
    }).join('');
    const layer = document.createElement('div');
    layer.className = 'bv-traj-layer';
    layer.innerHTML = svg + avs;
    board.appendChild(layer);
  }

  /* Close any open SDS-style dropdown on outside click */
  function _closeAllDd() {
    // Scope to the active container — a stale board (e.g. the compact panel behind the
    // expanded overlay) can share the same #bvDd-* ids, so document-wide queries hit the wrong one.
    const scope = _container || document;
    scope.querySelectorAll('.bv-dd.is-open').forEach(d => {
      d.classList.remove('is-open');
      const t = d.querySelector('.bv-dd-trigger');
      if (t) { t.classList.remove('is-open'); t.setAttribute('aria-expanded', 'false'); }
    });
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#bv-root .bv-dd')) _closeAllDd();
  });

  /* Re-place the trajectory overlay when the board resizes (window / panel width change). */
  let _trajRaf = 0;
  window.addEventListener('resize', () => {
    if (!_trajData) return;
    if (_trajRaf) cancelAnimationFrame(_trajRaf);
    _trajRaf = requestAnimationFrame(_paintTrajectory);
  });

  /* ─── Public API ────────────────────────────────────────────────────── */
  const BV = {
    mount(containerEl, opts) {
      _bootStyles();
      _container = containerEl;
      _opts = Object.assign({}, opts || {});
      const params = _opts.ratingParams || [];
      _xAxis = _opts.defaultX || (params[0] && params[0].id);
      _yAxis = _opts.defaultY || (params[1] && params[1].id) || _xAxis;
      if (_xAxis === _yAxis && params[1]) _yAxis = params[1].id;
      _render();
    },

    update(opts) {
      if (!_opts) return;
      Object.assign(_opts, opts || {});
      _render();
    },

    unmount() {
      if (_container) _container.innerHTML = '';
      _container = null; _opts = null; _trajData = null;
    },

    /* internal — SDS dropdown toggle + select */
    _toggleDd(axisKey) {
      // Scope to the active container (the compact + expanded boards share #bvDd-* ids).
      const dd = (_container || document).querySelector('#bvDd-' + axisKey);
      if (!dd) return;
      const wasOpen = dd.classList.contains('is-open');
      _closeAllDd();
      if (!wasOpen) {
        dd.classList.add('is-open');
        const t = dd.querySelector('.bv-dd-trigger');
        if (t) { t.classList.add('is-open'); t.setAttribute('aria-expanded', 'true'); }
      }
    },
    _selectDd(axisKey, value) {
      if (!_opts) return;
      const ratingParams = _opts.ratingParams || [];
      if (axisKey === 'x') {
        if (value === _yAxis) {
          const fb = ratingParams.find(p => p.id !== value); if (fb) _yAxis = fb.id;
        }
        _xAxis = value;
      } else {
        if (value === _xAxis) {
          const fb = ratingParams.find(p => p.id !== value); if (fb) _xAxis = fb.id;
        }
        _yAxis = value;
      }
      _closeAllDd();
      _render();
      // Let the host persist the axis selection (so compact + expanded views stay in sync).
      if (typeof _opts.onAxisChange === 'function') _opts.onAxisChange(_xAxis, _yAxis);
    },

    /* internal — avatar tooltip + click */
    _showTip(event, name, role, empId) {
      const tip = document.getElementById('bv-tip');
      if (!tip) return;
      tip.innerHTML = `<div class="name">${_esc(name)}</div>${role ? `<div class="meta">${_esc(role)}</div>` : ''}`;
      const r = event.currentTarget.getBoundingClientRect();
      tip.style.left = (r.left + r.width / 2) + 'px';
      tip.style.top  = (r.top - 8) + 'px';
      tip.style.transform = 'translate(-50%, -100%)';
      tip.classList.add('is-open');
    },
    _hideTip() {
      const tip = document.getElementById('bv-tip');
      if (tip) tip.classList.remove('is-open');
    },
    /* Trajectory avatar hover → cycle name (title) + N-grid position/archetype (meta). */
    _showTrajTip(event, cycle, position) {
      const tip = document.getElementById('bv-tip');
      if (!tip) return;
      tip.innerHTML = `<div class="name">${_esc(cycle)}</div>${position ? `<div class="meta">${_esc(position)}</div>` : ''}`;
      const r = event.currentTarget.getBoundingClientRect();
      tip.style.left = (r.left + r.width / 2) + 'px';
      tip.style.top  = (r.top - 8) + 'px';
      tip.style.transform = 'translate(-50%, -100%)';
      tip.classList.add('is-open');
    },
    _click(empId) {
      if (_opts && typeof _opts.onEmployeeClick === 'function') {
        const e = (_opts.employees || []).find(x => x.id === empId);
        if (e) _opts.onEmployeeClick(e);
      }
    },
    /* Avatar-group (cell) click → hand the whole cell to the host so it can open a side panel. */
    _openCell(key) {
      const cell = _cells[key];
      if (!cell || !cell.employees || !cell.employees.length) return;
      if (_opts && typeof _opts.onCellOpen === 'function') _opts.onCellOpen(cell);
    },
    /* Whole-cell click (compact panel) → host filters its table to this cell directly. */
    _clickCell(key) {
      const cell = _cells[key];
      if (!cell || !cell.employees || !cell.employees.length) return;
      if (_opts && typeof _opts.onCellClick === 'function') _opts.onCellClick(cell);
    }
  };

  global.BoxViewPanel = BV;
})(window);
