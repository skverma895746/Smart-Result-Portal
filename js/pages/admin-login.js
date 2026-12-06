import { isFirebaseConfigured } from '../firebase-config.js';
import { getPortalConfig, loginAdmin, sendAdminPasswordReset } from '../firebase-service.js';
import { icons } from '../icons.js';
import { escapeHtml } from '../portal-config.js';
import { navigate } from '../router.js';
import { renderCollegeLogo, splitCollegeName } from '../components/branding.js';
import { showToast } from '../components/toast.js';

export function renderAdminLoginPage(root) {
  const state = {
    mode: 'login', // 'login' | 'forgot'
    identifier: '',
    resetEmail: '',
    password: '',
    error: '',
    success: '',
    loading: false,
  };

  function render() {
    const cfg = getPortalConfig();
    const [line1, line2] = splitCollegeName(cfg.collegeName);
    const isDemoMode = !isFirebaseConfigured();

    root.innerHTML = `
      <div class="mx-auto grid min-h-[calc(100vh-200px)] max-w-6xl place-items-center">
        <div class="grid w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md shadow-slate-200/50 transition-colors duration-200 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none md:grid-cols-[1fr_1.05fr]">

          <!-- Left Branding Side -->
          <section class="relative hidden overflow-hidden bg-gradient-to-br from-indigo-950 via-[#0b1120] to-violet-950 p-8 text-white md:flex md:min-h-[520px] md:flex-col md:items-center md:justify-center md:gap-6 md:text-center">
            <div class="glow-orb -left-16 -top-16 size-56 bg-indigo-500/30"></div>
            <div class="glow-orb -bottom-16 -right-10 size-64 bg-violet-500/25"></div>

            <div class="relative mx-auto">
              ${renderCollegeLogo({
                containerClass: 'size-24 rounded-full border-4 border-white/15 shadow-lg shadow-indigo-600/30',
                iconClass: 'w-10 h-10',
              })}
            </div>

            <div class="relative">
              <h1 class="text-xl font-extrabold leading-snug">
                ${escapeHtml(line1)}
                ${line2 ? `<br />${escapeHtml(line2)}` : ''}
              </h1>
              <p class="mt-3 text-sm font-semibold uppercase tracking-widest text-violet-300">Admin Access</p>
              <p class="mt-3 max-w-xs text-sm leading-6 text-slate-300">
                Only authorized personnel can access the admin panel. Sign in to manage student results securely.
              </p>
            </div>

            <div class="relative mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
              ${icons.laptop('w-4 h-4 text-indigo-300')}
              ${icons.lock('w-4 h-4 text-violet-300')}
              <span class="text-xs font-semibold text-slate-300">Firebase secured access</span>
            </div>
          </section>

          <!-- Right Form Side -->
          <section class="p-6 sm:p-8">
            <div class="mb-7">
              <div class="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300 md:hidden">
                ${icons.userShield('w-5 h-5')}
              </div>
              <h2 class="text-2xl font-bold text-slate-950 dark:text-white">
                ${state.mode === 'forgot' ? 'Reset Admin Password' : 'Admin Login'}
              </h2>
              <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                ${
                  state.mode === 'forgot'
                    ? 'Enter your registered admin email to receive a secure password reset link.'
                    : 'Sign in to your admin account.'
                }
              </p>
            </div>

            ${
              state.error
                ? `
                <div class="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  ${icons.shieldAlt('w-4 h-4')}
                  <span>${escapeHtml(state.error)}</span>
                </div>
              `
                : ''
            }
            ${
              state.success
                ? `
                <div class="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                  ${escapeHtml(state.success)}
                </div>
              `
                : ''
            }

            ${
              state.mode === 'login'
                ? `
                <form id="admin-login-form" class="space-y-4">
                  <div>
                    <label for="login-identifier" class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Username or Email
                    </label>
                    <div class="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:border-indigo-500">
                      <span class="text-slate-400 dark:text-slate-500">${icons.userShield('w-4 h-4')}</span>
                      <input
                        id="login-identifier"
                        type="text"
                        value="${escapeHtml(state.identifier)}"
                        placeholder="Enter username or admin@college.edu"
                        required
                        class="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <div>
                    <div class="mb-1.5 flex items-center justify-between">
                      <label for="login-password" class="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                        Password
                      </label>
                      <button
                        id="open-forgot-btn"
                        type="button"
                        class="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div class="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:border-indigo-500">
                      <span class="text-slate-400 dark:text-slate-500">${icons.lock('w-4 h-4')}</span>
                      <input
                        id="login-password"
                        type="password"
                        value="${escapeHtml(state.password)}"
                        placeholder="Enter password"
                        required
                        class="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    ${state.loading ? 'disabled' : ''}
                    class="brand-gradient inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
                  >
                    ${icons.signIn('w-4 h-4')}
                    <span>${state.loading ? 'Signing In...' : 'Sign In'}</span>
                  </button>
                </form>

                ${
                  isDemoMode
                    ? `
                    <p class="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-xs text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                      Local Preview Login: <code class="font-semibold text-slate-900 dark:text-white">admin@college.edu</code> / <code class="font-semibold text-slate-900 dark:text-white">admin123</code>
                    </p>
                  `
                    : `
                    <p class="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
                      Single-admin portal — account is managed securely in Firebase Console.
                    </p>
                  `
                }
              `
                : `
                <form id="admin-forgot-form" class="space-y-4">
                  ${
                    isDemoMode
                      ? `
                      <div class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300">
                        Email verification is active once Firebase is configured in <code class="font-mono">js/firebase-config.js</code>. Password cannot be reset without email verification.
                      </div>
                    `
                      : ''
                  }
                  <div>
                    <label for="forgot-email" class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Registered Admin Email
                    </label>
                    <div class="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:border-indigo-500">
                      <span class="text-slate-400 dark:text-slate-500">${icons.userShield('w-4 h-4')}</span>
                      <input
                        id="forgot-email"
                        type="email"
                        value="${escapeHtml(state.resetEmail)}"
                        placeholder="admin@college.edu"
                        required
                        class="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    ${state.loading ? 'disabled' : ''}
                    class="brand-gradient inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
                  >
                    ${icons.lock('w-4 h-4')}
                    <span>${state.loading ? 'Sending...' : 'Send Password Reset Email'}</span>
                  </button>
                </form>

                <p class="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
                  <button id="back-to-login-btn" type="button" class="font-semibold text-indigo-700 hover:underline dark:text-indigo-400">
                    ← Back to Admin Login
                  </button>
                </p>
              `
            }
          </section>

        </div>
      </div>
    `;

    if (state.mode === 'login') {
      document.getElementById('login-identifier')?.addEventListener('input', (e) => {
        state.identifier = e.target.value;
      });
      document.getElementById('login-password')?.addEventListener('input', (e) => {
        state.password = e.target.value;
      });
      document.getElementById('open-forgot-btn')?.addEventListener('click', () => {
        state.mode = 'forgot';
        state.error = '';
        state.success = '';
        render();
      });

      document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.error = '';
        state.success = '';
        state.loading = true;
        render();

        try {
          const admin = await loginAdmin({ identifier: state.identifier, password: state.password });
          showToast(`Welcome back, ${admin.username}!`, 'success');
          navigate('/admin/dashboard');
        } catch (err) {
          state.error = err.message || 'Login failed. Please check credentials.';
          showToast(state.error, 'error');
          state.loading = false;
          render();
        }
      });
    } else {
      document.getElementById('forgot-email')?.addEventListener('input', (e) => {
        state.resetEmail = e.target.value;
      });
      document.getElementById('back-to-login-btn')?.addEventListener('click', () => {
        state.mode = 'login';
        state.error = '';
        state.success = '';
        render();
      });

      document.getElementById('admin-forgot-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.error = '';
        state.success = '';
        state.loading = true;
        render();

        try {
          const res = await sendAdminPasswordReset({ identifier: state.resetEmail });
          state.success = res.message;
          showToast(res.message, 'success');
        } catch (err) {
          state.error = isDemoMode
            ? 'Email password reset requires Firebase Authentication (add config in js/firebase-config.js).'
            : err.message || 'Could not send password reset email.';
          showToast(state.error, 'error');
        } finally {
          state.loading = false;
          render();
        }
      });
    }
  }

  render();
}
