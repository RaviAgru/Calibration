/* Employment Details — 3-column label/value grid of HR record fields. */
(function(){
function valueHTML(f) {
  if (f.type === 'person') return `${avatar(f.initials, 24)} <span>${f.value}</span>`;
  if (f.type === 'doc') return `<a class="tp-doc-link">${icon('document', 14)} ${f.value}</a>`;
  if (f.type === 'pile') return avatarPile(Math.min(4, f.count), Math.max(0, f.count - 4));
  return f.value && f.value !== '-' ? f.value : '<span class="tp-muted">—</span>';
}

function render(e) {
  const grid = `<div class="sds-detail-grid">${e.employment.map(f => field(f.label, valueHTML(f))).join('')}</div>`;
  return accordion({
    id: 'employment',
    title: 'Employment Details',
    icon: 'briefcase',
    body: grid,
    open: true,
  });
}

(window.TPS = window.TPS || {}).EmploymentDetails = render;
})();
