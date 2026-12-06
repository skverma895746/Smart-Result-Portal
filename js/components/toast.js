import { icons } from '../icons.js';
import { escapeHtml } from '../portal-config.js';

const TOAST_STYLES = {
  success: {
    wrap: 'border-emerald-200 bg-white text-slate-900 dark:border-emerald-500/30 dark:bg-[#0f172a] dark:text-white',
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    icon: icons.checkCircle('w-4 h-4'),
  },
  error: {
    wrap: 'border-rose-200 bg-white text-slate-900 dark:border-rose-500/30 dark:bg-[#0f172a] dark:text-white',
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    icon: icons.exclamationCircle('w-4 h-4'),
  },
  warning: {
    wrap: 'border-amber-200 bg-white text-slate-900 dark:border-amber-500/30 dark:bg-[#0f172a] dark:text-white',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    icon: icons.exclamationTriangle('w-4 h-4'),
  },
  info: {
    wrap: 'border-indigo-200 bg-white text-slate-900 dark:border-indigo-500/30 dark:bg-[#0f172a] dark:text-white',
    badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
    icon: icons.shieldAlt('w-4 h-4'),
  },
};

function ensureToastRoot() {
  let root = document.getElementById('toast-container');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-container';
    root.className =
      'fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none print:hidden';
    document.body.appendChild(root);
  }
  return root;
}

/**
 * Displays a custom toast notification in the bottom-right corner.
 */
export function showToast(message, type = 'success', durationMs = 3600) {
  if (typeof document === 'undefined' || !message) return;

  const container = ensureToastRoot();
  const style = TOAST_STYLES[type] || TOAST_STYLES.info;

  const toast = document.createElement('div');
  toast.setAttribute('role', 'status');
  toast.className = `toast-enter pointer-events-auto flex items-center gap-3 rounded-xl border p-3.5 shadow-lg shadow-slate-900/10 backdrop-blur dark:shadow-black/40 ${style.wrap}`;
  toast.innerHTML = `
    <span class="grid size-8 shrink-0 place-items-center rounded-lg ${style.badge}">
      ${style.icon}
    </span>
    <p class="min-w-0 flex-1 text-sm font-medium leading-snug">${escapeHtml(message)}</p>
    <button type="button" aria-label="Dismiss notification" class="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white">
      ${icons.times('w-3.5 h-3.5')}
    </button>
  `;

  const removeToast = () => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 220);
  };

  toast.querySelector('button')?.addEventListener('click', removeToast);
  container.appendChild(toast);

  if (durationMs > 0) {
    setTimeout(removeToast, durationMs);
  }
}
