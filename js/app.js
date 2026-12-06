import { isFirebaseConfigured } from './firebase-config.js';
import {
  initPortalService,
  isAdminAuthenticated,
  subscribeAuth,
  subscribePortalConfig,
} from './firebase-service.js';
import { syncDocumentBranding } from './components/branding.js';
import { renderFooter, renderNavbar } from './components/navbar.js';
import { registerRoute, navigate, startRouter } from './router.js';
import { renderHomePage } from './pages/home.js';
import { renderStudentSearchPage } from './pages/student-search.js';
import { renderAdminLoginPage } from './pages/admin-login.js';
import { renderAdminDashboardPage } from './pages/admin-dashboard.js';

function seedLocalPreviewAdmin() {
  if (!isFirebaseConfigured() && !localStorage.getItem('ct_demo_admin')) {
    localStorage.setItem(
      'ct_demo_admin',
      JSON.stringify({
        uid: 'demo-admin',
        username: 'admin',
        email: 'admin@college.edu',
        password: 'admin123',
      })
    );
  }
}

function renderConfigStatusBanner() {
  const bannerRoot = document.getElementById('config-banner-root');
  if (!bannerRoot) return;

  if (isFirebaseConfigured()) {
    bannerRoot.innerHTML = '';
    return;
  }

  bannerRoot.innerHTML = `
    <div class="border-b border-amber-200 bg-amber-50/90 px-4 py-2 text-center text-xs font-medium text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300 print:hidden">
      Local Preview Mode active — add your Firebase details in <code class="rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900/50">js/firebase-config.js</code> when ready to connect live Firestore &amp; Auth.
    </div>
  `;
}

function registerAppRoutes() {
  registerRoute('/', (root) => renderHomePage(root));
  registerRoute('/search', (root) => renderStudentSearchPage(root));
  registerRoute('/admin/login', (root) => renderAdminLoginPage(root));
  registerRoute('/admin/dashboard', (root) => {
    if (!isAdminAuthenticated()) {
      navigate('/admin/login');
      return;
    }
    renderAdminDashboardPage(root);
  });
}

async function bootstrap() {
  seedLocalPreviewAdmin();
  const pageRoot = document.getElementById('page-root');
  if (pageRoot) {
    pageRoot.innerHTML = `
      <div class="flex min-h-[calc(100vh-220px)] items-center justify-center">
        <div class="flex items-center gap-3 text-sm font-medium text-slate-500 dark:text-slate-400">
          <span class="size-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></span>
          <span>Loading portal...</span>
        </div>
      </div>
    `;
  }

  await initPortalService();

  syncDocumentBranding();
  renderConfigStatusBanner();
  renderNavbar();
  renderFooter();

  subscribePortalConfig(() => {
    syncDocumentBranding();
    renderNavbar();
    renderFooter();
  });

  subscribeAuth(() => {
    renderNavbar();
  });

  registerAppRoutes();
  startRouter((path, handler) => {
    renderNavbar();
    if (pageRoot && handler) {
      handler(pageRoot);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  });
}

bootstrap();
