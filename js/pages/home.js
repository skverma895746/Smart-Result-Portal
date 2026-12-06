import { getPortalConfig } from '../firebase-service.js';
import { icons } from '../icons.js';
import { escapeHtml, sanitizeImageUrl } from '../portal-config.js';
import { renderCollegeLogo, splitCollegeName } from '../components/branding.js';

export function renderHomePage(root) {
  const cfg = getPortalConfig();
  const [line1, line2] = splitCollegeName(cfg.collegeName);
  const safeHeroImage = sanitizeImageUrl(cfg.heroImageUrl);

  const features = [
    { icon: icons.bolt('w-4 h-4 text-indigo-600 dark:text-indigo-400'), label: 'Fast & Secure' },
    { icon: icons.mousePointer('w-4 h-4 text-indigo-600 dark:text-indigo-400'), label: 'Easy to Use' },
    { icon: icons.checkCircle('w-4 h-4 text-indigo-600 dark:text-indigo-400'), label: '100% Accurate' },
  ];

  root.innerHTML = `
    <div class="mx-auto flex min-h-[calc(100vh-200px)] max-w-7xl flex-col justify-center">
      <div class="relative grid gap-8 overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-md shadow-slate-200/50 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#0b1120] dark:via-[#0a0f1e] dark:to-[#0d0a1f] dark:shadow-none sm:p-10 md:grid-cols-2 md:items-center lg:p-14">

        <!-- Decorative glow accents (dark mode) -->
        <div class="glow-orb -left-24 -top-24 hidden size-72 bg-indigo-600/30 dark:block"></div>
        <div class="glow-orb -bottom-24 right-0 hidden size-80 bg-violet-600/25 dark:block"></div>

        <!-- Left: Copy -->
        <div class="relative min-w-0">
          <span class="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            Welcome to
          </span>

          <h1 class="mt-4 break-words text-3xl font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-5xl">
            ${escapeHtml(line1)}
            ${
              line2
                ? `<br /><span class="brand-text-gradient">${escapeHtml(line2)}</span>`
                : ''
            }
          </h1>

          <p class="mt-4 text-lg font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(cfg.portalTitle)}</p>
          <p class="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
            ${escapeHtml(cfg.heroDescription)}
          </p>

          <div class="mt-7 flex flex-wrap gap-3">
            <a
              href="#/search"
              class="brand-gradient inline-flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
            >
              ${icons.graduationCap('w-4 h-4')}
              <span>Enter Student Portal</span>
              ${icons.arrowRight('w-3.5 h-3.5')}
            </a>
            <a
              href="#/admin/login"
              class="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
            >
              ${icons.userShield('w-4 h-4')}
              <span>Admin Login</span>
            </a>
          </div>

          <div class="mt-9 flex flex-wrap gap-x-6 gap-y-3">
            ${features
              .map(
                (f) => `
              <span class="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                ${f.icon}
                ${escapeHtml(f.label)}
              </span>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Right: Dynamic Hero Image & College Emblem Card -->
        <div class="relative flex min-w-0 items-center justify-center">
          <div class="glow-orb size-64 bg-indigo-500/20 dark:bg-indigo-500/25"></div>
          ${
            safeHeroImage
              ? `
              <div class="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 dark:border-white/10 dark:bg-white/5 dark:shadow-none dark:backdrop-blur">
                <div class="relative h-56 w-full overflow-hidden bg-slate-900 sm:h-64">
                  <img
                    src="${escapeHtml(safeHeroImage)}"
                    alt="${escapeHtml(cfg.collegeName)} Campus"
                    class="h-full w-full object-cover"
                    onerror="this.parentElement.style.display='none';"
                  />
                  <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"></div>
                  <div class="absolute bottom-3 left-4 right-4 flex items-center gap-3">
                    ${renderCollegeLogo({
                      containerClass: 'size-12 shrink-0 rounded-full border-2 border-white/80 shadow-md',
                      iconClass: 'w-6 h-6',
                    })}
                    <div class="min-w-0 text-left text-white">
                      <p class="truncate text-sm font-extrabold uppercase tracking-wide">${escapeHtml(cfg.collegeName)}</p>
                      <p class="truncate text-xs italic text-slate-200">"${escapeHtml(cfg.tagline)}"</p>
                    </div>
                  </div>
                </div>
                <div class="flex items-center justify-between px-5 py-3.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <span class="inline-flex items-center gap-2">
                    ${icons.shieldAlt('w-3.5 h-3.5')}
                    ${escapeHtml(cfg.officialBadge)}
                  </span>
                  <span class="text-slate-400 dark:text-slate-500">${escapeHtml(cfg.portalTitle)}</span>
                </div>
              </div>
            `
              : `
              <div class="relative w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60 dark:border-white/10 dark:bg-white/5 dark:shadow-none dark:backdrop-blur">
                <div class="mx-auto w-fit">
                  ${renderCollegeLogo({
                    containerClass: 'size-24 rounded-full border-4 border-indigo-100 shadow-lg shadow-indigo-600/30 dark:border-indigo-500/20',
                    iconClass: 'w-10 h-10',
                  })}
                </div>
                <h2 class="mt-5 text-lg font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                  ${escapeHtml(line1)}
                  ${line2 ? `<br />${escapeHtml(line2)}` : ''}
                </h2>
                <p class="mt-3 text-sm italic text-slate-500 dark:text-slate-400">"${escapeHtml(cfg.tagline)}"</p>
                <div class="mt-5 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  ${icons.shieldAlt('w-3.5 h-3.5')}
                  <span>${escapeHtml(cfg.officialBadge)}</span>
                </div>
              </div>
            `
          }
        </div>

      </div>
    </div>
  `;
}
