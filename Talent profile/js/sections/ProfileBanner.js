/* Profile banner — gradient identity header + contact strip.
   Composes the top of the .tp-profile-card (banner → contact → AI section). */
(function(){
function render(e) {
  return `
  <div class="tp-banner">
    <div class="tp-banner__row">
      <div class="tp-banner__avatar-wrap">
        ${avatar(e.initials, 80)}
        <span class="tp-banner__avatar-badge" title="Flagged talent">${icon('star', 14)}</span>
      </div>
      <div class="tp-banner__id">
        <div class="tp-banner__name-row">
          <span class="tp-banner__name">${e.name}</span>
          <span class="tp-banner__pronoun">${e.pronoun}</span>
        </div>
        <span class="tp-banner__role">${e.designation}<span class="tp-banner__sep"></span>${e.department}</span>
      </div>
      <div class="tp-banner__actions">
        <button class="sds-btn sds-btn--secondary" type="button">View Profile</button>
        <button class="sds-icon-btn" type="button" title="More">${icon('kebab', 20)}</button>
      </div>
    </div>
  </div>
  <div class="tp-contact">
    <span class="tp-contact__item">${icon('phone', 14)} ${e.phone}</span>
    <span class="tp-contact__item">${icon('mail', 14)} ${e.email}</span>
    <span class="tp-contact__item">${icon('location', 14)} ${e.location}</span>
    <span class="tp-contact__item tp-contact__mgr">${avatar(e.manager.initials, 24)} ${e.manager.name}</span>
    <span class="tp-contact__spacer"></span>
    <span class="tp-contact__icons">
      <button class="sds-icon-btn" type="button" title="LinkedIn">${linkedinGlyph(16)}</button>
      <button class="sds-icon-btn" type="button" title="Reporting structure">${icon('sitemap', 16)}</button>
      <button class="sds-icon-btn" type="button" title="Employment">${icon('briefcase', 16)}</button>
      <button class="sds-icon-btn" type="button" title="Documents">${icon('document', 16)}</button>
      <button class="sds-icon-btn" type="button" title="Download">${icon('download', 16)}</button>
    </span>
  </div>`;
}

(window.TPS = window.TPS || {}).ProfileBanner = render;
})();
