/* ============================================================================
 * AddToLobbyPanel — Bulk "Add to lobby" side panel
 *
 * Opened from the employee-table bulk-action bar. Lets an HRBP take the selected
 * employees and either drop them into an EXISTING lobby (single-select list with
 * search) or kick off a NEW lobby (secondary CTA → create-lobby flow).
 *
 * Built on canonical SDS components (per the SDS skill catalog + tokens-meta):
 *   • SDS Avatar / Avatar Group (+ pile tooltip)   — selected employees
 *   • SDS Input (search)                            — lobby filter
 *   • SDS Radio list                                — single lobby selection
 *   • SDS Button (charcoal primary CTA)             — footer "Add to lobby"
 *   • SDS Button (secondary)                        — "Create new lobby"
 *
 * Usage:
 *   AddToLobbyPanel.open({
 *     cycleId, currentLobbyId,            // currentLobbyId optional (excluded from list)
 *     employees:[{id,name,img}],
 *     lobbies:[{id,name,total,status}],
 *     onAddToLobby(lobbyId),             // existing-lobby CTA
 *     onCreateNew()                      // "Create new lobby" secondary
 *   });
 *
 * Self-contained: scoped CSS, single global `window.AddToLobbyPanel`.
 * ========================================================================== */

(function (global) {
  'use strict';

  const _CLOSE  = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  const _SEARCH = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  const _PLUS   = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;

  const _CSS = `
/* ── Panel chrome (SDS side panel) ───────────────────────────── */
#atl-backdrop { position:fixed; inset:0; background:rgba(32,32,32,0.34); z-index:1300; opacity:0; pointer-events:none; transition:opacity 0.22s ease; }
#atl-backdrop.atl-open { opacity:1; pointer-events:auto; }
#atl-panel {
  position:fixed; top:0; right:0; bottom:0; width:440px; max-width:92vw; background:#fff;
  z-index:1301; display:flex; flex-direction:column; transform:translateX(100%);
  transition:transform 0.28s cubic-bezier(0.22,1,0.36,1); box-shadow:-8px 0 32px rgba(32,32,32,0.14);
  font-family:var(--sds-font-family-darwin-sans,'Darwin Sans','Segoe UI',sans-serif);
}
#atl-panel.atl-open { transform:translateX(0); }
#atl-root .atl-head { flex:0 0 auto; display:flex; align-items:center; gap:10px; padding:14px 16px 14px 20px; border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#atl-root .atl-head-title { font-size:var(--sds-title-xxs-bold-font-size,16px); font-weight:700; color:var(--sds-text-neutral-title,#202020); flex:1; min-width:0; }
#atl-root .atl-body { flex:1; overflow-y:auto; padding:16px 20px 20px; }
#atl-root .atl-foot { flex:0 0 auto; display:flex; align-items:center; justify-content:flex-end; gap:8px; padding:12px 20px; border-top:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#atl-root .atl-section-label { font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; color:var(--sds-text-neutral-ghost,#797979); margin:0 0 10px; }
#atl-root .atl-section-label + .atl-section-label { margin-top:18px; }

/* ── Selected-employees row ── */
#atl-root .atl-sel { display:flex; align-items:center; gap:12px; margin-bottom:6px; }
#atl-root .atl-sel-count { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:600; color:var(--sds-text-neutral-title,#202020); }

/* ── SDS Avatar / Avatar Group ── */
#atl-root .sds-avatar { --sds-avatar-size:32px; align-items:center; display:inline-flex; flex:none; font-size:12px; font-weight:500; height:var(--sds-avatar-size); justify-content:center; line-height:1; position:relative; width:var(--sds-avatar-size); color:var(--sds-text-neutral-title,#202020); }
#atl-root .sds-avatar--circle, #atl-root .sds-avatar--circle .sds-avatar__surface { border-radius:50%; }
#atl-root .sds-avatar__surface { align-items:center; background:var(--sds-bg-neutralBlue-default,#d9efff); display:inline-flex; height:100%; justify-content:center; overflow:hidden; position:relative; width:100%; }
#atl-root .sds-avatar__image { border-radius:inherit; display:block; height:100%; object-fit:cover; width:100%; }
#atl-root .sds-avatar__initials { display:block; max-width:100%; overflow:hidden; padding:0 2px; text-align:center; text-overflow:ellipsis; white-space:nowrap; }
#atl-root .sds-avatar-group { align-items:center; display:inline-flex; isolation:isolate; }
#atl-root .sds-avatar-group__avatar { box-shadow:0 0 0 2px #fff; }
#atl-root .sds-avatar-group__avatar + .sds-avatar-group__avatar { margin-left:calc(var(--sds-avatar-size) * -0.28); }

/* ── Avatar-pile tooltip (SDS Tooltip — white-card variant) ── */
#atl-root .atl-avp { position:relative; display:inline-flex; align-items:center; }
#atl-root .atl-avp-tip {
  position:absolute; top:calc(100% + 8px); left:0;
  min-width:220px; max-width:300px;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:var(--sds-border-radius-8,8px);
  box-shadow:0 8px 24px rgba(32,32,32,0.18);
  padding:8px;
  opacity:0; pointer-events:none; transform:translateY(-4px);
  transition:opacity .14s ease, transform .14s ease;
  z-index:1310; max-height:280px; overflow-y:auto;
}
#atl-root .atl-avp:hover .atl-avp-tip, #atl-root .atl-avp:focus-within .atl-avp-tip { opacity:1; pointer-events:auto; transform:translateY(0); }
#atl-root .atl-avp-tip-head { font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; color:var(--sds-text-neutral-ghost,#797979); padding:4px 8px 6px; }
#atl-root .atl-avp-tip-item { display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:var(--sds-border-radius-4,4px); }
#atl-root .atl-avp-tip-item:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
#atl-root .atl-avp-tip-item .sds-avatar { --sds-avatar-size:24px; font-size:10px; }
#atl-root .atl-avp-tip-name { font-size:13px; line-height:18px; color:var(--sds-text-neutral-title,#202020); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#atl-root .atl-avp-tip-id { font-size:11px; line-height:14px; color:var(--sds-text-neutral-ghost,#797979); margin-left:auto; }

/* ════ SDS Search input ════ */
#atl-root .atl-search { position:relative; display:flex; align-items:center; margin-bottom:12px; }
#atl-root .atl-search > svg { position:absolute; left:11px; color:var(--sds-icon-neutral-ghost,#a6a6a6); pointer-events:none; }
#atl-root .atl-search-input {
  width:100%; height:36px; padding:0 12px 0 34px; box-sizing:border-box;
  border:1px solid var(--sds-border-primary-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px);
  background:var(--sds-bg-neutralWhite-default,#fff); font-family:inherit; font-size:13px;
  color:var(--sds-text-neutral-title,#202020); transition:border-color .12s;
}
#atl-root .atl-search-input::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }
#atl-root .atl-search-input:focus { outline:none; border-color:var(--sds-border-neutralBlue-active,#0183ff); box-shadow:0 0 0 2px rgba(1,131,255,0.12); }

/* ── Lobby list (single-select radio rows) ── */
#atl-root .atl-list { display:flex; flex-direction:column; gap:8px; }
#atl-root .atl-lobby {
  display:flex; align-items:center; gap:12px; width:100%; box-sizing:border-box;
  padding:10px 12px; cursor:pointer; text-align:left;
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px);
  background:var(--sds-bg-neutralWhite-default,#fff); font-family:inherit; transition:border-color .12s, background .12s;
}
#atl-root .atl-lobby:hover { background:var(--sds-bg-neutralGrey-light1,#fafafa); border-color:var(--sds-border-neutralGrey-default,#d0d0d0); }
#atl-root .atl-lobby.is-selected { border-color:var(--sds-border-neutralBlue-active,#0183ff); background:var(--sds-bg-neutralBlue-light1,#eef5ff); }
#atl-root .atl-radio { flex:none; width:18px; height:18px; border-radius:50%; border:2px solid var(--sds-border-primary-default,#a6a6a6); position:relative; }
#atl-root .atl-lobby.is-selected .atl-radio { border-color:var(--sds-border-neutralBlue-active,#0183ff); }
#atl-root .atl-lobby.is-selected .atl-radio::after { content:''; position:absolute; inset:3px; border-radius:50%; background:var(--sds-bg-neutralBlue-active,#0183ff); }
#atl-root .atl-lobby-info { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
#atl-root .atl-lobby-name { font-size:13px; font-weight:600; color:var(--sds-text-neutral-title,#202020); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#atl-root .atl-lobby-sub { font-size:11px; color:var(--sds-text-neutral-ghost,#797979); }
#atl-root .atl-lobby-note { color:var(--sds-text-feedback-warning,#946200); font-weight:600; }
#atl-root .atl-lobby-note--all { color:var(--sds-text-neutral-ghost,#797979); }
/* All selected employees already members → row disabled (not selectable) */
#atl-root .atl-lobby.is-disabled { cursor:not-allowed; background:var(--sds-bg-neutralGrey-light1,#fafafa); border-color:var(--sds-border-neutralGrey-light2,#e9e9e9); }
#atl-root .atl-lobby.is-disabled:hover { background:var(--sds-bg-neutralGrey-light1,#fafafa); border-color:var(--sds-border-neutralGrey-light2,#e9e9e9); }
#atl-root .atl-lobby.is-disabled .atl-lobby-name { color:var(--sds-text-neutral-ghost,#797979); }
#atl-root .atl-lobby.is-disabled .atl-radio { opacity:0.4; }
#atl-root .atl-empty { padding:24px 12px; text-align:center; font-size:13px; color:var(--sds-text-neutral-ghost,#797979); }

/* ── SDS Status Tag (small) — lobby status ── */
#atl-root .sds-status-tag { display:inline-flex; align-items:center; justify-content:center; flex:none; gap:2px;
  border:0; border-left:3px solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px);
  padding:2px 8px; min-height:0; font-family:inherit; font-size:11px; font-weight:500; line-height:16px;
  color:var(--sds-text-neutral-title,#131313); white-space:nowrap; background:var(--sds-bg-neutralGrey-light1,#f0f0f0); }
#atl-root .sds-status-tag--success { background:var(--sds-bg-feedback-successLow,#e5f6ee); border-left-color:var(--sds-bg-feedback-successHigh,#00a251); }
#atl-root .sds-status-tag--warning { background:var(--sds-bg-feedback-warningLow,#fff7e5); border-left-color:var(--sds-bg-feedback-warningHigh,#ffad0d); }
#atl-root .sds-status-tag--error   { background:var(--sds-bg-feedback-errorLow,#ffe9e9); border-left-color:var(--sds-bg-feedback-errorHigh,#ff2323); }
#atl-root .sds-status-tag--info    { background:var(--sds-bg-feedback-infoLow,#d0ebff); border-left-color:var(--sds-border-neutralBlue-active,#0183ff); }
#atl-root .sds-status-tag--neutral { background:var(--sds-bg-neutralGrey-light1,#f0f0f0); border-left-color:var(--sds-border-neutralGrey-default,#a6a6a6); }

/* ════ SDS Button (charcoal primary CTA) ════ */
#atl-root .sds-button { --b-bg:var(--sds-bg-primary-active,#202020); --b-hover:#000; --b-border:var(--sds-bg-primary-active,#202020); --b-fg:#fff; align-items:center; background:var(--b-bg); border:1px solid var(--b-border); border-radius:var(--sds-border-radius-4,4px); color:var(--b-fg); cursor:pointer; display:inline-flex; flex:none; font-family:inherit; gap:6px; justify-content:center; white-space:nowrap; }
#atl-root .sds-button--medium { font-size:14px; height:32px; line-height:18px; min-width:32px; padding:6px 15px; }
#atl-root .sds-button--secondary { --b-bg:#fff; --b-hover:#f7f7f7; --b-border:var(--sds-border-neutralGrey-default,#a6a6a6); --b-fg:var(--sds-text-neutral-title,#202020); }
#atl-root .sds-button--tertiary { --b-bg:transparent; --b-hover:#f2f2f2; --b-border:transparent; --b-fg:var(--sds-text-neutral-title,#202020); }
#atl-root .sds-button--icon-only { padding-left:0; padding-right:0; width:32px; }
#atl-root .sds-button:hover:not(:disabled) { background:var(--b-hover); }
#atl-root .sds-button:disabled { opacity:0.45; cursor:not-allowed; }
#atl-root .sds-button__icon-slot { display:inline-flex; align-items:center; justify-content:center; width:16px; height:16px; }
`;

  const _esc = s => { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
  const _initials = (name) => (name || 'U').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');

  /* ── State ── */
  let _opts = null;
  let _selectedLobbyId = null;
  let _search = '';

  function _avatar(emp, extraClass) {
    const isImg = !!emp.img;
    const cls = `sds-avatar sds-avatar--32 sds-avatar--circle sds-avatar--type-${isImg ? 'image' : 'initials'} ${extraClass || ''}`.trim();
    const inner = isImg
      ? `<span class="sds-avatar__surface"><img class="sds-avatar__image" src="${_esc(emp.img)}" alt=""></span>`
      : `<span class="sds-avatar__surface"><span class="sds-avatar__initials">${_esc(_initials(emp.name))}</span></span>`;
    return `<span class="${cls}" role="img" aria-label="${_esc(emp.name)}">${inner}</span>`;
  }

  // Selected-employees avatar group with hover tooltip listing everyone.
  function _empGroup(emps) {
    const max = 5, overflow = emps.length - max;
    const groupAvatars = emps.slice(0, max).map(e => _avatar(e, 'sds-avatar-group__avatar')).join('');
    const more = overflow > 0
      ? `<span class="sds-avatar sds-avatar--32 sds-avatar--circle sds-avatar--type-initials sds-avatar-group__avatar" role="img" aria-label="${overflow} more"><span class="sds-avatar__surface"><span class="sds-avatar__initials">+${overflow}</span></span></span>`
      : '';
    const tipItems = emps.map(e =>
      `<div class="atl-avp-tip-item">${_avatar(e)}<span class="atl-avp-tip-name">${_esc(e.name)}</span><span class="atl-avp-tip-id">${_esc(e.id)}</span></div>`
    ).join('');
    return `<span class="atl-avp" tabindex="0" aria-label="Selected employees (${emps.length})">
      <span class="sds-avatar-group sds-avatar-group--32">${groupAvatars}${more}</span>
      <div class="atl-avp-tip" role="tooltip"><div class="atl-avp-tip-head">${emps.length} Selected</div>${tipItems}</div>
    </span>`;
  }

  function _boot() {
    if (document.getElementById('atl-root')) return;
    const style = document.createElement('style');
    style.id = 'atl-styles';
    style.textContent = _CSS;
    document.head.appendChild(style);
    const root = document.createElement('div');
    root.id = 'atl-root';
    root.innerHTML = `<div id="atl-backdrop"></div><aside id="atl-panel" role="dialog" aria-label="Add to lobby"></aside>`;
    document.body.appendChild(root);
    document.getElementById('atl-backdrop').addEventListener('click', () => ATL.close());
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && _opts) ATL.close(); });
  }

  function _filteredLobbies() {
    const cur = _opts.currentLobbyId || null;
    const q = _search.trim().toLowerCase();
    return (_opts.lobbies || [])
      .filter(l => l.id !== cur)
      .filter(l => !q || (l.name || '').toLowerCase().includes(q));
  }

  // One lobby row — radio + heading/subheading + small SDS status tag (no house icon).
  // Membership of the selected employees drives two states:
  //   • ALL selected already members  → disabled + "Already in this lobby"
  //   • SOME selected already members → still selectable + "N already in this lobby" note
  function _lobbyRowHTML(l) {
    const totalSel = (_opts.employees || []).length;
    const inLob = l.selectedInLobby || 0;
    const allIn  = inLob > 0 && inLob >= totalSel;
    const someIn = inLob > 0 && !allIn;
    const sel = !allIn && l.id === _selectedLobbyId;
    const n = (l.total != null) ? l.total : (l.count != null ? l.count : null);
    const variant = l.statusVariant || 'neutral';
    const subBits = [];
    if (n != null) subBits.push(`${n} employee${n === 1 ? '' : 's'}`);
    if (allIn)       subBits.push(`<span class="atl-lobby-note atl-lobby-note--all">Already in this lobby</span>`);
    else if (someIn) subBits.push(`<span class="atl-lobby-note">${inLob} already in this lobby</span>`);
    const clickAttr = allIn ? ' aria-disabled="true"' : ` onclick="AddToLobbyPanel._select('${_esc(l.id)}')"`;
    return `<button type="button" class="atl-lobby${sel ? ' is-selected' : ''}${allIn ? ' is-disabled' : ''}"${clickAttr}>
      <span class="atl-radio"></span>
      <span class="atl-lobby-info">
        <span class="atl-lobby-name">${_esc(l.name)}</span>
        ${subBits.length ? `<span class="atl-lobby-sub">${subBits.join(' · ')}</span>` : ''}
      </span>
      ${l.status ? `<span class="sds-status-tag sds-status-tag--${_esc(variant)}">${_esc(l.status)}</span>` : ''}
    </button>`;
  }
  function _listInnerHTML() {
    const lobbies = _filteredLobbies();
    return lobbies.length
      ? lobbies.map(_lobbyRowHTML).join('')
      : `<div class="atl-empty">${_search ? 'No lobbies match your search.' : 'No other lobbies in this cycle yet.'}</div>`;
  }

  function _render() {
    const panel = document.getElementById('atl-panel');
    const emps = _opts.employees || [];
    const prevScroll = (() => { const b = panel.querySelector('.atl-body'); return b ? b.scrollTop : 0; })();

    panel.innerHTML = `
      <div class="atl-head">
        <span class="atl-head-title">Add to lobby</span>
        <button class="sds-button sds-button--tertiary sds-button--medium sds-button--icon-only" aria-label="Close" onclick="AddToLobbyPanel.close()"><span class="sds-button__icon-slot">${_CLOSE}</span></button>
      </div>
      <div class="atl-body">
        <div class="atl-section-label">${emps.length} ${emps.length === 1 ? 'employee' : 'employees'} selected</div>
        <div class="atl-sel">${_empGroup(emps)}</div>

        <div class="atl-section-label">Choose a lobby</div>
        <div class="atl-search">${_SEARCH}
          <input type="text" class="atl-search-input" placeholder="Search lobbies…" value="${_esc(_search)}" oninput="AddToLobbyPanel._onSearch(this.value)">
        </div>
        <div class="atl-list">${_listInnerHTML()}</div>
      </div>
      <div class="atl-foot">
        <button class="sds-button sds-button--secondary sds-button--medium" onclick="AddToLobbyPanel._createNew()"><span class="sds-button__icon-slot">${_PLUS}</span>Create new lobby</button>
        <button class="sds-button sds-button--primary sds-button--medium" id="atl-add-btn" ${_selectedLobbyId ? '' : 'disabled'} onclick="AddToLobbyPanel._confirm()">Add to lobby</button>
      </div>`;

    const body = panel.querySelector('.atl-body');
    if (body) body.scrollTop = prevScroll;
  }

  const ATL = {
    open(opts) {
      _boot();
      _opts = Object.assign({}, opts);
      _selectedLobbyId = null;
      _search = '';
      if (!_opts.employees || !_opts.employees.length) return;
      _render();
      setTimeout(() => {
        document.getElementById('atl-backdrop').classList.add('atl-open');
        document.getElementById('atl-panel').classList.add('atl-open');
      }, 0);
    },
    close() {
      const bd = document.getElementById('atl-backdrop');
      const pn = document.getElementById('atl-panel');
      if (bd) bd.classList.remove('atl-open');
      if (pn) pn.classList.remove('atl-open');
      _opts = null;
    },
    _onSearch(v) {
      _search = v || '';
      // Re-render only the list so the search input keeps focus.
      const listEl = document.querySelector('#atl-panel .atl-list');
      if (!listEl) { _render(); return; }
      listEl.innerHTML = _listInnerHTML();
    },
    _select(id) {
      // Block selection of lobbies where every selected employee is already a member.
      const l = (_opts.lobbies || []).find(x => x.id === id);
      const totalSel = (_opts.employees || []).length;
      if (l && (l.selectedInLobby || 0) > 0 && (l.selectedInLobby || 0) >= totalSel) return;
      _selectedLobbyId = (_selectedLobbyId === id) ? null : id;
      _render();
    },
    _createNew() {
      const fn = _opts && _opts.onCreateNew;
      ATL.close();
      if (typeof fn === 'function') fn();
    },
    _confirm() {
      if (!_selectedLobbyId) return;
      const id = _selectedLobbyId;
      const fn = _opts && _opts.onAddToLobby;
      ATL.close();
      if (typeof fn === 'function') fn(id);
    }
  };

  global.AddToLobbyPanel = ATL;
})(window);
