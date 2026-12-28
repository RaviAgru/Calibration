/**
 * filter-cohort-panel.js  v1.0
 * ────────────────────────────────────────────────────────────────────────────
 * Shared right slide-in panel used in TWO modes + a small confirm modal.
 * Depends on window.CohortStore (cohort-store.js). Injects its own CSS once.
 * Renders into the host page DOM, so font-family:inherit picks up the page font.
 *
 *   FilterCohortPanel.open({ mode:'filter', employees, current, anomalySlot, onApply, onClear })
 *     · header "Select Filters" · search · host-filled anomaly slot · Core-5 accordions
 *     · footer Clear All / Apply → onApply(criteria) | onClear()
 *
 *   FilterCohortPanel.open({ mode:'cohort', cohortId?, employees, current?, onSave })
 *     · header "Create cohort"/"Edit cohort" · pinned "Cohort name" field · Core-5 accordions
 *     · footer Cancel / Save cohort → CohortStore.save() then onSave(cohort)
 *
 *   FilterCohortPanel.openConfirm({ title, defaultName, onConfirm })   // naming step
 *   FilterCohortPanel.close() / closeConfirm() / isOpen()
 *
 * Criteria model is CohortStore's: { function:[], role:[], band:[], gender:[], location:[] }.
 * ────────────────────────────────────────────────────────────────────────────
 */
