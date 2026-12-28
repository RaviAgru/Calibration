/**
 * comments-panel.js  v1.1
 * ─────────────────────────────────────────────────────────────────────────────
 * Self-contained Comments Panel for Calibration SDS.
 * Zero external dependencies beyond SDS CSS variables already loaded on pages.
 * Manages its own styles, DOM, and data store — never touches page code.
 *
 * ┌─ Add to any page ──────────────────────────────────────────────────────────┐
 * │  <script src="../shared/comments-panel.js"></script>                       │
 * └────────────────────────────────────────────────────────────────────────────┘
 *
 * ┌─ API ───────────────────────────────────────────────────────────────────────┐
 * │                                                                              │
 * │  // Mode 1 – View / add comments for an employee                             │
 * │  CommentsPanel.open({                                                        │
 * │    mode     : 'comments',                                                    │
 * │    cycleId  : 'cyc-eng',                                                     │
 * │    empId    : 'EMP-001',                                                     │
 * │    empName  : 'Sarah Chen',                                                  │
 * │    empImg   : 'path/to/avatar.jpg',  // optional                             │
 * │    lobbyName: 'Engineering IC L4-L5',// optional                             │
 * │    meImg    : 'path/to/me.jpg',      // optional — logged-in user avatar     │
 * │    meName   : 'Priya Sharma',        // optional — logged-in user name       │
 * │  });                                                                         │
 * │                                                                              │
 * │  // Mode 2 – Mandatory comment on rating change                              │
 * │  CommentsPanel.open({                                                        │
 * │    mode      : 'rating-change',                                              │
 * │    cycleId   : 'cyc-eng',                                                    │
 * │    empId     : 'EMP-001',                                                    │
 * │    empName   : 'Sarah Chen',                                                 │
 * │    empImg    : 'path/to/avatar.jpg',                                         │
 * │    paramLabel: 'Competency Overall',                                         │
 * │    oldValue  : 4,                                                            │
 * │    newValue  : 5,                                                            │
 * │    lobbyName : 'Engineering IC L4-L5',                                       │
 * │    meImg     : 'path/to/me.jpg',                                             │
 * │    meName    : 'Priya Sharma',                                               │
 * │    onConfirm : ({ reason, comment }) => { /* apply change *\/ },             │
 * │    onCancel  : () => {}   // optional                                        │
 * │  });                                                                         │
 * │                                                                              │
 * │  // Global fallback for logged-in user (set once on app init)                │
 * │  window.CP_ME = { name: 'Priya Sharma', img: 'https://…' };                 │
 * │                                                                              │
 * │  CommentsPanel.close();                                                      │
 * └──────────────────────────────────────────────────────────────────────────── ┘
 *
 * ┌─ Changing this component ───────────────────────────────────────────────────┐
 * │  All CSS  → edit _CSS constant below                                         │
 * │  All HTML → edit _render* functions below                                    │
 * │  All data → edit _store / _SEED below                                        │
 * │  Never need to open calibration-landing_Preview.html for panel changes.      │
 * └────────────────────────────────────────────────────────────────────────────-┘
 */
