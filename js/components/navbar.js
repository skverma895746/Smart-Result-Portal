import { getPortalConfig, isAdminAuthenticated, logoutAdmin } from '../firebase-service.js';
import { icons } from '../icons.js';
import { escapeHtml } from '../portal-config.js';
import { getCurrentRoute, navigate } from '../router.js';
import { renderCollegeLogo } from './branding.js';
import { showToast } from './toast.js';

function getTheme() {
  return localStorage.getItem('theme') || 'dark';
}

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  localStorage.setItem('theme', theme);
}

export function renderNavbar() {
  const container = document.getElementById('navbar-root');
  if (!container) return;

  const cfg = getPortalConfig();
  const isAuthenticated = isAdminAuthenticated();
  const currentPath = getCurrentRoute();
  const theme = getTheme();

  const linkClass = (path) => {
    const isActive = currentPath === path;
    return `inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-950 dark:hover:text-white'
    }`;
  };

  container.innerHTML = `
    <nav class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-[#05070f]/95 transition-colors duration-200 print:hidden">
      <div class="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">

        <a href="#/" class="flex min-w-0 items-center gap-2.5 text-lg font-bold text-slate-950 dark:text-white transition hover:opacity-80">
          ${renderCollegeLogo({
            containerClass: 'size-9 shrink-0 rounded-lg border border-slate-200/70 dark:border-white/10',
            iconClass: 'w-4 h-4',
          })}
          <span class="flex min-w-0 flex-col leading-tight">
            <span class="truncate">${escapeHtml(cfg.portalTitle)}</span>
            <span class="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">${escapeHtml(cfg.collegeName)}</span>
          </span>
        </a>

        <div class="flex flex-wrap items-center gap-2">
          <a href="#/" class="${linkClass('/')}">
            ${icons.home('w-4 h-4')}
            <span>Home</span>
          </a>

          <a href="#/search" class="${linkClass('/search')}">
            ${icons.search('w-4 h-4')}
            <span>Search Result</span>
          </a>

          ${
            isAuthenticated
              ? `
              <a href="#/admin/dashboard" class="${linkClass('/admin/dashboard')}">
                ${icons.columns('w-4 h-4')}
                <span>Dashboard</span>
              </a>
              <button
                id="nav-logout-btn"
                type="button"
                class="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-95"
              >
                ${icons.signOut('w-4 h-4')}
                <span>Logout</span>
              </button>
            `
              : `
              <a
                href="#/admin/login"
                class="brand-gradient inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-95"
              >
                ${icons.userShield('w-4 h-4')}
                <span>Admin Login</span>
              </a>
            `
          }

          <button
            id="theme-toggle-btn"
            type="button"
            aria-label="Toggle Theme"
            class="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-amber-400 transition hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 cursor-pointer"
          >
            ${theme === 'dark' ? icons.sun('w-4 h-4') : icons.moon('w-4 h-4 text-slate-700')}
          </button>
        </div>
      </div>
    </nav>
  `;

  const themeBtn = document.getElementById('theme-toggle-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const nextTheme = getTheme() === 'light' ? 'dark' : 'light';
      applyTheme(nextTheme);
      renderNavbar();
    });
  }

  const logoutBtn = document.getElementById('nav-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await logoutAdmin();
      showToast('Logged out successfully.', 'info');
      navigate('/admin/login');
    });
  }
}

export function renderFooter() {
  const footer = document.getElementById('footer-root');
  if (!footer) return;
  const cfg = getPortalConfig();
  const year = new Date().getFullYear();
  const text = cfg.footerText?.trim()
    ? cfg.footerText.trim()
    : `© ${year} ${cfg.portalTitle}, ${cfg.collegeName}. All rights reserved.`;

  footer.innerHTML = `
    <p class="break-words text-center text-sm text-slate-500 dark:text-slate-400 px-4">
      ${escapeHtml(text)}
    </p>
  `;
}
