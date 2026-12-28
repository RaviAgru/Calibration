/* ============================================================================
   Talent Profile panel — controller.
   Composes section modules into the panel, mounts the demo roster, and owns
   all interaction (open/close, accordion toggle, AI tab switch) via delegation.
   Portability: each section is a pure render(data) module; to embed elsewhere,
   reuse buildPanel() + the same CSS, and feed your own employee object.
   ========================================================================== */
/* Classic-script build (works over file:// — no ES modules).
   employee + avatar are globals (data.js / ui.js); section renderers live on
   window.TPS (sections/*.js). All loaded before this file via <script> tags. */
(function(){
'use strict';
const TPS = window.TPS || {};

/* ---- Compose the full panel for a given employee -------------------------- */
function buildPanel(e) {
  return `
    ${TPS.PanelHeader(e)}
    <div class="tp-body">
      <div class="tp-profile-card">
        ${TPS.ProfileBanner(e)}
      </div>
      ${TPS.L1Rationale(e)}
      ${TPS.AISection(e)}
      ${TPS.EmploymentDetails(e)}
      ${TPS.PersonalDetails(e)}
      ${TPS.CurrentState(e)}
      ${TPS.PeerInsights(e)}
      ${TPS.FuturePotential(e)}
      ${TPS.LearningOrientation(e)}
    </div>`;
}

/* ---- Demo roster (base page) — every row opens the same prototype profile -- */
const ROSTER = [
  { name: 'Henry Corey', id: 'DWX-10428', initials: 'HC', role: 'QA Tester', dept: 'Product and Engineering' },
  { name: 'Anna Aloha', id: 'DWX-10231', initials: 'AA', role: 'Product Manager', dept: 'Product and Engineering' },
  { name: 'Jaydeep Saha', id: 'DWX-10876', initials: 'JS', role: 'R&D Engineer', dept: 'Research and Development' },
  { name: 'Ravi Kiran', id: 'DWX-10044', initials: 'RK', role: 'Engineering Manager', dept: 'Product and Engineering' },
  { name: 'Daksh Sinha', id: 'DWX-11290', initials: 'DS', role: 'Design Lead', dept: 'Design' },
];

function demoTable() {
  const head = `<div class="demo-table__row demo-table__head">
    <div>Employee</div><div>Designation</div><div>Department</div><div></div>
  </div>`;
  const rows = ROSTER.map(p => `<div class="demo-table__row">
    <div class="demo-emp">
      ${avatar(p.initials, 32)}
      <div><div class="demo-emp__name">${p.name}</div><div class="demo-emp__id">${p.id}</div></div>
    </div>
    <div class="demo-cell">${p.role}</div>
    <div class="demo-cell">${p.dept}</div>
    <button class="sds-btn sds-btn--secondary" type="button" data-open-profile>View profile</button>
  </div>`).join('');
  return head + rows;
}

/* ---- Mount + wiring -------------------------------------------------------- */
const overlay = document.getElementById('tp-overlay');
const panel = document.getElementById('tp-panel');
const demoRoot = document.getElementById('demo-root');

/* Embed mode: rendered inside an <iframe> by a host page (e.g. the calibration
   table). Detected by the absence of the demo table (embed.html has none).
   The panel opens immediately and notifies the parent on close so the host can
   hide the iframe. */
const TP_EMBED = !demoRoot;
window.TP_HAS_BACK = TP_EMBED && window.parent !== window;   // embedded over a host panel → header shows a Back chevron

if (demoRoot) demoRoot.innerHTML = demoTable();

function openPanel() {
  panel.innerHTML = buildPanel(employee);
  panel.scrollTop = 0;
  void panel.offsetWidth; // force reflow so the slide-in transition runs from translateX(100%)
  overlay.classList.add('is-open');
  panel.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}

function closePanel(all) {
  overlay.classList.remove('is-open');
  panel.classList.remove('is-open');
  document.body.style.overflow = '';
  if (TP_EMBED && window.parent !== window) {
    // let the slide-out finish, then ask the host page to hide the iframe.
    // all = true (close ×) also asks the host to close the panel the profile was opened from; Back leaves it open.
    setTimeout(() => { try { parent.postMessage({ type: 'tp-close', all: !!all }, '*'); } catch (_) {} }, 300);
  }
}

/* ---- "Ask AI" agent chat (demo) ------------------------------------------- */
/* A lightweight, self-contained dialog launched from the Pre-calibration review
   header. Responses are canned and derived from the profile — prototype only. */
let askaiEl = null;

function escapeHTML(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* Canned, on-topic reply keyed loosely off the question text. */
function aiReply(q) {
  const name = (typeof employee !== 'undefined' && employee.name) || 'this employee';
  const first = name.split(' ')[0];
  const lc = (q || '').toLowerCase();
  if (lc.includes('promot'))
    return `Across the four review stages, promotion is recommended for <b>reassessment in one cycle</b>. The L1 and Reviewer align on a strong future case once ${first} demonstrates cross-team scope; the L2 advises a hold this cycle.`;
  if (lc.includes('deviat') || lc.includes('risk') || lc.includes('attrition') || lc.includes('flag'))
    return `No deviation flags after moderation — Self, E1, E2 and Reviewer converge on <b>Consistently Performing (CP)</b>. Worth noting: the snapshot shows <b>High</b> attrition risk with <b>Low</b> engagement, so a retention conversation is advisable.`;
  if (lc.includes('strength') || lc.includes('good') || lc.includes('rating'))
    return `Consistent strengths across stages: system design, incident management and reliability. ${first} cut P1 incidents ~30% QoQ and is the team’s default reviewer for high-risk changes — the rating is held at CP because cross-team scope is still emerging.`;
  if (lc.includes('develop') || lc.includes('improve') || lc.includes('gap') || lc.includes('weak'))
    return `The recurring development theme is broadening influence beyond ${first}’s own service into cross-team forums, and owning one initiative outside direct scope before the next promotion case.`;
  return `Based on the pre-calibration review, ${name} is rated <b>Consistently Performing (CP)</b> with strong, reliable technical impact. Ask about promotion readiness, key strengths, development areas or attrition risk for a stage-by-stage view.`;
}

function askaiInitialThread() {
  const name = (typeof employee !== 'undefined' && employee.name) || 'this employee';
  const chips = ['Why this rating?', 'Promotion readiness', 'Key strengths', 'Development areas', 'Any attrition risk?'];
  return `<div class="askai-msg askai-msg--ai">
      <span class="askai-msg__av">${icon('sparkle', 14)}</span>
      <div class="askai-msg__bubble">Hi — I can answer questions about ${escapeHTML(name)}’s pre-calibration review: ratings across stages, strengths, development areas, promotion readiness and risks. What would you like to know?</div>
    </div>
    <div class="askai-suggest">${chips.map(c => `<button class="askai-chip" type="button" data-askai-q="${escapeHTML(c)}">${c}</button>`).join('')}</div>`;
}

function askaiAppendUser(thread, text) {
  thread.insertAdjacentHTML('beforeend',
    `<div class="askai-msg askai-msg--me"><div class="askai-msg__bubble">${escapeHTML(text)}</div></div>`);
}
function askaiAppendTyping(thread) {
  thread.insertAdjacentHTML('beforeend',
    `<div class="askai-msg askai-msg--ai askai-msg--typing"><span class="askai-msg__av">${icon('sparkle', 14)}</span><div class="askai-msg__bubble"><span class="askai-dots"><i></i><i></i><i></i></span></div></div>`);
}
function askaiAppendAI(thread, html) {
  thread.insertAdjacentHTML('beforeend',
    `<div class="askai-msg askai-msg--ai"><span class="askai-msg__av">${icon('sparkle', 14)}</span><div class="askai-msg__bubble">${html}</div></div>`);
}

function askaiSubmit(text) {
  text = (text || '').trim();
  if (!text || !askaiEl) return;
  const thread = askaiEl.querySelector('.askai-modal__thread');
  const sug = thread.querySelector('.askai-suggest');
  if (sug) sug.remove();
  askaiAppendUser(thread, text);
  const input = askaiEl.querySelector('.askai-input');
  if (input) { input.value = ''; input.style.height = ''; }
  askaiAppendTyping(thread);
  thread.scrollTop = thread.scrollHeight;
  setTimeout(() => {
    const t = thread.querySelector('.askai-msg--typing');
    if (t) t.remove();
    askaiAppendAI(thread, aiReply(text));
    thread.scrollTop = thread.scrollHeight;
  }, 650);
}

function ensureAskAI() {
  if (askaiEl) return askaiEl;
  const name = (typeof employee !== 'undefined' && employee.name) || 'this employee';
  const role = (typeof employee !== 'undefined' && employee.designation) || '';
  const first = name.split(' ')[0];
  const el = document.createElement('div');
  el.className = 'askai-backdrop';
  el.innerHTML = `<div class="askai-modal" role="dialog" aria-modal="true" aria-label="Ask AI about ${escapeHTML(name)}">
      <div class="askai-modal__head">
        <span class="askai-modal__icon">${icon('sparkle', 20)}</span>
        <div class="askai-modal__titles">
          <span class="askai-modal__title">Ask AI</span>
          <span class="askai-modal__sub">about ${escapeHTML(name)}${role ? ' · ' + escapeHTML(role) : ''}</span>
        </div>
        <button class="sds-icon-btn" type="button" data-askai-close title="Close">${icon('close', 16)}</button>
      </div>
      <div class="askai-modal__thread"></div>
      <div class="askai-modal__composer">
        <textarea class="askai-input" rows="1" placeholder="Ask anything about ${escapeHTML(first)}…"></textarea>
        <button class="sds-icon-btn askai-send" type="button" data-askai-send title="Send">${icon('arrowRight', 16)}</button>
      </div>
      <div class="askai-modal__note">Demo · responses generated from this profile</div>
    </div>`;
  document.body.appendChild(el);

  el.addEventListener('click', (ev) => {
    if (ev.target === el) { closeAskAI(); return; }            // scrim
    if (ev.target.closest('[data-askai-close]')) { closeAskAI(); return; }
    const chip = ev.target.closest('[data-askai-q]');
    if (chip) { askaiSubmit(chip.getAttribute('data-askai-q')); return; }
    if (ev.target.closest('[data-askai-send]')) { askaiSubmit(el.querySelector('.askai-input').value); return; }
  });
  const input = el.querySelector('.askai-input');
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); askaiSubmit(ev.target.value); }
  });
  input.addEventListener('input', () => { // grow up to a cap
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  });
  askaiEl = el;
  return el;
}

