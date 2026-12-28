/**
 * audit-log-panel.js  v1.0
 * ─────────────────────────────────────────────────────────────────────────────
 * Self-contained Audit / Activity Log side panel for Calibration SDS.
 * Mirrors the comments-panel pattern: injects its own CSS + DOM, single global.
 * Reads data from ORG.auditLog(...) (access-controlled in shared/org-data.js).
 *
 * ┌─ Add to any page ──────────────────────────────────────────────────────────┐
 * │  <script src="../shared/audit-log-panel.js"></script>                      │
 * └────────────────────────────────────────────────────────────────────────────┘
 *
 * ┌─ API ───────────────────────────────────────────────────────────────────────┐
 * │  // Employee scope — activity for one employee across ALL lobbies            │
 * │  AuditLogPanel.open({ scope:'employee', cycleId, empId, empName });          │
 * │                                                                              │
 * │  // Lobby scope — everything that happened inside one lobby                  │
 * │  AuditLogPanel.open({ scope:'lobby', cycleId, lobbyId, lobbyName });         │
 * │                                                                              │
 * │  // Calibration scope — across the whole process                            │
 * │  AuditLogPanel.open({ scope:'calibration', cycleId,                          │
 * │      viewerRole:'admin'|'moderator', viewerLobbyIds:[...] });                │
 * │                                                                              │
 * │  AuditLogPanel.close();                                                      │
 * └────────────────────────────────────────────────────────────────────────────┘
 *
 * Access control is enforced in ORG.auditLog: a moderator at calibration scope
 * only receives entries for the lobbies in viewerLobbyIds; an admin sees all.
 */
