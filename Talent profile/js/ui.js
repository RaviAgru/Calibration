/* ============================================================================
   Tiny render helpers shared by every section module.
   Pure functions: data in → HTML string out. No DOM, no side effects.
   Classic-script build: helpers are globals; icon() comes from icons.js.
   ========================================================================== */
/* icon() is a global from icons.js (loaded before this file). */

const PLACEHOLDER_INITIALS = ['JS', 'AA', 'RK', 'DS', 'MK', 'PV', 'SN', 'TG'];

function avatar(initials = '', size = 24, img) {
  const style = img ? ` style="background-image:url('${img}')"` : '';
  return `<span class="sds-avatar sds-avatar--${size}"${style}>${img ? '' : initials}</span>`;
}

/* AvatarPile — `shown` real/placeholder avatars + optional "+more" chip. */
function avatarPile(shown = 3, more = 0, size = 24) {
  let out = '<span class="sds-avatar-pile">';
  for (let i = 0; i < shown; i++) out += avatar(PLACEHOLDER_INITIALS[i % PLACEHOLDER_INITIALS.length], size);
  if (more > 0) out += `<span class="sds-avatar-pile__more">+${more}</span>`;
  return out + '</span>';
}

function badge(text, variant = '') {
  return `<span class="sds-badge${variant ? ' sds-badge--' + variant : ''}">${text}</span>`;
}

function pill(text) {
  return `<span class="sds-pill">${text}</span>`;
}

/* Label/value field used in detail grids. */
function field(label, valueHTML, { labelIcon } = {}) {
  const li = labelIcon ? icon(labelIcon, 12) : '';
  return `<div class="sds-field">
    <span class="sds-field__label">${label}${li}</span>
    <span class="sds-field__value">${valueHTML}</span>
  </div>`;
}

/* Section sub-block header: bold title + optional right-aligned action. */
function subhead(title, actionHTML = '') {
  return `<div class="sds-subhead"><span class="sds-subhead__title">${title}</span>${actionHTML}</div>`;
}

/* "View all" link affordance. */
function viewAll(label = 'View all') {
  return `<span class="sds-view-all">${label}</span>`;
}

/* Stat tile — big value + caption, optional leading icon. */
function statCard({ value, label, icon: iconName }) {
  const ic = iconName ? `<span class="tp-stat__icon">${icon(iconName, 16)}</span>` : '';
  return `<div class="sds-stat">
    <div class="tp-stat__top">${ic}<span class="sds-stat__value">${value}</span></div>
    <span class="sds-stat__label">${label}</span>
  </div>`;
}

/* Collapsible section card. Body is raw HTML. Open by default unless open:false. */
function accordion({ id, title, icon: iconName, body, open = true, action = '' }) {
  return `<section class="sds-accordion${open ? ' is-open' : ''}" data-accordion id="${id}">
    <button class="sds-accordion__header" type="button" data-accordion-toggle aria-expanded="${open}">
      ${iconName ? icon(iconName, 20) : ''}
      <span class="sds-accordion__title">${title}</span>
      ${action}
      ${icon('chevronDown', 20, 'sds-accordion__chevron')}
    </button>
    <div class="sds-accordion__body">${body}</div>
  </section>`;
}

/* Circular progress ring (SVG). pct 0-100, charcoal track by default. */
function ring(pct = 0, size = 36, stroke = 4, color = 'var(--sds-bg-neutralBlue-active)') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - pct / 100);
  return `<svg class="tp-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sds-bg-neutralGrey-light4)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
      stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"
      transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

/* Horizontal progress bar. */
function progress(pct = 0, color = 'var(--sds-bg-neutralBlue-active)') {
  return `<div class="tp-progress"><div class="tp-progress__fill" style="width:${pct}%;background:${color}"></div></div>`;
}
