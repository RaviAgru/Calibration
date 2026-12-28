/* Personal Details — work experience, education, certificates, languages. */
(function(){
function timelineItem(it, filled) {
  const b = it.badge ? ` ${badge(it.badge, 'success')}` : '';
  return `<div class="sds-timeline__item${filled ? ' sds-timeline__item--filled' : ''}">
    <span class="sds-timeline__title">${it.title}${b}</span>
    <span class="sds-timeline__meta">${it.meta}</span>
  </div>`;
}

function experienceBlock(rh) {
  return `<div class="tp-block">
    ${subhead('Work Experience')}
    <span class="tp-total-pill">${icon('briefcase', 12)} ${rh.total}</span>
    <span class="sds-section-label">Current Organisation</span>
    <div class="sds-timeline">${rh.current.map((it, i) => timelineItem(it, i === 0)).join('')}</div>
    <span class="sds-section-label">Previous Organisation</span>
    <div class="sds-timeline">${rh.previous.map(it => timelineItem(it, false)).join('')}</div>
  </div>`;
}

function educationBlock(edu) {
  return `<div class="tp-block">
    ${subhead('Education')}
    <div class="sds-timeline">${edu.map((it, i) => timelineItem(it, i === 0)).join('')}</div>
  </div>`;
}

function certBlock(certs) {
  const cards = certs.map(c => `<div class="tp-cert">
    <span class="tp-cert__icon">${icon('document', 16)}</span>
    <div class="tp-cert__body">
      <span class="tp-cert__title">${c.title}</span>
      <span class="tp-cert__meta">${c.meta}</span>
    </div>
    <button class="sds-icon-btn" type="button" title="Download">${icon('download', 16)}</button>
  </div>`).join('');
  return `<div class="tp-block">
    ${subhead('Certificates', viewAll())}
    <div class="tp-block">${cards}</div>
  </div>`;
}

function languageBlock(langs) {
  const rows = langs.map(l => `<tr>
    <td>${l.lang}</td><td>${l.reading}</td><td>${l.speaking}</td><td>${l.writing}</td>
  </tr>`).join('');
  return `<div class="tp-block">
    ${subhead('Languages')}
    <table class="sds-table sds-table--bordered">
      <thead><tr><th>Language</th><th>Reading</th><th>Speaking</th><th>Writing</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function render(e) {
  const body = `<div class="tp-stack">
    ${experienceBlock(e.roleHistory)}
    <hr class="sds-divider">
    ${educationBlock(e.education)}
    <hr class="sds-divider">
    ${certBlock(e.certificates)}
    <hr class="sds-divider">
    ${languageBlock(e.languages)}
  </div>`;
  return accordion({ id: 'personal', title: 'Personal Details', icon: 'user', body, open: false });
}

(window.TPS = window.TPS || {}).PersonalDetails = render;
})();