(function (global) {
  'use strict';

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 1 — SVG ICONS
  ═══════════════════════════════════════════════════════════════════════════ */
  const IC = {
    close    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    send     : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
    attach   : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
    reply    : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`,
    kebab    : `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>`,
    arrow    : `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`,
    chevron  : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    check    : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    bold     : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>`,
    italic   : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>`,
    underline: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg>`,
    bullets  : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>`,
    undo     : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
    redo     : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>`,
    file     : `<svg width="14" height="16" viewBox="0 0 14 16" fill="none"><path d="M8.5 1H2.5A1.5 1.5 0 0 0 1 2.5v11A1.5 1.5 0 0 0 2.5 15h9A1.5 1.5 0 0 0 13 13.5V5.5L8.5 1z" stroke="#ef4444" stroke-width="1.2" fill="#fee2e2"/><polyline points="8 1 8 6 13 6" stroke="#ef4444" stroke-width="1.2" fill="none"/></svg>`,
    eye      : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    download : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    xsmall   : `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    ai       : `<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 2C4.69 2 2 4.69 2 8s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6z" stroke="url(#cpAiGrad)" stroke-width="1.2"/><path d="M8 5v6M5 8h6" stroke="url(#cpAiGrad)" stroke-width="1.2" stroke-linecap="round"/><defs><linearGradient id="cpAiGrad" x1="2" y1="2" x2="14" y2="14"><stop stop-color="#7440f0"/><stop offset="1" stop-color="#ae79ff"/></linearGradient></defs></svg>`,
    bubble   : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    filter   : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
    search   : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    star     : `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2l2.95 5.98 6.6.96-4.77 4.65 1.13 6.57L12 17.27 6.09 20.36l1.13-6.57L2.45 9.14l6.6-.96L12 2.2z"/></svg>`,
    edit     : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  };

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 2 — CSS
  ═══════════════════════════════════════════════════════════════════════════ */
  const _CSS = `
/* ── Reset ── */
#cp-root, #cp-root * { box-sizing:border-box; }
#cp-root button, #cp-root input, #cp-root select, #cp-root textarea {
  font-family:var(--sds-font-family-darwin-sans,'DarwinSans','Segoe UI',sans-serif);
}

/* ── Backdrop ── */
#cp-backdrop {
  position:fixed; inset:0;
  background:rgba(32,32,32,0.22);
  z-index:798; opacity:0; pointer-events:none;
  transition:opacity 0.28s ease;
}
#cp-backdrop.cp-open { opacity:1; pointer-events:auto; }

/* ── Panel shell ── */
#cp-panel {
  position:fixed; top:0; right:0; bottom:0; width:760px; max-width:100vw;
  background:var(--sds-bg-neutralWhite-default,#fff);
  z-index:799; display:flex; flex-direction:column;
  transform:translateX(100%);
  transition:transform 0.28s cubic-bezier(0.22,1,0.36,1);
  box-shadow:-8px 0 32px rgba(32,32,32,0.14);
  font-family:var(--sds-font-family-darwin-sans,'DarwinSans','Segoe UI',sans-serif);
}
#cp-panel.cp-open { transform:translateX(0); }

/* ── Header (matches Figma 457-54973) ── */
.cp-header {
  flex:0 0 auto; display:flex; align-items:center; gap:12px;
  padding:14px 20px;
  border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
}
.cp-header-title {
  font-size:16px; font-weight:700;
  color:var(--sds-text-neutral-title,#131313);
  line-height:1.3; flex-shrink:0;
  display:flex; align-items:center; gap:6px;
}
.cp-header-count {
  display:inline-flex; align-items:center; justify-content:center;
  min-width:18px; height:18px; padding:0 6px;
  font-size:11px; font-weight:600; line-height:1;
  color:var(--sds-text-neutral-label,#4d4d4d);
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
  border-radius:9px;
}
.cp-header-emp {
  flex:1; min-width:0;
  display:flex; align-items:center; gap:8px;
  font-size:13px; color:var(--sds-text-neutral-label,#4d4d4d);
  overflow:hidden;
}
.cp-header-emp-text {
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.cp-header-emp-text strong {
  font-weight:600; color:var(--sds-text-neutral-title,#131313);
}
.cp-header-actions { display:flex; align-items:center; gap:2px; flex-shrink:0; }

/* ── In-header expanding search — the magnifier icon swaps for this 300px field,
   in place on the right. The title + employee name stay put; the flexible name
   element simply gives up the width the field needs. ── */
.cp-header-search { display:none; align-items:center; gap:8px;
  flex:0 0 300px; max-width:300px; min-width:0;
  height:36px; padding:0 6px 0 12px; border-radius:8px;
  border:1px solid var(--sds-border-neutralBlue-default,#0183ff);
  background:var(--sds-bg-neutralWhite-default,#fff); }
.cp-header-search > svg { width:16px; height:16px; flex-shrink:0; color:var(--sds-icon-neutral-ghost,#a6a6a6); }
.cp-header-search-input { flex:1; min-width:0; border:none; outline:none; background:transparent;
  font-family:inherit; font-size:13px; color:var(--sds-text-neutral-title,#202020); }
.cp-header-search-input::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }
.cp-header-search-x { flex-shrink:0; width:24px; height:24px; border:none; background:transparent;
  cursor:pointer; color:var(--sds-icon-neutral-default,#4d4d4d);
  display:flex; align-items:center; justify-content:center; border-radius:4px; }
.cp-header-search-x:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
/* While searching: only the toggle icon steps aside (it became the field);
   the title + employee name remain visible on the left. */
.cp-header.is-searching #cp-search-btn { display:none; }
.cp-header.is-searching .cp-header-search { display:flex; }

/* ── Filter menu (commenter filter) ── */
.cp-filter-wrap { position:relative; }
.cp-btn-icon.is-active {
  color:var(--sds-text-neutralBlue-active,#0183ff);
  background:var(--sds-bg-neutralBlue-light1,#eef5ff);
}
.cp-filter-menu {
  position:absolute; top:calc(100% + 6px); right:0;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:6px;
  box-shadow:0 6px 24px rgba(32,32,32,0.13);
  z-index:1000; min-width:260px; max-height:340px; overflow-y:auto;
  padding:4px 0; display:none;
}
.cp-filter-menu.is-open { display:block; }
.cp-filter-section {
  padding:6px 12px 4px;
  font-size:10px; font-weight:600; text-transform:uppercase; letter-spacing:.07em;
  color:var(--sds-text-neutral-ghost,#a6a6a6);
}
.cp-filter-item {
  display:flex; align-items:center; gap:10px;
  padding:8px 12px; cursor:pointer;
  font-size:13px; color:var(--sds-text-neutral-title,#131313);
  transition:background 0.1s;
}
.cp-filter-item:hover { background:var(--sds-bg-neutralGrey-hover,#f4f4f4); }
.cp-filter-item.is-selected {
  background:var(--sds-bg-neutralBlue-light1,#eef5ff);
  color:var(--sds-text-neutralBlue-active,#0183ff); font-weight:600;
}
.cp-filter-name {
  flex:1; min-width:0;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
/* SDS Counter — neutral variant (default) + brand variant (selected) */
.cp-filter-count {
  flex-shrink:0; min-width:20px; padding:1px 7px;
  font-size:11px; font-weight:600; line-height:16px; text-align:center;
  border-radius:9px;
  /* Neutral variant: dark text on light grey */
  color:var(--sds-text-neutral-label,#4d4d4d);
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
}
/* Brand variant — solid blue + white text on selected row */
.cp-filter-item.is-selected .cp-filter-count {
  color:#fff;
  background:var(--sds-bg-neutralBlue-active,#0183ff);
}
.cp-filter-divider { height:1px; background:var(--sds-border-neutralGrey-light2,#e9e9e9); margin:4px 0; }
.cp-btn-icon {
  background:none; border:none; cursor:pointer; padding:6px;
  color:var(--sds-icon-neutral-default,#4d4d4d);
  border-radius:4px; display:flex; align-items:center; justify-content:center;
  flex-shrink:0;
}
.cp-btn-icon:hover { background:var(--sds-bg-neutralGrey-hover,#e4e4e4); }

/* ── AI summary card (gradient + sparkle) ── */
.cp-ai { flex:0 0 auto; display:flex; gap:10px; align-items:flex-start;
  margin:14px 20px 0; padding:14px 16px; border-radius:14px;
  background:linear-gradient(100deg, #eaf0ff 0%, #f4f7ff 48%, #ece9ff 100%); }
.cp-ai__icon { flex:0 0 auto; width:22px; height:22px; margin-top:1px; }
.cp-ai__text { font-size:var(--sds-body-m-book-font-size,14px); line-height:1.6; color:var(--sds-text-neutral-title,#202020); }

/* ── Comment filter pills (All / Mentions you) ── */
.cp-pills { display:flex; gap:8px; flex-wrap:wrap; padding:2px 0 2px; }
.cp-pill { display:inline-flex; align-items:center; gap:6px; padding:5px 12px;
  border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-full,999px);
  background:var(--sds-bg-neutralWhite-default,#fff); cursor:pointer; font-family:inherit;
  font-size:12px; color:var(--sds-text-neutral-body,#4d4d4d); transition:background .12s, border-color .12s, color .12s; }
.cp-pill:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); border-color:var(--sds-text-neutral-label,#4d4d4d); }
.cp-pill.is-active { background:var(--sds-bg-primary-active,#202020); border-color:var(--sds-bg-primary-active,#202020); color:#fff; }
.cp-pill-count { font-weight:700; }

/* ── Search bar (filters comments by text / author / lobby) ── */
.cp-search { flex:0 0 auto; position:relative; display:flex; align-items:center; }
.cp-search > svg { position:absolute; left:12px; width:16px; height:16px; color:var(--sds-icon-neutral-ghost,#a6a6a6); pointer-events:none; }
.cp-search-input {
  width:100%; height:38px; padding:0 36px; border-radius:8px;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  background:var(--sds-bg-neutralGrey-light1,#fafafa); font-family:inherit; font-size:13px;
  color:var(--sds-text-neutral-title,#202020); outline:none;
  transition:border-color .12s, background .12s;
}
.cp-search-input::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }
.cp-search-input:focus { border-color:var(--sds-border-neutralBlue-default,#0183ff); background:var(--sds-bg-neutralWhite-default,#fff); }
.cp-search-clear {
  position:absolute; right:8px; width:22px; height:22px; border:none; background:transparent;
  cursor:pointer; color:var(--sds-icon-neutral-default,#4d4d4d);
  display:flex; align-items:center; justify-content:center; border-radius:4px;
}
.cp-search-clear:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
.cp-search-input:placeholder-shown ~ .cp-search-clear { display:none; }

/* Thread list container (separate from search/pills so search can update it without losing focus) */
.cp-list { display:flex; flex-direction:column; gap:24px; flex:1; }

/* @mention highlight inside comment text */
.cp-mention { color:var(--sds-text-neutralBlue-active,#0183ff); font-weight:500; }
.cp-mention--me { background:var(--sds-bg-neutralBlue-light1,#eef5ff); border-radius:3px; padding:0 3px; }

/* ── Avatar ── */
.cp-av {
  border-radius:50%; flex-shrink:0;
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
  background-size:cover; background-position:center;
  display:flex; align-items:center; justify-content:center;
  font-weight:600; color:#fff; user-select:none;
}

/* ── Compose area (input pinned at top, below header) ── */
.cp-compose {
  flex:0 0 auto; padding:14px 20px 14px;
  border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  background:var(--sds-bg-neutralWhite-default,#fff);
  display:flex; align-items:flex-start; gap:12px;
}

/* ── Scrollable body ── */
.cp-body {
  flex:1; overflow-y:auto; padding:12px 20px 20px;
  display:flex; flex-direction:column; gap:12px;
  scroll-behavior:smooth;
}

/* ── Empty state ── */
.cp-empty {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  flex:1; padding:48px 24px; text-align:center; gap:8px;
  color:var(--sds-text-neutral-ghost,#a6a6a6);
}
.cp-empty svg { opacity:0.35; }
.cp-empty-title { font-size:14px; font-weight:600; color:var(--sds-text-neutral-label,#4d4d4d); margin-top:4px; }
.cp-empty-hint  { font-size:12px; line-height:1.5; }

/* ── Comment card ── */
.cp-card {
  display:flex; align-items:flex-start; gap:12px;
  padding:10px 10px 6px;
  border-radius:6px;
  position:relative;
  transition:background 0.1s;
}
.cp-card:hover { background:var(--sds-bg-neutralGrey-light1,#fafafa); }
.cp-card:hover .cp-kebab { opacity:1; }
/* Author treatment is conveyed via inline badges beside the commenter name — NOT a
 * card background tint. A blue "you" badge for the current user; a golden "Final comment"
 * badge (★) for the HRBP's closing note. */
.cp-badge {
  display:inline-flex; align-items:center; gap:3px; flex-shrink:0;
  padding:1px 8px; border-radius:24px;
  font-size:10px; font-weight:700; line-height:1.6; white-space:nowrap;
}
.cp-badge--you   { background:var(--sds-bg-neutralBlue-light1,#eef5ff); color:var(--sds-text-neutralBlue-active,#0183ff); }
.cp-badge--final { background:#fbe6a3; color:#8a6512; text-transform:uppercase; letter-spacing:.04em; }
.cp-badge--final svg { width:11px; height:11px; }
/* "Edit" — SDS tertiary (text) button, pinned to the card's top-right corner (final comments only). */
.cp-final-edit-btn {
  position:absolute; top:8px; right:10px; z-index:1;
  display:inline-flex; align-items:center; gap:6px;
  height:28px; padding:0 10px; border:none; border-radius:var(--sds-border-radius-4,4px);
  background:transparent; color:var(--sds-text-neutral-label,#4d4d4d); cursor:pointer;
  font-family:inherit; font-size:13px; font-weight:600;
}
.cp-final-edit-btn:hover { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); color:var(--sds-text-neutral-title,#131313); }
.cp-final-edit-btn svg { width:13px; height:13px; }
/* Inline editor for a final comment — full-width box + SDS buttons */
.cp-final-edit { display:flex; flex-direction:column; gap:10px; margin-top:2px; }
.cp-final-edit-ta {
  width:100%; min-height:96px; resize:vertical; padding:10px 12px; box-sizing:border-box;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-4,4px); background:#fff;
  font-family:inherit; font-size:13px; line-height:1.5; color:var(--sds-text-neutral-body,#202020);
}
.cp-final-edit-ta:focus { outline:none; border-color:var(--sds-border-neutralBlue-active,#0183ff); box-shadow:0 0 0 2px rgba(1,131,255,0.12); }
.cp-final-edit-acts { display:flex; justify-content:flex-end; gap:8px; }
.cp-fe-cancel, .cp-fe-save {
  height:32px; padding:0 16px; border-radius:var(--sds-border-radius-4,4px); cursor:pointer;
  font-family:inherit; font-size:14px; font-weight:600; white-space:nowrap;
}
.cp-fe-cancel { background:var(--sds-bg-neutralWhite-default,#fff); border:1px solid var(--sds-border-primary-default,#c4c4c4); color:var(--sds-text-neutral-label,#4d4d4d); }
.cp-fe-cancel:hover { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
.cp-fe-save { background:var(--sds-bg-primary-active,#202020); border:1px solid var(--sds-bg-primary-active,#202020); color:#fff; }
.cp-fe-save:hover { background:#333; }

/* Non-functional "mark as final comment" checkbox (compose + rating-change card) */
.cp-final-check {
  display:inline-flex; align-items:center; gap:7px;
  font-size:12px; color:var(--sds-text-neutral-label,#4d4d4d);
  cursor:pointer; user-select:none;
}
.cp-final-check input { width:15px; height:15px; margin:0; cursor:pointer; accent-color:#caa42a; flex-shrink:0; }
.cp-final-check svg { width:13px; height:13px; color:#caa42a; flex-shrink:0; }
/* Sits below the editor box; only visible while the editor is open */
.cp-final-check--compose { display:none; padding:10px 2px 2px; }
.cp-editor.is-open ~ .cp-final-check--compose { display:inline-flex; }
.cp-final-check--rc { margin-left:auto; align-self:flex-start; }

.cp-card-body  { flex:1; min-width:0; display:flex; flex-direction:column; gap:6px; }
.cp-card-meta  { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.cp-card-meta-l{ display:flex; align-items:center; gap:8px; }
.cp-card-author{ font-size:13px; font-weight:600; color:var(--sds-text-neutral-title,#131313); }
.cp-card-time  { font-size:11px; color:var(--sds-text-neutral-ghost,#a6a6a6); white-space:nowrap; }

.cp-kebab {
  background:none; border:none; cursor:pointer; padding:2px 4px;
  color:var(--sds-icon-neutral-default,#4d4d4d); opacity:0;
  border-radius:2px; display:flex; align-items:center;
  transition:opacity 0.1s; flex-shrink:0;
}
.cp-kebab:hover { background:var(--sds-bg-neutralGrey-hover,#e4e4e4); opacity:1; }

/* ── Tags row ── */
.cp-tags { display:flex; flex-wrap:wrap; gap:6px; }
.cp-tag  {
  display:inline-flex; align-items:center; gap:4px;
  padding:3px 8px; border-radius:24px;
  background:var(--sds-bg-neutralGrey-light2,#f6f6f6);
  font-size:11px; color:var(--sds-text-neutral-label,#4d4d4d);
  white-space:nowrap; line-height:1.4;
}
/* Lobby provenance tag — "in <lobby name>" */
.cp-tag-prefix { color:var(--sds-text-neutral-ghost,#a6a6a6); }
.cp-tag-lobby  { font-weight:600; color:var(--sds-text-neutral-title,#131313); }
.cp-tag-old  { font-weight:600; color:var(--sds-text-neutral-title,#131313); }
.cp-tag-arr  { color:var(--sds-text-neutral-ghost,#a6a6a6); margin:0 2px; display:flex; align-items:center; }
.cp-tag-new  { font-weight:600; color:var(--sds-text-feedback-error,#ff2323); }

/* ── Comment text ── */
.cp-card-text {
  font-size:13px; line-height:1.55;
  color:var(--sds-text-neutral-title,#131313);
  word-break:break-word;
}

/* ── SDS Attachment chip (used in posted comments) ── */
.cp-att {
  display:inline-flex; align-items:center; gap:8px;
  padding:6px 8px; border-radius:4px;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  background:var(--sds-bg-neutralWhite-default,#fff);
  font-size:12px; max-width:340px; margin-top:4px;
}
.cp-att-icon {
  width:22px; height:22px; border-radius:2px; flex-shrink:0;
  display:flex; align-items:center; justify-content:center;
  font-size:9px; font-weight:700; letter-spacing:.02em;
}
.cp-att-icon--pdf { background:var(--sds-bg-feedback-errorLow,#fee2e2);  color:var(--sds-text-feedback-error,#ef4444); }
.cp-att-icon--doc { background:var(--sds-bg-neutralBlue-light1,#dbeafe); color:#2563eb; }
.cp-att-icon--xls { background:#dcfce7; color:#16a34a; }
.cp-att-icon--ppt { background:#ffedd5; color:#ea580c; }
.cp-att-icon--img { background:#f3e8ff; color:#9333ea; }
.cp-att-icon--file{ background:var(--sds-bg-neutralGrey-light2,#f0f0f0); color:var(--sds-text-neutral-label,#4d4d4d); }
.cp-att-name {
  font-weight:600; color:var(--sds-text-neutral-title,#131313);
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0;
}
.cp-att-ext { color:var(--sds-text-neutral-ghost,#a6a6a6); flex-shrink:0; }
.cp-att-acts { display:flex; gap:2px; align-items:center; margin-left:6px; flex-shrink:0; }
.cp-att-btn {
  width:22px; height:22px; border-radius:2px; background:none; border:none; cursor:pointer;
  color:var(--sds-icon-neutral-default,#4d4d4d);
  display:flex; align-items:center; justify-content:center;
  transition:background 0.1s, color 0.1s;
}
.cp-att-btn:hover { background:var(--sds-bg-neutralGrey-hover,#e4e4e4); color:var(--sds-text-neutralBlue-active,#0183ff); }
.cp-att-btn--rm:hover { color:var(--sds-text-feedback-error,#ff2323); }

/* ── Reply button (SDS tertiary, inline width) ── */
.cp-reply-btn {
  align-self:flex-start;        /* don't stretch in column flex parent */
  display:inline-flex; align-items:center; gap:6px;
  background:none; border:none; cursor:pointer;
  padding:4px 10px; border-radius:4px;
  font-size:12px; font-weight:600; font-family:inherit;
  color:var(--sds-text-neutral-label,#4d4d4d);
  transition:background 0.1s, color 0.1s;
}
.cp-reply-btn:hover {
  background:var(--sds-bg-neutralGrey-hover,#e4e4e4);
  color:var(--sds-text-neutral-title,#131313);
}

/* ── Thread ── */
.cp-thread { position:relative; }
.cp-thread-line {
  position:absolute; left:27px;
  top:44px; bottom:56px;
  width:2px;
  background:var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:1px;
}
.cp-thread-replies { padding-left:56px; display:flex; flex-direction:column; }

/* ── Reply inline input ── */
.cp-reply-wrap {
  display:none; padding:6px 0 6px 56px;
}
.cp-reply-wrap.is-open { display:block; }
.cp-reply-row {
  display:flex; align-items:center; gap:10px;
}

/* ── Shared input box (compose + reply) ── */
.cp-inp-box {
  flex:1; min-width:0;
  display:flex; align-items:center; gap:0;
  height:40px; padding:0 6px 0 12px;
  background:#fff;
  border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6);
  border-radius:4px; cursor:text;
  transition:border-color 0.15s, box-shadow 0.15s;
}
.cp-inp-box:focus-within {
  border-color:var(--sds-border-neutralBlue-active,#0183ff);
  box-shadow:0 0 0 2px rgba(1,131,255,0.10);
}
.cp-inp-box input {
  flex:1; min-width:0; border:none; outline:none; background:transparent;
  font-size:14px; color:var(--sds-text-neutral-title,#131313);
}
.cp-inp-box input::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }
.cp-inp-acts { display:flex; align-items:center; gap:2px; flex-shrink:0; }

.cp-btn-attach {
  width:28px; height:28px; display:flex; align-items:center; justify-content:center;
  background:none; border:none; cursor:pointer; border-radius:3px;
  color:var(--sds-icon-neutral-default,#4d4d4d);
  transition:background 0.1s, color 0.1s;
}
.cp-btn-attach:hover { background:var(--sds-bg-neutralGrey-hover,#e4e4e4); color:var(--sds-text-neutral-title,#131313); }

.cp-btn-send {
  width:28px; height:28px; display:flex; align-items:center; justify-content:center;
  background:var(--sds-bg-primary-active,#202020); border:none; cursor:pointer;
  border-radius:3px; color:#fff;
  transition:background 0.12s;
}
.cp-btn-send:hover  { background:#333; }
.cp-btn-send:disabled { background:var(--sds-bg-neutralGrey-light2,#d6d6d6); cursor:default; }

/* ── Pending file chips ── */
.cp-pending-files { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px; }
/* When pending-files live inside editor foot, no bottom margin needed */
.cp-editor-foot .cp-pending-files { margin-bottom:0; }

/* ── Rich-text expanded editor ── */
.cp-editor {
  flex:1; min-width:0; display:none; flex-direction:column;
  background:#fff;
  border:1.5px solid var(--sds-border-neutralBlue-active,#0183ff);
  border-radius:4px;
  box-shadow:0 0 0 3px rgba(1,131,255,0.09);
  min-height:160px;
}
.cp-editor.is-open { display:flex; }

.cp-toolbar {
  display:flex; align-items:center; justify-content:space-between;
  padding:0 8px; height:34px; flex-shrink:0;
  border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  gap:6px;
}
.cp-tb-left { display:flex; align-items:center; gap:6px; flex:1; overflow:hidden; }
.cp-tb-group{ display:flex; align-items:center; gap:4px; }
.cp-tb-sep  { width:1px; height:16px; background:var(--sds-border-neutralGrey-light2,#e9e9e9); flex-shrink:0; }
.cp-tb-btn  {
  background:none; border:none; cursor:pointer;
  width:22px; height:22px; display:flex; align-items:center; justify-content:center;
  border-radius:2px; color:var(--sds-icon-neutral-default,#4d4d4d);
  font-size:11px; font-weight:700;
}
.cp-tb-btn:hover  { background:var(--sds-bg-neutralGrey-hover,#e4e4e4); }
.cp-tb-btn:active { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
.cp-tb-label { font-size:12px; font-weight:700; color:var(--sds-text-neutral-title,#131313); }
.cp-tb-ai {
  width:24px; height:24px; display:flex; align-items:center; justify-content:center;
  background:linear-gradient(135deg,rgba(116,64,240,.1),rgba(174,121,255,.1));
  border:none; cursor:pointer; border-radius:3px; flex-shrink:0;
}
.cp-tb-ai:hover { background:linear-gradient(135deg,rgba(116,64,240,.18),rgba(174,121,255,.18)); }

.cp-editor-area {
  flex:1; display:flex; flex-direction:column; padding:8px 12px 0; min-height:0;
}
.cp-editable {
  flex:1; outline:none; min-height:80px;
  font-size:14px; font-family:inherit; line-height:1.55;
  color:var(--sds-text-neutral-title,#131313);
  caret-color:var(--sds-border-neutralBlue-active,#0183ff);
}
.cp-editable:empty::before {
  content:attr(data-ph); pointer-events:none;
  color:var(--sds-text-neutral-ghost,#a6a6a6);
}
.cp-editor-foot {
  display:flex; align-items:flex-end; gap:8px;
  padding:6px 0 8px;
}
.cp-editor-foot-files { flex:1; min-width:0; }
/* margin-left:auto keeps actions on the right even when files area is empty/hidden */
.cp-editor-foot-acts { display:flex; align-items:center; gap:6px; flex-shrink:0; margin-left:auto; }

/* ── Rating Change card ── */
.cp-rc-card {
  padding:20px; margin:16px 20px;
  background:var(--sds-bg-neutralGrey-light2,#f6f6f6);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:var(--sds-border-radius-8,8px);
  flex-shrink:0;
  display:flex; flex-direction:column; gap:16px;
}
.cp-rc-who {
  display:flex; align-items:center; gap:10px;
}
.cp-rc-who-info { display:flex; flex-direction:column; gap:2px; }
.cp-rc-label {
  font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.05em;
  color:var(--sds-text-neutral-ghost,#a6a6a6);
}
.cp-rc-row   { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.cp-rc-param { font-size:15px; font-weight:700; color:var(--sds-text-neutral-title,#131313); }
.cp-rc-badges{ display:flex; align-items:center; gap:8px; }
.cp-rc-old {
  padding:3px 12px; border-radius:3px;
  background:var(--sds-bg-secondary-hover,#e9e9e9);
  font-size:15px; color:#131313; font-weight:600;
}
.cp-rc-new {
  padding:3px 12px; border-radius:3px;
  background:var(--sds-bg-feedback-errorlowHover,#ffd3d3);
  font-size:15px; color:#131313; font-weight:600;
}
.cp-rc-arr { color:var(--sds-text-neutral-ghost,#a6a6a6); display:flex; align-items:center; }

/* ── SDS-style custom dropdown (cp-dd) ── */
.cp-dd { position:relative; }
.cp-dd-trigger {
  width:100%; height:36px; padding:0 10px;
  border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6);
  border-radius:4px; background:#fff; cursor:pointer;
  font-family:inherit; font-size:14px;
  color:var(--sds-text-neutral-title,#131313);
  display:flex; align-items:center; justify-content:space-between; gap:6px;
  transition:border-color 0.15s, box-shadow 0.15s;
  text-align:left;
}
.cp-dd-trigger:hover { border-color:var(--sds-border-neutralGrey-active,#4d4d4d); }
.cp-dd-trigger.is-open {
  border-color:var(--sds-border-neutralBlue-active,#0183ff);
  box-shadow:0 0 0 2px rgba(1,131,255,0.10);
}
.cp-dd-trigger.is-error { border-color:var(--sds-border-feedback-errorHigh,#ff2323) !important; box-shadow:none; }
.cp-dd-trigger.is-placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }
.cp-dd-trigger-label { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.cp-dd-trigger-icon { flex-shrink:0; color:var(--sds-icon-neutral-default,#4d4d4d); transition:transform 0.15s; }
.cp-dd-trigger.is-open .cp-dd-trigger-icon { transform:rotate(180deg); }

.cp-dd-list {
  position:absolute; left:0; right:0; top:calc(100% + 4px);
  background:#fff;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:6px;
  box-shadow:0 6px 24px rgba(32,32,32,0.13);
  z-index:1000; display:none; max-height:260px; overflow-y:auto;
  padding:4px 0;
}
.cp-dd.is-open .cp-dd-list { display:block; }
.cp-dd-item {
  display:flex; align-items:center; gap:10px;
  padding:9px 14px; font-size:13px; cursor:pointer;
  color:var(--sds-text-neutral-title,#131313);
  transition:background 0.1s;
}
.cp-dd-item:hover { background:var(--sds-bg-neutralGrey-hover,#f4f4f4); }
.cp-dd-item.is-selected {
  background:var(--sds-bg-neutralBlue-light1,#eef5ff);
  color:var(--sds-text-neutralBlue-active,#0183ff); font-weight:600;
}
.cp-dd-item-check { width:14px; flex-shrink:0; color:var(--sds-text-neutralBlue-active,#0183ff); }

/* ── Form elements ── */
.cp-field { display:flex; flex-direction:column; gap:6px; }
.cp-field-label {
  font-size:12px; font-weight:600; color:var(--sds-text-neutral-label,#4d4d4d);
  display:flex; align-items:center; gap:2px;
}
.cp-required { color:var(--sds-text-feedback-error,#ff2323); }

.cp-rc-input {
  height:40px; width:100%; padding:0 12px;
  border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6);
  border-radius:4px; background:#fff; font-family:inherit; font-size:14px;
  color:var(--sds-text-neutral-title,#131313); outline:none;
  transition:border-color 0.15s;
}
.cp-rc-input:focus { border-color:var(--sds-border-neutralBlue-active,#0183ff); box-shadow:0 0 0 2px rgba(1,131,255,0.10); }
.cp-rc-input::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }

.cp-rc-actions { display:flex; align-items:center; gap:16px; flex-wrap:wrap; }
.cp-btn-primary {
  padding:8px 18px; border-radius:4px;
  background:var(--sds-bg-primary-active,#202020);
  color:#fff; border:none; cursor:pointer; font-family:inherit;
  font-size:14px; font-weight:600; white-space:nowrap;
  transition:background 0.12s;
}
.cp-btn-primary:hover    { background:#333; }
.cp-btn-primary:disabled { background:#b0b0b0; cursor:default; }
.cp-audit-note {
  font-size:11px; color:var(--sds-text-neutral-disabled,#a6a6a6); line-height:1.5; flex:1;
}

/* ── Section divider ── */
.cp-section {
  font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.06em;
  color:var(--sds-text-neutral-ghost,#a6a6a6); padding:16px 0 6px;
  border-top:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); margin-top:4px;
}

/* ── Animations ── */
.cp-new { animation:cpIn 0.25s ease; }
@keyframes cpIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }
`;

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 3 — DATA STORE
  ═══════════════════════════════════════════════════════════════════════════ */
  const _store = {};

  const _SEED = {
    'cyc-eng:EMP-001': [
      {
        id: 's-e001-final', author: 'Priya Sharma', authorImg: 'https://i.pravatar.cc/64?img=44',
        isMe: true, isFinal: true, lobbyName: 'Engineering — Staff & Above', ratingChange: null,
        text: 'Final calibration note for Arjun: a strong, consistent year — Competency and Skill both land at 5, reflecting the platform-migration leadership. Potential held at 4 with a clear path to L+1 next cycle. Thank you for the impact this year.',
        ts: Date.now() - 30 * 60000, attachments: [], replies: []
      },
      {
        id: 's-e001-1', author: 'Sarah Chen', authorImg: 'https://i.pravatar.cc/64?img=47',
        isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
        text: 'Strong performer this cycle. Consistently delivered on all milestones and demonstrated real leadership during the platform migration project. @Priya Sharma can you confirm before we publish?',
        ts: Date.now() - 8 * 3600000, attachments: [{ name: 'Q4_Review_Summary', ext: '.pdf' }],
        replies: [
          {
            id: 's-e001-1r1', author: 'Rajesh Kumar', authorImg: 'https://i.pravatar.cc/32?u=rajesh-k',
            isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
            text: 'Agreed. The migration was particularly impressive given the constraints.',
            ts: Date.now() - 6 * 3600000, attachments: [], replies: []
          }
        ]
      },
      {
        id: 's-e001-2', author: 'Rajesh Kumar', authorImg: 'https://i.pravatar.cc/32?u=rajesh-k',
        isMe: false, lobbyName: 'Engineering Staff',
        ratingChange: { paramLabel: 'Competency Overall', oldValue: 4, newValue: 5 },
        text: 'Adjusted upward after APAC cohort discussion. Peer benchmarking clearly supports a 5. @Priya Sharma flagging for your sign-off.',
        ts: Date.now() - 2 * 3600000, attachments: [], replies: []
      },
      {
        id: 's-e001-3', author: 'David Kim', authorImg: 'https://i.pravatar.cc/64?img=18',
        isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
        text: 'Pulling this into the Staff & Above lobby for committee review. The delivery record is strong, but I want to sanity-check potential against the M2/M3 cohort before we lock it.',
        ts: Date.now() - 4 * 3600000, attachments: [],
        replies: [
          {
            id: 's-e001-3r1', author: 'You', authorImg: '', isMe: true,
            lobbyName: 'Engineering Staff', ratingChange: null,
            text: 'Good call. I have attached the peer comparison — Arjun tracks top-quartile on delivery, mid-pack on stakeholder influence.',
            ts: Date.now() - 3.5 * 3600000, attachments: [{ name: 'Peer_Comparison_M2M3', ext: '.xlsx' }], replies: []
          }
        ]
      },
      {
        id: 's-e001-4', author: 'Aisha Iyer', authorImg: 'https://i.pravatar.cc/64?img=49',
        isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
        text: 'Flagging that promotion readiness is marked "Ready" but tenure-in-role is only 14 months. @Priya Sharma want to confirm we are comfortable before committee.',
        ts: Date.now() - 11 * 3600000, attachments: [], replies: []
      },
      {
        id: 's-e001-5', author: 'Sarah Chen', authorImg: 'https://i.pravatar.cc/64?img=47',
        isMe: false, lobbyName: 'Engineering Staff',
        ratingChange: { paramLabel: 'Potential', oldValue: 3, newValue: 4 },
        text: 'Raised potential after the architecture review. The redesign showed genuine systems thinking, not just clean execution.',
        ts: Date.now() - 14 * 3600000, attachments: [], replies: []
      },
      {
        id: 's-e001-6', author: 'Rajesh Kumar', authorImg: 'https://i.pravatar.cc/32?u=rajesh-k',
        isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
        text: 'Sharing the incident postmortem for context — Arjun owned the resolution end to end and kept stakeholders aligned throughout.',
        ts: Date.now() - 20 * 3600000, attachments: [{ name: 'Incident_Postmortem', ext: '.pdf' }], replies: []
      },
      {
        id: 's-e001-7', author: 'Kenji Tanaka', authorImg: 'https://i.pravatar.cc/64?img=33',
        isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
        text: 'Cross-checked against Finance partner feedback — no concerns from our side. @Priya Sharma all yours.',
        ts: Date.now() - 26 * 3600000, attachments: [], replies: []
      },
      {
        id: 's-e001-8', author: 'Olivia Park', authorImg: 'https://i.pravatar.cc/64?img=45',
        isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
        text: 'Curious how this compares to Sofia Romano — similar band, quite different strengths.',
        ts: Date.now() - 30 * 3600000, attachments: [],
        replies: [
          {
            id: 's-e001-8r1', author: 'Sarah Chen', authorImg: 'https://i.pravatar.cc/64?img=47',
            isMe: false, lobbyName: 'Engineering Staff', ratingChange: null,
            text: 'Sofia leads on stakeholder management, Arjun on technical depth. Both calibrate to a 4 overall in my view.',
            ts: Date.now() - 29 * 3600000, attachments: [], replies: []
          }
        ]
      },
      {
        id: 's-e001-9', author: 'You', authorImg: '', isMe: true,
        lobbyName: 'Engineering Staff', ratingChange: null,
        text: 'Locking my recommendation at Competency 5, Potential 4 pending committee sign-off. Evidence is attached in the threads above.',
        ts: Date.now() - 36 * 3600000, attachments: [], replies: []
      },
      {
        id: 's-e001-10', author: 'David Kim', authorImg: 'https://i.pravatar.cc/64?img=18',
        isMe: false, lobbyName: 'Engineering Staff',
        ratingChange: { paramLabel: 'Skill Overall', oldValue: 4, newValue: 5 },
        text: 'Bumping skill to 5 — the platform migration is exactly the kind of high-complexity delivery we reserve a 5 for. @Priya Sharma confirming alignment.',
        ts: Date.now() - 46 * 3600000, attachments: [], replies: []
      }
    ],
    'cyc-eng:EMP-003': [
      {
        id: 's-e003-1', author: 'Sarah Chen', authorImg: 'https://i.pravatar.cc/64?img=47',
        isMe: false, lobbyName: 'Engineering IC L4-L5',
        ratingChange: { paramLabel: 'Skill Overall', oldValue: 4, newValue: 5 },
        text: 'Exceptional technical depth in Q4. The architecture redesign single-handedly unblocked 3 downstream teams. @Priya Sharma — please review the outlier note before committee.',
        ts: Date.now() - 26 * 3600000, attachments: [], replies: []
      }
    ],
    'cyc-eng:EMP-015': [
      {
        id: 's-e015-1', author: 'You', authorImg: '', isMe: true,
        lobbyName: 'Engineering IC L4-L5', ratingChange: null,
        text: 'Flagged as a statistical outlier — 1.2 SD above peer group mean. Recommend committee review before finalising the rating.',
        ts: Date.now() - 3 * 3600000, attachments: [], replies: []
      }
    ]
  };

  Object.keys(_SEED).forEach(k => { _store[k] = JSON.parse(JSON.stringify(_SEED[k])); });

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 4 — UTILITIES
  ═══════════════════════════════════════════════════════════════════════════ */
  const _AV_COLORS = ['#6366f1','#8b5cf6','#ec4899','#14b8a6','#f59e0b','#0ea5e9','#10b981','#f97316','#3b82f6','#a78bfa'];

  function _avColor(name) {
    const n = (name || '?').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return _AV_COLORS[n % _AV_COLORS.length];
  }
  function _initials(name) {
    return (name || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  }
  function _av(img, name, size) {
    size = size || 32;
    const sz = `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px;`;
    if (img) return `<div class="cp-av" style="${sz}background-image:url('${img}');"></div>`;
    return `<div class="cp-av" style="${sz}background:${_avColor(name)};">${_initials(name)}</div>`;
  }
  function _esc(s) {
    const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML;
  }
  /* Display a numeric rating per the org-wide scale (number ↔ text label). */
  function _fmtR(v) { return (window.ORG && ORG.fmtRating) ? ORG.fmtRating(v) : String(v); }
  function _timeAgo(ts) {
    const d = Date.now() - ts;
    if (d < 60000)     return 'just now';
    if (d < 3600000)   return Math.floor(d / 60000) + ' min ago';
    if (d < 86400000)  return Math.floor(d / 3600000) + ' hrs ago';
    if (d < 604800000) return Math.floor(d / 86400000) + ' days ago';
    return new Date(ts).toLocaleDateString(undefined, { month:'short', day:'numeric' });
  }
  function _uid() { return 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6); }

  /** SDS attachment icon: type label + colour modifier from file extension */
  function _attIcon(ext) {
    const e = (ext || '').toLowerCase().replace(/^\./, '');
    const map = {
      pdf:  { label: 'PDF', mod: 'pdf' },
      doc:  { label: 'DOC', mod: 'doc' }, docx: { label: 'DOC', mod: 'doc' }, rtf: { label: 'DOC', mod: 'doc' }, txt: { label: 'TXT', mod: 'doc' },
      xls:  { label: 'XLS', mod: 'xls' }, xlsx: { label: 'XLS', mod: 'xls' }, csv: { label: 'CSV', mod: 'xls' },
      ppt:  { label: 'PPT', mod: 'ppt' }, pptx: { label: 'PPT', mod: 'ppt' },
      jpg:  { label: 'IMG', mod: 'img' }, jpeg: { label: 'IMG', mod: 'img' }, png: { label: 'IMG', mod: 'img' }, gif: { label: 'IMG', mod: 'img' }, svg: { label: 'SVG', mod: 'img' }, webp:{ label: 'IMG', mod: 'img' },
      zip:  { label: 'ZIP', mod: 'file' }, rar: { label: 'ZIP', mod: 'file' }
    };
    const m = map[e] || { label: e ? e.slice(0,3).toUpperCase() : 'FILE', mod: 'file' };
    return `<div class="cp-att-icon cp-att-icon--${m.mod}">${m.label}</div>`;
  }

  /** Returns the logged-in user { name, img } from opts → global fallback */
  function _me() {
    const o = _opts || {};
    const g = global.CP_ME || {};
    return {
      name: o.meName || g.name || 'You',
      img : o.meImg  || g.img  || ''
    };
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 5 — PENDING ATTACHMENTS STATE
  ═══════════════════════════════════════════════════════════════════════════ */
  let _pendingFiles = [];       // [{ name, ext }]   — main compose
  let _pendingReplyFiles = {};  // commentId → [{ name, ext }]
  let _attachTarget = { type: 'main', commentId: null };  // who clicked attach
  let _filterAuthor = null;     // null = show all, or author name string
  let _mentionFilter = false;   // false = All, true = only comments that @mention me
  let _searchTerm = '';         // free-text search over comment body / author / lobby
  let _searchOpen = false;      // is the header search bar expanded?
  let _editingId = null;        // id of the final comment currently being edited (edit is final-only)

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 6 — RENDER HELPERS
  ═══════════════════════════════════════════════════════════════════════════ */

  /* Purple AI sparkle — unique gradient id per panel so duplicate-id doesn't break the fill */
  function _aiSparkle(id) {
    return `<svg class="cp-ai__icon" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#6a4bff"/>
      </linearGradient></defs>
      <path d="M13.2 3.3l1.4 3.8 3.8 1.4-3.8 1.4-1.4 3.8-1.4-3.8-3.8-1.4 3.8-1.4z" fill="url(#${id})"/>
      <path d="M6.4 2.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" fill="url(#${id})"/>
    </svg>`;
  }

  /* Mention tokens for the logged-in user: full name, first name, and 'you'. */
  function _meMentionTokens() {
    const me = _me().name || 'You';
    const first = me.split(/\s+/)[0];
    return [me, first, 'you'].filter(Boolean).map(t => '@' + t.toLowerCase());
  }
  function _textMentionsMe(text) {
    if (!text) return false;
    const t = String(text).toLowerCase();
    return _meMentionTokens().some(tok => t.includes(tok));
  }
  /* A thread is relevant to "Mentions you" if the top comment OR any reply @mentions me. */
  function _threadMentionsMe(c) {
    if (_textMentionsMe(c.text)) return true;
    return (c.replies || []).some(r => _textMentionsMe(r.text));
  }
  /* Employee ids (for a cycle) whose comment threads @mention me — powers the
     host pages' "unread mentions" filter chip. Works whether or not the panel is open. */
  function _empIdsMentioningMe(cycleId) {
    const out = [];
    const prefix = (cycleId || '') + ':';
    Object.keys(_store).forEach(key => {
      if (key.indexOf(prefix) !== 0) return;
      if ((_store[key] || []).some(_threadMentionsMe)) out.push(key.slice(prefix.length));
    });
    return out;
  }
  function _filterByMention(coms) {
    return _mentionFilter ? coms.filter(_threadMentionsMe) : coms;
  }
  function _countMentioningMe(coms) {
    return coms.filter(_threadMentionsMe).length;
  }

  /* Free-text search — a thread is kept if its top comment OR any reply matches
   * on text, author, lobby, or rating-change parameter. Whole thread is retained
   * so replies keep their context. */
  function _searchComments(coms, term) {
    const q = (term || '').trim().toLowerCase();
    if (!q) return coms;
    const hit = c => !!(
      (c.text && c.text.toLowerCase().includes(q)) ||
      (c.author && c.author.toLowerCase().includes(q)) ||
      (c.lobbyName && c.lobbyName.toLowerCase().includes(q)) ||
      (c.ratingChange && c.ratingChange.paramLabel && c.ratingChange.paramLabel.toLowerCase().includes(q))
    );
    return coms.filter(c => hit(c) || (c.replies || []).some(hit));
  }

  /* Escape comment text, then highlight @mentions (mine get a stronger pill). */
  function _renderText(text) {
    let html = _esc(text);
    html = html.replace(/@([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?)/g, (m) => {
      const mine = _textMentionsMe(m);
      return `<span class="cp-mention${mine ? ' cp-mention--me' : ''}">${m}</span>`;
    });
    return html;
  }

  /* Concise, data-aware AI summary of the comment threads (hidden when there are none). */
  function _aiCommentSummary(coms, opts) {
    if (!coms.length) return '';
    const total = coms.reduce((n, c) => n + 1 + (c.replies ? c.replies.length : 0), 0);
    const people = new Set();
    coms.forEach(c => { people.add(c.isMe ? 'You' : c.author); (c.replies || []).forEach(r => people.add(r.isMe ? 'You' : r.author)); });
    const blob = coms.map(c => (c.text || '') + ' ' + (c.replies || []).map(r => r.text).join(' ')).join(' ').toLowerCase();
    const positive = /(strong|exceptional|impressive|leadership|delivered|unblocked|depth|consistent)/.test(blob);
    const rc = coms.some(c => c.ratingChange) || /adjust|raised|upward|benchmark/.test(blob);
    const flag = /outlier|flag|committee|review before|recommend/.test(blob);
    const emp = opts && opts.empName ? opts.empName : 'this employee';
    let s = positive
      ? `Reviewers are broadly aligned that ${emp} performed strongly this cycle — citing consistent delivery and leadership.`
      : `${total} note${total > 1 ? 's' : ''} from ${people.size} reviewer${people.size > 1 ? 's' : ''} on ${emp}'s performance.`;
    if (rc)   s += ` The main thread is the rating adjustment, with peer benchmarking offered in support.`;
    if (flag) s += ` One reviewer flagged a possible outlier and asked for committee review before finalising.`;
    return s;
  }
  function _renderAiSummary(text) {
    if (!text) return '';
    return `<div class="cp-ai">${_aiSparkle('cpAiSpark')}<div class="cp-ai__text">${_esc(text)}</div></div>`;
  }

  /* All / Mentions-you pill row. Counts reflect threads (not individual replies)
   * and are computed from the already search-filtered set so they stay accurate. */
  function _renderPills(allComs) {
    const allN = allComs.length;
    const mineN = _countMentioningMe(allComs);
    return `<div class="cp-pills" id="cp-pills">
      <button class="cp-pill${!_mentionFilter ? ' is-active' : ''}" onclick="CommentsPanel._setMentionFilter(false)">All <span class="cp-pill-count">${allN}</span></button>
      <button class="cp-pill${_mentionFilter ? ' is-active' : ''}" onclick="CommentsPanel._setMentionFilter(true)">Mentions you <span class="cp-pill-count">${mineN}</span></button>
    </div>`;
  }

  /* Search input — clear button auto-hides via :placeholder-shown so typing
   * never rebuilds the input (focus + caret stay put). */
  function _renderSearch() {
    return `<div class="cp-search">
      ${IC.search}
      <input id="cp-search" class="cp-search-input" type="text" placeholder="Search comments"
        value="${_esc(_searchTerm)}" oninput="CommentsPanel._onSearch(this.value)" aria-label="Search comments" />
      <button class="cp-search-clear" onclick="CommentsPanel._clearSearch()" aria-label="Clear search">${IC.close}</button>
    </div>`;
  }

  /* The thread list (or the right empty state) — shared by full render + live search update. */
  function _listBodyHTML(filtered, allComs, opts) {
    if (!allComs.length) {
      return `<div class="cp-empty">${IC.bubble}
        <div class="cp-empty-title">No comments yet</div>
        <div class="cp-empty-hint">Be the first to add a note${opts && opts.empName ? ` about <strong>${_esc(opts.empName)}</strong>` : ''}.</div>
      </div>`;
    }
    if (!filtered.length) {
      const title = _searchTerm ? 'No comments match your search'
        : (_mentionFilter ? 'No comments mention you' : 'No matching comments');
      return `<div class="cp-empty">${IC.bubble}
        <div class="cp-empty-title">${title}</div>
        <div class="cp-empty-hint">Try a different search or switch back to <strong>All</strong>.</div>
      </div>`;
    }
    return filtered.map(c => `<div class="cp-new">${_renderThread(c)}</div>`).join('');
  }

  /* Live update of the pills + list only (search input untouched → keeps focus). */
  function _applyFilters() {
    if (!_opts) return;
    const key = `${_opts.cycleId}:${_opts.empId}`;
    const allComs = [...(_store[key] || [])].sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const searched = _searchComments(allComs, _searchTerm);
    const filtered = _filterByMention(_filterByAuthor(searched, _filterAuthor));
    const pillsEl = document.getElementById('cp-pills');
    if (pillsEl) pillsEl.outerHTML = _renderPills(searched);
    const listEl = document.getElementById('cp-list');
    if (listEl) listEl.innerHTML = _listBodyHTML(filtered, allComs, _opts);
  }

  function _renderTags(c) {
    const parts = [];
    if (c.lobbyName) {
      // "in <Lobby Name>" — surfaces lobby provenance to admins/cycle viewers
      parts.push(`<span class="cp-tag" title="Comment added from this lobby">
        <span class="cp-tag-prefix">in</span>
        <span class="cp-tag-lobby">${_esc(c.lobbyName)}</span>
      </span>`);
    }
    if (c.ratingChange) {
      const rc = c.ratingChange;
      parts.push(`<span class="cp-tag">
        <span>${_esc(rc.paramLabel)} :</span>
        <span class="cp-tag-old">${_esc(_fmtR(rc.oldValue))}</span>
        <span class="cp-tag-arr">${IC.arrow}</span>
        <span class="cp-tag-new">${_esc(_fmtR(rc.newValue))}</span>
      </span>`);
    }
    return parts.length ? `<div class="cp-tags">${parts.join('')}</div>` : '';
  }

  function _renderFiles(attachments) {
    return (attachments || []).map(f => `
      <div class="cp-att">
        ${_attIcon(f.ext)}
        <span class="cp-att-name">${_esc(f.name)}</span><span class="cp-att-ext">${_esc(f.ext || '')}</span>
        <div class="cp-att-acts">
          <button class="cp-att-btn" title="View" onclick="event.stopPropagation()">${IC.eye}</button>
          <button class="cp-att-btn" title="Download" onclick="event.stopPropagation()">${IC.download}</button>
        </div>
      </div>`).join('');
  }

  function _renderCard(c, opts) {
    opts = opts || {};
    const tags  = _renderTags(c);
    const files = _renderFiles(c.attachments);
    const safeId = _esc(c.id);
    const me = _me();

    // Treat any comment whose author matches the logged-in user as "You",
    // even if the stored isMe flag is false (e.g. seeded data).
    const isMe = !!c.isMe || (c.author === me.name);
    const isFinal = !!c.isFinal;
    const authorImg  = isMe ? me.img : c.authorImg;
    const authorName = isMe ? me.name : c.author;
    // Author treatment is shown via inline badges beside the name (no card tint).
    // Final wins: a "mine" final note shows only the golden badge, not the blue "you".
    const youBadge   = (isMe && !isFinal) ? '<span class="cp-badge cp-badge--you">you</span>' : '';
    const finalBadge = isFinal ? `<span class="cp-badge cp-badge--final">${IC.star} Final comment</span>` : '';

    // Edit is available for FINAL comments only (the author's closing note).
    const isEditing = isFinal && _editingId === c.id;

    // Body text — swaps to an inline editor while a final comment is being edited.
    const textBlock = isEditing
      ? `<div class="cp-final-edit">
           <textarea class="cp-final-edit-ta" id="cp-fe-${safeId}"
             onkeydown="if(event.key==='Escape'){CommentsPanel._cancelFinalEdit();}">${_esc(c.text)}</textarea>
           <div class="cp-final-edit-acts">
             <button class="cp-fe-cancel" onclick="CommentsPanel._cancelFinalEdit()">Cancel</button>
             <button class="cp-fe-save" onclick="CommentsPanel._saveFinal('${safeId}')">Save</button>
           </div>
         </div>`
      : `<div class="cp-card-text">${_renderText(c.text)}</div>`;

    // Avatar + body row (identical for normal and final comments so "You" lines up
    // with the avatar). For final comments this row is wrapped under the badge.
    const cardInner = `
      ${_av(authorImg, authorName)}
      <div class="cp-card-body">
        <div class="cp-card-meta">
          <div class="cp-card-meta-l">
            <span class="cp-card-author">${_esc(authorName)}</span>
            ${youBadge}${finalBadge}
            <span class="cp-card-time">${_timeAgo(c.ts)}</span>
          </div>
        </div>
        ${tags}
        ${textBlock}
        ${files ? `<div>${files}</div>` : ''}
        ${(!opts.hideReply && !isEditing) ? `<button class="cp-reply-btn" onclick="CommentsPanel._toggleReply('${safeId}')">${IC.reply} Reply</button>` : ''}
      </div>`;

    // "Edit" affordance — final comments only, the author's own, and not already editing.
    const finalEditBtn = (isFinal && isMe && !isEditing)
      ? `<button class="cp-final-edit-btn" onclick="CommentsPanel._editFinal('${safeId}')" title="Edit final comment">${IC.edit} Edit</button>`
      : '';

    return `
    <div class="cp-card${isFinal ? ' is-final' : ''}">
      ${finalEditBtn}${cardInner}
    </div>
    ${!opts.hideReply ? `
    <div class="cp-reply-wrap" id="cp-rw-${safeId}">
      <div class="cp-reply-row" style="align-items:flex-start;">
        ${_av(me.img, me.name, 24)}
        <div style="flex:1;min-width:0;">
          <div class="cp-pending-files" id="cp-rpf-${safeId}" style="display:none;"></div>
          <div class="cp-inp-box" style="height:36px;">
            <input type="text" id="cp-ri-${safeId}" placeholder="Write a reply…" style="font-size:13px;"
              onkeydown="if(event.key==='Enter'){CommentsPanel._submitReply('${safeId}','cp-ri-${safeId}');}" />
            <div class="cp-inp-acts">
              <button class="cp-btn-attach" title="Attach file" onclick="CommentsPanel._triggerAttach('reply','${safeId}')">${IC.attach}</button>
              <button class="cp-btn-send" style="width:24px;height:24px;" onclick="CommentsPanel._submitReply('${safeId}','cp-ri-${safeId}')">${IC.send}</button>
            </div>
          </div>
        </div>
      </div>
    </div>` : ''}`;
  }

  function _renderThread(c) {
    const replies = c.replies || [];
    if (!replies.length) return `<div>${_renderCard(c)}</div>`;
    return `
    <div class="cp-thread">
      <div class="cp-thread-line"></div>
      <div>${_renderCard(c)}</div>
      <div class="cp-thread-replies">
        ${replies.map(r => `<div>${_renderCard(r, { hideReply: true })}</div>`).join('')}
      </div>
    </div>`;
  }

  /** Compose area — pinned at top for comments mode */
  function _renderCompose() {
    const me = _me();
    return `
    <div class="cp-compose">
      ${_av(me.img, me.name)}
      <div style="flex:1;min-width:0;">
        <!-- Collapsed single-line -->
        <div class="cp-inp-box" id="cp-inp-collapsed">
          <input type="text" id="cp-main-inp"
            placeholder="Type your comment…"
            onfocus="CommentsPanel._expandEditor()"
            onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();CommentsPanel._submit();}"
          />
          <div class="cp-inp-acts">
            <button class="cp-btn-attach" title="Attach file" onclick="CommentsPanel._triggerAttach('main')">${IC.attach}</button>
            <button class="cp-btn-send" id="cp-main-send" onclick="event.stopPropagation();CommentsPanel._submit();">${IC.send}</button>
          </div>
        </div>
        <!-- Expanded rich editor (hidden initially) -->
        <div class="cp-editor" id="cp-main-editor">
          <div class="cp-toolbar">
            <div class="cp-tb-left">
              <div class="cp-tb-group"><span class="cp-tb-label">T</span></div>
              <div class="cp-tb-sep"></div>
              <div class="cp-tb-group">
                <button class="cp-tb-btn" title="Bold"      onclick="CommentsPanel._fmt('bold')">${IC.bold}</button>
                <button class="cp-tb-btn" title="Italic"    onclick="CommentsPanel._fmt('italic')">${IC.italic}</button>
                <button class="cp-tb-btn" title="Underline" onclick="CommentsPanel._fmt('underline')">${IC.underline}</button>
              </div>
              <div class="cp-tb-sep"></div>
              <div class="cp-tb-group">
                <button class="cp-tb-btn" title="Undo" onclick="CommentsPanel._fmt('undo')">${IC.undo}</button>
                <button class="cp-tb-btn" title="Redo" onclick="CommentsPanel._fmt('redo')">${IC.redo}</button>
              </div>
              <div class="cp-tb-sep"></div>
              <div class="cp-tb-group">
                <button class="cp-tb-btn" title="Bullet list" onclick="CommentsPanel._fmt('insertUnorderedList')">${IC.bullets}</button>
              </div>
            </div>
            <button class="cp-tb-ai" title="AI assist (coming soon)" onclick="event.stopPropagation()">${IC.ai}</button>
          </div>
          <div class="cp-editor-area">
            <div class="cp-editable" id="cp-editable" contenteditable="true"
              data-ph="Type your comment…"
              onkeydown="if(event.key==='Escape'){CommentsPanel._collapseEditor();return;}"
            ></div>
            <div class="cp-editor-foot">
              <div class="cp-editor-foot-files cp-pending-files" id="cp-pending-files" style="display:none;"></div>
              <div class="cp-editor-foot-acts">
                <button class="cp-btn-attach" title="Attach file" onclick="CommentsPanel._triggerAttach('main')">${IC.attach}</button>
                <button class="cp-btn-send" onclick="CommentsPanel._submit()">${IC.send}</button>
              </div>
            </div>
          </div>
        </div>
        <!-- Final-comment checkbox lives BELOW the editor box, shown only while it's open -->
        <label class="cp-final-check cp-final-check--compose">
          <input type="checkbox" />
          ${IC.star}<span>Mark as final comment for the employee</span>
        </label>
      </div>
    </div>`;
  }

  /** SDS-style custom dropdown for rating-change reason */
  const _RC_REASONS = [
    { value: 'calibration-consensus', label: 'Calibration consensus adjustment' },
    { value: 'manager-input',         label: 'Manager calibration input'         },
    { value: 'hr-calibration',        label: 'HR calibration'                    },
    { value: 'peer-feedback',         label: 'Peer feedback incorporation'       },
    { value: 'data-correction',       label: 'Data correction'                   },
    { value: 'other',                 label: 'Other'                             },
  ];
  let _ddValue = '';   // current selected reason value

  function _renderReasonDropdown() {
    const selected = _RC_REASONS.find(r => r.value === _ddValue);
    const labelText = selected ? selected.label : 'Select Reason';
    const isPlaceholder = !selected;
    return `
    <div class="cp-dd" id="cp-rc-dd">
      <button type="button"
        class="cp-dd-trigger${isPlaceholder ? ' is-placeholder' : ''}"
        id="cp-dd-trigger"
        onclick="CommentsPanel._toggleDd()"
        aria-haspopup="listbox"
        aria-expanded="false">
        <span class="cp-dd-trigger-label">${_esc(labelText)}</span>
        <span class="cp-dd-trigger-icon">${IC.chevron}</span>
      </button>
      <div class="cp-dd-list" id="cp-dd-list" role="listbox">
        ${_RC_REASONS.map(r => `
          <div class="cp-dd-item${_ddValue === r.value ? ' is-selected' : ''}"
            role="option"
            aria-selected="${_ddValue === r.value}"
            data-value="${_esc(r.value)}"
            onclick="CommentsPanel._selectDd('${_esc(r.value)}','${_esc(r.label)}')">
            <span class="cp-dd-item-check">${_ddValue === r.value ? IC.check : ''}</span>
            ${_esc(r.label)}
          </div>`).join('')}
      </div>
    </div>`;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 7 — FULL PANEL RENDERS
  ═══════════════════════════════════════════════════════════════════════════ */

  /** Walk all comments + replies and aggregate per-author counts.
   *  "You" (the current user) is always pinned to the top, even with 0 count. */
  function _authorIndex(coms) {
    const me = _me();
    const map = new Map();
    function walk(c) {
      const key = c.author || 'Unknown';
      if (!map.has(key)) {
        map.set(key, {
          name: c.author, img: c.authorImg, count: 0,
          isMe: !!c.isMe || (c.author === me.name)
        });
      }
      const entry = map.get(key);
      entry.count++;
      if (c.isMe) entry.isMe = true;
      // Prefer a stored image if seed had one
      if (!entry.img && c.authorImg) entry.img = c.authorImg;
      (c.replies || []).forEach(walk);
    }
    coms.forEach(walk);

    // Always ensure "You" appears even with 0 comments
    let meEntry = Array.from(map.values()).find(a => a.isMe);
    if (!meEntry) {
      meEntry = { name: me.name, img: me.img, count: 0, isMe: true };
      map.set('__me__', meEntry);
    } else {
      // Use the actual me avatar (overrides any stored authorImg)
      meEntry.img = me.img || meEntry.img;
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.isMe !== b.isMe) return a.isMe ? -1 : 1;
      if (a.count !== b.count) return b.count - a.count;
      return (a.name || '').localeCompare(b.name || '');
    });
    return list;
  }

  /** Filter a comment list by author name. Threads keep their parent if any reply matches. */
  function _filterByAuthor(coms, authorName) {
    if (!authorName) return coms;
    const result = [];
    for (const c of coms) {
      if (c.author === authorName) {
        result.push(c);   // include the whole thread when parent matches
      } else if (c.replies && c.replies.some(r => r.author === authorName)) {
        result.push(Object.assign({}, c, {
          replies: c.replies.filter(r => r.author === authorName)
        }));
      }
    }
    return result;
  }

  /** Filter menu UI — All comments / Mentions me (drives the mention filter). */
  function _renderFilterMenu(coms) {
    const allN  = coms.length;
    const mineN = _countMentioningMe(coms);
    return `
    <div class="cp-filter-menu" id="cp-filter-menu" role="menu">
      <div class="cp-filter-section">Filter by</div>
      <div class="cp-filter-item${!_mentionFilter ? ' is-selected' : ''}"
        onclick="CommentsPanel._setMentionFilter(false)">
        <span class="cp-filter-name">All comments</span>
        <span class="cp-filter-count">${allN}</span>
      </div>
      <div class="cp-filter-item${_mentionFilter ? ' is-selected' : ''}"
        onclick="CommentsPanel._setMentionFilter(true)">
        <span class="cp-filter-name">Mentions me</span>
        <span class="cp-filter-count">${mineN}</span>
      </div>
    </div>`;
  }

  /** Shared "Comments [count] · Name · Role [filter] [close]" header used by both
   *  the plain comments view and the rating-change view, so users see a consistent
   *  panel chrome regardless of how the panel was opened. */
  function _renderSharedHeader(opts, allComs, isFiltering) {
    const total = allComs.reduce((n, c) => n + 1 + (c.replies ? c.replies.length : 0), 0);
    const roleSuffix = opts.empRole ? ` · ${_esc(opts.empRole)}` : '';
    return `
    <div class="cp-header${_searchOpen ? ' is-searching' : ''}">
      <div class="cp-header-title">
        <span>Comments</span>
        ${total ? `<span class="cp-header-count">${total}</span>` : ''}
      </div>
      <div class="cp-header-emp">
        ${_av(opts.empImg, opts.empName, 24)}
        <span class="cp-header-emp-text"><strong>${_esc(opts.empName)}</strong>${roleSuffix}</span>
      </div>
      <div class="cp-header-search" id="cp-header-search">
        ${IC.search}
        <input id="cp-search" class="cp-header-search-input" type="text" placeholder="Search comments"
          value="${_esc(_searchTerm)}" oninput="CommentsPanel._onSearch(this.value)" aria-label="Search comments" />
        <button class="cp-header-search-x" onclick="CommentsPanel._toggleSearch()" aria-label="Close search">${IC.close}</button>
      </div>
      <div class="cp-header-actions">
        <button class="cp-btn-icon" id="cp-search-btn"
          title="Search comments"
          onclick="CommentsPanel._toggleSearch();"
          aria-label="Search comments">${IC.search}</button>
        <button class="cp-btn-icon" onclick="CommentsPanel.close()" aria-label="Close">${IC.close}</button>
      </div>
    </div>`;
  }

  function _renderComments(opts) {
    const key      = `${opts.cycleId}:${opts.empId}`;
    const rawComs  = _store[key] || [];
    // Display top-level comments newest-first (replies remain chronological within each thread).
    const allComs  = [...rawComs].sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const searched = _searchComments(allComs, _searchTerm);
    const filtered = _filterByMention(_filterByAuthor(searched, _filterAuthor));
    const isFiltering = _mentionFilter;

    const header = _renderSharedHeader(opts, allComs, isFiltering);
    const listBody = _listBodyHTML(filtered, allComs, opts);

    // Once a final comment is posted, the thread is closed — hide the top compose box
    // (the final comment is the closing note; no further top-level comments are added).
    const hasFinal = allComs.some(c => c.isFinal || (c.replies || []).some(r => r.isFinal));
    const composeHTML = hasFinal ? '' : _renderCompose();

    // Header (with inline expanding search) → compose → scrollable list
    return `${header}${composeHTML}<div class="cp-body" id="cp-body"><div class="cp-list" id="cp-list">${listBody}</div></div>`;
  }

  function _renderRatingChange(opts) {
    const key  = `${opts.cycleId}:${opts.empId}`;
    const rawComs = _store[key] || [];
    const coms = [...rawComs].sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const me   = _me();
    const isFiltering = _mentionFilter;

    // Same header as plain comments view — only the body below differs.
    const header = _renderSharedHeader(opts, coms, isFiltering);

    const rcCard = `
    <div class="cp-rc-card">
      <div class="cp-rc-who">
        ${_av(me.img, me.name, 36)}
        <div class="cp-rc-who-info">
          <div class="cp-rc-label">Rating Update</div>
          <div class="cp-rc-row">
            <span class="cp-rc-param">${_esc(opts.paramLabel)}</span>
            <div class="cp-rc-badges">
              <span class="cp-rc-old">${_esc(_fmtR(opts.oldValue))}</span>
              <span class="cp-rc-arr">${IC.arrow}</span>
              <span class="cp-rc-new">${_esc(_fmtR(opts.newValue))}</span>
            </div>
          </div>
        </div>
        <label class="cp-final-check cp-final-check--rc">
          <input type="checkbox" />
          ${IC.star}<span>Mark as final comment</span>
        </label>
      </div>

      <div class="cp-field">
        <label class="cp-field-label">
          Reason <span class="cp-required">*</span>
        </label>
        ${_renderReasonDropdown()}
      </div>

      <div class="cp-field">
        <input class="cp-rc-input" id="cp-rc-comment"
          type="text" placeholder="Add a comment (optional)" />
      </div>

      <div class="cp-rc-actions">
        <button class="cp-btn-primary" id="cp-rc-confirm-btn" onclick="CommentsPanel._confirmRc()">
          Update Rating
        </button>
        <span class="cp-audit-note">Rating change will be recorded in the audit log.</span>
      </div>
    </div>`;

    // Apply the same search + author + mention filters as the plain comments view.
    const searched = _searchComments(coms, _searchTerm);
    const filteredComs = _filterByMention(_filterByAuthor(searched, _filterAuthor));
    const prevSection = coms.length ? `
      <div class="cp-section">Previous Comments</div>
      <div class="cp-list" id="cp-list">${_listBodyHTML(filteredComs, coms, opts)}</div>
    ` : '';

    return `${header}<div class="cp-body" id="cp-body">${rcCard}${prevSection}</div>`;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 8 — DOM BOOTSTRAP
  ═══════════════════════════════════════════════════════════════════════════ */

  function _boot() {
    if (document.getElementById('cp-root')) return;

    const style = document.createElement('style');
    style.id = 'cp-styles';
    style.textContent = _CSS;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'cp-root';
    root.innerHTML = `
      <div id="cp-backdrop"></div>
      <input type="file" id="cp-file-input" multiple style="display:none;position:absolute;">
      <aside id="cp-panel" role="complementary" aria-label="Comments"></aside>`;
    document.body.appendChild(root);

    document.getElementById('cp-backdrop').addEventListener('click', () => CP.close());
    document.addEventListener('keydown', e => { if (e.key === 'Escape') CP.close(); });

    // File input change
    document.getElementById('cp-file-input').addEventListener('change', function () {
      CP._handleFiles(this.files);
      this.value = '';
    });

    // Close dropdown on outside click
    document.addEventListener('click', _closeDdOutside);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 9 — STATE
  ═══════════════════════════════════════════════════════════════════════════ */
  let _opts = null;

  /* Dropdown outside-click handler */
  function _closeDdOutside(e) {
    const dd = document.getElementById('cp-rc-dd');
    if (dd && !dd.contains(e.target)) {
      dd.classList.remove('is-open');
      const trigger = document.getElementById('cp-dd-trigger');
      if (trigger) { trigger.classList.remove('is-open'); trigger.setAttribute('aria-expanded','false'); }
    }
    // Also close the filter menu if click is outside
    const menu = document.getElementById('cp-filter-menu');
    const btn  = document.getElementById('cp-filter-btn');
    if (menu && menu.classList.contains('is-open')
        && !menu.contains(e.target)
        && (!btn || !btn.contains(e.target))) {
      menu.classList.remove('is-open');
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     SECTION 10 — PUBLIC + INTERNAL API
  ═══════════════════════════════════════════════════════════════════════════ */
  const CP = {

    /* ── Employees (in a cycle) with comment threads that @mention me ──
       Returns an array of employee ids. Host pages use it for the
       "unread mentions" filter chip. */
    empIdsMentioningMe(cycleId) { return _empIdsMentioningMe(cycleId); },

    /* ── Open ── */
    open(opts) {
      _boot();
      // Preserve the filter selection across re-renders for the same employee.
      const sameEmp = _opts && _opts.cycleId === opts.cycleId && _opts.empId === opts.empId;
      _opts = Object.assign({}, opts);
      _pendingFiles = [];
      _pendingReplyFiles = {};
      _attachTarget = { type: 'main', commentId: null };
      _ddValue = '';
      if (!sameEmp) { _filterAuthor = null; _mentionFilter = false; _searchTerm = ''; _searchOpen = false; }

      const key = `${opts.cycleId}:${opts.empId}`;
      if (!_store[key]) _store[key] = [];

      const panel = document.getElementById('cp-panel');
      panel.innerHTML = opts.mode === 'rating-change'
        ? _renderRatingChange(opts)
        : _renderComments(opts);

      document.getElementById('cp-backdrop').classList.add('cp-open');
      panel.classList.add('cp-open');

      // Only auto-focus the rating-change comment input (a secondary field).
      // The main compose input must stay in its default collapsed state
      // until the user clicks/focuses it — focusing it triggers _expandEditor.
      if (opts.mode === 'rating-change') {
        setTimeout(() => {
          const el = panel.querySelector('#cp-rc-comment');
          if (el) el.focus();
        }, 300);
      }
    },

    /* ── Close ── */
    close(confirmed) {
      const panel    = document.getElementById('cp-panel');
      const backdrop = document.getElementById('cp-backdrop');
      if (!panel) return;
      panel.classList.remove('cp-open');
      backdrop.classList.remove('cp-open');
      if (!confirmed && _opts && typeof _opts.onCancel === 'function') _opts.onCancel();
      _opts = null;
      _pendingFiles = [];
      _pendingReplyFiles = {};
      _attachTarget = { type: 'main', commentId: null };
      _ddValue = '';
      _filterAuthor = null;
    },

    /* ── File attachment (context-aware) ── */
    _triggerAttach(type, commentId) {
      _attachTarget = { type: type || 'main', commentId: commentId || null };
      // For main compose, expand the editor first so the chips have a place to render
      if (_attachTarget.type === 'main') {
        const editor = document.getElementById('cp-main-editor');
        if (editor && !editor.classList.contains('is-open')) {
          CP._expandEditor();
        }
      }
      const fi = document.getElementById('cp-file-input');
      if (fi) fi.click();
    },

    _handleFiles(fileList) {
      if (!fileList) return;
      const items = [];
      Array.from(fileList).forEach(f => {
        const dot = f.name.lastIndexOf('.');
        items.push({
          name: dot > 0 ? f.name.slice(0, dot) : f.name,
          ext : dot > 0 ? f.name.slice(dot) : ''
        });
      });
      if (_attachTarget.type === 'reply' && _attachTarget.commentId) {
        const cid = _attachTarget.commentId;
        if (!_pendingReplyFiles[cid]) _pendingReplyFiles[cid] = [];
        _pendingReplyFiles[cid].push(...items);
        _refreshReplyPendingFiles(cid);
      } else {
        _pendingFiles.push(...items);
        _refreshPendingFiles();
      }
    },

    _removeFile(idx) {
      _pendingFiles.splice(idx, 1);
      _refreshPendingFiles();
    },

    _removeReplyFile(commentId, idx) {
      if (!_pendingReplyFiles[commentId]) return;
      _pendingReplyFiles[commentId].splice(idx, 1);
      _refreshReplyPendingFiles(commentId);
    },

    /* ── Editor expand / collapse ── */
    _expandEditor() {
      const collapsed = document.getElementById('cp-inp-collapsed');
      const editor    = document.getElementById('cp-main-editor');
      if (!collapsed || !editor) return;
      collapsed.style.display = 'none';
      editor.classList.add('is-open');
      const ed = document.getElementById('cp-editable');
      if (ed) ed.focus();
    },

    _collapseEditor() {
      const collapsed = document.getElementById('cp-inp-collapsed');
      const editor    = document.getElementById('cp-main-editor');
      if (!collapsed || !editor) return;
      collapsed.style.display = '';
      editor.classList.remove('is-open');
    },

    /* ── Toolbar formatting ── */
    _fmt(cmd) {
      const ed = document.getElementById('cp-editable');
      if (ed) { ed.focus(); document.execCommand(cmd, false, null); }
    },

    /* ── Submit new top-level comment ── */
    _submit() {
      if (!_opts) return;
      const ed  = document.getElementById('cp-editable');
      const inp = document.getElementById('cp-main-inp');
      const text = (ed && ed.textContent.trim())
        ? ed.textContent.trim()
        : (inp && inp.value.trim() ? inp.value.trim() : '');
      if (!text && !_pendingFiles.length) return;

      const me = _me();
      const key = `${_opts.cycleId}:${_opts.empId}`;
      if (!_store[key]) _store[key] = [];
      // unshift = newest at the top of the comment list
      _store[key].unshift({
        id: _uid(), author: me.name, authorImg: me.img, isMe: true,
        lobbyName: _opts.lobbyName || '', ratingChange: null,
        text: text || '(attachment)', ts: Date.now(),
        attachments: [..._pendingFiles], replies: []
      });
      _pendingFiles = [];
      // Clear any active commenter filter / search so the new comment is visible
      _filterAuthor = null;
      _searchTerm = '';

      CP.open(_opts);
      const body = document.getElementById('cp-body');
      if (body) setTimeout(() => { body.scrollTop = 0; }, 50);
    },

    /* ── Toggle reply input ── */
    _toggleReply(commentId) {
      document.querySelectorAll('.cp-reply-wrap.is-open').forEach(el => {
        if (el.id !== 'cp-rw-' + commentId) el.classList.remove('is-open');
      });
      const area = document.getElementById('cp-rw-' + commentId);
      if (area) {
        area.classList.toggle('is-open');
        const inp = area.querySelector('input');
        if (inp && area.classList.contains('is-open')) inp.focus();
      }
    },

    /* ── Submit reply ── */
    _submitReply(commentId, inputId) {
      if (!_opts) return;
      const inp = document.getElementById(inputId);
      const text = (inp && inp.value.trim()) ? inp.value.trim() : '';
      const files = _pendingReplyFiles[commentId] || [];
      if (!text && !files.length) return;
      const me = _me();

      const key  = `${_opts.cycleId}:${_opts.empId}`;
      const coms = _store[key] || [];

      function addReply(list) {
        for (const c of list) {
          if (c.id === commentId) {
            c.replies = c.replies || [];
            c.replies.push({
              id: _uid(), author: me.name, authorImg: me.img, isMe: true,
              lobbyName: _opts.lobbyName || '', ratingChange: null,
              text: text || '(attachment)', ts: Date.now(),
              attachments: [...files], replies: []
            });
            return true;
          }
          if (c.replies && addReply(c.replies)) return true;
        }
        return false;
      }
      addReply(coms);
      delete _pendingReplyFiles[commentId];
      // Clear any active commenter filter / search so the new reply is visible in context
      _filterAuthor = null;
      _searchTerm = '';
      CP.open(_opts);
    },

    /* ── Edit a FINAL comment (edit is available for final comments only) ── */
    _editFinal(commentId) {
      _editingId = commentId;
      if (_opts) CP.open(_opts);
      setTimeout(() => {
        const ta = document.getElementById('cp-fe-' + commentId);
        if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      }, 30);
    },
    _cancelFinalEdit() {
      _editingId = null;
      if (_opts) CP.open(_opts);
    },
    _saveFinal(commentId) {
      if (!_opts) return;
      const ta = document.getElementById('cp-fe-' + commentId);
      const text = ta ? ta.value.trim() : '';
      if (!text) return;   // don't allow an empty final comment
      const key  = `${_opts.cycleId}:${_opts.empId}`;
      const coms = _store[key] || [];
      (function update(list) {
        for (const c of list) {
          if (c.id === commentId) { c.text = text; c.editedTs = Date.now(); return true; }
          if (c.replies && update(c.replies)) return true;
        }
        return false;
      })(coms);
      _editingId = null;
      CP.open(_opts);
    },

    /* ── Reason dropdown ── */
    _toggleDd() {
      const dd      = document.getElementById('cp-rc-dd');
      const trigger = document.getElementById('cp-dd-trigger');
      if (!dd || !trigger) return;
      const opening = !dd.classList.contains('is-open');
      dd.classList.toggle('is-open', opening);
      trigger.classList.toggle('is-open', opening);
      trigger.setAttribute('aria-expanded', String(opening));
    },

    _selectDd(value, label) {
      _ddValue = value;
      const trigger = document.getElementById('cp-dd-trigger');
      if (trigger) {
        trigger.classList.remove('is-open', 'is-placeholder', 'is-error');
        trigger.setAttribute('aria-expanded', 'false');
        const lbl = trigger.querySelector('.cp-dd-trigger-label');
        if (lbl) lbl.textContent = label;
      }
      const dd = document.getElementById('cp-rc-dd');
      if (dd) dd.classList.remove('is-open');

      // Refresh items to show checkmark
      const list = document.getElementById('cp-dd-list');
      if (list) {
        list.querySelectorAll('.cp-dd-item').forEach(item => {
          const v = item.dataset.value;
          item.classList.toggle('is-selected', v === value);
          const chk = item.querySelector('.cp-dd-item-check');
          if (chk) chk.innerHTML = (v === value) ? IC.check : '';
        });
      }
    },

    /* ── Filter menu (commenter filter) ── */
    _toggleFilterMenu() {
      const menu = document.getElementById('cp-filter-menu');
      if (menu) menu.classList.toggle('is-open');
    },

    _selectFilter(authorName) {
      _filterAuthor = authorName || null;
      const menu = document.getElementById('cp-filter-menu');
      if (menu) menu.classList.remove('is-open');
      if (_opts) CP.open(_opts);  // re-render with filter applied
    },

    /* ── Pill filter: All / Mentions you (works in both comment + rating-change modes) ── */
    _setMentionFilter(on) {
      _mentionFilter = !!on;
      if (_opts) CP.open(_opts);  // re-render with the mention filter applied
    },

    /* ── Live search: update pills + list only, so the input keeps focus while typing ── */
    _onSearch(term) {
      _searchTerm = term || '';
      _applyFilters();
    },
    _clearSearch() {
      _searchTerm = '';
      const inp = document.getElementById('cp-search');
      if (inp) { inp.value = ''; inp.focus(); }
      _applyFilters();
    },

    /* ── Expand / collapse the in-header search field. The magnifier icon
       converts into a search input that spans the header (title + employee name
       are hidden while active). Toggles classes in place (no re-render) so focus
       + caret survive; clears the query on close so the list returns to full. ── */
    _toggleSearch() {
      _searchOpen = !_searchOpen;
      const header = document.querySelector('#cp-panel .cp-header');
      if (header) header.classList.toggle('is-searching', _searchOpen);
      if (_searchOpen) {
        const inp = document.getElementById('cp-search');
        if (inp) setTimeout(() => inp.focus(), 60);
      } else if (_searchTerm) {
        _searchTerm = '';
        const inp = document.getElementById('cp-search');
        if (inp) inp.value = '';
        _applyFilters();
      }
    },

    /* ── Confirm rating change ── */
    _confirmRc() {
      if (!_ddValue) {
        const trigger = document.getElementById('cp-dd-trigger');
        if (trigger) {
          trigger.classList.add('is-error');
          setTimeout(() => trigger.classList.remove('is-error'), 2500);
          trigger.focus();
        }
        return;
      }
      const commentEl = document.getElementById('cp-rc-comment');
      const data = {
        reason : _ddValue,
        comment: commentEl ? commentEl.value.trim() : ''
      };

      const me = _me();
      if (data.comment && _opts) {
        const key = `${_opts.cycleId}:${_opts.empId}`;
        if (!_store[key]) _store[key] = [];
        _store[key].push({
          id: _uid(), author: me.name, authorImg: me.img, isMe: true,
          lobbyName: _opts.lobbyName || '',
          ratingChange: {
            paramLabel: _opts.paramLabel,
            oldValue  : _opts.oldValue,
            newValue  : _opts.newValue
          },
          text: data.comment, ts: Date.now(), attachments: [], replies: []
        });
      }

      const savedOpts = _opts;
      CP.close(true);
      if (savedOpts && typeof savedOpts.onConfirm === 'function') savedOpts.onConfirm(data);
    }
  };

  /* ── Internal: refresh reply pending file chips ── */
  function _refreshReplyPendingFiles(commentId) {
    const container = document.getElementById('cp-rpf-' + commentId);
    if (!container) return;
    const files = _pendingReplyFiles[commentId] || [];
    if (!files.length) {
      container.style.display = 'none';
      container.innerHTML = '';
      return;
    }
    container.style.display = '';
    container.innerHTML = files.map((f, i) => `
      <div class="cp-att">
        ${_attIcon(f.ext)}
        <span class="cp-att-name">${_esc(f.name)}</span><span class="cp-att-ext">${_esc(f.ext || '')}</span>
        <div class="cp-att-acts">
          <button class="cp-att-btn cp-att-btn--rm" title="Remove" onclick="CommentsPanel._removeReplyFile('${commentId}',${i})">${IC.xsmall}</button>
        </div>
      </div>`).join('');
  }

  /* ── Internal: refresh pending file chips without full re-render ── */
  function _refreshPendingFiles() {
    let container = document.getElementById('cp-pending-files');
    if (!container) return;
    if (!_pendingFiles.length) {
      container.style.display = 'none';
      container.innerHTML = '';
      return;
    }
    container.style.display = '';
    container.innerHTML = _pendingFiles.map((f, i) => `
      <div class="cp-att">
        ${_attIcon(f.ext)}
        <span class="cp-att-name">${_esc(f.name)}</span><span class="cp-att-ext">${_esc(f.ext || '')}</span>
        <div class="cp-att-acts">
          <button class="cp-att-btn cp-att-btn--rm" title="Remove" onclick="CommentsPanel._removeFile(${i})">${IC.xsmall}</button>
        </div>
      </div>`).join('');
  }

  global.CommentsPanel = CP;

})(window);
