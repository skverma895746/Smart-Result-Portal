import {
  bulkImportResults,
  changeAdminPassword,
  createResult,
  deleteAllResults,
  deleteResult,
  getAllResults,
  getCurrentAdmin,
  getPortalConfig,
  logoutAdmin,
  resetPortalConfig,
  savePortalConfig,
  updateResult,
} from '../firebase-service.js';
import {
  downloadSampleExcelTemplate,
  exportResultsToExcel,
  parseExcelFile,
  parseSpreadsheetRows,
} from '../excel-helper.js';
import { icons } from '../icons.js';
import {
  ACADEMIC_YEARS,
  COMMON_BRANCHES,
  compressImageFile,
  escapeHtml,
  getPortalExamList,
  getSemestersForYear,
  normalizeAcademicYear,
  normalizeBranch,
  normalizeSemester,
  sanitizeHexColor,
  sanitizeImageUrl,
  SEMESTERS,
  THEME_PRESETS,
} from '../portal-config.js';
import { renderNavbar } from '../components/navbar.js';
import { syncDocumentBranding } from '../components/branding.js';
import { showToast } from '../components/toast.js';
import { navigate } from '../router.js';

const PAGE_SIZE = 8;

function makeEmptySubject(defaultMax = 30) {
  return { subjectCode: '', subjectName: '', marksObtained: '', maxMarks: defaultMax };
}

/**
 * Generates compact page list with ellipsis when totalPages is large.
 */
function getVisiblePages(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('...');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('...');
  pages.push(total);
  return pages;
}

