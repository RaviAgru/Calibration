#!/usr/bin/env python3
"""Port the Overview/Employee scope-nav + Employee-view side panel from
calibration-landing_Preview.html into lobby-landing_Preview.html.
Verbatim-copies CSS + JS blocks by line range from the source; injects into the
target at string anchors. Every change is guarded with assert(count==1)."""

CAL = 'calibration-landing_Preview.html'
LOB = 'lobby-landing_Preview.html'

cal = open(CAL, encoding='utf-8').read().split('\n')   # cal[N-1] == line N
lob = open(LOB, encoding='utf-8').read()

def lines(a, b):
    """calibration lines a..b inclusive (1-indexed)."""
    return '\n'.join(cal[a-1:b])

changes = []
def sub(old, new, label):
    global lob
    c = lob.count(old)
    assert c == 1, f'[{label}] expected 1 match, found {c}'
    lob = lob.replace(old, new, 1)
    changes.append(label)

# ── 1. CSS: .is-row-open (mirror calibration 881-882) ────────────────────────
sub(
".sds-table tbody tr.is-row-selected td { background:var(--sds-bg-neutralBlue-light1, #eef5ff); }",
""".sds-table tbody tr.is-row-selected td { background:var(--sds-bg-neutralBlue-light1, #eef5ff); }
/* Employee-view "open in panel" row highlight — blue tint + a blue left spine */
.sds-table tbody tr.is-row-open td { background:var(--sds-bg-neutralBlue-light1, #eef5ff); }
.sds-table tbody tr.is-row-open td:first-child { box-shadow:inset 3px 0 0 var(--sds-border-neutralBlue-active, #0183ff); }""",
"css:is-row-open")

# ── 2. CSS: the big scope-nav / segmented / employee-view block ───────────────
#    calibration 1751..2133, minus the standalone .emp-avatar rule (1905..1907)
#    (lobby already defines .emp-avatar for the table cell — reuse it).
css_block = lines(1751, 1904) + '\n' + lines(1908, 2133)
anchor_css = ".right-panel-head.rp-head--tabs .right-panel-actions { padding-bottom:3px; }"
sub(anchor_css, anchor_css + "\n\n" + css_block, "css:emp-block")

# ── 3. JS: scope state vars beside `let _viewMode = 'table';` ────────────────
sub(
"let _viewMode = 'table';",
"""let _viewMode = 'table';
/* Top-level right-panel scope (Lobby view vs Employee view) + Employee sub-tab state. */
""" + lines(6908, 6911),
"js:state-vars")

# ── 4. JS: rework switchViewMode — .rp-tab → .rp-seg-btn + scope reset ────────
sub(
"""  // Keep the in-panel SDS tabs (Ratings / N-Grid) in lock-step with the view mode.
  document.querySelectorAll('.rp-tab[data-tab="ratings"]').forEach(t => {
    const on = mode === 'table'; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.rp-tab[data-tab="ngrid"]').forEach(t => {
    const on = mode === 'box'; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', String(on));
  });
  // The employee table now stays visible in BOTH views — only the right panel swaps.""",
"""  // Keep the in-panel segmented control (Ratings / N-grid) in lock-step with the table/box toggle.
  document.querySelectorAll('.rp-seg-btn[data-tab="ratings"]').forEach(t => {
    const on = mode === 'table'; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.rp-seg-btn[data-tab="ngrid"]').forEach(t => {
    const on = mode === 'box'; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', String(on));
  });
  // Switching a Lobby sub-view implies Lobby scope — hide the Employee panel + sync the scope nav.
  _panelScope = 'lobby';
  const empPanel = document.getElementById('employeeRightPanel');
  if (empPanel) empPanel.hidden = true;
  _syncScopeTabs();
  // The employee table now stays visible in BOTH views — only the right panel swaps.""",
"js:switchViewMode")

# ── 5. JS: the big helper + render block, after toggleNgridRightPanel ─────────
#    partA = _anomEsc (6600) + _anomDetailSecs (6697-6705)
#    partB = scope functions (6951-7028)
#    partC = employee helpers + renderers (7030-7554)
partA = cal[6600-1] + '\n' + lines(6697, 6705)
partB = lines(6951, 7028)
partC = lines(7030, 7554)
js_block = partA + '\n\n' + partB + '\n\n' + partC
anchor_js = """function toggleNgridRightPanel() {
  const p = document.getElementById('ngridRightPanel');
  if (!p) return;
  p.classList.toggle('is-collapsed');
  _syncPanelCollapsed(p);
}"""
sub(anchor_js, anchor_js + "\n\n" + js_block, "js:emp-functions")