function openAskAI() {
  const el = ensureAskAI();
  el.querySelector('.askai-modal__thread').innerHTML = askaiInitialThread();
  const input = el.querySelector('.askai-input');
  if (input) { input.value = ''; input.style.height = ''; }
  el.classList.add('is-open');
  setTimeout(() => { try { input.focus(); } catch (_) {} }, 80);
}

function closeAskAI() {
  if (askaiEl) askaiEl.classList.remove('is-open');
}

/* Open from any roster CTA */
document.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-open-profile]')) openPanel();
});

/* Scrim + Esc close */
overlay.addEventListener('click', closePanel);
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape') return;
  // Ask-AI modal stacks above the panel — Esc dismisses it first.
  if (askaiEl && askaiEl.classList.contains('is-open')) { closeAskAI(); return; }
  closePanel();
});

/* Delegated in-panel interactions (survive re-render — listener is on #tp-panel) */
panel.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-panel-back]')) { closePanel(false); return; }
  if (ev.target.closest('[data-panel-close]')) { closePanel(true); return; }

  /* "Ask AI" lives inside the accordion header button — intercept it BEFORE the
     accordion-toggle handler so it opens the agent chat without collapsing. */
  if (ev.target.closest('[data-ask-ai]')) { openAskAI(); return; }

  const accToggle = ev.target.closest('[data-accordion-toggle]');
  if (accToggle) {
    const acc = accToggle.closest('.sds-accordion');
    const open = acc.classList.toggle('is-open');
    accToggle.setAttribute('aria-expanded', String(open));
    return;
  }

  const tab = ev.target.closest('[data-tab]');
  if (tab) {
    // Scope panel toggling to the owning tab group (AI surface OR pre-cal review),
    // so stage tabs don't hide the AI section's panels and vice-versa.
    const scope = tab.closest('.sds-ai-surface, .tp-precal') || panel;
    // The click may come from a real tab OR from an in-panel CTA (e.g. the
    // Overall tab's "go to level" rows). Either way, drive the tab strip that
    // lives in this scope and match by key so the real tab activates too.
    const bar = tab.closest('.sds-tabs') || scope.querySelector('.sds-tabs');
    const key = tab.dataset.tab;
    if (bar) bar.querySelectorAll('[data-tab]').forEach(t => t.classList.toggle('is-active', t.dataset.tab === key));
    scope.querySelectorAll('[data-tab-panel]').forEach(p => { p.hidden = p.dataset.tabPanel !== key; });
  }
});