export function renderAdminDashboardPage(root) {
  const admin = getCurrentAdmin();
  const adminUsername = admin?.username || 'Administrator';
  const initialCfg = getPortalConfig();

  const state = {
    results: [],
    loading: true,
    error: '',
    successMsg: '',
    query: '',
    filterYear: '',
    filterBranch: '',
    filterSemester: '',
    filterExam: '',
    page: 1,
    activeTab: 'dashboard', // dashboard | upload | manage | settings
    uploadMode: 'manual', // manual | excel
    editingId: null,
    isDeleteAllModalOpen: false,
    deleteConfirmText: '',
    deleteAllLoading: false,
    savingResult: false,
    form: {
      studentName: '',
      rollNumber: '',
      examName: getPortalExamList(initialCfg)[0] || 'CT-1',
      year: '1st Year',
      semester: 1,
      branch: 'CSE',
      subjects: [makeEmptySubject(initialCfg.defaultMaxMarks || 30)],
    },
    excel: {
      fileName: '',
      rawRows: [],
      headers: [],
      detectedMode: '',
      mappingUsed: {},
      validRecords: [],
      rowErrors: [],
      duplicateMode: 'skip', // skip | overwrite
      defaultYear: '',
      defaultBranch: '',
      defaultSemester: '',
      defaultExam: '',
      parsing: false,
      importing: false,
    },
    brandingForm: { ...initialCfg },
    savingBranding: false,
    passwordForm: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    savingPassword: false,
  };

  function resetFormFields(result = null) {
    const cfg = getPortalConfig();
    const exams = getPortalExamList(cfg);
    const defaultMax = Number(cfg.defaultMaxMarks || 30);

    if (result) {
      state.editingId = result._id;
      state.uploadMode = 'manual';
      state.form = {
        studentName: result.studentName || '',
        rollNumber: result.rollNumber || '',
        examName: result.examName || exams[0] || 'CT-1',
        year: normalizeAcademicYear(result.year) || '1st Year',
        semester: result.semester ?? 1,
        branch: result.branch || 'CSE',
        subjects: result.subjects?.length
          ? result.subjects.map((s) => ({ ...s }))
          : [makeEmptySubject(defaultMax)],
      };
    } else {
      state.editingId = null;
      state.form = {
        studentName: '',
        rollNumber: '',
        examName: exams[0] || 'CT-1',
        year: '1st Year',
        semester: 1,
        branch: 'CSE',
        subjects: [makeEmptySubject(defaultMax)],
      };
    }
    state.error = '';
  }

  function goToUpload(result = null) {
    resetFormFields(result);
    state.successMsg = '';
    state.activeTab = 'upload';
    render();
  }

  async function fetchResults() {
    state.loading = true;
    state.error = '';
    render();

    try {
      state.results = await getAllResults();
    } catch (err) {
      state.error = err.message || 'Failed to fetch results from Firebase.';
      showToast(state.error, 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  function getUniqueBranches() {
    const set = new Set();
    state.results.forEach((r) => {
      const b = normalizeBranch(r.branch);
      if (b) set.add(b);
    });
    return Array.from(set).sort();
  }

  function getFilteredResults() {
    const q = state.query.trim().toLowerCase();
    return state.results.filter((r) => {
      if (state.filterYear && normalizeAcademicYear(r.year) !== state.filterYear) {
        return false;
      }
      if (state.filterBranch && normalizeBranch(r.branch) !== state.filterBranch) {
        return false;
      }
      if (state.filterSemester && normalizeSemester(r.semester) !== Number(state.filterSemester)) {
        return false;
      }
      if (state.filterExam && String(r.examName || '').trim() !== state.filterExam) {
        return false;
      }
      if (!q) return true;
      const text = `${r.rollNumber} ${r.studentName} ${r.examName} ${r.year || ''} ${r.branch} sem ${r.semester}`.toLowerCase();
      return text.includes(q);
    });
  }

  function renderStatCard(label, value, iconHtml, tone) {
    const toneMap = {
      indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
      emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
      amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
    };
    return `
      <div class="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
        <span class="grid size-12 shrink-0 place-items-center rounded-xl text-lg ${toneMap[tone]}">
          ${iconHtml}
        </span>
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">${escapeHtml(label)}</p>
          <p class="text-2xl font-bold text-slate-950 dark:text-white">${escapeHtml(value)}</p>
        </div>
      </div>
    `;
  }

  function renderManageListMarkup() {
    const filtered = getFilteredResults();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    const paged = filtered.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

    if (state.loading) {
      return '<p class="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Loading results...</p>';
    }
    if (filtered.length === 0) {
      return '<p class="p-8 text-center text-sm text-slate-500 dark:text-slate-400">No results match the selected filters.</p>';
    }

    return `
      <!-- Desktop Table View -->
      <div class="hidden overflow-x-auto md:block">
        <table class="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr class="bg-slate-50 text-xs uppercase tracking-wide text-slate-600 dark:bg-white/5 dark:text-slate-400">
              <th class="px-4 py-3">Roll No</th>
              <th class="px-4 py-3">Student Name</th>
              <th class="px-4 py-3">Exam</th>
              <th class="px-4 py-3">Year / Branch / Sem</th>
              <th class="px-4 py-3">Total Marks</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-white/10">
            ${paged
              .map(
                (r) => `
                <tr class="transition hover:bg-slate-50 dark:hover:bg-white/5">
                  <td class="px-4 py-3 font-bold text-slate-900 dark:text-white">${escapeHtml(r.rollNumber)}</td>
                  <td class="px-4 py-3 text-slate-700 dark:text-slate-300">${escapeHtml(r.studentName)}</td>
                  <td class="px-4 py-3 text-slate-600 dark:text-slate-400">${escapeHtml(r.examName)}</td>
                  <td class="px-4 py-3 text-slate-600 dark:text-slate-400">
                    ${escapeHtml(r.year || '-')} · ${escapeHtml(r.branch)} · Sem ${escapeHtml(r.semester)}
                  </td>
                  <td class="px-4 py-3 font-semibold text-slate-900 dark:text-white">${escapeHtml(r.totalMarks)} / ${escapeHtml(r.outOf)}</td>
                  <td class="px-4 py-3">
                    <div class="flex justify-end gap-2">
                      <button
                        type="button"
                        data-edit-id="${escapeHtml(r._id)}"
                        class="inline-flex size-9 items-center justify-center rounded-lg bg-amber-500 text-white transition hover:bg-amber-600 active:scale-95"
                        title="Edit result"
                        aria-label="Edit result"
                      >
                        ${icons.edit('w-4 h-4')}
                      </button>
                      <button
                        type="button"
                        data-delete-id="${escapeHtml(r._id)}"
                        class="inline-flex size-9 items-center justify-center rounded-lg bg-rose-600 text-white transition hover:bg-rose-700 active:scale-95"
                        title="Delete result"
                        aria-label="Delete result"
                      >
                        ${icons.trash('w-4 h-4')}
                      </button>
                    </div>
                  </td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <!-- Mobile Card View -->
      <div class="grid gap-3 p-4 md:hidden">
        ${paged
          .map(
            (r) => `
            <article class="rounded-xl border border-slate-200 p-4 dark:border-white/10 dark:bg-white/5">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">${escapeHtml(r.rollNumber)}</p>
                  <h2 class="mt-1 text-base font-bold text-slate-950 dark:text-white">${escapeHtml(r.studentName)}</h2>
                </div>
                <p class="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">${escapeHtml(r.examName)}</p>
              </div>
              <div class="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p class="text-xs text-slate-500 dark:text-slate-400">Year / Branch / Sem</p>
                  <p class="font-semibold text-slate-900 dark:text-slate-200">${escapeHtml(r.year || '-')} · ${escapeHtml(r.branch)} (Sem ${escapeHtml(r.semester)})</p>
                </div>
                <div>
                  <p class="text-xs text-slate-500 dark:text-slate-400">Total Marks</p>
                  <p class="font-semibold text-slate-900 dark:text-slate-200">${escapeHtml(r.totalMarks)} / ${escapeHtml(r.outOf)}</p>
                </div>
              </div>
              <div class="mt-4 flex gap-2">
                <button
                  type="button"
                  data-edit-id="${escapeHtml(r._id)}"
                  class="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 text-sm font-semibold text-white transition hover:bg-amber-600 active:scale-[0.98]"
                >
                  ${icons.edit('w-4 h-4')}
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  data-delete-id="${escapeHtml(r._id)}"
                  class="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-rose-600 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98]"
                >
                  ${icons.trash('w-4 h-4')}
                  <span>Delete</span>
                </button>
              </div>
            </article>
          `
          )
          .join('')}
      </div>

      <!-- Pagination footer -->
      <div class="flex flex-col items-center justify-between gap-3 border-t border-slate-200 p-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400 sm:flex-row">
        <p>
          Showing ${(state.page - 1) * PAGE_SIZE + 1}-${Math.min(state.page * PAGE_SIZE, filtered.length)} of ${filtered.length} students
        </p>
        <div class="flex flex-wrap items-center gap-1">
          <button
            type="button"
            id="page-prev-btn"
            ${state.page === 1 ? 'disabled' : ''}
            class="inline-flex h-8 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            Prev
          </button>
          ${getVisiblePages(state.page, totalPages)
            .map((p) =>
              p === '...'
                ? '<span class="px-1.5 text-xs text-slate-400">...</span>'
                : `
              <button
                type="button"
                data-page-num="${p}"
                class="inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition ${
                  p === state.page
                    ? 'brand-gradient text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
                }"
              >
                ${p}
              </button>
            `
            )
            .join('')}
          <button
            type="button"
            id="page-next-btn"
            ${state.page === totalPages ? 'disabled' : ''}
            class="inline-flex h-8 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            Next
          </button>
        </div>
      </div>
    `;
  }

  function bindManageListEvents() {
    root.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-edit-id');
        const found = state.results.find((r) => r._id === id);
        if (found) goToUpload(found);
      });
    });

    root.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-id');
        if (!window.confirm('Are you sure you want to delete this result?')) return;
        try {
          await deleteResult(id);
          showToast('Result deleted successfully.', 'success');
          await fetchResults();
        } catch (err) {
          showToast(err.message || 'Failed to delete result', 'error');
        }
      });
    });

    document.getElementById('page-prev-btn')?.addEventListener('click', () => {
      state.page = Math.max(1, state.page - 1);
      refreshManageListOnly();
    });

    document.getElementById('page-next-btn')?.addEventListener('click', () => {
      const totalPages = Math.max(1, Math.ceil(getFilteredResults().length / PAGE_SIZE));
      state.page = Math.min(totalPages, state.page + 1);
      refreshManageListOnly();
    });

    root.querySelectorAll('[data-page-num]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.page = Number(btn.getAttribute('data-page-num'));
        refreshManageListOnly();
      });
    });
  }

  function refreshManageListOnly() {
    const container = document.getElementById('manage-results-container');
    if (container) {
      container.innerHTML = renderManageListMarkup();
      bindManageListEvents();
    }
  }

  function render() {
    const cfg = getPortalConfig();
    const exams = getPortalExamList(cfg);
    const formSemesters = getSemestersForYear(state.form.year);
    const filterSemesters = state.filterYear ? getSemestersForYear(state.filterYear) : SEMESTERS;
    const excelSemesters = state.excel.defaultYear ? getSemestersForYear(state.excel.defaultYear) : SEMESTERS;

    const navItems = [
      { id: 'dashboard', label: 'Dashboard', icon: icons.columns('w-4 h-4') },
      { id: 'upload', label: 'Upload Result', icon: icons.upload('w-4 h-4') },
      { id: 'manage', label: 'Manage Students', icon: icons.users('w-4 h-4') },
      { id: 'settings', label: 'Settings', icon: icons.cog('w-4 h-4') },
    ];

    const subtitles = {
      dashboard: 'Welcome back, manage your student results here.',
      upload: state.editingId
        ? 'Update an existing student record.'
        : 'Add a single result manually or bulk-upload via Excel / CSV.',
      manage: 'Filter by Year, Branch, Semester, or search to edit, export, and manage results.',
      settings: 'Customize theme colors, college branding, logo, hero image, result rules, and security.',
    };

    const branchCount = getUniqueBranches().length;
    const examCount = new Set(state.results.map((r) => r.examName)).size;
    const recentResults = [...state.results].slice(0, 4);
    const hasActiveFilters = Boolean(
      state.filterYear || state.filterBranch || state.filterSemester || state.filterExam || state.query
    );

    const bf = state.brandingForm;
    const safePreviewLogo = sanitizeImageUrl(bf.logoUrl);
    const safePreviewHero = sanitizeImageUrl(bf.heroImageUrl);
    const currentThemeMode = localStorage.getItem('theme') || 'dark';

    root.innerHTML = `
      <div class="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-start">

        <!-- Sidebar -->
        <aside class="w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none lg:sticky lg:top-20 lg:w-64">
          <nav class="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            ${navItems
              .map(
                (item) => `
                <button
                  type="button"
                  data-tab-id="${item.id}"
                  class="flex h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-semibold transition ${
                    state.activeTab === item.id
                      ? 'brand-gradient text-white shadow-sm shadow-indigo-600/25'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
                  }"
                >
                  ${item.icon}
                  <span>${escapeHtml(item.label)}</span>
                </button>
              `
              )
              .join('')}
          </nav>

          <div class="mt-4 border-t border-slate-200 pt-4 dark:border-white/10 lg:mt-6 lg:pt-6">
            <button
              id="sidebar-logout-btn"
              type="button"
              class="flex h-11 w-full items-center gap-3 rounded-xl px-4 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              ${icons.signOut('w-4 h-4')}
              <span>Logout</span>
            </button>
          </div>
        </aside>

        <!-- Main Content -->
        <div class="min-w-0 flex-1 space-y-6">

          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 class="text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
                ${escapeHtml(navItems.find((n) => n.id === state.activeTab)?.label || 'Dashboard')}
              </h1>
              <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                ${escapeHtml(subtitles[state.activeTab] || '')}
              </p>
            </div>
            <div class="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-white/5">
              <span class="brand-gradient grid size-8 place-items-center rounded-full text-white">
                ${icons.userShield('w-3.5 h-3.5')}
              </span>
              <span class="text-sm">
                <span class="block font-semibold text-slate-900 dark:text-white leading-tight">${escapeHtml(adminUsername)}</span>
                <span class="block text-xs text-slate-400">Administrator</span>
              </span>
            </div>
          </div>

          ${
            state.error
              ? `
              <div class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                ${escapeHtml(state.error)}
              </div>
            `
              : ''
          }
          ${
            state.successMsg
              ? `
              <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                ${escapeHtml(state.successMsg)}
              </div>
            `
              : ''
          }

          ${
            state.activeTab === 'dashboard'
              ? `
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                ${renderStatCard('Total Students', state.results.length, icons.users('w-5 h-5'), 'indigo')}
                ${renderStatCard('Total Branches', branchCount, icons.boxOpen('w-5 h-5'), 'emerald')}
                ${renderStatCard('Total Exams', examCount, icons.columns('w-5 h-5'), 'amber')}
              </div>

              <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
                  <h2 class="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Quick Actions</h2>
                  <div class="grid gap-3 sm:grid-cols-2">
                    <button
                      id="quick-upload-btn"
                      type="button"
                      class="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-white/15 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/5"
                    >
                      <span class="text-indigo-500">${icons.cloudUpload('w-7 h-7')}</span>
                      <span class="text-sm font-bold text-slate-800 dark:text-slate-100">Manual Result</span>
                      <span class="text-xs text-slate-400">Add one student record</span>
                    </button>
                    <button
                      id="quick-excel-btn"
                      type="button"
                      class="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-300 p-6 text-center transition hover:border-emerald-500 hover:bg-emerald-50/50 dark:border-emerald-500/25 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/5"
                    >
                      <span class="text-emerald-500">${icons.fileAlt('w-7 h-7')}</span>
                      <span class="text-sm font-bold text-slate-800 dark:text-slate-100">Excel Bulk Upload</span>
                      <span class="text-xs text-slate-400">Import .xlsx / .csv to DB</span>
                    </button>
                  </div>
                </div>

                <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
                  <div class="mb-4 flex items-center justify-between">
                    <h2 class="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Recent Uploads</h2>
                    <button
                      id="view-all-btn"
                      type="button"
                      class="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                    >
                      View All
                    </button>
                  </div>
                  ${
                    recentResults.length === 0
                      ? '<p class="py-6 text-center text-sm text-slate-400">No results uploaded yet.</p>'
                      : `
                      <ul class="divide-y divide-slate-100 dark:divide-white/10">
                        ${recentResults
                          .map(
                            (r) => `
                            <li class="flex items-center justify-between gap-3 py-3 text-sm">
                              <div class="min-w-0 flex-1">
                                <p class="truncate font-semibold text-slate-900 dark:text-white">${escapeHtml(r.studentName)}</p>
                                <p class="truncate text-xs text-slate-400">${escapeHtml(r.rollNumber)} · ${escapeHtml(r.year || '-')} · ${escapeHtml(r.branch)} (Sem ${escapeHtml(r.semester)}) · ${escapeHtml(r.examName)}</p>
                              </div>
                              <span class="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                                Added
                              </span>
                            </li>
                          `
                          )
                          .join('')}
                      </ul>
                    `
                  }
                </div>
              </div>
            `
              : ''
          }

          ${
            state.activeTab === 'upload'
              ? `
              <div class="space-y-4">
                ${
                  !state.editingId
                    ? `
                    <div class="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#0b1120]">
                      <button
                        id="mode-manual-btn"
                        type="button"
                        class="inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-bold transition ${
                          state.uploadMode === 'manual'
                            ? 'brand-gradient text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                        }"
                      >
                        ${icons.plus('w-3.5 h-3.5')}
                        <span>Single Entry</span>
                      </button>
                      <button
                        id="mode-excel-btn"
                        type="button"
                        class="inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-bold transition ${
                          state.uploadMode === 'excel'
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                        }"
                      >
                        ${icons.cloudUpload('w-4 h-4')}
                        <span>Excel / CSV Upload</span>
                      </button>
                    </div>
                  `
                    : ''
                }

                ${
                  state.uploadMode === 'manual' || state.editingId
                    ? `
                    <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none sm:p-6">
                      <form id="upload-result-form" class="space-y-5">
                        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Student Name</label>
                            <input id="f-student-name" type="text" value="${escapeHtml(state.form.studentName)}" required
                              class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                          </div>
                          <div>
                            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Roll Number</label>
                            <input id="f-roll-number" type="text" value="${escapeHtml(state.form.rollNumber)}" required
                              class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                          </div>
                          <div>
                            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Exam Name / CT</label>
                            <select id="f-exam-name" required
                              class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-[#11192e] dark:text-white dark:focus:border-indigo-500">
                              ${exams
                                .map(
                                  (ex) =>
                                    `<option value="${escapeHtml(ex)}" ${state.form.examName === ex ? 'selected' : ''}>${escapeHtml(ex)}</option>`
                                )
                                .join('')}
                            </select>
                          </div>
                          <div>
                            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Academic Year</label>
                            <select id="f-year" required
                              class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-[#11192e] dark:text-white dark:focus:border-indigo-500">
                              ${ACADEMIC_YEARS.map(
                                (yr) =>
                                  `<option value="${yr}" ${state.form.year === yr ? 'selected' : ''}>${yr}</option>`
                              ).join('')}
                            </select>
                          </div>
                          <div>
                            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Branch</label>
                            <input id="f-branch" type="text" list="admin-branch-list" value="${escapeHtml(state.form.branch)}" placeholder="e.g. CSE" required
                              class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm uppercase text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                            <datalist id="admin-branch-list">
                              ${COMMON_BRANCHES.map((b) => `<option value="${b}"></option>`).join('')}
                            </datalist>
                          </div>
                          <div>
                            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Semester (${escapeHtml(state.form.year)})</label>
                            <select id="f-semester" required
                              class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-[#11192e] dark:text-white dark:focus:border-indigo-500">
                              ${formSemesters
                                .map(
                                  (sem) =>
                                    `<option value="${sem}" ${Number(state.form.semester) === sem ? 'selected' : ''}>Semester ${sem}</option>`
                                )
                                .join('')}
                            </select>
                          </div>
                        </div>

                        <!-- Dynamic Subjects Section -->
                        <div class="border-t border-slate-200 pt-5 dark:border-white/10">
                          <div class="mb-3 flex items-center justify-between gap-3">
                            <label class="text-sm font-bold text-slate-800 dark:text-slate-200">Subjects and Marks</label>
                            <button
                              id="add-subject-btn"
                              type="button"
                              class="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-50 px-3 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                            >
                              ${icons.plus('w-3.5 h-3.5')}
                              <span>Subject</span>
                            </button>
                          </div>

                          <div id="subjects-list" class="no-scrollbar max-h-[420px] space-y-3 overflow-y-auto">
                            ${state.form.subjects
                              .map(
                                (sub, index) => `
                                <div class="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 dark:border-white/10 dark:bg-white/5 sm:grid-cols-12">
                                  <input
                                    type="text"
                                    placeholder="Code"
                                    data-sub-index="${index}"
                                    data-sub-field="subjectCode"
                                    value="${escapeHtml(sub.subjectCode)}"
                                    required
                                    class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-3"
                                  />
                                  <input
                                    type="text"
                                    placeholder="Subject name"
                                    data-sub-index="${index}"
                                    data-sub-field="subjectName"
                                    value="${escapeHtml(sub.subjectName)}"
                                    required
                                    class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-4"
                                  />
                                  <input
                                    type="number"
                                    placeholder="Marks"
                                    data-sub-index="${index}"
                                    data-sub-field="marksObtained"
                                    value="${escapeHtml(sub.marksObtained)}"
                                    required
                                    class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-2"
                                  />
                                  <input
                                    type="number"
                                    placeholder="Max"
                                    data-sub-index="${index}"
                                    data-sub-field="maxMarks"
                                    value="${escapeHtml(sub.maxMarks)}"
                                    required
                                    class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-2"
                                  />
                                  ${
                                    state.form.subjects.length > 1
                                      ? `
                                      <button
                                        type="button"
                                        data-remove-sub="${index}"
                                        aria-label="Remove subject"
                                        class="inline-flex h-10 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 sm:col-span-1"
                                      >
                                        ${icons.times('w-4 h-4')}
                                      </button>
                                    `
                                      : ''
                                  }
                                </div>
                              `
                              )
                              .join('')}
                          </div>
                        </div>

                        <div class="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 dark:border-white/10 sm:flex-row sm:justify-end">
                          <button
                            id="cancel-upload-btn"
                            type="button"
                            class="inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            ${state.savingResult ? 'disabled' : ''}
                            class="brand-gradient inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
                          >
                            ${icons.save('w-4 h-4')}
                            <span>${state.savingResult ? 'Saving...' : state.editingId ? 'Update Result' : 'Save Result'}</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  `
                    : `
                    <!-- EXCEL BULK UPLOAD PANEL -->
                    <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none sm:p-6 space-y-5">
                      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 class="text-lg font-bold text-slate-950 dark:text-white">Import Results from Excel / CSV</h2>
                          <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Supports mixed Semesters &amp; Exams in one sheet, or sheets missing Year/Branch/Sem using defaults below.
                          </p>
                        </div>
                        <button
                          id="download-sample-excel-btn"
                          type="button"
                          class="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300"
                        >
                          ${icons.fileAlt('w-4 h-4')}
                          <span>Download Sample Excel</span>
                        </button>
                      </div>

                      <!-- Optional Fallback Defaults -->
                      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5 space-y-2.5">
                        <p class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          Optional Fallback Defaults (used only if column is missing in Excel)
                        </p>
                        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          <select id="excel-def-year" class="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-[#11192e] dark:text-white">
                            <option value="">Default Year (from sheet)</option>
                            ${ACADEMIC_YEARS.map(
                              (yr) => `<option value="${yr}" ${state.excel.defaultYear === yr ? 'selected' : ''}>${yr}</option>`
                            ).join('')}
                          </select>
                          <input id="excel-def-branch" type="text" list="excel-branch-list" value="${escapeHtml(state.excel.defaultBranch)}"
                            placeholder="Default Branch (e.g. CSE)"
                            class="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold uppercase text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-white" />
                          <datalist id="excel-branch-list">
                            ${COMMON_BRANCHES.map((b) => `<option value="${b}"></option>`).join('')}
                          </datalist>
                          <select id="excel-def-sem" class="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-[#11192e] dark:text-white">
                            <option value="">Default Sem (from sheet)</option>
                            ${excelSemesters
                              .map(
                                (s) =>
                                  `<option value="${s}" ${String(state.excel.defaultSemester) === String(s) ? 'selected' : ''}>Sem ${s}</option>`
                              )
                              .join('')}
                          </select>
                          <select id="excel-def-exam" class="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-[#11192e] dark:text-white">
                            <option value="">Default Exam (from sheet)</option>
                            ${exams
                              .map(
                                (ex) =>
                                  `<option value="${escapeHtml(ex)}" ${state.excel.defaultExam === ex ? 'selected' : ''}>${escapeHtml(ex)}</option>`
                              )
                              .join('')}
                          </select>
                        </div>
                      </div>

                      <div class="grid gap-4 rounded-xl border-2 border-dashed border-slate-300 p-6 text-center dark:border-white/15">
                        <div class="mx-auto text-emerald-500">${icons.cloudUpload('w-10 h-10')}</div>
                        <div>
                          <label class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-105">
                            ${icons.upload('w-4 h-4')}
                            <span>${state.excel.parsing ? 'Reading file...' : 'Choose Excel / CSV File'}</span>
                            <input id="excel-file-input" type="file" accept=".xlsx,.xls,.csv" class="hidden" />
                          </label>
                          ${
                            state.excel.fileName
                              ? `<p class="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">Selected: ${escapeHtml(state.excel.fileName)}</p>`
                              : '<p class="mt-2 text-xs text-slate-400">Multi-subject columns (Subject1 Code/Name/Marks/Max...) or one-subject-per-row supported.</p>'
                          }
                        </div>
                      </div>

                      ${
                        state.excel.headers.length > 0
                          ? `
                          <div class="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5 space-y-3">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                              <div class="flex items-center gap-2">
                                <span class="brand-gradient rounded-md px-2 py-0.5 text-[11px] font-bold text-white">Auto-Detected</span>
                                <span class="text-xs font-bold text-slate-800 dark:text-slate-200">${escapeHtml(state.excel.detectedMode)}</span>
                              </div>
                              <button
                                id="reparse-excel-btn"
                                type="button"
                                class="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-50 dark:bg-white/10 dark:text-indigo-300"
                              >
                                Apply Mapping &amp; Defaults
                              </button>
                            </div>
                            <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                              ${[
                                { key: 'rollNumber', label: 'Roll No Col' },
                                { key: 'studentName', label: 'Name Col' },
                                { key: 'year', label: 'Year Col' },
                                { key: 'branch', label: 'Branch Col' },
                                { key: 'semester', label: 'Sem Col' },
                                { key: 'examName', label: 'Exam Col' },
                              ]
                                .map(
                                  ({ key, label }) => `
                                  <div>
                                    <label class="mb-1 block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">${label}</label>
                                    <select
                                      data-map-key="${key}"
                                      class="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-800 dark:border-white/10 dark:bg-[#11192e] dark:text-white"
                                    >
                                      <option value="">(Auto / Default)</option>
                                      ${state.excel.headers
                                        .map(
                                          (h) =>
                                            `<option value="${escapeHtml(h)}" ${state.excel.mappingUsed[key] === h ? 'selected' : ''}>${escapeHtml(h)}</option>`
                                        )
                                        .join('')}
                                    </select>
                                  </div>
                                `
                                )
                                .join('')}
                            </div>
                          </div>
                        `
                          : ''
                      }

                      ${
                        state.excel.rowErrors.length > 0
                          ? `
                          <div class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300 space-y-1">
                            <p class="font-bold">Row Warnings (${state.excel.rowErrors.length}):</p>
                            <ul class="list-disc pl-5 space-y-0.5 max-h-32 overflow-y-auto">
                              ${state.excel.rowErrors.map((err) => `<li>${escapeHtml(err)}</li>`).join('')}
                            </ul>
                          </div>
                        `
                          : ''
                      }

                      ${
                        state.excel.validRecords.length > 0
                          ? `
                          <div class="space-y-4">
                            <div class="flex flex-col gap-3 rounded-xl bg-slate-50 p-4 dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between">
                              <p class="text-sm font-bold text-slate-900 dark:text-white">
                                Ready to import <span class="text-emerald-600 dark:text-emerald-400">${state.excel.validRecords.length} student results</span>
                              </p>
                              <div class="flex items-center gap-2 text-xs">
                                <span class="font-semibold text-slate-500 dark:text-slate-400">If record exists:</span>
                                <select
                                  id="excel-duplicate-mode"
                                  class="h-9 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none dark:border-white/10 dark:bg-[#11192e] dark:text-white"
                                >
                                  <option value="skip" ${state.excel.duplicateMode === 'skip' ? 'selected' : ''}>Skip Duplicate</option>
                                  <option value="overwrite" ${state.excel.duplicateMode === 'overwrite' ? 'selected' : ''}>Update Existing</option>
                                </select>
                              </div>
                            </div>

                            <div class="no-scrollbar max-h-64 overflow-auto rounded-xl border border-slate-200 dark:border-white/10">
                              <table class="w-full min-w-[600px] text-left text-xs">
                                <thead>
                                  <tr class="bg-slate-50 uppercase text-slate-600 dark:bg-white/5 dark:text-slate-400">
                                    <th class="px-3 py-2">Roll No</th>
                                    <th class="px-3 py-2">Name</th>
                                    <th class="px-3 py-2">Year / Branch / Sem</th>
                                    <th class="px-3 py-2">Exam</th>
                                    <th class="px-3 py-2">Subjects</th>
                                    <th class="px-3 py-2">Total</th>
                                  </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100 dark:divide-white/10">
                                  ${state.excel.validRecords
                                    .slice(0, 50)
                                    .map(
                                      (rec) => `
                                      <tr>
                                        <td class="px-3 py-2 font-bold text-slate-900 dark:text-white">${escapeHtml(rec.rollNumber)}</td>
                                        <td class="px-3 py-2 text-slate-700 dark:text-slate-300">${escapeHtml(rec.studentName)}</td>
                                        <td class="px-3 py-2 text-slate-600 dark:text-slate-400">${escapeHtml(rec.year)} · ${escapeHtml(rec.branch)} · Sem ${escapeHtml(rec.semester)}</td>
                                        <td class="px-3 py-2 text-slate-600 dark:text-slate-400">${escapeHtml(rec.examName)}</td>
                                        <td class="px-3 py-2 text-slate-600 dark:text-slate-400">${rec.subjects.length}</td>
                                        <td class="px-3 py-2 font-semibold text-indigo-600 dark:text-indigo-400">${rec.totalMarks} / ${rec.outOf}</td>
                                      </tr>
                                    `
                                    )
                                    .join('')}
                                </tbody>
                              </table>
                            </div>

                            <div class="flex justify-end gap-3">
                              <button
                                id="clear-excel-btn"
                                type="button"
                                class="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                              >
                                Clear
                              </button>
                              <button
                                id="save-excel-db-btn"
                                type="button"
                                ${state.excel.importing ? 'disabled' : ''}
                                class="brand-gradient inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-50"
                              >
                                ${icons.save('w-4 h-4')}
                                <span>${state.excel.importing ? 'Saving to Database...' : 'Save All to Database'}</span>
                              </button>
                            </div>
                          </div>
                        `
                          : ''
                      }
                    </div>
                  `
                }
              </div>
            `
              : ''
          }

          ${
            state.activeTab === 'manage'
              ? `
              <section class="rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
                <div class="space-y-3 border-b border-slate-200 p-4 dark:border-white/10">
                  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex h-11 w-full items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 sm:max-w-sm">
                      <span class="text-slate-400 dark:text-slate-500">${icons.search('w-4 h-4')}</span>
                      <input
                        id="manage-search-input"
                        type="search"
                        value="${escapeHtml(state.query)}"
                        placeholder="Search roll number, name, year, branch..."
                        class="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                      />
                    </div>

                    <div class="flex flex-wrap items-center gap-2">
                      ${
                        state.results.length > 0
                          ? `
                          <button
                            id="export-excel-btn"
                            type="button"
                            class="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                          >
                            ${icons.fileAlt('w-4 h-4')}
                            <span>Export Excel</span>
                          </button>
                          <button
                            id="open-delete-all-btn"
                            type="button"
                            class="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98] dark:bg-rose-700 dark:hover:bg-rose-800"
                          >
                            ${icons.trash('w-4 h-4')}
                            <span>Delete All</span>
                          </button>
                        `
                          : ''
                      }
                      <button
                        id="manage-add-btn"
                        type="button"
                        class="brand-gradient inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
                      >
                        ${icons.plus('w-4 h-4')}
                        <span>Add Result</span>
                      </button>
                    </div>
                  </div>

                  <!-- Year, Branch, Semester, Exam Dropdown Filters -->
                  <div class="flex flex-wrap items-center gap-2">
                    <select
                      id="filter-year"
                      class="h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 outline-none dark:border-white/10 dark:bg-[#11192e] dark:text-white"
                    >
                      <option value="">All Years</option>
                      ${ACADEMIC_YEARS.map(
                        (yr) => `<option value="${yr}" ${state.filterYear === yr ? 'selected' : ''}>${yr}</option>`
                      ).join('')}
                    </select>

                    <select
                      id="filter-branch"
                      class="h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 outline-none dark:border-white/10 dark:bg-[#11192e] dark:text-white"
                    >
                      <option value="">All Branches</option>
                      ${getUniqueBranches()
                        .map(
                          (b) =>
                            `<option value="${escapeHtml(b)}" ${state.filterBranch === b ? 'selected' : ''}>${escapeHtml(b)}</option>`
                        )
                        .join('')}
                    </select>

                    <select
                      id="filter-semester"
                      class="h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 outline-none dark:border-white/10 dark:bg-[#11192e] dark:text-white"
                    >
                      <option value="">All Semesters</option>
                      ${filterSemesters
                        .map(
                          (s) =>
                            `<option value="${s}" ${String(state.filterSemester) === String(s) ? 'selected' : ''}>Sem ${s}</option>`
                        )
                        .join('')}
                    </select>

                    <select
                      id="filter-exam"
                      class="h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 outline-none dark:border-white/10 dark:bg-[#11192e] dark:text-white"
                    >
                      <option value="">All Exams</option>
                      ${exams
                        .map(
                          (ex) =>
                            `<option value="${escapeHtml(ex)}" ${state.filterExam === ex ? 'selected' : ''}>${escapeHtml(ex)}</option>`
                        )
                        .join('')}
                    </select>

                    ${
                      hasActiveFilters
                        ? `
                        <button
                          id="clear-filters-btn"
                          type="button"
                          class="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                        >
                          ${icons.times('w-3 h-3')}
                          <span>Clear Filters</span>
                        </button>
                      `
                        : ''
                    }
                  </div>
                </div>

                <div id="manage-results-container">
                  ${renderManageListMarkup()}
                </div>
              </section>
            `
              : ''
          }

          ${
            state.activeTab === 'settings'
              ? `
              <div class="space-y-6">
                <!-- 1. Dynamic Theme Colors, Branding & Result Rules -->
                <form id="branding-settings-form" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none space-y-6">
                  <div>
                    <h2 class="text-lg font-bold text-slate-950 dark:text-white">Portal Theme, College Branding &amp; Result Rules</h2>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Customize accent colors, appearance mode, college logo, hero image, and academic rules live.
                    </p>
                  </div>

                  <!-- Theme Color & Mode Picker -->
                  <div class="rounded-xl border border-slate-200 p-4 dark:border-white/10 dark:bg-white/5 space-y-4">
                    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p class="text-sm font-bold text-slate-900 dark:text-white">Dynamic Theme Color</p>
                        <p class="text-xs text-slate-500 dark:text-slate-400">Pick a preset palette or custom primary/secondary gradient colors.</p>
                      </div>
                      <button
                        id="settings-theme-mode-btn"
                        type="button"
                        class="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/10 dark:text-white"
                      >
                        ${currentThemeMode === 'dark' ? icons.sun('w-3.5 h-3.5 text-amber-400') : icons.moon('w-3.5 h-3.5')}
                        <span>${currentThemeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                      </button>
                    </div>

                    <div class="flex flex-wrap gap-2">
                      ${THEME_PRESETS.map(
                        (p) => {
                          const isSelected =
                            sanitizeHexColor(bf.primaryColor) === p.primary &&
                            sanitizeHexColor(bf.secondaryColor) === p.secondary;
                          return `
                            <button
                              type="button"
                              data-theme-preset="${p.id}"
                              class="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                isSelected
                                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                              }"
                            >
                              <span class="size-3.5 rounded-full" style="background: linear-gradient(135deg, ${p.primary}, ${p.secondary});"></span>
                              <span>${escapeHtml(p.name)}</span>
                            </button>
                          `;
                        }
                      ).join('')}
                    </div>

                    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label class="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                        <span>Primary Accent Color</span>
                        <input id="b-primary-color" type="color" value="${escapeHtml(sanitizeHexColor(bf.primaryColor, '#4f46e5'))}" class="h-7 w-12 cursor-pointer rounded border-0 bg-transparent" />
                      </label>
                      <label class="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                        <span>Secondary Accent Color</span>
                        <input id="b-secondary-color" type="color" value="${escapeHtml(sanitizeHexColor(bf.secondaryColor, '#7c3aed'))}" class="h-7 w-12 cursor-pointer rounded border-0 bg-transparent" />
                      </label>
                    </div>
                  </div>

                  <!-- College Identity -->
                  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">College Name</label>
                      <input id="b-college-name" type="text" value="${escapeHtml(bf.collegeName)}" required
                        placeholder="e.g. National Institute of Technology"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Portal Title</label>
                      <input id="b-portal-title" type="text" value="${escapeHtml(bf.portalTitle)}" required
                        placeholder="e.g. CT-Result Portal"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">College Tagline / Motto</label>
                      <input id="b-tagline" type="text" value="${escapeHtml(bf.tagline)}"
                        placeholder="e.g. Knowledge Builds Future"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Official Badge Text</label>
                      <input id="b-official-badge" type="text" value="${escapeHtml(bf.officialBadge)}"
                        placeholder="e.g. Official Result Portal"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                    <div class="sm:col-span-2">
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Home Hero Description</label>
                      <input id="b-hero-desc" type="text" value="${escapeHtml(bf.heroDescription)}"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Search Banner Heading</label>
                      <input id="b-banner-title" type="text" value="${escapeHtml(bf.searchBannerTitle)}"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Search Banner Subtitle</label>
                      <input id="b-banner-sub" type="text" value="${escapeHtml(bf.searchBannerSubtitle)}"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                    <div class="sm:col-span-2">
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Custom Footer Text (leave blank for auto)</label>
                      <input id="b-footer-text" type="text" value="${escapeHtml(bf.footerText)}"
                        placeholder="Auto: © Year PortalTitle, CollegeName. All rights reserved."
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500" />
                    </div>
                  </div>

                  <!-- Academic & Result Rules -->
                  <div class="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 dark:border-white/10 sm:grid-cols-3">
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Pass Threshold (%)</label>
                      <input id="b-pass-threshold" type="number" min="1" max="100" value="${escapeHtml(bf.passThreshold)}"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-white/10 dark:bg-white/5 dark:text-white" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Default Subject Max Marks</label>
                      <input id="b-default-max" type="number" min="1" max="1000" value="${escapeHtml(bf.defaultMaxMarks)}"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-white/10 dark:bg-white/5 dark:text-white" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Exam Types (comma separated)</label>
                      <input id="b-exam-types" type="text" value="${escapeHtml(bf.examTypes)}"
                        placeholder="CT-1, CT-2, CT-3, Re-Test"
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-white/10 dark:bg-white/5 dark:text-white" />
                    </div>
                    <div class="sm:col-span-3">
                      <label class="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                        <input id="b-allow-print" type="checkbox" ${bf.allowPrint !== false ? 'checked' : ''} class="size-4 rounded border-slate-300 text-indigo-600" />
                        <span>Allow students to print their marksheet from Search Result page</span>
                      </label>
                    </div>
                  </div>

                  <!-- Dynamic Logo & Hero Image Controls -->
                  <div class="grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 dark:border-white/10 md:grid-cols-2">
                    <div class="rounded-xl border border-slate-200 p-4 dark:border-white/10 dark:bg-white/5 space-y-3">
                      <div class="flex items-center justify-between">
                        <span class="text-sm font-bold text-slate-900 dark:text-white">College Logo</span>
                        ${
                          safePreviewLogo
                            ? `<button id="clear-logo-btn" type="button" class="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400">Reset to icon</button>`
                            : ''
                        }
                      </div>
                      <div class="flex items-center gap-4">
                        <div class="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-900">
                          ${
                            safePreviewLogo
                              ? `<img src="${escapeHtml(safePreviewLogo)}" alt="Logo preview" class="h-full w-full object-contain p-1" />`
                              : `<span class="text-indigo-500">${icons.graduationCap('w-7 h-7')}</span>`
                          }
                        </div>
                        <div class="min-w-0 flex-1 space-y-2">
                          <input id="b-logo-url" type="text" value="${escapeHtml(bf.logoUrl)}"
                            placeholder="Paste Logo Image URL (https://...)"
                            class="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-indigo-600 dark:border-white/10 dark:bg-white/5 dark:text-white" />
                          <label class="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300">
                            ${icons.image('w-3.5 h-3.5')}
                            <span>Upload Logo File</span>
                            <input id="b-logo-file" type="file" accept="image/*" class="hidden" />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div class="rounded-xl border border-slate-200 p-4 dark:border-white/10 dark:bg-white/5 space-y-3">
                      <div class="flex items-center justify-between">
                        <span class="text-sm font-bold text-slate-900 dark:text-white">Campus / Hero Image</span>
                        ${
                          safePreviewHero
                            ? `<button id="clear-hero-btn" type="button" class="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400">Remove image</button>`
                            : ''
                        }
                      </div>
                      <div class="flex items-center gap-4">
                        <div class="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-900">
                          ${
                            safePreviewHero
                              ? `<img src="${escapeHtml(safePreviewHero)}" alt="Hero preview" class="h-full w-full object-cover" />`
                              : `<span class="text-slate-400">${icons.image('w-6 h-6')}</span>`
                          }
                        </div>
                        <div class="min-w-0 flex-1 space-y-2">
                          <input id="b-hero-url" type="text" value="${escapeHtml(bf.heroImageUrl)}"
                            placeholder="Paste Campus/Hero Image URL (https://...)"
                            class="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-indigo-600 dark:border-white/10 dark:bg-white/5 dark:text-white" />
                          <label class="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300">
                            ${icons.image('w-3.5 h-3.5')}
                            <span>Upload Hero Image</span>
                            <input id="b-hero-file" type="file" accept="image/*" class="hidden" />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      id="reset-branding-btn"
                      type="button"
                      class="inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                    >
                      Reset Defaults
                    </button>
                    <button
                      type="submit"
                      ${state.savingBranding ? 'disabled' : ''}
                      class="brand-gradient inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
                    >
                      ${icons.save('w-4 h-4')}
                      <span>${state.savingBranding ? 'Saving...' : 'Save Settings'}</span>
                    </button>
                  </div>
                </form>

                <!-- 2. Security: Change Admin Password -->
                <form id="change-password-form" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none space-y-4">
                  <div>
                    <h2 class="text-lg font-bold text-slate-950 dark:text-white">Security &amp; Change Password</h2>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Update your admin login password securely.</p>
                  </div>
                  <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Current Password</label>
                      <input id="pw-current" type="password" value="${escapeHtml(state.passwordForm.currentPassword)}" required
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-white/10 dark:bg-white/5 dark:text-white" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">New Password</label>
                      <input id="pw-new" type="password" minlength="6" value="${escapeHtml(state.passwordForm.newPassword)}" required
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-white/10 dark:bg-white/5 dark:text-white" />
                    </div>
                    <div>
                      <label class="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">Confirm New Password</label>
                      <input id="pw-confirm" type="password" minlength="6" value="${escapeHtml(state.passwordForm.confirmPassword)}" required
                        class="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-white/10 dark:bg-white/5 dark:text-white" />
                    </div>
                  </div>
                  <div class="flex justify-end">
                    <button
                      type="submit"
                      ${state.savingPassword ? 'disabled' : ''}
                      class="brand-gradient inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-50"
                    >
                      ${icons.lock('w-4 h-4')}
                      <span>${state.savingPassword ? 'Updating...' : 'Change Password'}</span>
                    </button>
                  </div>
                </form>

                <!-- 3. Account Card -->
                <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
                  <h2 class="mb-1 text-lg font-bold text-slate-950 dark:text-white">Account</h2>
                  <p class="mb-5 text-sm text-slate-500 dark:text-slate-400">
                    Signed in as <span class="font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(adminUsername)}</span>.
                  </p>
                  <button
                    id="settings-logout-btn"
                    type="button"
                    class="inline-flex h-10 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98]"
                  >
                    ${icons.signOut('w-4 h-4')}
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            `
              : ''
          }

        </div>
      </div>

      <!-- MODAL: Confirmation for Delete All Results -->
      ${
        state.isDeleteAllModalOpen
          ? `
          <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div class="no-scrollbar max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#0b1120]">
              <div class="flex items-center gap-3 text-rose-600 dark:text-rose-500">
                ${icons.exclamationTriangle('w-6 h-6')}
                <h2 class="text-lg font-bold text-slate-950 dark:text-white">Delete All Results?</h2>
              </div>

              <p class="mt-3 text-sm text-slate-600 dark:text-slate-400">
                This action will permanently wipe <strong class="text-slate-900 dark:text-white">${state.results.length} student records</strong> from the database. This action cannot be undone.
              </p>

              <div class="mt-4">
                <label class="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Type <span class="font-bold text-rose-600 dark:text-rose-400">DELETE</span> to confirm:
                </label>
                <input
                  id="delete-all-confirm-input"
                  type="text"
                  value="${escapeHtml(state.deleteConfirmText)}"
                  placeholder="DELETE"
                  class="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-rose-600 focus:ring-2 focus:ring-rose-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-rose-500 dark:focus:ring-rose-900/50"
                />
              </div>

              <div class="mt-6 flex justify-end gap-3">
                <button
                  id="cancel-delete-all-btn"
                  type="button"
                  ${state.deleteAllLoading ? 'disabled' : ''}
                  class="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  id="confirm-delete-all-btn"
                  type="button"
                  ${state.deleteConfirmText !== 'DELETE' || state.deleteAllLoading ? 'disabled' : ''}
                  class="h-10 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rose-700 dark:hover:bg-rose-800"
                >
                  ${state.deleteAllLoading ? 'Deleting...' : 'Confirm Delete All'}
                </button>
              </div>
            </div>
          </div>
        `
          : ''
      }
    `;

    // Sidebar tab clicks
    root.querySelectorAll('[data-tab-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab-id');
        state.error = '';
        state.successMsg = '';
        if (tab === 'upload') {
          goToUpload(null);
        } else {
          if (tab === 'settings') {
            state.brandingForm = { ...getPortalConfig() };
          }
          state.activeTab = tab;
          render();
        }
      });
    });

    const doLogout = async () => {
      await logoutAdmin();
      showToast('Logged out successfully.', 'info');
      navigate('/admin/login');
    };
    document.getElementById('sidebar-logout-btn')?.addEventListener('click', doLogout);
    document.getElementById('settings-logout-btn')?.addEventListener('click', doLogout);

    // Dashboard tab buttons
    document.getElementById('quick-upload-btn')?.addEventListener('click', () => {
      state.uploadMode = 'manual';
      goToUpload(null);
    });
    document.getElementById('quick-excel-btn')?.addEventListener('click', () => {
      resetFormFields(null);
      state.uploadMode = 'excel';
      state.activeTab = 'upload';
      render();
    });
    document.getElementById('view-all-btn')?.addEventListener('click', () => {
      state.activeTab = 'manage';
      render();
    });

    // Upload tab events
    if (state.activeTab === 'upload') {
      document.getElementById('mode-manual-btn')?.addEventListener('click', () => {
        state.uploadMode = 'manual';
        state.error = '';
        render();
      });
      document.getElementById('mode-excel-btn')?.addEventListener('click', () => {
        state.uploadMode = 'excel';
        state.error = '';
        render();
      });

      if (state.uploadMode === 'manual' || state.editingId) {
        document.getElementById('f-student-name')?.addEventListener('input', (e) => {
          state.form.studentName = e.target.value;
        });
        document.getElementById('f-roll-number')?.addEventListener('input', (e) => {
          state.form.rollNumber = e.target.value;
        });
        document.getElementById('f-exam-name')?.addEventListener('change', (e) => {
          state.form.examName = e.target.value;
        });
        document.getElementById('f-year')?.addEventListener('change', (e) => {
          state.form.year = e.target.value;
          const validSems = getSemestersForYear(state.form.year);
          if (!validSems.includes(Number(state.form.semester))) {
            state.form.semester = validSems[0];
          }
          render();
        });
        document.getElementById('f-branch')?.addEventListener('input', (e) => {
          state.form.branch = e.target.value;
        });
        document.getElementById('f-semester')?.addEventListener('change', (e) => {
          state.form.semester = Number(e.target.value);
        });

        root.querySelectorAll('[data-sub-index]').forEach((input) => {
          input.addEventListener('input', () => {
            const idx = Number(input.getAttribute('data-sub-index'));
            const field = input.getAttribute('data-sub-field');
            state.form.subjects[idx][field] = input.value;
          });
        });

        root.querySelectorAll('[data-remove-sub]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-remove-sub'));
            if (state.form.subjects.length > 1) {
              state.form.subjects.splice(idx, 1);
              render();
            }
          });
        });

        document.getElementById('add-subject-btn')?.addEventListener('click', () => {
          state.form.subjects.push(makeEmptySubject(Number(cfg.defaultMaxMarks || 30)));
          render();
        });

        document.getElementById('cancel-upload-btn')?.addEventListener('click', () => {
          resetFormFields(null);
          state.activeTab = 'manage';
          render();
        });

        document.getElementById('upload-result-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          state.error = '';
          state.savingResult = true;
          render();

          const formattedSubjects = state.form.subjects.map((sub) => ({
            subjectCode: String(sub.subjectCode).trim(),
            subjectName: String(sub.subjectName).trim(),
            marksObtained: Number(sub.marksObtained),
            maxMarks: Number(sub.maxMarks || cfg.defaultMaxMarks || 30),
          }));

          const payload = {
            studentName: state.form.studentName.trim(),
            rollNumber: state.form.rollNumber.trim(),
            examName: state.form.examName.trim(),
            year: state.form.year,
            semester: Number(state.form.semester),
            branch: state.form.branch.trim(),
            subjects: formattedSubjects,
          };

          try {
            if (state.editingId) {
              await updateResult(state.editingId, payload);
              showToast('Result updated successfully!', 'success');
            } else {
              await createResult(payload);
              showToast('Result added successfully!', 'success');
            }
            resetFormFields(null);
            state.activeTab = 'manage';
            await fetchResults();
          } catch (err) {
            state.error = err.message || 'Error saving result';
            showToast(state.error, 'error');
            state.savingResult = false;
            render();
          }
        });
      } else {
        // Excel upload events
        document.getElementById('download-sample-excel-btn')?.addEventListener('click', () => {
          downloadSampleExcelTemplate();
          showToast('Sample Excel template downloaded.', 'info');
        });

        document.getElementById('excel-def-year')?.addEventListener('change', (e) => {
          state.excel.defaultYear = e.target.value;
          const validSems = state.excel.defaultYear ? getSemestersForYear(state.excel.defaultYear) : SEMESTERS;
          if (state.excel.defaultSemester && !validSems.includes(Number(state.excel.defaultSemester))) {
            state.excel.defaultSemester = '';
          }
          render();
        });
        document.getElementById('excel-def-branch')?.addEventListener('input', (e) => {
          state.excel.defaultBranch = e.target.value;
        });
        document.getElementById('excel-def-sem')?.addEventListener('change', (e) => {
          state.excel.defaultSemester = e.target.value;
        });
        document.getElementById('excel-def-exam')?.addEventListener('change', (e) => {
          state.excel.defaultExam = e.target.value;
        });

        document.getElementById('excel-file-input')?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          state.error = '';
          state.successMsg = '';
          state.excel.fileName = file.name;
          state.excel.parsing = true;
          render();

          try {
            const parsed = await parseExcelFile(file, {
              year: state.excel.defaultYear,
              branch: state.excel.defaultBranch,
              semester: state.excel.defaultSemester,
              examName: state.excel.defaultExam,
              maxMarks: Number(cfg.defaultMaxMarks || 30),
            });
            state.excel.rawRows = parsed.rawRows || [];
            state.excel.headers = parsed.headers || [];
            state.excel.detectedMode = parsed.detectedMode || '';
            state.excel.mappingUsed = parsed.mappingUsed || {};
            state.excel.validRecords = parsed.validRecords;
            state.excel.rowErrors = parsed.rowErrors;
            if (parsed.validRecords.length === 0) {
              state.error = 'No valid student results found. Adjust Column Mapping or Fallback Defaults and click Apply.';
              showToast(state.error, 'warning');
            } else {
              showToast(`Detected "${parsed.detectedMode}" — ${parsed.validRecords.length} result(s) ready.`, 'info');
            }
          } catch (err) {
            state.excel.rawRows = [];
            state.excel.headers = [];
            state.excel.validRecords = [];
            state.excel.rowErrors = [];
            state.error = err.message || 'Could not parse Excel file.';
            showToast(state.error, 'error');
          } finally {
            state.excel.parsing = false;
            render();
          }
        });

        root.querySelectorAll('[data-map-key]').forEach((sel) => {
          sel.addEventListener('change', () => {
            const k = sel.getAttribute('data-map-key');
            state.excel.mappingUsed[k] = sel.value;
          });
        });

        document.getElementById('reparse-excel-btn')?.addEventListener('click', () => {
          if (!state.excel.rawRows.length) return;
          state.error = '';
          const reparsed = parseSpreadsheetRows(
            state.excel.rawRows,
            {
              year: state.excel.defaultYear,
              branch: state.excel.defaultBranch,
              semester: state.excel.defaultSemester,
              examName: state.excel.defaultExam,
              maxMarks: Number(cfg.defaultMaxMarks || 30),
            },
            state.excel.mappingUsed
          );
          state.excel.detectedMode = reparsed.detectedMode;
          state.excel.validRecords = reparsed.validRecords;
          state.excel.rowErrors = reparsed.rowErrors;
          if (reparsed.validRecords.length === 0) {
            state.error = 'Still no valid results — check column mapping or fallback defaults.';
            showToast(state.error, 'warning');
          } else {
            showToast(`Re-parsed ${reparsed.validRecords.length} result(s) successfully.`, 'success');
          }
          render();
        });

        document.getElementById('excel-duplicate-mode')?.addEventListener('change', (e) => {
          state.excel.duplicateMode = e.target.value;
        });

        document.getElementById('clear-excel-btn')?.addEventListener('click', () => {
          state.excel.fileName = '';
          state.excel.rawRows = [];
          state.excel.headers = [];
          state.excel.detectedMode = '';
          state.excel.mappingUsed = {};
          state.excel.validRecords = [];
          state.excel.rowErrors = [];
          state.error = '';
          render();
        });

        document.getElementById('save-excel-db-btn')?.addEventListener('click', async () => {
          if (state.excel.validRecords.length === 0) return;
          state.error = '';
          state.successMsg = '';
          state.excel.importing = true;
          render();

          try {
            const res = await bulkImportResults(state.excel.validRecords, {
              mode: state.excel.duplicateMode,
            });
            state.excel.fileName = '';
            state.excel.rawRows = [];
            state.excel.headers = [];
            state.excel.detectedMode = '';
            state.excel.mappingUsed = {};
            state.excel.validRecords = [];
            state.excel.rowErrors = [];
            state.excel.importing = false;
            state.successMsg = `Excel import complete! Added: ${res.inserted}, Updated: ${res.updated}, Skipped: ${res.skipped}.`;
            showToast(state.successMsg, 'success');
            state.activeTab = 'manage';
            await fetchResults();
          } catch (err) {
            state.error = err.message || 'Failed to save Excel results to database.';
            showToast(state.error, 'error');
            state.excel.importing = false;
            render();
          }
        });
      }
    }

    // Manage tab events
    if (state.activeTab === 'manage') {
      document.getElementById('manage-search-input')?.addEventListener('input', (e) => {
        state.query = e.target.value;
        state.page = 1;
        refreshManageListOnly();
      });
      document.getElementById('filter-year')?.addEventListener('change', (e) => {
        state.filterYear = e.target.value;
        const validSems = state.filterYear ? getSemestersForYear(state.filterYear) : SEMESTERS;
        if (state.filterSemester && !validSems.includes(Number(state.filterSemester))) {
          state.filterSemester = '';
        }
        state.page = 1;
        render();
      });
      document.getElementById('filter-branch')?.addEventListener('change', (e) => {
        state.filterBranch = e.target.value;
        state.page = 1;
        render();
      });
      document.getElementById('filter-semester')?.addEventListener('change', (e) => {
        state.filterSemester = e.target.value;
        state.page = 1;
        render();
      });
      document.getElementById('filter-exam')?.addEventListener('change', (e) => {
        state.filterExam = e.target.value;
        state.page = 1;
        render();
      });
      document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
        state.query = '';
        state.filterYear = '';
        state.filterBranch = '';
        state.filterSemester = '';
        state.filterExam = '';
        state.page = 1;
        render();
      });
      document.getElementById('export-excel-btn')?.addEventListener('click', () => {
        try {
          const list = getFilteredResults();
          exportResultsToExcel(list, 'ct-results-export');
          showToast(`Exported ${list.length} result(s) to Excel.`, 'success');
        } catch (err) {
          showToast(err.message || 'Export failed.', 'error');
        }
      });
      document.getElementById('manage-add-btn')?.addEventListener('click', () => goToUpload(null));
      document.getElementById('open-delete-all-btn')?.addEventListener('click', () => {
        state.isDeleteAllModalOpen = true;
        state.deleteConfirmText = '';
        render();
      });
      bindManageListEvents();
    }

    // Settings tab events
    if (state.activeTab === 'settings') {
      const bindField = (id, key) => {
        document.getElementById(id)?.addEventListener('input', (e) => {
          state.brandingForm[key] = e.target.value;
        });
      };
      bindField('b-college-name', 'collegeName');
      bindField('b-portal-title', 'portalTitle');
      bindField('b-tagline', 'tagline');
      bindField('b-official-badge', 'officialBadge');
      bindField('b-hero-desc', 'heroDescription');
      bindField('b-banner-title', 'searchBannerTitle');
      bindField('b-banner-sub', 'searchBannerSubtitle');
      bindField('b-footer-text', 'footerText');
      bindField('b-pass-threshold', 'passThreshold');
      bindField('b-default-max', 'defaultMaxMarks');
      bindField('b-exam-types', 'examTypes');
      bindField('b-logo-url', 'logoUrl');
      bindField('b-hero-url', 'heroImageUrl');

      document.getElementById('b-allow-print')?.addEventListener('change', (e) => {
        state.brandingForm.allowPrint = e.target.checked;
      });

      document.getElementById('settings-theme-mode-btn')?.addEventListener('click', () => {
        const nextMode = (localStorage.getItem('theme') || 'dark') === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', nextMode);
        document.documentElement.classList.toggle('dark', nextMode === 'dark');
        renderNavbar();
        showToast(`Switched to ${nextMode} mode.`, 'info');
        render();
      });

      const applyLiveThemeVars = () => {
        document.documentElement.style.setProperty(
          '--brand-primary',
          sanitizeHexColor(state.brandingForm.primaryColor, '#4f46e5')
        );
        document.documentElement.style.setProperty(
          '--brand-secondary',
          sanitizeHexColor(state.brandingForm.secondaryColor, '#7c3aed')
        );
      };

      root.querySelectorAll('[data-theme-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-theme-preset');
          const preset = THEME_PRESETS.find((p) => p.id === id);
          if (preset) {
            state.brandingForm.primaryColor = preset.primary;
            state.brandingForm.secondaryColor = preset.secondary;
            applyLiveThemeVars();
            render();
          }
        });
      });

      document.getElementById('b-primary-color')?.addEventListener('input', (e) => {
        state.brandingForm.primaryColor = e.target.value;
        applyLiveThemeVars();
      });
      document.getElementById('b-secondary-color')?.addEventListener('input', (e) => {
        state.brandingForm.secondaryColor = e.target.value;
        applyLiveThemeVars();
      });

      document.getElementById('clear-logo-btn')?.addEventListener('click', () => {
        state.brandingForm.logoUrl = '';
        render();
      });
      document.getElementById('clear-hero-btn')?.addEventListener('click', () => {
        state.brandingForm.heroImageUrl = '';
        render();
      });

      document.getElementById('b-logo-file')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          state.error = '';
          const dataUrl = await compressImageFile(file, {
            maxWidth: 256,
            maxHeight: 256,
            quality: 0.88,
          });
          state.brandingForm.logoUrl = dataUrl;
          showToast('Logo ready! Click Save Settings to apply permanently.', 'info');
          render();
        } catch (err) {
          state.error = err.message || 'Could not process logo image.';
          showToast(state.error, 'error');
          render();
        }
      });

      document.getElementById('b-hero-file')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          state.error = '';
          const dataUrl = await compressImageFile(file, {
            maxWidth: 1000,
            maxHeight: 700,
            quality: 0.8,
          });
          state.brandingForm.heroImageUrl = dataUrl;
          showToast('Hero image ready! Click Save Settings to apply permanently.', 'info');
          render();
        } catch (err) {
          state.error = err.message || 'Could not process hero image.';
          showToast(state.error, 'error');
          render();
        }
      });

      document.getElementById('reset-branding-btn')?.addEventListener('click', async () => {
        state.savingBranding = true;
        state.error = '';
        state.successMsg = '';
        render();
        try {
          const resetCfg = await resetPortalConfig();
          state.brandingForm = { ...resetCfg };
          syncDocumentBranding();
          state.successMsg = 'Portal theme & branding reset to defaults!';
          showToast(state.successMsg, 'info');
        } catch (err) {
          state.error = err.message || 'Failed to reset settings.';
          showToast(state.error, 'error');
        } finally {
          state.savingBranding = false;
          render();
        }
      });

      document.getElementById('branding-settings-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.savingBranding = true;
        state.error = '';
        state.successMsg = '';
        render();
        try {
          const saved = await savePortalConfig(state.brandingForm);
          state.brandingForm = { ...saved };
          syncDocumentBranding();
          state.successMsg = 'Portal theme, branding & rules saved!';
          showToast(state.successMsg, 'success');
        } catch (err) {
          state.error = err.message || 'Failed to save settings.';
          showToast(state.error, 'error');
        } finally {
          state.savingBranding = false;
          render();
        }
      });

      // Change password events
      document.getElementById('pw-current')?.addEventListener('input', (e) => {
        state.passwordForm.currentPassword = e.target.value;
      });
      document.getElementById('pw-new')?.addEventListener('input', (e) => {
        state.passwordForm.newPassword = e.target.value;
      });
      document.getElementById('pw-confirm')?.addEventListener('input', (e) => {
        state.passwordForm.confirmPassword = e.target.value;
      });

      document.getElementById('change-password-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.error = '';
        state.successMsg = '';

        if (state.passwordForm.newPassword !== state.passwordForm.confirmPassword) {
          state.error = 'New passwords do not match.';
          showToast(state.error, 'error');
          render();
          return;
        }

        state.savingPassword = true;
        render();
        try {
          await changeAdminPassword({
            currentPassword: state.passwordForm.currentPassword,
            newPassword: state.passwordForm.newPassword,
          });
          state.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
          state.successMsg = 'Admin password changed successfully!';
          showToast(state.successMsg, 'success');
        } catch (err) {
          state.error = err.message || 'Failed to change password.';
          showToast(state.error, 'error');
        } finally {
          state.savingPassword = false;
          render();
        }
      });
    }

    // Delete-All Modal events
    if (state.isDeleteAllModalOpen) {
      const confirmInput = document.getElementById('delete-all-confirm-input');
      const confirmBtn = document.getElementById('confirm-delete-all-btn');
      confirmInput?.addEventListener('input', (e) => {
        state.deleteConfirmText = e.target.value;
        if (confirmBtn) {
          confirmBtn.disabled = state.deleteConfirmText !== 'DELETE' || state.deleteAllLoading;
        }
      });
      document.getElementById('cancel-delete-all-btn')?.addEventListener('click', () => {
        state.isDeleteAllModalOpen = false;
        state.deleteConfirmText = '';
        render();
      });
      confirmBtn?.addEventListener('click', async () => {
        if (state.deleteConfirmText !== 'DELETE') return;
        state.deleteAllLoading = true;
        render();
        try {
          await deleteAllResults();
          state.isDeleteAllModalOpen = false;
          state.deleteConfirmText = '';
          showToast('All results deleted permanently.', 'warning');
          await fetchResults();
        } catch (err) {
          state.deleteAllLoading = false;
          showToast(err.message || 'Failed to delete all results', 'error');
          render();
        }
      });
    }
  }

  fetchResults();
}