# ── 6. HTML: restructure #rightPanel header (rp-head--tabs → rp-head--stack) ──
lob_rp_head = """      <!-- 1. Header — SDS small tabs switch the panel body -->
      <div class="right-panel-head rp-head--tabs">
        <div class="rp-tabs" role="tablist" aria-label="Distribution view">
          <button class="rp-tab is-active" type="button" role="tab" data-tab="ratings" aria-selected="true" onclick="switchViewMode('table')">
            <svg class="rp-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            Ratings
          </button>
          <button class="rp-tab" type="button" role="tab" data-tab="ngrid" aria-selected="false" onclick="switchViewMode('box')">
            <svg class="rp-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>
            Grid
          </button>
        </div>
        <div class="right-panel-actions">
          <button class="panel-icon-btn" aria-label="Expand to full panel" onclick="openDistExpandPanel()" title="Expand view">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 3 21 3 21 9"/><line x1="21" y1="3" x2="14" y2="10"/>
              <polyline points="9 21 3 21 3 15"/><line x1="3" y1="21" x2="10" y2="14"/>
            </svg>
          </button>
          <button class="panel-icon-btn" aria-label="Collapse panel" onclick="toggleRightPanel()">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
      </div>"""
sub(lob_rp_head, lines(4564, 4596), "html:rightPanel-header")

# ── 7. HTML: restructure #ngridRightPanel header ─────────────────────────────
lob_ng_head = """      <!-- Header — SDS small tabs (N-Grid active) -->
      <div class="right-panel-head rp-head--tabs">
        <div class="rp-tabs" role="tablist" aria-label="Distribution view">
          <button class="rp-tab" type="button" role="tab" data-tab="ratings" aria-selected="false" onclick="switchViewMode('table')">
            <svg class="rp-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            Ratings
          </button>
          <button class="rp-tab is-active" type="button" role="tab" data-tab="ngrid" aria-selected="true" onclick="switchViewMode('box')">
            <svg class="rp-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>
            Grid
          </button>
        </div>
        <div class="right-panel-actions">
          <button class="panel-icon-btn" aria-label="Expand to full panel" onclick="openNgridExpandPanel()" title="Expand view">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 3 21 3 21 9"/><line x1="21" y1="3" x2="14" y2="10"/>
              <polyline points="9 21 3 21 3 15"/><line x1="3" y1="21" x2="10" y2="14"/>
            </svg>
          </button>
          <button class="panel-icon-btn" aria-label="Collapse panel" onclick="toggleNgridRightPanel()">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
      </div>"""
sub(lob_ng_head, lines(4686, 4717), "html:ngrid-header")

# ── 8. HTML: insert #employeeRightPanel after the ngrid aside ─────────────────
anchor_emp = """        <div id="ngridPanelBoard"></div>
      </div>
    </aside>"""
sub(anchor_emp, anchor_emp + "\n\n" + lines(4731, 4778), "html:employeeRightPanel")

# ── 9. JS: re-point the .emp-name delegate ───────────────────────────────────
sub(
"// Delegate emp-name clicks → new Talent Profile panel (for every employee)",
"// Delegate emp-name clicks → load the employee into the side-panel Employee view",
"js:delegate-comment")
sub(
"""  const id = (row.querySelector('.emp-id')?.textContent || '').split('·')[0].trim();
  if (id) openNewTalentProfile(id);""",
"""  const id = (row.querySelector('.emp-id')?.textContent || '').split('·')[0].trim();
  if (id) selectEmployeeForPanel(id);""",
"js:delegate-call")

# ── 10. JS: add is-row-open to the table row ─────────────────────────────────
sub(
"""  return `
  <tr${locked ? ' class="row-locked"' : ''} data-emp-id="${e.id}">""",
"""  const _rowOpen = (typeof _panelScope !== 'undefined' && _panelScope === 'employee' && _selectedEmpId === e.id);
  const _trCls = [locked ? 'row-locked' : '', _rowOpen ? 'is-row-open' : ''].filter(Boolean).join(' ');
  return `
  <tr${_trCls ? ` class="${_trCls}"` : ''} data-emp-id="${e.id}">""",
"js:tr-is-row-open")

# ── 11. JS: re-assert row highlight after each table rebuild ──────────────────
sub(
"  document.getElementById('empBody').innerHTML = html;",
"""  document.getElementById('empBody').innerHTML = html;
  _syncSelectedEmpRow();   // re-assert the Employee-view row highlight after every rebuild""",
"js:renderEmployees-sync")

open(LOB, 'w', encoding='utf-8').write(lob)
print('OK — applied', len(changes), 'changes:')
for c in changes:
    print('  -', c)