(function (global) {
  'use strict';

  /* ── Icons (timeline node glyphs by event type) ── */
  const IC = {
    close   : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    search  : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    bell    : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9Z"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>`,
    comment : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    person  : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    rating  : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 15 9l7 .6-5.3 4.6L18.3 21 12 17 5.7 21l1.6-6.8L2 9.6 9 9z"/></svg>`,
    system  : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    lock    : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    empty   : `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4l3 2"/><circle cx="12" cy="12" r="9"/></svg>`,
  };

  /* ── CSS — scoped to #alp-root ── */
  const _CSS = `
#alp-root, #alp-root * { box-sizing:border-box; }
#alp-root button { font-family:var(--sds-font-family-darwin-sans,'DarwinSans','Segoe UI',sans-serif); }

#alp-backdrop { position:fixed; inset:0; background:rgba(32,32,32,0.22);
  z-index:798; opacity:0; pointer-events:none; transition:opacity 0.28s ease; }
#alp-backdrop.alp-open { opacity:1; pointer-events:auto; }

#alp-panel { position:fixed; top:0; right:0; bottom:0; width:760px; max-width:100vw;
  background:var(--sds-bg-neutralWhite-default,#fff); z-index:799;
  display:flex; flex-direction:column; transform:translateX(100%);
  transition:transform 0.28s cubic-bezier(0.22,1,0.36,1);
  box-shadow:-8px 0 32px rgba(32,32,32,0.14);
  font-family:var(--sds-font-family-darwin-sans,'DarwinSans','Segoe UI',sans-serif); }
#alp-panel.alp-open { transform:translateX(0); }

/* Header — matches CommentsPanel pattern: [title][count] [context] [actions] */
.alp-header { flex:0 0 auto; display:flex; align-items:center; gap:12px;
  padding:14px 20px; border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
.alp-header-title {
  font-size:16px; font-weight:700;
  color:var(--sds-text-neutral-title,#131313);
  line-height:1.3; flex-shrink:0;
  display:flex; align-items:center; gap:6px;
}
.alp-header-count {
  display:inline-flex; align-items:center; justify-content:center;
  min-width:18px; height:18px; padding:0 6px;
  font-size:11px; font-weight:600; line-height:1;
  color:var(--sds-text-neutral-label,#4d4d4d);
  background:var(--sds-bg-neutralGrey-light2,#f0f0f0);
  border-radius:9px;
}
.alp-header-emp {
  flex:1; min-width:0;
  display:flex; align-items:center; gap:8px;
  font-size:13px; color:var(--sds-text-neutral-label,#4d4d4d);
  overflow:hidden;
}
.alp-header-av {
  width:24px; height:24px; border-radius:50%;
  background-size:cover; background-position:center; flex-shrink:0;
  background-color:var(--sds-bg-neutralGrey-light2,#f0f0f0);
}
.alp-header-emp-text {
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.alp-header-emp-text strong {
  font-weight:600; color:var(--sds-text-neutral-title,#131313);
}
.alp-header-emp-text .alp-header-scope-label {
  color:var(--sds-text-neutral-ghost,#a6a6a6); margin-right:4px;
}
.alp-header-actions { display:flex; align-items:center; gap:2px; flex-shrink:0; }
.alp-btn-icon { background:none; border:none; cursor:pointer; padding:6px; flex-shrink:0;
  color:var(--sds-icon-neutral-default,#4d4d4d); border-radius:4px; display:flex; align-items:center; }
.alp-btn-icon:hover { background:var(--sds-bg-neutralGrey-hover,#e4e4e4); }

/* access-control note */
.alp-note { flex:0 0 auto; display:flex; align-items:center; gap:8px;
  margin:12px 20px 0; padding:8px 12px; border-radius:6px;
  background:var(--sds-bg-neutralBlue-light1,#eef5ff);
  color:var(--sds-text-neutralBlue-active,#0183ff);
  font-size:12px; line-height:1.45; }
.alp-note svg { flex-shrink:0; }

/* ── AI summary card (gradient + sparkle) ── */
.alp-ai { flex:0 0 auto; display:flex; gap:10px; align-items:flex-start;
  margin:14px 20px 0; padding:14px 16px; border-radius:14px;
  background:linear-gradient(100deg, #eaf0ff 0%, #f4f7ff 48%, #ece9ff 100%); }
.alp-ai__icon { flex:0 0 auto; width:22px; height:22px; margin-top:1px; }
.alp-ai__text { font-size:var(--sds-body-m-book-font-size,14px); line-height:1.6; color:var(--sds-text-neutral-title,#202020); }

/* ── Quick-filter / summary chips ── */
/* ── Search bar (filters timeline by actor / action / detail / comment) ── */
.alp-search { flex:0 0 auto; position:relative; display:flex; align-items:center; margin:14px 20px 0; }
.alp-search > svg { position:absolute; left:12px; width:16px; height:16px; color:var(--sds-icon-neutral-ghost,#a6a6a6); pointer-events:none; }
.alp-search-input {
  width:100%; height:38px; padding:0 36px; border-radius:8px;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  background:var(--sds-bg-neutralGrey-light1,#fafafa); font-family:inherit; font-size:13px;
  color:var(--sds-text-neutral-title,#202020); outline:none; transition:border-color .12s, background .12s;
}
.alp-search-input::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }
.alp-search-input:focus { border-color:var(--sds-border-neutralBlue-default,#0183ff); background:var(--sds-bg-neutralWhite-default,#fff); }
.alp-search-clear {
  position:absolute; right:8px; width:22px; height:22px; border:none; background:transparent;
  cursor:pointer; color:var(--sds-icon-neutral-default,#4d4d4d);
  display:flex; align-items:center; justify-content:center; border-radius:4px;
}
.alp-search-clear:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
.alp-search-input:placeholder-shown ~ .alp-search-clear { display:none; }

.alp-chips { flex:0 0 auto; display:flex; flex-wrap:wrap; gap:8px;
  padding:14px 20px 4px; border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); padding-bottom:14px; }
.alp-chip { display:inline-flex; align-items:center; gap:7px; padding:5px 10px;
  border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-full,999px);
  background:var(--sds-bg-neutralWhite-default,#fff); cursor:pointer; font-family:inherit;
  font-size:12px; color:var(--sds-text-neutral-body,#4d4d4d); white-space:nowrap;
  transition:background .12s, border-color .12s, color .12s; }
.alp-chip:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); border-color:var(--sds-text-neutral-label,#4d4d4d); }
.alp-chip.is-active { background:var(--sds-bg-primary-active,#202020); border-color:var(--sds-bg-primary-active,#202020); color:#fff; }
.alp-chip__num { font-weight:700; }
.alp-chip__dot { width:7px; height:7px; border-radius:50%; flex:0 0 auto; }
.alp-chip__dot--up  { background:var(--sds-bg-feedback-successHigh,#00a76f); }
.alp-chip__dot--down{ background:#ef4444; }
.alp-chip__dot--cal { background:var(--sds-bg-feedback-successHigh,#00a76f); }
.alp-chip__dot--pub { background:var(--sds-bg-neutralBlue-active,#0183ff); }
.alp-chip__dot--cmt { background:var(--sds-text-neutral-ghost,#797979); }
.alp-chip__dot--flag{ background:var(--sds-bg-feedback-warningHigh,#e8a200); }
.alp-chip__arrow { font-weight:700; font-size:13px; line-height:1; }
.alp-chip__arrow--up { color:var(--sds-bg-feedback-successHigh,#00a76f); }
.alp-chip__arrow--down { color:#ef4444; }
.alp-chip.is-active .alp-chip__dot { box-shadow:0 0 0 2px rgba(255,255,255,0.45); }
.alp-chip.is-active .alp-chip__arrow { color:#fff; }

.alp-body { flex:1; overflow-y:auto; padding:16px 20px 24px; }

/* ── Timeline ── */
.alp-timeline { position:relative; }
.alp-item { display:grid; grid-template-columns:54px 28px 1fr; column-gap:10px; position:relative; }
.alp-item:not(:last-child) { padding-bottom:18px; }
.alp-date { font-size:12px; line-height:1.35; color:var(--sds-text-neutral-label,#4d4d4d);
  text-align:left; padding-top:4px; font-weight:500; }
.alp-date small { display:block; color:var(--sds-text-neutral-ghost,#a6a6a6); font-weight:400; }

/* node + connector */
.alp-rail { position:relative; display:flex; justify-content:center; }
.alp-node { width:28px; height:28px; border-radius:50%; background:#fff;
  border:1.5px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  display:flex; align-items:center; justify-content:center;
  color:var(--sds-icon-neutral-default,#4d4d4d); z-index:1; flex-shrink:0; }
.alp-node--rating { color:var(--sds-text-feedback-warning,#e08600); border-color:#f3d9a8; background:#fff8ec; }
.alp-node--comment{ color:var(--sds-text-neutralBlue-active,#0183ff); border-color:#cfe6ff; background:#f3f9ff; }
.alp-node--notification { color:var(--sds-text-feedback-error,#ff2323); border-color:#ffd3d3; background:#fff5f5; }
.alp-node-unread { position:absolute; top:-1px; right:2px; width:8px; height:8px; border-radius:50%;
  background:var(--sds-bg-feedback-errorHigh,#ff2323); border:1.5px solid #fff; }
/* vertical connector line */
.alp-item:not(:last-child) .alp-rail::after { content:''; position:absolute; top:30px; bottom:-18px;
  left:50%; width:1.5px; transform:translateX(-50%); background:var(--sds-border-neutralGrey-light2,#e9e9e9); }

/* content */
.alp-content { min-width:0; padding-top:3px; }
.alp-actor { font-size:13px; font-weight:600; color:var(--sds-text-neutral-title,#131313); }
.alp-actor-id { font-weight:400; color:var(--sds-text-neutral-ghost,#a6a6a6); }
.alp-action { font-size:13px; color:var(--sds-text-neutral-body,#202020); margin-top:2px; line-height:1.5; }
.alp-detail { font-size:13px; color:var(--sds-text-neutral-body,#202020); margin-top:3px; line-height:1.55; }
.alp-detail .alp-old { background:var(--sds-bg-feedback-errorLow,#fee2e2); color:var(--sds-text-feedback-error,#ef4444);
  padding:1px 7px; border-radius:3px; margin:0 3px; font-weight:600; }
.alp-detail .alp-new { background:var(--sds-bg-feedback-successLow,#dcfce7); color:var(--sds-text-feedback-success,#16a34a);
  padding:1px 7px; border-radius:3px; margin:0 3px; font-weight:600; }
.alp-lobby-tag { display:inline-flex; align-items:center; gap:4px; margin-top:4px;
  font-size:11px; color:var(--sds-text-neutral-ghost,#a6a6a6); }
.alp-lobby-tag strong { color:var(--sds-text-neutral-label,#4d4d4d); font-weight:600; }

/* status pill */
.alp-pill { display:inline-flex; align-items:center; margin-top:6px;
  padding:3px 10px; border-radius:14px; font-size:12px; font-weight:600; line-height:1.3; }
.alp-pill--warning { background:var(--sds-bg-feedback-warningLow,#fdebcf); color:var(--sds-text-feedback-warning,#b26a00); }
.alp-pill--success { background:var(--sds-bg-feedback-successLow,#dcfce7); color:var(--sds-text-feedback-success,#15803d); }
.alp-pill--info    { background:var(--sds-bg-neutralBlue-light1,#eef5ff); color:var(--sds-text-neutralBlue-active,#0183ff); }
.alp-pill--error   { background:var(--sds-bg-feedback-errorLow,#fee2e2); color:var(--sds-text-feedback-error,#dc2626); }
.alp-pill--neutral { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); color:var(--sds-text-neutral-label,#4d4d4d); }
/* "Changed status to Rejected" inline red */
.alp-action-strong { font-weight:600; color:var(--sds-text-feedback-error,#dc2626); }

/* comment box */
.alp-comment { margin-top:8px; font-size:13px; line-height:1.55; color:var(--sds-text-neutral-body,#202020); }
.alp-comment-box { margin-top:8px; padding:8px 12px; border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:6px; font-size:13px; color:var(--sds-text-neutral-body,#202020); line-height:1.5; }
.alp-link { display:inline-block; margin-top:8px; font-size:12px; font-weight:600;
  color:var(--sds-text-neutralBlue-active,#0183ff); cursor:pointer; background:none; border:none; padding:0; }
.alp-link:hover { text-decoration:underline; }
.alp-more { display:block; margin-top:8px; font-size:12px; color:var(--sds-text-neutral-ghost,#a6a6a6); cursor:pointer; }
.alp-more:hover { color:var(--sds-text-neutralBlue-active,#0183ff); }

/* Embedded mode (AuditLogPanel.mount) — same timeline inside another panel; the host supplies the padding */
.alp-embed .alp-search { margin:0; }
.alp-embed .alp-chips { padding:12px 0; margin-bottom:16px; }

/* empty */
.alp-empty { display:flex; flex-direction:column; align-items:center; justify-content:center;
  padding:64px 24px; text-align:center; gap:10px; color:var(--sds-text-neutral-ghost,#a6a6a6); }
.alp-empty-title { font-size:14px; font-weight:600; color:var(--sds-text-neutral-label,#4d4d4d); }
.alp-empty svg { opacity:0.4; }
`;

  /* ── State ── */
  let _state = null;  // { entries, showLobby, filter } — cached so chips can re-filter without re-fetching

  /* ── Utilities ── */
  function _esc(s) { const d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }
  const _MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function _fmtDate(ts) {
    const d = new Date(ts);
    return { dm: `${d.getDate()} ${_MONTHS[d.getMonth()]}`, y: String(d.getFullYear()) };
  }
  function _nodeClass(type) {
    if (type === 'rating') return 'alp-node--rating';
    if (type === 'comment') return 'alp-node--comment';
    if (type === 'notification') return 'alp-node--notification';
    return '';
  }
  function _nodeIcon(type) {
    if (type === 'rating') return IC.rating;
    if (type === 'comment') return IC.comment;
    if (type === 'notification') return IC.bell;
    if (type === 'system') return IC.system;
    return IC.person;
  }

  /* Derive a rating-change direction from the old→new values embedded in the detail HTML.
     Returns 'up' | 'down' | null (null for pre-work submissions and non-rating rows). */
  function _ratingDir(e) {
    if (e.type !== 'rating') return null;
    // Prefer explicit numeric values (robust when the detail shows text labels, not digits).
    if (e.ratingFrom != null && e.ratingTo != null) {
      return e.ratingTo > e.ratingFrom ? 'up' : e.ratingTo < e.ratingFrom ? 'down' : null;
    }
    if (!e.detail) return null;
    const m = e.detail.match(/alp-old[^>]*>\s*([\d.]+)[\s\S]*?alp-new[^>]*>\s*([\d.]+)/);
    if (!m) return null;
    const o = parseFloat(m[1]), n = parseFloat(m[2]);
    if (isNaN(o) || isNaN(n)) return null;
    return n > o ? 'up' : n < o ? 'down' : null;
  }

  /* Quick-filter / summary buckets. Each entry falls into the FIRST matching bucket,
     so the chip counts sum cleanly. "All" is always shown; others only when count > 0. */
  const _FILTERS = [
    { key: 'up',        label: 'Increased',  arrow: 'up',   match: e => _ratingDir(e) === 'up' },
    { key: 'down',      label: 'Decreased',  arrow: 'down', match: e => _ratingDir(e) === 'down' },
    { key: 'calibrated',label: 'Calibrated', dot: 'cal',    match: e => !!(e.status && e.status.label === 'Calibrated') },
    { key: 'published', label: 'Published',  dot: 'pub',    match: e => !!(e.status && /^Published/i.test(e.status.label)) },
    { key: 'comment',   label: 'Comments',   dot: 'cmt',    match: e => e.type === 'comment' },
    { key: 'flag',      label: 'Flags',      dot: 'flag',   match: e => e.type === 'status' && /flag/i.test(e.action || '') }
  ];

  /* Purple AI sparkle (unique gradient id) */
  function _aiSparkle(id) {
    return `<svg class="alp-ai__icon" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#6a4bff"/>
      </linearGradient></defs>
      <path d="M13.2 3.3l1.4 3.8 3.8 1.4-3.8 1.4-1.4 3.8-1.4-3.8-3.8-1.4 3.8-1.4z" fill="url(#${id})"/>
      <path d="M6.4 2.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" fill="url(#${id})"/>
    </svg>`;
  }

  /* Concise, data-aware AI summary of the activity log. */
  function _aiAuditSummary(entries) {
    if (!entries.length) return '';
    const up   = entries.filter(e => _ratingDir(e) === 'up').length;
    const down = entries.filter(e => _ratingDir(e) === 'down').length;
    const cal  = entries.filter(e => e.status && e.status.label === 'Calibrated').length;
    const pub  = entries.filter(e => e.status && /^Published/i.test(e.status.label)).length;
    const cmt  = entries.filter(e => e.type === 'comment').length;
    const flag = entries.filter(e => e.type === 'status' && /flag/i.test(e.action || '')).length;
    const actorCount = {};
    entries.forEach(e => { const n = e.actor && e.actor.name; if (n && n !== 'System') actorCount[n] = (actorCount[n] || 0) + 1; });
    const top = Object.entries(actorCount).sort((a, b) => b[1] - a[1])[0];
    const ratingTotal = up + down;
    let s = `${entries.length} activities recorded.`;
    if (ratingTotal) {
      s += ` ${ratingTotal} rating change${ratingTotal > 1 ? 's' : ''} (${up} up, ${down} down)`;
      s += down > up ? ' — a net downward correction.' : up > down ? ' — mostly upward adjustments.' : '.';
    }
    if (cal || pub) s += ` ${cal} calibrated and ${pub} published to date.`;
    if (cmt)  s += ` ${cmt} comment${cmt > 1 ? 's' : ''} in discussion.`;
    if (flag) s += ` ${flag} flag change${flag > 1 ? 's' : ''} to review.`;
    if (top)  s += ` Most activity by ${top[0]}.`;
    return s;
  }
  function _aiSummaryHTML(entries) {
    const text = _aiAuditSummary(entries);
    if (!text) return '';
    return `<div class="alp-ai">${_aiSparkle('alpAiSpark')}<div class="alp-ai__text">${_esc(text)}</div></div>`;
  }

  /* Free-text search over actor, action, status, employee, lobby, comment and the
   * (HTML) detail string (tags stripped to plain text). */
  function _searchEntries(entries, term) {
    const q = (term || '').trim().toLowerCase();
    if (!q) return entries;
    const _strip = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent || ''; };
    return entries.filter(e => {
      const hay = [
        e.actor && e.actor.name, e.action, e.comment, e.empName, e.lobbyName,
        e.status && e.status.label, e.detail ? _strip(e.detail) : ''
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function _searchHTML() {
    const q = _state ? _state.search : '';
    return `<div class="alp-search">
      ${IC.search}
      <input id="alp-search" class="alp-search-input" type="text" placeholder="Search activity"
        value="${_esc(q || '')}" oninput="AuditLogPanel._onSearch(this.value)" aria-label="Search activity" />
      <button class="alp-search-clear" onclick="AuditLogPanel._clearSearch()" aria-label="Clear search">${IC.close}</button>
    </div>`;
  }

  function _chipsHTML(entries, activeKey) {
    const total = entries.length;
    let chips = `<button class="alp-chip ${activeKey === 'all' ? 'is-active' : ''}" data-key="all"
      onclick="AuditLogPanel._filter('all')">All <span class="alp-chip__num">${total}</span></button>`;
    _FILTERS.forEach(f => {
      const n = entries.filter(f.match).length;
      if (!n) return;
      const lead = f.arrow
        ? `<span class="alp-chip__arrow alp-chip__arrow--${f.arrow}">${f.arrow === 'up' ? '↑' : '↓'}</span>`
        : `<span class="alp-chip__dot alp-chip__dot--${f.dot}"></span>`;
      chips += `<button class="alp-chip ${activeKey === f.key ? 'is-active' : ''}" data-key="${f.key}"
        onclick="AuditLogPanel._filter('${f.key}')">${lead}${f.label} <span class="alp-chip__num">${n}</span></button>`;
    });
    return `<div class="alp-chips" id="alp-chips">${chips}</div>`;
  }

  function _timelineHTML(entries, showLobby) {
    if (!entries.length) {
      return `<div class="alp-empty">${IC.empty}<div class="alp-empty-title">No matching activity</div><div>Try a different filter above.</div></div>`;
    }
    return `<div class="alp-timeline">${entries.map((e, i) => _renderItem(e, i, showLobby)).join('')}</div>`;
  }

  /* ── Render one timeline entry (Figma 396-48210) ── */
  function _renderItem(e, idx, showLobby) {
    const { dm, y } = _fmtDate(e.ts);
    const unread = (idx === 0 && e.type === 'notification')
      ? '<span class="alp-node-unread"></span>' : '';

    // actor line — "Name (ID)" or just "You"/"System"
    const actorId = e.actor.id && e.actor.id !== 'SYS' ? ` <span class="alp-actor-id">(${_esc(e.actor.id)})</span>` : '';
    const actorLine = `<div class="alp-actor">${_esc(e.actor.name)}${actorId}</div>`;

    // action + optional status pill
    let actionLine = '';
    if (e.status) {
      const isReject = e.status.variant === 'error';
      actionLine = `<div class="alp-action">${_esc(e.action)}${isReject ? ' <span class="alp-action-strong">' + _esc(e.status.label) + '</span>' : ''}</div>`
        + (isReject ? '' : `<div><span class="alp-pill alp-pill--${e.status.variant}">${_esc(e.status.label)}</span></div>`);
    } else {
      actionLine = `<div class="alp-action">${_esc(e.action)}</div>`;
    }

    const detail  = e.detail ? `<div class="alp-detail">${e.detail}</div>` : '';
    const comment = e.comment
      ? (e.type === 'comment'
          ? `<div class="alp-comment">${_esc(e.comment)}</div>`
          : `<div class="alp-comment-box">${_esc(e.comment)}</div>`)
      : '';
    const reply   = (e.type === 'comment' || e.type === 'rating') && e.comment
      ? `<button class="alp-link">Reply</button>` : '';
    const more    = e.replies > 0
      ? `<span class="alp-more">─────── View ${e.replies} more repl${e.replies > 1 ? 'ies' : 'y'}</span>` : '';
    // lobby provenance (shown at employee + calibration scope)
    const lobby   = (showLobby && e.lobbyName)
      ? `<div class="alp-lobby-tag">in <strong>${_esc(e.lobbyName)}</strong></div>` : '';
    // subject employee (shown at lobby + calibration scope)
    const subject = (showLobby && e.empName)
      ? '' : '';

    return `
    <div class="alp-item">
      <div class="alp-date">${dm}<small>${y}</small></div>
      <div class="alp-rail">
        <div class="alp-node ${_nodeClass(e.type)}">${_nodeIcon(e.type)}${unread}</div>
      </div>
      <div class="alp-content">
        ${actorLine}
        ${actionLine}
        ${detail}
        ${comment}
        ${lobby}
        ${reply}
        ${more}
      </div>
    </div>`;
  }

  /* ── DOM bootstrap ── */
  function _ensureStyles() {
    if (document.getElementById('alp-styles')) return;
    const style = document.createElement('style');
    style.id = 'alp-styles'; style.textContent = _CSS;
    document.head.appendChild(style);
  }
  function _boot() {
    _ensureStyles();
    if (document.getElementById('alp-root')) return;
    const root = document.createElement('div');
    root.id = 'alp-root';
    root.innerHTML = `<div id="alp-backdrop"></div>
      <aside id="alp-panel" role="complementary" aria-label="Activity log"></aside>`;
    document.body.appendChild(root);
    document.getElementById('alp-backdrop').addEventListener('click', () => AP.close());
    document.addEventListener('keydown', e => { if (e.key === 'Escape') AP.close(); });
  }

  /* ── Public API ── */
  const AP = {
    open(opts) {
      _boot();
      opts = opts || {};
      const ORG = global.ORG;
      if (!ORG || !ORG.auditLog) { console.warn('AuditLogPanel: ORG.auditLog not available'); return; }

      const res = ORG.auditLog(opts);
      const entries = res.entries || [];

      // Build the right-side context chunk (mirrors CommentsPanel layout)
      const ORG_DATA = global.ORG_DATA || {};
      let contextHTML = '';
      if (opts.scope === 'employee') {
        // Look up employee details if caller didn't pass them
        const empRec = (ORG_DATA.employees && opts.empId) ? ORG_DATA.employees[opts.empId] : null;
        const empImg  = opts.empImg  || (empRec && empRec.img)  || '';
        const empRole = opts.empRole || (empRec && empRec.role) || '';
        const empName = opts.empName || (empRec && empRec.name) || 'Employee';
        const roleSuffix = empRole ? ` · ${_esc(empRole)}` : '';
        const avStyle = empImg ? `background-image:url('${_esc(empImg)}');` : '';
        contextHTML = `
          <div class="alp-header-emp">
            <div class="alp-header-av" style="${avStyle}"></div>
            <span class="alp-header-emp-text"><strong>${_esc(empName)}</strong>${roleSuffix}</span>
          </div>`;
      } else if (opts.scope === 'lobby') {
        const lobRec = (ORG_DATA.lobbies && opts.lobbyId) ? ORG_DATA.lobbies[opts.lobbyId] : null;
        const lobbyName = opts.lobbyName || (lobRec && lobRec.name) || 'This lobby';
        contextHTML = `
          <div class="alp-header-emp">
            <span class="alp-header-emp-text"><span class="alp-header-scope-label">Lobby:</span><strong>${_esc(lobbyName)}</strong></span>
          </div>`;
      } else {
        const cycRec = (ORG_DATA.cycles && opts.cycleId) ? ORG_DATA.cycles[opts.cycleId] : null;
        const cycleName = opts.cycleName || (cycRec && cycRec.name) || 'Calibration process';
        contextHTML = `
          <div class="alp-header-emp">
            <span class="alp-header-emp-text"><span class="alp-header-scope-label">Calibration:</span><strong>${_esc(cycleName)}</strong></span>
          </div>`;
      }

      // lobby provenance shown when NOT lobby-scoped (i.e. employee + calibration)
      const showLobby = opts.scope !== 'lobby';

      const note = res.restricted
        ? `<div class="alp-note">${IC.lock}<span>You're viewing activity for the lobbies you moderate. Process-wide activity is visible to the calibration owner.</span></div>`
        : '';

      // Store state so quick-filter chips + search can re-render the timeline without re-fetching
      _state = { entries, showLobby, filter: 'all', search: '' };

      // Employee-scope history is small → no search/filters. Lobby & calibration
      // scope can be large, so they keep both. AI summary removed for all scopes.
      const isEmp = opts.scope === 'employee';
      const searchBar = (entries.length && !isEmp) ? _searchHTML() : '';
      const chipsBar  = (entries.length && !isEmp) ? _chipsHTML(entries, 'all') : '';
      const body = entries.length
        ? _timelineHTML(entries, showLobby)
        : `<div class="alp-empty">${IC.empty}<div class="alp-empty-title">No activity yet</div><div>Actions will appear here as the calibration progresses.</div></div>`;

      const panel = document.getElementById('alp-panel');
      panel.innerHTML = `
        <div class="alp-header">
          <div class="alp-header-title">
            <span>Activity Log</span>
            ${entries.length ? `<span class="alp-header-count">${entries.length}</span>` : ''}
          </div>
          ${contextHTML}
          <div class="alp-header-actions">
            <button class="alp-btn-icon" onclick="AuditLogPanel.close()" aria-label="Close">${IC.close}</button>
          </div>
        </div>
        ${note}
        ${searchBar}
        ${chipsBar}
        <div class="alp-body" id="alp-body">${body}</div>`;

      document.getElementById('alp-backdrop').classList.add('alp-open');
      panel.classList.add('alp-open');
    },

    /* Quick-filter chip click — re-render the timeline + chip active states.
     * Composes with the active search term. */
    _filter(key) {
      if (!_state) return;
      _state.filter = key;
      const searched = _searchEntries(_state.entries, _state.search);
      const f = _FILTERS.find(x => x.key === key);
      const filtered = (key === 'all' || !f) ? searched : searched.filter(f.match);
      const bodyEl = document.getElementById('alp-body');
      if (bodyEl) bodyEl.innerHTML = _timelineHTML(filtered, _state.showLobby);
      document.querySelectorAll('#alp-chips .alp-chip').forEach(c =>
        c.classList.toggle('is-active', c.dataset.key === key));
    },

    /* Live search — updates chip counts (reflect search) + timeline, leaving the
     * input element untouched so focus + caret are preserved while typing. */
    _onSearch(term) {
      if (!_state) return;
      _state.search = term || '';
      const searched = _searchEntries(_state.entries, _state.search);
      const chipsEl = document.getElementById('alp-chips');
      if (chipsEl) chipsEl.outerHTML = _chipsHTML(searched, _state.filter);
      const f = _FILTERS.find(x => x.key === _state.filter);
      const filtered = (_state.filter === 'all' || !f) ? searched : searched.filter(f.match);
      const bodyEl = document.getElementById('alp-body');
      if (bodyEl) bodyEl.innerHTML = _timelineHTML(filtered, _state.showLobby);
    },
    _clearSearch() {
      if (!_state) return;
      _state.search = '';
      const inp = document.getElementById('alp-search');
      if (inp) { inp.value = ''; inp.focus(); }
      AP._onSearch('');
    },

    close() {
      const panel = document.getElementById('alp-panel');
      const backdrop = document.getElementById('alp-backdrop');
      if (!panel) return;
      panel.classList.remove('alp-open');
      backdrop.classList.remove('alp-open');
    }
  };

  /* ── Embedded timeline ───────────────────────────────────────────────────────
   * Render the same search + quick-filter chips + timeline inside another panel
   * (e.g. the Succession panel's History slide). Instance-scoped state, so it
   * never touches the full Audit panel's _state.
   *
   *   AuditLogPanel.mount(hostEl, entries, {
   *     filters: [{ key, label, dot|arrow, match: e => bool }],   // default: calibration filters
   *     searchPlaceholder: 'Search history',
   *     controls: true,            // false = timeline only, no search / chips
   *     showLobby: false
   *   });
   * entries: [{ ts, type, actor:{ name, id }, action, detail (HTML), status?, comment? }]
   */
  AP.mount = function (host, entries, opts) {
    if (!host) return;
    _ensureStyles();
    opts = opts || {};
    entries = entries || [];
    // controls:false → timeline only (no search bar, no filter chips)
    if (opts.controls === false) {
      host.innerHTML = `<div class="alp-embed">${_timelineHTML(entries, !!opts.showLobby)}</div>`;
      return;
    }
    const filters = opts.filters || _FILTERS;
    const st = { filter: 'all', search: '' };
    const visible = () => {
      let es = _searchEntries(entries, st.search);
      if (st.filter !== 'all') { const f = filters.find(x => x.key === st.filter); if (f) es = es.filter(f.match); }
      return es;
    };
    const chipsHTML = () => {
      const base = _searchEntries(entries, st.search);
      let html = `<button class="alp-chip ${st.filter === 'all' ? 'is-active' : ''}" data-key="all">All <span class="alp-chip__num">${base.length}</span></button>`;
      filters.forEach(f => {
        const n = base.filter(f.match).length;
        if (!n && st.filter !== f.key) return;
        const lead = f.arrow
          ? `<span class="alp-chip__arrow alp-chip__arrow--${f.arrow}">${f.arrow === 'up' ? '↑' : '↓'}</span>`
          : `<span class="alp-chip__dot alp-chip__dot--${f.dot}"></span>`;
        html += `<button class="alp-chip ${st.filter === f.key ? 'is-active' : ''}" data-key="${f.key}">${lead}${_esc(f.label)} <span class="alp-chip__num">${n}</span></button>`;
      });
      return html;
    };
    host.innerHTML = `<div class="alp-embed">
      <div class="alp-search">
        ${IC.search}
        <input class="alp-search-input" type="text" placeholder="${_esc(opts.searchPlaceholder || 'Search activity')}" aria-label="${_esc(opts.searchPlaceholder || 'Search activity')}" />
        <button class="alp-search-clear" aria-label="Clear search">${IC.close}</button>
      </div>
      <div class="alp-chips"></div>
      <div class="alp-embed-body"></div>
    </div>`;
    const chipsEl = host.querySelector('.alp-chips');
    const bodyEl  = host.querySelector('.alp-embed-body');
    const input   = host.querySelector('.alp-search-input');
    const draw = () => { chipsEl.innerHTML = chipsHTML(); bodyEl.innerHTML = _timelineHTML(visible(), !!opts.showLobby); };
    chipsEl.addEventListener('click', e => { const b = e.target.closest('.alp-chip'); if (!b) return; st.filter = b.dataset.key; draw(); });
    input.addEventListener('input', () => { st.search = input.value; draw(); });
    host.querySelector('.alp-search-clear').addEventListener('click', () => { input.value = ''; st.search = ''; input.focus(); draw(); });
    draw();
  };

  global.AuditLogPanel = AP;
})(window);
