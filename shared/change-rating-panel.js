/* ============================================================================
 * ChangeRatingPanel — Bulk "Change Ratings" side panel
 *
 * Built on canonical SDS components (per the SDS skill catalog + tokens-meta):
 *   • SDS Dropdown  (.sds-dropdown / -trigger / -list / -option)  — rating select
 *   • SDS Input     (.sds-input)                                  — open-text rating
 *   • SDS Textarea  (token-built, primary border + neutral text)  — comments
 *   • SDS Avatar / Avatar Group                                   — selected employees
 *   • Warning banner composed from SDS feedback tokens            — overwrite notice
 *   • SDS Button (charcoal primary CTA per SDS rule)              — footer + toggle
 *
 * All text uses SDS neutral tokens (title for entered/selected content, ghost
 * for placeholders, label for hints) so it matches the rest of the page.
 *
 * Two switchable input variations (header toggle, for demos):
 *   • "Dropdown" — [No change · 1–5] SDS dropdown; a value reveals a per-field
 *      SDS comment area.
 *   • "Text"     — SDS inputs (placeholder "Enter updated rating", helper hint
 *      "No changes will be made to ratings if left empty"), plus one shared
 *      SDS comment area.
 *
 * Usage:
 *   ChangeRatingPanel.open({ employees:[{id,name,img}], params:[{id,label}], onSave });
 *   // onSave({ changes, fieldComments, bulkComment, mode })
 *
 * Self-contained: scoped CSS, single global `window.ChangeRatingPanel`.
 * ========================================================================== */

