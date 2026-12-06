import { getPortalConfig } from '../firebase-service.js';
import { icons } from '../icons.js';
import { escapeHtml, sanitizeHexColor, sanitizeImageUrl } from '../portal-config.js';

/**
 * Renders either the custom College Logo image or the default gradient emblem.
 */
export function renderCollegeLogo({
  containerClass = 'size-9 rounded-lg',
  iconClass = 'w-4 h-4',
  gradientClass = 'brand-gradient text-white shadow-sm shadow-indigo-600/30',
} = {}) {
  const cfg = getPortalConfig();
  const safeLogo = sanitizeImageUrl(cfg.logoUrl);
  const alt = escapeHtml(`${cfg.collegeName || 'College'} Logo`);

  if (safeLogo) {
    return `
      <span class="relative grid place-items-center overflow-hidden bg-white dark:bg-slate-900 ${containerClass}">
        <img src="${escapeHtml(safeLogo)}" alt="${alt}" class="h-full w-full object-contain p-0.5"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='grid';" />
        <span style="display:none" class="grid h-full w-full place-items-center ${gradientClass}">
          ${icons.graduationCap(iconClass)}
        </span>
      </span>
    `;
  }

  return `
    <span class="grid place-items-center ${gradientClass} ${containerClass}">
      ${icons.graduationCap(iconClass)}
    </span>
  `;
}

/**
 * Splits a college name into two balanced lines for hero/emblem headings.
 */
export function splitCollegeName(name) {
  const clean = String(name || 'Your College Name').trim();
  const commaIdx = clean.indexOf(',');
  if (commaIdx > 0 && commaIdx < clean.length - 1) {
    return [clean.slice(0, commaIdx + 1).trim(), clean.slice(commaIdx + 1).trim()];
  }
  const words = clean.split(/\s+/);
  if (words.length <= 2) {
    return [clean, ''];
  }
  const splitAt = Math.ceil(words.length / 2);
  return [words.slice(0, splitAt).join(' '), words.slice(splitAt).join(' ')];
}

/**
 * Syncs document title and favicon dynamically with current portal config.
 */
export function syncDocumentBranding() {
  const cfg = getPortalConfig();
  const portalTitle = cfg.portalTitle || 'CT-Result Portal';
  const collegeName = cfg.collegeName || 'College Portal';
  document.title = `${portalTitle} - ${collegeName}`;

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--brand-primary', sanitizeHexColor(cfg.primaryColor, '#4f46e5'));
  rootStyle.setProperty('--brand-secondary', sanitizeHexColor(cfg.secondaryColor, '#7c3aed'));

  const favicon = document.getElementById('dynamic-favicon');
  if (favicon) {
    const safeLogo = sanitizeImageUrl(cfg.logoUrl);
    favicon.setAttribute('href', safeLogo || './assets/favicon.svg');
  }
}