(function (global) {
  'use strict';

  /* ── inline SVGs ── */
  var CHECK   = '<svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4L3.5 6.5L9 1" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>';
  var XMARK   = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var SEARCH  = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

  /* ── one-time CSS (mirrors .sf-panel + confirm-modal, prefixed fcp-) ── */
  var CSS = [
    '.fcp-backdrop{position:fixed;inset:0;background:rgba(32,32,32,0.36);z-index:1200;opacity:0;pointer-events:none;transition:opacity .25s;}',
    '.fcp-backdrop.is-open{opacity:1;pointer-events:auto;}',
    '.fcp-panel{position:fixed;top:0;right:0;bottom:0;width:420px;max-width:96vw;background:#fff;z-index:1201;display:flex;flex-direction:column;transform:translateX(100%);transition:transform .28s cubic-bezier(.22,1,.36,1);box-shadow:-8px 0 32px rgba(32,32,32,.16);font-family:inherit;}',
    '.fcp-panel.is-open{transform:translateX(0);}',
    '.fcp-head{display:flex;align-items:center;justify-content:space-between;padding:20px 24px;flex:0 0 auto;border-bottom:1px solid var(--sds-border-neutralGrey-light2);}',
    '.fcp-title{font-size:var(--sds-title-xxs-bold-font-size,16px);font-weight:var(--sds-title-xxs-bold-font-weight,700);line-height:var(--sds-title-xxs-bold-line-height,20px);color:var(--sds-text-neutral-title);}',
    '.fcp-close{width:28px;height:28px;border-radius:var(--sds-border-radius-4);border:none;background:transparent;color:var(--sds-icon-neutral-default);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}',
    '.fcp-close:hover{background:var(--sds-bg-neutralGrey-light2);}',
    '.fcp-name-wrap{padding:16px 24px 14px;flex:0 0 auto;border-bottom:1px solid var(--sds-border-neutralGrey-light2);}',
    '.fcp-name-label{display:block;font-size:var(--sds-body-s-medium-font-size);font-weight:var(--sds-body-s-medium-font-weight);color:var(--sds-text-neutral-label);margin-bottom:6px;}',
    '.fcp-name-label span{color:var(--sds-text-feedback-error);margin-left:2px;}',
    '.fcp-name-input{width:100%;height:40px;border:1px solid var(--sds-border-neutralGrey-light2);border-radius:var(--sds-border-radius-4);padding:0 12px;font-family:inherit;font-size:var(--sds-body-m-book-font-size);color:var(--sds-text-neutral-label);background:#fff;box-sizing:border-box;}',
    '.fcp-name-input:focus{outline:none;border-color:var(--sds-border-primary-default);}',
    '.fcp-search-wrap{padding:12px 16px;flex:0 0 auto;}',
    '.fcp-search-inner{display:flex;align-items:center;gap:8px;border:1px solid var(--sds-border-neutralGrey-light2);border-radius:var(--sds-border-radius-4);padding:0 12px;height:40px;}',
    '.fcp-search-icon{color:var(--sds-icon-neutral-default);flex:0 0 auto;display:flex;}',
    '.fcp-search-input{flex:1;border:none;outline:none;font-family:inherit;font-size:var(--sds-body-m-book-font-size);color:var(--sds-text-neutral-label);background:transparent;}',
    '.fcp-search-input::placeholder{color:var(--sds-text-neutral-disabled);}',
    '.fcp-anomaly-slot:empty{display:none;}',
    '.fcp-list{flex:1;overflow-y:auto;}',
    '.fcp-group-label{padding:14px 24px 6px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--sds-text-neutral-ghost);border-top:1px solid var(--sds-border-neutralGrey-light2);}',
    '.fcp-acc{border-bottom:1px solid var(--sds-border-neutralGrey-light2);}',
    '.fcp-acc-head{display:flex;align-items:center;justify-content:space-between;padding:16px 24px;cursor:pointer;user-select:none;}',
    '.fcp-acc-head:hover{background:var(--sds-bg-neutralGrey-light1);}',
    '.fcp-acc-label{font-size:var(--sds-body-m-book-font-size);color:var(--sds-text-neutral-label);display:flex;align-items:center;gap:6px;}',
    '.fcp-acc-badge{font-size:11px;font-weight:600;color:var(--sds-text-neutralBlue-active);}',
    '.fcp-acc-chevron{flex:0 0 auto;color:var(--sds-icon-neutral-default);display:flex;transition:transform .2s ease;}',
    '.fcp-acc.is-open .fcp-acc-chevron{transform:rotate(180deg);}',
    '.fcp-acc-body{display:none;padding:4px 0 8px;background:var(--sds-bg-neutralGrey-light1);}',
    '.fcp-acc.is-open .fcp-acc-body{display:block;}',
    '.fcp-opt{display:flex;align-items:center;gap:10px;padding:9px 24px;cursor:pointer;user-select:none;transition:background .1s;}',
    '.fcp-opt:hover{background:rgba(0,0,0,.04);}',
    '.fcp-opt.is-checked{background:var(--sds-bg-neutralBlue-light1);}',
    '.fcp-cb{width:16px;height:16px;flex-shrink:0;border:1.5px solid var(--sds-border-neutralGrey-mid,#b0b0b0);border-radius:3px;display:flex;align-items:center;justify-content:center;background:#fff;transition:background .12s,border-color .12s;}',
    '.fcp-cb svg{display:none;}',
    '.fcp-opt.is-checked .fcp-cb{background:var(--sds-bg-primary-active,#202020);border-color:var(--sds-bg-primary-active,#202020);}',
    '.fcp-opt.is-checked .fcp-cb svg{display:block;}',
    '.fcp-opt-label{flex:1;font-size:var(--sds-body-s-book-font-size);color:var(--sds-text-neutral-label);line-height:1.4;}',
    '.fcp-opt-empty{padding:8px 24px;font-size:var(--sds-body-s-book-font-size);color:var(--sds-text-neutral-ghost);}',
    '.fcp-footer{flex:0 0 auto;display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:16px 24px;border-top:1px solid var(--sds-border-neutralGrey-light2);}',
    '.fcp-btn-secondary{height:32px;padding:0 12px;border:1px solid var(--sds-border-primary-default);border-radius:var(--sds-border-radius-4);background:#fff;color:var(--sds-text-neutral-label);font-family:inherit;font-size:var(--sds-body-m-medium-font-size);font-weight:var(--sds-body-m-medium-font-weight);cursor:pointer;}',
    '.fcp-btn-secondary:hover{background:var(--sds-bg-neutralGrey-hover);}',
    '.fcp-btn-primary{height:32px;padding:0 16px;border:none;border-radius:var(--sds-border-radius-4);background:var(--sds-bg-primary-active);color:#fff;font-family:inherit;font-size:var(--sds-body-m-medium-font-size);font-weight:var(--sds-body-m-medium-font-weight);cursor:pointer;}',
    '.fcp-btn-primary:hover{background:var(--sds-bg-primary-hover);}',
    '.fcp-btn-primary:disabled{opacity:.45;cursor:not-allowed;}',
    /* confirm modal */
    '.fcp-cf-backdrop{position:fixed;inset:0;background:rgba(32,32,32,.48);z-index:1300;opacity:0;pointer-events:none;transition:opacity .15s;}',
    '.fcp-cf-backdrop.is-open{opacity:1;pointer-events:auto;}',
    '.fcp-cf-modal{position:fixed;top:50%;left:50%;transform:translate(-50%,-48%);width:440px;max-width:calc(100vw - 48px);background:#fff;border-radius:var(--sds-border-radius-8);box-shadow:0 16px 32px rgba(32,32,32,.18);z-index:1301;opacity:0;pointer-events:none;transition:opacity .15s,transform .15s;font-family:inherit;}',
    '.fcp-cf-modal.is-open{opacity:1;pointer-events:auto;transform:translate(-50%,-50%);}',
    '.fcp-cf-head{padding:16px 20px;border-bottom:1px solid var(--sds-border-neutralGrey-light2);display:flex;justify-content:space-between;align-items:center;}',
    '.fcp-cf-title{font-size:var(--sds-title-xxs-bold-font-size);font-weight:var(--sds-title-xxs-bold-font-weight);color:var(--sds-text-neutral-title);}',
    '.fcp-cf-body{padding:16px 20px;}',
    '.fcp-cf-msg{margin:0;font-size:var(--sds-body-m-book-font-size);line-height:1.55;color:var(--sds-text-neutral-body);}',
    '.fcp-btn-danger{height:32px;padding:0 16px;border:none;border-radius:var(--sds-border-radius-4);background:var(--sds-bg-feedback-errorHigh,#ff2323);color:#fff;font-family:inherit;font-size:var(--sds-body-m-medium-font-size);font-weight:var(--sds-body-m-medium-font-weight);cursor:pointer;}',
    '.fcp-btn-danger:hover{background:#e01f1f;}',
    '.fcp-cf-footer{padding:12px 20px;border-top:1px solid var(--sds-border-neutralGrey-light2);display:flex;justify-content:flex-end;gap:8px;}'
  ].join('\n');

  var _injected = false;
  function injectCSS() {
    if (_injected) return;
    var s = document.createElement('style');
    s.id = 'fcp-styles';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
    _injected = true;
  }

  /* ── escaping ── */
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function escAttr(s) { return escHtml(s).replace(/'/g, '&#39;'); }

  function DIM_KEYS() {
    var Store = global.CohortStore;
    return Store ? Store.DIM_KEYS : ['function', 'role', 'band', 'gender', 'location'];
  }
  function clone(c) {
    var o = {};
    DIM_KEYS().forEach(function (k) { o[k] = (c && Array.isArray(c[k])) ? c[k].slice() : []; });
    return o;
  }

  /* ── module state ── */
  var els = null;   // { backdrop, panel }  — persistent shell
  var cf = null;    // { backdrop, modal, input, saveBtn, onConfirm }
  var st = null;    // current open state

  function ensureShell() {
    if (els) return;
    injectCSS();
    var backdrop = document.createElement('div');
    backdrop.className = 'fcp-backdrop';
    backdrop.addEventListener('click', close);
    var panel = document.createElement('aside');
    panel.className = 'fcp-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(backdrop);
    document.body.appendChild(panel);
    els = { backdrop: backdrop, panel: panel };
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (cf && cf.backdrop.classList.contains('is-open')) closeConfirm();
      else if (panel.classList.contains('is-open')) close();
    });
  }

  /* ── open the panel (filter | cohort) ── */
  function open(opts) {
    opts = opts || {};
    ensureShell();
    var Store = global.CohortStore;
    var mode = opts.mode === 'cohort' ? 'cohort' : 'filter';
    var employees = opts.employees || [];
    var existing = null, name = '', criteria;

    if (mode === 'cohort') {
      if (opts.cohortId && Store) existing = Store.get(opts.cohortId);
      criteria = clone(existing ? existing.criteria : opts.current);
      name = existing ? existing.name : (Store ? Store.suggestName(criteria) : '');
    } else {
      criteria = clone(opts.current);
    }

    // Rating filter (filter mode only) — separate from cohort attributes so cohorts stay
    // attribute-only. ratingDims: [{key,label,values:[...],display?}]. ratingCurrent: {key:[vals]}.
    var ratingDims = (mode === 'filter') ? (opts.ratingDims || []) : [];
    var ratingCriteria = {};
    ratingDims.forEach(function (d) {
      var cur = opts.ratingCurrent && opts.ratingCurrent[d.key];
      ratingCriteria[d.key] = Array.isArray(cur) ? cur.slice() : [];
    });

    st = {
      mode: mode,
      employees: employees,
      criteria: criteria,
      ratingDims: ratingDims,
      ratingCriteria: ratingCriteria,
      cohortId: existing ? existing.id : (opts.cohortId || null),
      name: name,
      nameEdited: !!existing,           // editing → don't auto-overwrite the name
      anomalySlot: opts.anomalySlot,
      onApply: opts.onApply,
      onClear: opts.onClear,
      onSave: opts.onSave,
      openAcc: {},
      query: ''
    };

    renderPanel();
    els.backdrop.classList.add('is-open');
    els.panel.classList.add('is-open');
  }

  function renderPanel() {
    var titleTxt = st.mode === 'cohort'
      ? (st.cohortId ? 'Edit view' : 'Create view')
      : 'Select Filters';

    var html = '';
    html += '<div class="fcp-head"><span class="fcp-title">' + titleTxt + '</span>'
          + '<button class="fcp-close" type="button" aria-label="Close">' + XMARK + '</button></div>';

    if (st.mode === 'cohort') {
      html += '<div class="fcp-name-wrap"><label class="fcp-name-label" for="fcpName">View name<span>*</span></label>'
            + '<input class="fcp-name-input" id="fcpName" type="text" autocomplete="off" placeholder="Name this view"></div>';
    } else {
      html += '<div class="fcp-search-wrap"><div class="fcp-search-inner"><span class="fcp-search-icon">' + SEARCH + '</span>'
            + '<input class="fcp-search-input" type="text" placeholder="Search options"></div></div>';
      html += '<div class="fcp-anomaly-slot"></div>';
    }

    html += '<div class="fcp-list"></div>';

    if (st.mode === 'cohort') {
      html += '<div class="fcp-footer"><button class="fcp-btn-secondary" type="button" data-act="cancel">Cancel</button>'
            + '<button class="fcp-btn-primary" type="button" data-act="save">Save view</button></div>';
    } else {
      html += '<div class="fcp-footer"><button class="fcp-btn-secondary" type="button" data-act="clear">Clear All</button>'
            + '<button class="fcp-btn-primary" type="button" data-act="apply">Apply</button></div>';
    }

    els.panel.innerHTML = html;
    els.panel.querySelector('.fcp-close').addEventListener('click', close);
    els.panel.querySelector('.fcp-footer').addEventListener('click', onFooterClick);

    if (st.mode === 'cohort') {
      var nameInput = els.panel.querySelector('#fcpName');
      nameInput.value = st.name;
      nameInput.addEventListener('input', function () {
        st.nameEdited = true; st.name = this.value; updateSaveEnabled();
      });
    } else {
      var search = els.panel.querySelector('.fcp-search-input');
      search.addEventListener('input', function () { st.query = this.value.trim().toLowerCase(); renderList(); });
      var slot = els.panel.querySelector('.fcp-anomaly-slot');
      if (slot && st.anomalySlot) {
        if (typeof st.anomalySlot === 'function') st.anomalySlot(slot);
        else slot.innerHTML = String(st.anomalySlot);
      }
    }

    renderList();
    updateSaveEnabled();
  }

  function renderList() {
    var Store = global.CohortStore;
    var listEl = els.panel.querySelector('.fcp-list');
    if (!listEl || !Store) return;
    var q = st.query || '';

    // Render one accordion. `isRating` switches the data store (st.ratingCriteria),
    // the value source (dim.values), the markup attribute (data-rdim) and open-state key.
    function accHtml(dim, isRating) {
      var values = isRating ? (dim.values || []) : Store.distinctValues(st.employees, dim.key);
      var sel = (isRating ? st.ratingCriteria[dim.key] : st.criteria[dim.key]) || [];
      var opts = values.map(function (v) {
        return { v: String(v), disp: dim.display ? dim.display(v) : String(v) };
      });
      var shown = q ? opts.filter(function (o) { return o.disp.toLowerCase().indexOf(q) >= 0; }) : opts;
      if (q && shown.length === 0) return '';
      var openKey = (isRating ? 'r:' : '') + dim.key;
      var isOpen = q ? true : !!st.openAcc[openKey];
      var attr = (isRating ? 'data-rdim="' : 'data-dim="') + dim.key + '"';
      var badge = sel.length ? '<span class="fcp-acc-badge">' + sel.length + '</span>' : '';
      var body = shown.length ? shown.map(function (o) {
        var checked = sel.indexOf(o.v) >= 0;
        return '<div class="fcp-opt' + (checked ? ' is-checked' : '') + '" ' + attr + ' data-val="' + escAttr(o.v) + '">'
             + '<span class="fcp-cb">' + CHECK + '</span><span class="fcp-opt-label">' + escHtml(o.disp) + '</span></div>';
      }).join('') : '<div class="fcp-opt-empty">No options</div>';
      return '<div class="fcp-acc' + (isOpen ? ' is-open' : '') + '" ' + attr + '>'
           + '<div class="fcp-acc-head"><span class="fcp-acc-label">' + escHtml(dim.label) + badge + '</span>'
           + '<span class="fcp-acc-chevron">' + CHEVRON + '</span></div>'
           + '<div class="fcp-acc-body">' + body + '</div></div>';
    }

    var html = Store.DIMS.map(function (d) { return accHtml(d, false); }).join('');
    if (st.ratingDims && st.ratingDims.length) {
      var rHtml = st.ratingDims.map(function (d) { return accHtml(d, true); }).join('');
      if (rHtml.replace(/\s/g, '')) html += '<div class="fcp-group-label">Ratings</div>' + rHtml;
    }

    listEl.innerHTML = html || '<div class="fcp-opt-empty" style="padding:16px 24px">No matching filters</div>';

    listEl.onclick = function (e) {
      var optEl = e.target.closest('.fcp-opt');
      if (optEl) {
        if (optEl.getAttribute('data-rdim')) { toggleOption(optEl.getAttribute('data-rdim'), optEl.getAttribute('data-val'), true); return; }
        if (optEl.getAttribute('data-dim'))  { toggleOption(optEl.getAttribute('data-dim'), optEl.getAttribute('data-val'), false); return; }
      }
      var head = e.target.closest('.fcp-acc-head');
      if (head) {
        var acc = head.closest('.fcp-acc');
        var key = acc.getAttribute('data-rdim') ? ('r:' + acc.getAttribute('data-rdim')) : acc.getAttribute('data-dim');
        st.openAcc[key] = !acc.classList.contains('is-open');
        acc.classList.toggle('is-open');
      }
    };
  }

  function toggleOption(dimKey, val, isRating) {
    var store = isRating ? st.ratingCriteria : st.criteria;
    var arr = store[dimKey] || (store[dimKey] = []);
    var i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1); else arr.push(val);
    st.openAcc[(isRating ? 'r:' : '') + dimKey] = true;   // keep the accordion the user is interacting with open
    if (!isRating && st.mode === 'cohort' && !st.nameEdited) {
      var Store = global.CohortStore;
      st.name = Store ? Store.suggestName(st.criteria) : '';
      var ni = els.panel.querySelector('#fcpName');
      if (ni) ni.value = st.name;
    }
    renderList();
    updateSaveEnabled();
  }

  function updateSaveEnabled() {
    if (st.mode !== 'cohort') return;
    var btn = els.panel.querySelector('[data-act="save"]');
    if (!btn) return;
    var Store = global.CohortStore;
    var hasName = (st.name || '').trim().length > 0;
    var hasCrit = Store ? Store.hasCriteria(st.criteria) : false;
    btn.disabled = !(hasName && hasCrit);
  }

  function onFooterClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');

    if (act === 'cancel') { close(); return; }

    if (act === 'clear') {
      st.criteria = clone(null);
      st.ratingCriteria = {};
      (st.ratingDims || []).forEach(function (d) { st.ratingCriteria[d.key] = []; });
      st.openAcc = {};
      if (typeof st.onClear === 'function') st.onClear();
      var slot = els.panel.querySelector('.fcp-anomaly-slot');     // host may have cleared anomaly selections
      if (slot && typeof st.anomalySlot === 'function') st.anomalySlot(slot);
      renderList();
      return;
    }

    if (act === 'apply') {
      var crit = clone(st.criteria);
      var rcrit = {};
      (st.ratingDims || []).forEach(function (d) { rcrit[d.key] = (st.ratingCriteria[d.key] || []).slice(); });
      close();
      if (typeof st.onApply === 'function') st.onApply(crit, rcrit);
      return;
    }

    if (act === 'save') {
      var Store = global.CohortStore;
      if (!Store) return;
      var nm = (st.name || '').trim();
      if (!nm || !Store.hasCriteria(st.criteria)) return;
      var saved = Store.save({ id: st.cohortId || undefined, name: nm, criteria: st.criteria });
      close();
      if (typeof st.onSave === 'function') st.onSave(saved);
      return;
    }
  }

  function close() {
    if (!els) return;
    els.backdrop.classList.remove('is-open');
    els.panel.classList.remove('is-open');
  }

  /* ── confirm modal (Save-as-cohort naming step) ── */
  function ensureConfirm() {
    if (cf) return;
    injectCSS();
    var backdrop = document.createElement('div');
    backdrop.className = 'fcp-cf-backdrop';
    backdrop.addEventListener('click', closeConfirm);
    var modal = document.createElement('div');
    modal.className = 'fcp-cf-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(backdrop);
    document.body.appendChild(modal);
    cf = { backdrop: backdrop, modal: modal, input: null, saveBtn: null, onConfirm: null };
  }

  function openConfirm(opts) {
    opts = opts || {};
    ensureConfirm();
    cf.onConfirm = opts.onConfirm;
    cf.modal.innerHTML =
      '<div class="fcp-cf-head"><span class="fcp-cf-title">' + escHtml(opts.title || 'Save as view') + '</span>'
      + '<button class="fcp-close" type="button" aria-label="Close">' + XMARK + '</button></div>'
      + '<div class="fcp-cf-body"><label class="fcp-name-label" for="fcpCfName">View name<span>*</span></label>'
      + '<input class="fcp-name-input" id="fcpCfName" type="text" autocomplete="off"></div>'
      + '<div class="fcp-cf-footer"><button class="fcp-btn-secondary" type="button" data-cf="cancel">Cancel</button>'
      + '<button class="fcp-btn-primary" type="button" data-cf="save">Save view</button></div>';
    cf.input = cf.modal.querySelector('#fcpCfName');
    cf.saveBtn = cf.modal.querySelector('[data-cf="save"]');
    cf.input.value = opts.defaultName || '';
    var upd = function () { cf.saveBtn.disabled = !(cf.input.value || '').trim(); };
    cf.input.addEventListener('input', upd);
    upd();
    cf.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !cf.saveBtn.disabled) doConfirm();
    });
    cf.modal.querySelector('.fcp-close').addEventListener('click', closeConfirm);
    cf.modal.querySelector('[data-cf="cancel"]').addEventListener('click', closeConfirm);
    cf.saveBtn.addEventListener('click', doConfirm);
    cf.backdrop.classList.add('is-open');
    cf.modal.classList.add('is-open');
    setTimeout(function () { try { cf.input.focus(); cf.input.select(); } catch (_) {} }, 60);
  }

  function doConfirm() {
    var name = (cf.input.value || '').trim();
    if (!name) return;
    var cb = cf.onConfirm;
    closeConfirm();
    if (typeof cb === 'function') cb(name);
  }

  function closeConfirm() {
    if (!cf) return;
    cf.backdrop.classList.remove('is-open');
    cf.modal.classList.remove('is-open');
  }

  /* Generic yes/no confirm (no input) — used for cohort delete. */
  function confirm(opts) {
    opts = opts || {};
    ensureConfirm();
    var cb = opts.onConfirm;
    cf.modal.innerHTML =
      '<div class="fcp-cf-head"><span class="fcp-cf-title">' + escHtml(opts.title || 'Confirm') + '</span>'
      + '<button class="fcp-close" type="button" aria-label="Close">' + XMARK + '</button></div>'
      + '<div class="fcp-cf-body"><p class="fcp-cf-msg">' + escHtml(opts.message || 'Are you sure?') + '</p></div>'
      + '<div class="fcp-cf-footer"><button class="fcp-btn-secondary" type="button" data-cf="cancel">' + escHtml(opts.cancelLabel || 'Cancel') + '</button>'
      + '<button class="' + (opts.danger ? 'fcp-btn-danger' : 'fcp-btn-primary') + '" type="button" data-cf="ok">' + escHtml(opts.confirmLabel || 'Confirm') + '</button></div>';
    cf.modal.querySelector('.fcp-close').addEventListener('click', closeConfirm);
    cf.modal.querySelector('[data-cf="cancel"]').addEventListener('click', closeConfirm);
    cf.modal.querySelector('[data-cf="ok"]').addEventListener('click', function () { closeConfirm(); if (typeof cb === 'function') cb(); });
    cf.backdrop.classList.add('is-open');
    cf.modal.classList.add('is-open');
  }

  global.FilterCohortPanel = {
    open: open,
    close: close,
    openConfirm: openConfirm,
    confirm: confirm,
    closeConfirm: closeConfirm,
    isOpen: function () { return !!(els && els.panel.classList.contains('is-open')); }
  };
})(window);