/* Keyboard parity for the Overall-tab rating rows: they are <tr role="button">,
   so Enter/Space don't fire a click natively — mirror it here to jump to the
   stage's tab via the delegated click handler above. */
panel.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
  const row = ev.target.closest('.tp-rtable__row[data-tab]');
  if (!row) return;
  ev.preventDefault();
  row.click();
});

/* Deep-link scroll — host pages can pass ?section=<key> to open the profile and
   scroll straight to a block. Maps the key to the block's subhead title, then
   smooth-scrolls it into the .tp-body scroll area with a brief highlight flash. */
const _TP_SECTION_TITLES = {
  risk:        'Talent Indicators',
  performance: 'Peer Feedback',
  promotion:   'Career Path',
  goals:       'Goals & Achievements',
  development: 'Development Plan',
  review:      'Pre calibration review'
};
function scrollToSectionFromURL() {
  // Read from the URL hash first — the preview server rewrites clean-URLs and
  // strips the query string, but the hash survives redirects/rewrites/file://.
  // Fall back to the query param for plain static/file hosting.
  let section = null;
  try {
    const h = String(location.hash || '');
    const m = h.match(/section=([^&]+)/);
    if (m) section = decodeURIComponent(m[1]);
  } catch (_) { section = null; }
  if (!section) {
    try { section = new URLSearchParams(location.search).get('section'); } catch (_) { section = null; }
  }
  const title = section && _TP_SECTION_TITLES[section];
  if (!title) return;
  // Let the slide-in transition (0.28s) settle so scroll positions are accurate.
  setTimeout(() => {
    // Match subhead titles (exact) and accordion titles (startsWith — the
    // pre-cal card's title span nests a review-name span, so its textContent is
    // "Pre calibration review<reviewName>" and won't match exactly).
    const titleEl = Array.from(panel.querySelectorAll('.sds-subhead__title, .sds-accordion__title'))
      .find(el => { const t = el.textContent.trim(); return t === title || t.startsWith(title); });
    if (!titleEl) return;
    const block = titleEl.closest('.tp-block') || titleEl.closest('.sds-accordion') || titleEl;
    // Most sections live inside a collapsed accordion (display:none) — open it
    // first so the block has layout and can actually be scrolled into view.
    const acc = titleEl.closest('.sds-accordion');
    if (acc && !acc.classList.contains('is-open')) {
      acc.classList.add('is-open');
      const toggle = acc.querySelector('[data-accordion-toggle]');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
    }
    // Wait a frame for the accordion body to lay out, then scroll + highlight.
    requestAnimationFrame(() => {
      block.scrollIntoView({ behavior: 'smooth', block: 'start' });
      block.classList.add('tp-flash');
      setTimeout(() => block.classList.remove('tp-flash'), 1700);
    });
  }, 380);
}

/* Embed mode: open the panel immediately (the host iframe is already visible). */
if (TP_EMBED) {
  openPanel();
  scrollToSectionFromURL();
}

})();