(function (global) {
  'use strict';

  const _CHEV = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const _CHECK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
  const _WARN = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M7.1 2.7 1.7 12a1 1 0 0 0 .9 1.5h10.8a1 1 0 0 0 .9-1.5L8.9 2.7a1 1 0 0 0-1.8 0Z" fill="currentColor"/><path d="M8 5.7v3.4M8 11.4h.01" stroke="#fff" stroke-linecap="round" stroke-width="1.4"/></svg>`;
  const _CLOSE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

  const _CSS = `
/* ── Panel chrome (SDS side panel) ───────────────────────────── */
#crp-backdrop { position:fixed; inset:0; background:rgba(32,32,32,0.34); z-index:1300; opacity:0; pointer-events:none; transition:opacity 0.22s ease; }
#crp-backdrop.crp-open { opacity:1; pointer-events:auto; }
#crp-panel {
  position:fixed; top:0; right:0; bottom:0; width:460px; max-width:92vw; background:#fff;
  z-index:1301; display:flex; flex-direction:column; transform:translateX(100%);
  transition:transform 0.28s cubic-bezier(0.22,1,0.36,1); box-shadow:-8px 0 32px rgba(32,32,32,0.14);
  font-family:var(--sds-font-family-darwin-sans,'Darwin Sans','Segoe UI',sans-serif);
}
#crp-panel.crp-open { transform:translateX(0); }
#crp-root .crp-head { flex:0 0 auto; display:flex; align-items:center; gap:10px; padding:14px 16px 14px 20px; border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#crp-root .crp-head-title { font-size:var(--sds-title-xxs-bold-font-size,16px); font-weight:700; color:var(--sds-text-neutral-title,#202020); flex:1; min-width:0; }
#crp-root .crp-body { flex:1; overflow-y:auto; padding:16px 20px 20px; }
#crp-root .crp-foot { flex:0 0 auto; display:flex; justify-content:flex-end; gap:8px; padding:12px 20px; border-top:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#crp-root .crp-section-label { font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; color:var(--sds-text-neutral-ghost,#797979); margin:16px 0 10px; }
#crp-root .crp-emp-list { display:flex; flex-direction:column; gap:10px; }
#crp-root .crp-emp-list .crp-id { color:var(--sds-text-neutral-ghost,#797979); }
#crp-root .crp-field { margin-bottom:16px; }
#crp-root .crp-field + .crp-field { margin-top:0; }
#crp-root .crp-field-label { display:block; font-size:var(--sds-body-s-book-font-size,12px); line-height:16px; color:var(--sds-text-neutral-label,#4d4d4d); margin-bottom:6px; }
#crp-root .crp-field-comment { margin-top:8px; }
#crp-root .crp-comment-block { margin-top:18px; }

/* ── SDS Alert (SDS-Reference node 6673-139259): feedback-Low bg + feedback-Mid border ── */
#crp-root .alert { display:flex; align-items:flex-start; gap:var(--sds-gap-8,8px); padding:var(--sds-padding-12,12px); border:1px solid; border-radius:var(--sds-border-radius-4,4px); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-body,#4d4d4d); margin:0; }
#crp-root .alert-icon { flex-shrink:0; display:inline-flex; align-items:center; }
#crp-root .alert-body { margin:0; }
#crp-root .alert-body strong { font-weight:var(--sds-body-s-medium-font-weight,600); color:var(--sds-text-neutral-title,#202020); }
#crp-root .sds-alert-warning { background:var(--sds-bg-feedback-warningLow,#fff7e5); border-color:var(--sds-border-feedback-warningMid,#ffdf9e); }
#crp-root .sds-alert-warning .alert-icon { color:var(--sds-bg-feedback-warningHigh,#e8a200); }

/* ── SDS Avatar / Avatar Group ── */
#crp-root .sds-avatar { --sds-avatar-size:32px; align-items:center; display:inline-flex; flex:none; font-size:12px; font-weight:500; height:var(--sds-avatar-size); justify-content:center; line-height:1; position:relative; width:var(--sds-avatar-size); color:var(--sds-text-neutral-title,#202020); }
#crp-root .sds-avatar--circle, #crp-root .sds-avatar--circle .sds-avatar__surface { border-radius:50%; }
#crp-root .sds-avatar__surface { align-items:center; background:var(--sds-bg-neutralBlue-default,#d9efff); display:inline-flex; height:100%; justify-content:center; overflow:hidden; position:relative; width:100%; }
#crp-root .sds-avatar__image { border-radius:inherit; display:block; height:100%; object-fit:cover; width:100%; }
#crp-root .sds-avatar__initials { display:block; max-width:100%; overflow:hidden; padding:0 2px; text-align:center; text-overflow:ellipsis; white-space:nowrap; }
#crp-root .sds-avatar-item { align-items:center; display:inline-flex; gap:8px; }
#crp-root .sds-avatar-item__label { color:var(--sds-text-neutral-title,#202020); font-size:13px; font-weight:500; line-height:18px; }
#crp-root .sds-avatar-group { align-items:center; display:inline-flex; isolation:isolate; }
#crp-root .sds-avatar-group__avatar { box-shadow:0 0 0 2px #fff; }
#crp-root .sds-avatar-group__avatar + .sds-avatar-group__avatar { margin-left:calc(var(--sds-avatar-size) * -0.28); }

/* ── Avatar-pile tooltip (SDS Tooltip — white-card variant, node-id=6673-100376) ── */
#crp-root .crp-avp { position:relative; display:inline-flex; align-items:center; }
#crp-root .crp-avp-tip {
  position:absolute; top:calc(100% + 8px); left:0;
  min-width:240px; max-width:320px;
  background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:var(--sds-border-radius-8,8px);
  box-shadow:0 8px 24px rgba(32,32,32,0.18);
  padding:8px;
  opacity:0; pointer-events:none; transform:translateY(-4px);
  transition:opacity .14s ease, transform .14s ease;
  z-index:1310;
  max-height:280px; overflow-y:auto;
}
#crp-root .crp-avp:hover .crp-avp-tip,
#crp-root .crp-avp:focus-within .crp-avp-tip { opacity:1; pointer-events:auto; transform:translateY(0); }
#crp-root .crp-avp-tip-head {
  font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.04em;
  color:var(--sds-text-neutral-ghost,#797979);
  padding:4px 8px 6px;
}
#crp-root .crp-avp-tip-item {
  display:flex; align-items:center; gap:8px;
  padding:6px 8px; border-radius:var(--sds-border-radius-4,4px);
}
#crp-root .crp-avp-tip-item:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
#crp-root .crp-avp-tip-item .sds-avatar { --sds-avatar-size:24px; font-size:10px; }
#crp-root .crp-avp-tip-name {
  font-size:13px; line-height:18px; color:var(--sds-text-neutral-title,#202020);
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
#crp-root .crp-avp-tip-id {
  font-size:11px; line-height:14px; color:var(--sds-text-neutral-ghost,#797979);
}

/* ════ SDS Input (catalog: Form Input) ════ */
#crp-root .sds-input {
  height:32px; padding:0 var(--sds-padding-8,8px); border:1px solid var(--sds-border-primary-default,#a6a6a6);
  border-radius:var(--sds-border-radius-4,4px); background:var(--sds-bg-neutralWhite-default,#fff);
  color:var(--sds-text-neutral-title,#202020); font:inherit; font-size:var(--sds-body-m-book-font-size,14px); width:100%; outline:none; box-sizing:border-box;
}
#crp-root .sds-input:hover { border-color:var(--sds-border-neutralGrey-hover,#767676); }
#crp-root .sds-input:focus { border-color:var(--sds-border-neutralBlue-active,#0183ff); box-shadow:0 0 0 1px var(--sds-border-neutralBlue-active,#0183ff); }
#crp-root .sds-input::placeholder { color:var(--sds-text-neutral-ghost,#797979); }

/* ════ SDS Textarea (token-built to match Input) ════ */
#crp-root .sds-textarea {
  width:100%; box-sizing:border-box; min-height:64px; padding:var(--sds-padding-8,8px) var(--sds-padding-8,8px);
  border:1px solid var(--sds-border-primary-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px);
  background:var(--sds-bg-neutralWhite-default,#fff); color:var(--sds-text-neutral-title,#202020);
  font:inherit; font-size:var(--sds-body-m-book-font-size,14px); line-height:18px; resize:vertical; outline:none;
}
#crp-root .sds-textarea:hover { border-color:var(--sds-border-neutralGrey-hover,#767676); }
#crp-root .sds-textarea:focus { border-color:var(--sds-border-neutralBlue-active,#0183ff); box-shadow:0 0 0 1px var(--sds-border-neutralBlue-active,#0183ff); }
#crp-root .sds-textarea::placeholder { color:var(--sds-text-neutral-ghost,#797979); }

/* ════ SDS Dropdown (catalog: Dropdown — Full CSS) ════ */
#crp-root .sds-dropdown { position:relative; width:100%; }
#crp-root .sds-dropdown-trigger {
  display:flex; align-items:center; justify-content:space-between; width:100%; height:32px;
  padding:0 var(--sds-padding-8,8px); background:var(--sds-bg-neutralWhite-default,#fff);
  border:1px solid var(--sds-border-primary-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px);
  color:var(--sds-text-neutral-title,#202020); font-size:var(--sds-body-m-book-font-size,14px); font-family:inherit; cursor:pointer; outline:none;
}
#crp-root .sds-dropdown-trigger:hover { border-color:var(--sds-border-neutralGrey-hover,#767676); }
#crp-root .sds-dropdown-trigger.is-open { border-color:var(--sds-border-neutralBlue-active,#0183ff); box-shadow:0 0 0 1px var(--sds-border-neutralBlue-active,#0183ff); border-radius:var(--sds-border-radius-4,4px) var(--sds-border-radius-4,4px) 0 0; }
#crp-root .sds-dropdown-label { flex:1; text-align:left; }
#crp-root .sds-dropdown-chevron { display:inline-flex; align-items:center; color:var(--sds-icon-neutral-default,#4d4d4d); transition:transform .16s ease; }
#crp-root .sds-dropdown-trigger.is-open .sds-dropdown-chevron { transform:rotate(180deg); }
#crp-root .sds-dropdown-list {
  display:none; position:absolute; top:100%; left:0; right:0; margin:0; padding:var(--sds-padding-4,4px) 0; list-style:none;
  background:var(--sds-bg-neutralWhite-default,#fff); border:1px solid var(--sds-border-neutralBlue-active,#0183ff); border-top:none;
  border-radius:0 0 var(--sds-border-radius-8,8px) var(--sds-border-radius-8,8px); box-shadow:0 8px 8px rgba(32,32,32,0.16);
  max-height:240px; overflow-y:auto; z-index:500;
}
#crp-root .sds-dropdown.is-open .sds-dropdown-list { display:block; }
#crp-root .sds-dropdown-option {
  display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-8,8px);
  padding:var(--sds-padding-8,8px) var(--sds-padding-12,12px); color:var(--sds-text-neutral-body,#4d4d4d);
  font-size:var(--sds-body-m-book-font-size,14px); cursor:pointer;
}
#crp-root .sds-dropdown-option:hover { background:var(--sds-bg-neutralGrey-light2,#f0f0f0); }
#crp-root .sds-dropdown-option-check { display:none; color:var(--sds-text-link-default,#0183ff); }
#crp-root .sds-dropdown-option.is-selected { background:var(--sds-bg-neutralBlue-light1,#eef5ff); color:var(--sds-text-neutral-title,#202020); }
#crp-root .sds-dropdown-option.is-selected .sds-dropdown-option-check { display:inline-flex; }

/* ════ SDS Button (charcoal primary CTA) ════ */
#crp-root .sds-button { --b-bg:var(--sds-bg-primary-active,#202020); --b-hover:#000; --b-border:var(--sds-bg-primary-active,#202020); --b-fg:#fff; align-items:center; background:var(--b-bg); border:1px solid var(--b-border); border-radius:var(--sds-border-radius-4,4px); color:var(--b-fg); cursor:pointer; display:inline-flex; flex:none; font-family:inherit; gap:4px; justify-content:center; white-space:nowrap; }
#crp-root .sds-button--medium { font-size:14px; height:32px; line-height:18px; min-width:32px; padding:6px 15px; }
#crp-root .sds-button--small  { font-size:12px; height:28px; line-height:16px; min-width:24px; padding:3px 11px; }
#crp-root .sds-button--secondary { --b-bg:#fff; --b-hover:#f7f7f7; --b-border:var(--sds-border-neutralGrey-default,#a6a6a6); --b-fg:var(--sds-text-neutral-title,#202020); }
#crp-root .sds-button--tertiary { --b-bg:transparent; --b-hover:#f2f2f2; --b-border:transparent; --b-fg:var(--sds-text-neutral-title,#202020); }
#crp-root .sds-button--icon-only { padding-left:0; padding-right:0; width:32px; }
#crp-root .sds-button:hover { background:var(--b-hover); }
#crp-root .sds-button__icon-slot { display:inline-flex; align-items:center; justify-content:center; width:16px; height:16px; }
#crp-root .sds-button-group { display:inline-flex; isolation:isolate; }
#crp-root .sds-button-group .sds-button { border-radius:0; }
#crp-root .sds-button-group .sds-button + .sds-button { margin-left:-1px; }
#crp-root .sds-button-group .sds-button:first-child { border-top-left-radius:var(--sds-border-radius-4,4px); border-bottom-left-radius:var(--sds-border-radius-4,4px); }
#crp-root .sds-button-group .sds-button:last-child  { border-top-right-radius:var(--sds-border-radius-4,4px); border-bottom-right-radius:var(--sds-border-radius-4,4px); }
`;

  const _esc = s => { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
  /* Display a numeric rating per the org-wide scale (number ↔ text label). Value stays numeric. */
  const _fmtR = v => (window.ORG && ORG.fmtRating) ? ORG.fmtRating(v) : String(v);
  const _initials = (name) => (name || 'U').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');

  /* ── State ── */
  let _opts = null;
  let _mode = 'dropdown';
  let _dd = {};
  let _ddc = {};
  let _txt = {};
  let _bulk = '';
  let _openDd = null;

  function _avatar(emp, extraClass) {
    const isImg = !!emp.img;
    const cls = `sds-avatar sds-avatar--32 sds-avatar--circle sds-avatar--type-${isImg ? 'image' : 'initials'} ${extraClass || ''}`.trim();
    const inner = isImg
      ? `<span class="sds-avatar__surface"><img class="sds-avatar__image" src="${_esc(emp.img)}" alt=""></span>`
      : `<span class="sds-avatar__surface"><span class="sds-avatar__initials">${_esc(_initials(emp.name))}</span></span>`;
    return `<span class="${cls}" role="img" aria-label="${_esc(emp.name)}">${inner}</span>`;
  }

  function _boot() {
    if (document.getElementById('crp-root')) return;
    const style = document.createElement('style');
    style.id = 'crp-styles';
    style.textContent = _CSS;
    document.head.appendChild(style);
    const root = document.createElement('div');
    root.id = 'crp-root';
    root.innerHTML = `<div id="crp-backdrop"></div><aside id="crp-panel" role="dialog" aria-label="Change Ratings"></aside>`;
    document.body.appendChild(root);
    document.getElementById('crp-backdrop').addEventListener('click', () => CRP.close());
    document.addEventListener('keydown', e => { if (e.key === 'Escape') CRP.close(); });
    document.addEventListener('click', e => {
      if (_openDd && !e.target.closest('.sds-dropdown')) { _openDd = null; _render(); }
    });
  }

  function _render() {
    const params = _opts.params || [];
    const emps = _opts.employees || [];
    const panel = document.getElementById('crp-panel');
    const prevScroll = (() => { const b = panel.querySelector('.crp-body'); return b ? b.scrollTop : 0; })();

    // Selected employees — SDS avatars (≤4) or SDS avatar group (5+).
    // Count lives in the section heading; no redundant label beside the avatars.
    let empBlock;
    if (emps.length <= 4) {
      empBlock = `<div class="crp-emp-list">${emps.map(e =>
        `<span class="sds-avatar-item">${_avatar(e)}<span class="sds-avatar-item__label">${_esc(e.name)} <span class="crp-id">(${_esc(e.id)})</span></span></span>`).join('')}</div>`;
    } else {
      const max = 4, overflow = emps.length - max;
      const groupAvatars = emps.slice(0, max).map(e => _avatar(e, 'sds-avatar-group__avatar')).join('');
      const more = overflow > 0
        ? `<span class="sds-avatar sds-avatar--32 sds-avatar--circle sds-avatar--type-initials sds-avatar-group__avatar" role="img" aria-label="${overflow} more"><span class="sds-avatar__surface"><span class="sds-avatar__initials">+${overflow}</span></span></span>`
        : '';
      const tipItems = emps.map(e =>
        `<div class="crp-avp-tip-item">${_avatar(e)}<span class="crp-avp-tip-name">${_esc(e.name)}</span><span class="crp-avp-tip-id">${_esc(e.id)}</span></div>`
      ).join('');
      empBlock = `<span class="crp-avp" tabindex="0" aria-label="Selected employees (${emps.length})">
        <span class="sds-avatar-group sds-avatar-group--32">${groupAvatars}${more}</span>
        <div class="crp-avp-tip" role="tooltip">
          <div class="crp-avp-tip-head">${emps.length} Selected</div>
          ${tipItems}
        </div>
      </span>`;
    }

    // Rating fields
    let fields;
    if (_mode === 'dropdown') {
      fields = params.map(p => {
        const val = _dd[p.id] || 'nochange';
        const changed = val !== 'nochange';
        const isOpen = _openDd === p.id;
        const opts = ['nochange', '1', '2', '3', '4', '5'].map(o => {
          const sel = o === val;
          return `<li class="sds-dropdown-option ${sel ? 'is-selected' : ''}" role="option" aria-selected="${sel}"
            onclick="event.stopPropagation();ChangeRatingPanel._selectDd('${p.id}','${o}')">
            <span class="sds-dropdown-option-text">${o === 'nochange' ? 'No change' : _fmtR(o)}</span>
            <span class="sds-dropdown-option-check">${_CHECK}</span>
          </li>`;
        }).join('');
        return `<div class="crp-field">
          <label class="crp-field-label">${_esc(p.label)}</label>
          <div class="sds-dropdown ${isOpen ? 'is-open' : ''}">
            <button type="button" class="sds-dropdown-trigger ${isOpen ? 'is-open' : ''}" aria-haspopup="listbox" aria-expanded="${isOpen}"
              onclick="event.stopPropagation();ChangeRatingPanel._toggleDd('${p.id}')">
              <span class="sds-dropdown-label">${changed ? _fmtR(val) : 'No change'}</span>
              <span class="sds-dropdown-chevron">${_CHEV}</span>
            </button>
            <ul class="sds-dropdown-list" role="listbox">${opts}</ul>
          </div>
          ${changed ? `<div class="crp-field-comment">
            <textarea class="sds-textarea" placeholder="Add a comment for this change…" data-cmtp="${p.id}" oninput="ChangeRatingPanel._onDdComment(this)">${_esc(_ddc[p.id] || '')}</textarea>
          </div>` : ''}
        </div>`;
      }).join('');
    } else {
      fields = params.map(p => `<div class="crp-field">
          <label class="crp-field-label" for="crp-txt-${p.id}">${_esc(p.label)}</label>
          <input id="crp-txt-${p.id}" class="sds-input" type="text" inputmode="numeric" maxlength="1"
                 value="${_esc(_txt[p.id] || '')}" data-pid="${p.id}"
                 oninput="ChangeRatingPanel._onTxt(this)" placeholder="Enter updated rating">
        </div>`).join('');
      fields += `<div class="crp-comment-block">
          <label class="crp-field-label" for="crp-bulk">Enter your comment here</label>
          <textarea id="crp-bulk" class="sds-textarea" placeholder="Enter here" data-bulk oninput="ChangeRatingPanel._onBulk(this)">${_esc(_bulk)}</textarea>
        </div>`;
    }

    panel.innerHTML = `
      <div class="crp-head">
        <span class="crp-head-title">Change Ratings</span>
        <div class="sds-button-group" role="group" aria-label="Input style">
          <button class="sds-button sds-button--small sds-button--${_mode === 'dropdown' ? 'primary' : 'secondary'}" onclick="ChangeRatingPanel._setMode('dropdown')">Dropdown</button>
          <button class="sds-button sds-button--small sds-button--${_mode === 'text' ? 'primary' : 'secondary'}" onclick="ChangeRatingPanel._setMode('text')">Text</button>
        </div>
        <button class="sds-button sds-button--tertiary sds-button--medium sds-button--icon-only" aria-label="Close" onclick="ChangeRatingPanel.close()"><span class="sds-button__icon-slot">${_CLOSE}</span></button>
      </div>
      <div class="crp-body">
        <div class="alert sds-alert-warning" role="note">
          <span class="alert-icon">${_WARN}</span>
          <p class="alert-body"><strong>Note:</strong> Any changes made will overwrite the data for all the selected users.${_mode === 'text' ? ' Fields left empty will be skipped.' : ''}</p>
        </div>
        <div class="crp-section-label">${emps.length} ${emps.length === 1 ? 'employee' : 'employees'} selected</div>
        ${empBlock}
        <div class="crp-section-label">Update ratings</div>
        ${fields}
      </div>
      <div class="crp-foot">
        <button class="sds-button sds-button--secondary sds-button--medium" onclick="ChangeRatingPanel.close()">Cancel</button>
        <button class="sds-button sds-button--primary sds-button--medium" onclick="ChangeRatingPanel._save()">Save Changes</button>
      </div>`;

    const body = panel.querySelector('.crp-body');
    if (body) body.scrollTop = prevScroll;
  }

  const CRP = {
    open(opts) {
      _boot();
      _opts = Object.assign({}, opts);
      _mode = 'dropdown'; _dd = {}; _ddc = {}; _txt = {}; _bulk = ''; _openDd = null;
      if (!_opts.employees || !_opts.employees.length) return;
      _render();
      setTimeout(() => {
        document.getElementById('crp-backdrop').classList.add('crp-open');
        document.getElementById('crp-panel').classList.add('crp-open');
      }, 0);
    },
    close() {
      _openDd = null;
      const bd = document.getElementById('crp-backdrop');
      const pn = document.getElementById('crp-panel');
      if (bd) bd.classList.remove('crp-open');
      if (pn) pn.classList.remove('crp-open');
    },
    _setMode(m) { if (m !== _mode) { _mode = m; _openDd = null; _render(); } },
    _toggleDd(pid) { _openDd = (_openDd === pid ? null : pid); _render(); },
    _selectDd(pid, val) { _dd[pid] = val; _openDd = null; _render(); },
    _onDdComment(ta) { _ddc[ta.dataset.cmtp] = ta.value; },
    _onTxt(inp) {
      const v = (inp.value || '').replace(/[^1-5]/g, '').slice(0, 1);
      if (v !== inp.value) inp.value = v;
      _txt[inp.dataset.pid] = v;
    },
    _onBulk(ta) { _bulk = ta.value; },
    _save() {
      const changes = {}, fieldComments = {};
      if (_mode === 'dropdown') {
        Object.keys(_dd).forEach(pid => {
          if (_dd[pid] && _dd[pid] !== 'nochange') {
            changes[pid] = parseInt(_dd[pid], 10);
            if (_ddc[pid] && _ddc[pid].trim()) fieldComments[pid] = _ddc[pid].trim();
          }
        });
      } else {
        Object.keys(_txt).forEach(pid => {
          const n = parseInt(_txt[pid], 10);
          if (!isNaN(n) && n >= 1 && n <= 5) changes[pid] = n;
        });
      }
      if (typeof _opts.onSave === 'function') _opts.onSave({ changes, fieldComments, bulkComment: _bulk.trim(), mode: _mode });
      CRP.close();
    }
  };

  global.ChangeRatingPanel = CRP;
})(window);
