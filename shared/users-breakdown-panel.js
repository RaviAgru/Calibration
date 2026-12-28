/* ============================================================================
 * UsersBreakdownPanel — SDS small side panel for the calibration "User breakdown".
 *
 * Shows the 3-state split (Calibrated / Added·pending calibration / Yet to reach
 * calibration) plus the list of reviewers who still owe ratings, with a per-reviewer
 * nudge bell and a charcoal primary "Nudge all" CTA. Opened from the compact
 * "View details" link in the Total Users breakdown hover tooltips.
 *
 * Usage:
 *   UsersBreakdownPanel.open({ title, calibrated, added, total, managers:[{name,role,img}] });
 *
 * Self-contained: scoped CSS injected once, single global `window.UsersBreakdownPanel`.
 * Nudge actions surface via the host page's global `showToast()` when present.
 * ========================================================================== */
(function (global) {
  'use strict';

  var BELL  = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
  var CLOSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var _CSS = `
#ubp-backdrop { position:fixed; inset:0; background:rgba(32,32,32,0.34); z-index:1300; opacity:0; pointer-events:none; transition:opacity .22s ease; }
#ubp-backdrop.is-open { opacity:1; pointer-events:auto; }
#ubp-panel { position:fixed; top:0; right:0; bottom:0; width:380px; max-width:92vw; background:var(--sds-bg-neutralWhite-default,#fff);
  z-index:1301; display:flex; flex-direction:column; transform:translateX(100%); transition:transform .28s cubic-bezier(.22,1,.36,1);
  box-shadow:-8px 0 32px rgba(32,32,32,0.14); font-family:var(--sds-font-family-darwin-sans,'Darwin Sans','Segoe UI',sans-serif); }
#ubp-panel.is-open { transform:translateX(0); }
#ubp-panel .ubp-head { flex:0 0 auto; display:flex; align-items:center; gap:10px; padding:14px 16px 14px 20px; border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#ubp-panel .ubp-title { font-size:var(--sds-title-xxs-bold-font-size,16px); font-weight:700; color:var(--sds-text-neutral-title,#202020); flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
#ubp-panel .ubp-x { width:32px; height:32px; border:none; background:transparent; border-radius:var(--sds-border-radius-4,4px); color:var(--sds-icon-neutral-default,#797979); display:flex; align-items:center; justify-content:center; cursor:pointer; }
#ubp-panel .ubp-x:hover { background:var(--sds-bg-neutralGrey-light2,#f6f6f6); color:var(--sds-icon-neutral-hover,#202020); }
#ubp-panel .ubp-body { flex:1; overflow-y:auto; padding:20px; }
#ubp-panel .ubp-foot { flex:0 0 auto; display:flex; padding:12px 20px; border-top:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#ubp-panel .ubp-legend { display:flex; flex-direction:column; gap:14px; }
#ubp-panel .ubp-row { display:flex; align-items:center; gap:10px; font-size:var(--sds-body-m-book-font-size,14px); }
#ubp-panel .ubp-dot { width:11px; height:11px; border-radius:var(--sds-border-radius-2,2px); flex:0 0 auto; }
#ubp-panel .ubp-dot--cal { background:var(--sds-bg-feedback-successHigh,#00a251); }
#ubp-panel .ubp-dot--add { background:var(--sds-text-neutral-ghost,#797979); }
#ubp-panel .ubp-dot--none { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#ubp-panel .ubp-row-name { flex:1; min-width:0; color:var(--sds-text-neutral-body,#4d4d4d); }
#ubp-panel .ubp-row-count { font-weight:var(--sds-body-m-medium-font-weight,600); color:var(--sds-text-neutral-title,#202020); }
#ubp-panel .ubp-div { height:1px; background:var(--sds-border-neutralGrey-light2,#e9e9e9); margin:18px 0; }
#ubp-panel .ubp-pending { font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-ghost,#797979); margin-bottom:6px; }
#ubp-panel .ubp-pending strong { color:var(--sds-text-feedback-warning,#ffad0d); font-weight:600; }
#ubp-panel .ubp-mgr { display:flex; align-items:center; gap:12px; padding:12px 0; }
#ubp-panel .ubp-mgr + .ubp-mgr { border-top:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#ubp-panel .ubp-mgr-av { width:32px; height:32px; border-radius:50%; background-size:cover; background-position:center; flex:0 0 auto; background-image:linear-gradient(135deg,#0183ff 0%,#0052c5 100%); }
#ubp-panel .ubp-mgr-text { flex:1; min-width:0; }
#ubp-panel .ubp-mgr-name { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#202020); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#ubp-panel .ubp-mgr-role { font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-ghost,#797979); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#ubp-panel .ubp-bell { width:32px; height:32px; border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); background:#fff; border-radius:var(--sds-border-radius-4,4px); color:var(--sds-icon-neutral-default,#797979); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; flex:0 0 auto; }
#ubp-panel .ubp-bell:hover { background:var(--sds-bg-neutralGrey-light2,#f6f6f6); color:var(--sds-text-neutralBlue-active,#0183ff); border-color:var(--sds-text-neutralBlue-active,#0183ff); }
#ubp-panel .ubp-nudge-all { flex:1; display:inline-flex; align-items:center; justify-content:center; gap:8px; height:40px; border:none; border-radius:var(--sds-border-radius-4,4px); background:var(--sds-bg-primary-active,#202020); color:#fff; font-family:inherit; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,600); cursor:pointer; }
#ubp-panel .ubp-nudge-all:hover { background:#000; }
`;

  var _state = { managers: [] };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function _toast(msg) { if (typeof global.showToast === 'function') global.showToast(msg, 'success'); }

  function _ensure() {
    if (document.getElementById('ubp-panel')) return;
    var style = document.createElement('style'); style.id = 'ubp-style'; style.textContent = _CSS; document.head.appendChild(style);
    var bd = document.createElement('div'); bd.id = 'ubp-backdrop'; document.body.appendChild(bd);
    var p = document.createElement('aside'); p.id = 'ubp-panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'User breakdown'); document.body.appendChild(p);
    bd.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  function open(opts) {
    opts = opts || {};
    _ensure();
    var total = opts.total || 0;
    var cal = Math.max(0, Math.min(opts.calibrated || 0, total));
    var add = Math.max(0, Math.min(opts.added || 0, total));
    var pending = Math.max(0, add - cal);
    var awaiting = Math.max(0, total - add);
    var mgrs = Array.isArray(opts.managers) ? opts.managers : [];
    _state.managers = mgrs;

    var legend =
      '<div class="ubp-legend">'
      + '<div class="ubp-row"><span class="ubp-dot ubp-dot--cal"></span><span class="ubp-row-name">Calibrated</span><span class="ubp-row-count">' + cal + '</span></div>'
      + '<div class="ubp-row"><span class="ubp-dot ubp-dot--add"></span><span class="ubp-row-name">Added · pending calibration</span><span class="ubp-row-count">' + pending + '</span></div>'
      + '<div class="ubp-row"><span class="ubp-dot ubp-dot--none"></span><span class="ubp-row-name">Yet to reach calibration</span><span class="ubp-row-count">' + awaiting + '</span></div>'
      + '</div>';

    var mgrSection = mgrs.length
      ? '<div class="ubp-div"></div><div class="ubp-pending">Pending on <strong>' + mgrs.length + ' reviewer' + (mgrs.length === 1 ? '' : 's') + '</strong></div>'
        + mgrs.map(function (m, i) {
            return '<div class="ubp-mgr"><div class="ubp-mgr-av" style="background-image:url(' + esc(m.img) + ')"></div>'
              + '<div class="ubp-mgr-text"><div class="ubp-mgr-name">' + esc(m.name) + '</div><div class="ubp-mgr-role">' + esc(m.role || 'Reviewer') + '</div></div>'
              + '<button class="ubp-bell" type="button" title="Nudge ' + esc(m.name) + '" aria-label="Nudge ' + esc(m.name) + '" onclick="UsersBreakdownPanel._nudgeOne(' + i + ')">' + BELL + '</button></div>';
          }).join('')
      : '';

    var foot = mgrs.length
      ? '<div class="ubp-foot"><button class="ubp-nudge-all" type="button" onclick="UsersBreakdownPanel._nudgeAll()">' + BELL + ' Nudge all</button></div>'
      : '';

    var p = document.getElementById('ubp-panel');
    p.innerHTML =
      '<div class="ubp-head"><span class="ubp-title">' + esc(opts.title || 'User breakdown') + '</span>'
      + '<button class="ubp-x" type="button" aria-label="Close" onclick="UsersBreakdownPanel.close()">' + CLOSE + '</button></div>'
      + '<div class="ubp-body">' + legend + mgrSection + '</div>'
      + foot;

    requestAnimationFrame(function () {
      document.getElementById('ubp-backdrop').classList.add('is-open');
      p.classList.add('is-open');
    });
  }

  function close() {
    var p = document.getElementById('ubp-panel'); var bd = document.getElementById('ubp-backdrop');
    if (p) p.classList.remove('is-open');
    if (bd) bd.classList.remove('is-open');
  }
  function _nudgeOne(i) { var m = _state.managers[i]; if (m) _toast('Nudged ' + m.name + ' to submit ratings'); }
  function _nudgeAll() { var n = _state.managers.length; close(); _toast('Nudged ' + n + ' reviewer' + (n === 1 ? '' : 's') + ' to submit ratings'); }

  global.UsersBreakdownPanel = { open: open, close: close, _nudgeOne: _nudgeOne, _nudgeAll: _nudgeAll };
})(window);
