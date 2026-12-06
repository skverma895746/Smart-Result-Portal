import { getPortalConfig, searchStudentResults } from '../firebase-service.js';
import { icons } from '../icons.js';
import {
  ACADEMIC_YEARS,
  COMMON_BRANCHES,
  escapeHtml,
  getPortalExamList,
  getSemestersForYear,
  sanitizeImageUrl,
} from '../portal-config.js';
import { renderCollegeLogo } from '../components/branding.js';
import { showToast } from '../components/toast.js';

function renderResultCard(result, cfg, index) {
  const passThreshold = Number(cfg.passThreshold ?? 33);
  const allowPrint = cfg.allowPrint !== false;

  const percentage =
    result && result.totalMarks != null && result.outOf
      ? Math.round((result.totalMarks / result.outOf) * 100)
      : null;

  const isPass = percentage !== null ? percentage >= passThreshold : null;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    percentage !== null ? circumference - (percentage / 100) * circumference : circumference;

  return `
    <div class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none print:m-0 print:rounded-none print:border-none print:shadow-none ${index > 0 ? 'print:break-before-page' : ''}">

      <!-- Print-only College Header -->
      <div class="hidden items-center gap-3 border-b border-slate-300 pb-3 mb-4 print:flex">
        ${renderCollegeLogo({
          containerClass: 'size-10 rounded-lg border border-slate-300',
          iconClass: 'w-5 h-5',
        })}
        <div>
          <p class="text-base font-bold text-black">${escapeHtml(cfg.collegeName)}</p>
          <p class="text-xs text-slate-600">${escapeHtml(cfg.portalTitle)} — Internal Assessment Marksheet</p>
        </div>
      </div>

      ${
        percentage !== null
          ? `
          <div class="flex flex-col gap-4 border-b border-slate-100 p-6 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <div class="flex items-center gap-4">
              <span class="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${
                isPass
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
              }">
                ${isPass ? icons.checkCircle('w-4 h-4') : icons.timesCircle('w-4 h-4')}
                ${isPass ? 'PASS' : 'FAIL'}
              </span>
              <div>
                <p class="font-bold text-slate-900 dark:text-white">
                  ${isPass ? 'Congratulations!' : 'Keep working hard!'}
                </p>
                <p class="text-sm text-slate-500 dark:text-slate-400">
                  ${
                    isPass
                      ? `Cleared with ≥ ${passThreshold}% passing requirement.`
                      : `Passing criteria is ${passThreshold}%.`
                  }
                </p>
              </div>
            </div>

            <div class="relative mx-auto grid size-24 shrink-0 place-items-center sm:mx-0">
              <svg viewBox="0 0 100 100" class="size-24 -rotate-90">
                <circle cx="50" cy="50" r="${radius}" fill="none" stroke-width="9" class="stroke-slate-100 dark:stroke-white/10" />
                <circle
                  cx="50"
                  cy="50"
                  r="${radius}"
                  fill="none"
                  stroke-width="9"
                  stroke-linecap="round"
                  stroke-dasharray="${circumference}"
                  stroke-dashoffset="${dashOffset}"
                  class="${isPass ? 'stroke-emerald-500' : 'stroke-rose-500'}"
                />
              </svg>
              <div class="absolute flex flex-col items-center">
                <span class="text-lg font-extrabold text-slate-900 dark:text-white">${percentage}%</span>
                <span class="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Total</span>
              </div>
            </div>
          </div>
        `
          : ''
      }

      <!-- Header strip -->
      <div class="brand-gradient flex flex-col gap-4 p-6 text-white sm:flex-row sm:items-center sm:justify-between print:bg-white print:text-black print:p-0 print:pb-4">
        <div class="min-w-0">
          <h2 class="break-words text-2xl font-extrabold capitalize tracking-tight print:text-black">
            ${escapeHtml(result.studentName)}
          </h2>
          <p class="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-sm text-white/85 print:text-slate-700">
            <span>Roll No: <b class="font-semibold text-white print:text-black">${escapeHtml(result.rollNumber)}</b></span>
            <span class="opacity-50 print:hidden">|</span>
            <span>Year: <b class="font-semibold text-white print:text-black">${escapeHtml(result.year || '-')}</b></span>
            <span class="opacity-50 print:hidden">|</span>
            <span>Branch: <b class="font-semibold text-white print:text-black">${escapeHtml(result.branch)} (Sem ${escapeHtml(result.semester)})</b></span>
            <span class="opacity-50 print:hidden">|</span>
            <span>Exam: <b class="font-semibold text-white print:text-black">${escapeHtml(result.examName)}</b></span>
          </p>
        </div>

        <div class="flex items-center gap-3">
          ${
            percentage !== null
              ? `
              <div class="rounded-xl bg-white/15 px-4 py-2 text-center backdrop-blur-sm print:hidden">
                <p class="text-xs font-semibold uppercase tracking-wide text-white/80">Score</p>
                <p class="text-xl font-extrabold">${percentage}%</p>
              </div>
            `
              : ''
          }
          ${
            allowPrint
              ? `
              <button
                type="button"
                data-print-btn
                class="flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] print:hidden"
              >
                ${icons.print('w-4 h-4')}
                <span>Print</span>
              </button>
            `
              : ''
          }
        </div>
      </div>

      <div class="p-6 print:p-0 print:pt-4">
        <div class="overflow-x-auto rounded-2xl border border-slate-100 dark:border-white/10 print:border-none">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 print:bg-slate-100 print:text-black">
                <th class="p-3.5">Code</th>
                <th class="p-3.5">Subject Name</th>
                <th class="p-3.5 text-center">Marks Obtained</th>
                <th class="p-3.5 text-center">Max Marks</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-white/10 print:divide-slate-200">
              ${
                result.subjects && result.subjects.length > 0
                  ? result.subjects
                      .map(
                        (sub) => `
                      <tr class="transition-colors hover:bg-slate-50 dark:hover:bg-white/5 print:hover:bg-transparent">
                        <td class="p-3.5 font-semibold text-slate-900 dark:text-white print:text-black">${escapeHtml(sub.subjectCode)}</td>
                        <td class="p-3.5 text-slate-700 dark:text-slate-300 print:text-black">${escapeHtml(sub.subjectName)}</td>
                        <td class="p-3.5 text-center font-bold brand-accent-text print:text-black">${escapeHtml(sub.marksObtained)}</td>
                        <td class="p-3.5 text-center text-slate-500 print:text-slate-700">${escapeHtml(sub.maxMarks)}</td>
                      </tr>
                    `
                      )
                      .join('')
                  : `
                    <tr>
                      <td colspan="4" class="p-6 text-center text-slate-500 dark:text-slate-400">
                        No subjects found in this result.
                      </td>
                    </tr>
                  `
              }
            </tbody>
          </table>
        </div>

        <div class="mt-6 flex flex-col gap-4 rounded-2xl bg-slate-50 p-5 dark:bg-white/5 print:bg-slate-100 print:text-black sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 print:text-slate-700">
              Total Marks
            </p>
            <p class="text-2xl font-extrabold text-slate-900 dark:text-white print:text-black">
              ${escapeHtml(result.totalMarks)} <span class="text-base font-medium text-slate-400">/ ${escapeHtml(result.outOf)}</span>
            </p>
          </div>
          ${
            percentage !== null
              ? `
              <div class="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10 sm:w-56 print:hidden">
                <div
                  class="brand-progress h-full rounded-full transition-all"
                  style="width: ${Math.min(100, Math.max(0, percentage))}%"
                ></div>
              </div>
            `
              : ''
          }
        </div>
      </div>
    </div>
  `;
}

export function renderStudentSearchPage(root) {
  const state = {
    year: '1st Year',
    branch: 'CSE',
    semester: '', // '' = All semesters in selected year
    examName: '', // '' = All exams
    rollNumber: '',
    results: [],
    loading: false,
    error: '',
  };

  function render() {
    const cfg = getPortalConfig();
    const safeHeroImage = sanitizeImageUrl(cfg.heroImageUrl);
    const availableSemesters = getSemestersForYear(state.year);
    const availableExams = getPortalExamList(cfg);

    if (state.semester && !availableSemesters.includes(Number(state.semester))) {
      state.semester = '';
    }

    root.innerHTML = `
      <div class="mx-auto flex min-h-[calc(100vh-200px)] max-w-7xl flex-col justify-center py-6">

        <!-- Search + Banner -->
        <div class="grid grid-cols-1 gap-6 md:grid-cols-12 print:hidden">

          <!-- Search Form -->
          <div class="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-md shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none md:col-span-5">
            <div class="glow-orb -right-16 -top-16 size-48 bg-indigo-600/10 dark:bg-indigo-500/20"></div>

            <span class="relative mb-4 inline-flex w-fit items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              Student Result Portal
            </span>

            <div class="relative mb-6">
              <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Check Your Internal
                <br />
                Assessment Marks
              </h1>
              <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Select Year, Branch &amp; Roll Number (optionally filter Semester/Exam) to view your matched results.
              </p>
            </div>

            <form id="student-search-form" class="relative space-y-3.5">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label for="search-year" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Year *
                  </label>
                  <select
                    id="search-year"
                    required
                    class="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-[#11192e] dark:text-white dark:focus:border-indigo-500"
                  >
                    ${ACADEMIC_YEARS.map(
                      (yr) => `<option value="${yr}" ${state.year === yr ? 'selected' : ''}>${yr}</option>`
                    ).join('')}
                  </select>
                </div>

                <div>
                  <label for="search-branch" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Branch *
                  </label>
                  <input
                    id="search-branch"
                    type="text"
                    list="search-branch-list"
                    value="${escapeHtml(state.branch)}"
                    placeholder="e.g. CSE"
                    required
                    class="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium uppercase text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 dark:focus:bg-white/10"
                  />
                  <datalist id="search-branch-list">
                    ${COMMON_BRANCHES.map((b) => `<option value="${b}"></option>`).join('')}
                  </datalist>
                </div>

                <div>
                  <label for="search-semester" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Semester
                  </label>
                  <select
                    id="search-semester"
                    class="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-[#11192e] dark:text-white dark:focus:border-indigo-500"
                  >
                    <option value="" ${!state.semester ? 'selected' : ''}>
                      All (${availableSemesters.map((s) => `Sem ${s}`).join(' & ')})
                    </option>
                    ${availableSemesters
                      .map(
                        (sem) =>
                          `<option value="${sem}" ${Number(state.semester) === sem ? 'selected' : ''}>Semester ${sem}</option>`
                      )
                      .join('')}
                  </select>
                </div>

                <div>
                  <label for="search-exam" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Exam
                  </label>
                  <select
                    id="search-exam"
                    class="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-[#11192e] dark:text-white dark:focus:border-indigo-500"
                  >
                    <option value="" ${!state.examName ? 'selected' : ''}>All Exams</option>
                    ${availableExams
                      .map(
                        (ex) =>
                          `<option value="${escapeHtml(ex)}" ${state.examName === ex ? 'selected' : ''}>${escapeHtml(ex)}</option>`
                      )
                      .join('')}
                  </select>
                </div>
              </div>

              <div>
                <label for="search-roll" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Roll Number *
                </label>
                <div class="relative">
                  <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    ${icons.idBadge('w-4 h-4')}
                  </span>
                  <input
                    id="search-roll"
                    type="text"
                    value="${escapeHtml(state.rollNumber)}"
                    placeholder="e.g. 220101"
                    class="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 dark:focus:bg-white/10"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                ${state.loading ? 'disabled' : ''}
                class="brand-gradient flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                ${
                  state.loading
                    ? '<span class="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>'
                    : icons.search('w-4 h-4')
                }
                <span>${state.loading ? 'Searching...' : 'Search Result'}</span>
              </button>
            </form>

            <p class="relative mt-4 flex items-center gap-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
              <span>⚡ Quick</span>
              <span>🔒 Secure</span>
              <span>✅ Reliable</span>
            </p>

            ${
              state.error
                ? `
                <div class="relative mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  ${icons.exclamationCircle('w-4 h-4')}
                  <span>${escapeHtml(state.error)}</span>
                </div>
              `
                : ''
            }
          </div>

          <!-- Dynamic Illustration / Campus Banner Panel -->
          <div class="relative min-h-[280px] min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-indigo-950 via-[#0b1120] to-violet-950 shadow-md dark:border-white/10 md:col-span-7">
            ${
              safeHeroImage
                ? `
                <img
                  src="${escapeHtml(safeHeroImage)}"
                  alt="${escapeHtml(cfg.collegeName)}"
                  class="absolute inset-0 h-full w-full object-cover opacity-35"
                  onerror="this.style.display='none';"
                />
                <div class="absolute inset-0 bg-gradient-to-br from-indigo-950/85 via-[#0b1120]/80 to-violet-950/85"></div>
              `
                : ''
            }
            <div class="glow-orb left-1/4 top-1/4 size-64 bg-indigo-500/30"></div>
            <div class="glow-orb bottom-0 right-0 size-72 bg-violet-500/25"></div>

            <div class="relative flex h-full flex-col items-center justify-center gap-6 p-8 text-center text-white">
              <div class="relative grid size-32 place-items-center rounded-3xl border border-white/15 bg-white/5 backdrop-blur">
                ${
                  cfg.logoUrl
                    ? renderCollegeLogo({
                        containerClass: 'size-20 rounded-2xl',
                        iconClass: 'w-10 h-10',
                      })
                    : icons.fileAlt('w-12 h-12 text-indigo-300')
                }
                <span class="brand-gradient absolute -bottom-4 -right-4 grid size-14 place-items-center rounded-full shadow-lg shadow-indigo-600/40">
                  ${icons.search('w-5 h-5')}
                </span>
              </div>
              <div>
                <div class="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-violet-200 backdrop-blur-sm">
                  ${icons.graduationCap('w-3.5 h-3.5')}
                  <span class="text-xs font-bold uppercase tracking-wider">${escapeHtml(cfg.collegeName)}</span>
                </div>
                <h2 class="text-2xl font-extrabold tracking-tight">${escapeHtml(cfg.searchBannerTitle)}</h2>
                <p class="mt-1 text-sm text-slate-300">${escapeHtml(cfg.searchBannerSubtitle)}</p>
              </div>
            </div>
          </div>

        </div>

        <!-- Matched Results -->
        ${
          state.results.length > 0
            ? `
            <div class="mt-8 space-y-6">
              ${
                state.results.length > 1
                  ? `
                  <div class="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm font-semibold text-indigo-800 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-200 print:hidden">
                    <span>Found ${state.results.length} matching results for Roll No ${escapeHtml(state.rollNumber)}</span>
                    ${
                      cfg.allowPrint !== false
                        ? `<button id="print-all-btn" type="button" class="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-900 shadow-xs hover:bg-slate-50">${icons.print('w-3.5 h-3.5')} Print All</button>`
                        : ''
                    }
                  </div>
                `
                  : ''
              }
              ${state.results.map((r, i) => renderResultCard(r, cfg, i)).join('')}
            </div>
          `
            : ''
        }

      </div>
    `;

    // Bind events
    document.getElementById('search-year')?.addEventListener('change', (e) => {
      state.year = e.target.value;
      state.semester = '';
      render();
    });
    document.getElementById('search-branch')?.addEventListener('input', (e) => {
      state.branch = e.target.value;
    });
    document.getElementById('search-semester')?.addEventListener('change', (e) => {
      state.semester = e.target.value;
    });
    document.getElementById('search-exam')?.addEventListener('change', (e) => {
      state.examName = e.target.value;
    });
    document.getElementById('search-roll')?.addEventListener('input', (e) => {
      state.rollNumber = e.target.value;
    });

    root.querySelectorAll('[data-print-btn]').forEach((btn) => {
      btn.addEventListener('click', () => window.print());
    });
    document.getElementById('print-all-btn')?.addEventListener('click', () => window.print());

    document.getElementById('student-search-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.rollNumber.trim() || !state.branch.trim()) {
        state.error = 'Please fill Year, Branch, and Roll Number.';
        showToast(state.error, 'warning');
        render();
        return;
      }

      state.loading = true;
      state.error = '';
      state.results = [];
      render();

      try {
        state.results = await searchStudentResults({
          year: state.year,
          branch: state.branch,
          semester: state.semester,
          examName: state.examName,
          rollNumber: state.rollNumber,
        });
        showToast(`Found ${state.results.length} matching result(s).`, 'success');
      } catch (err) {
        state.error = err.message || 'Result not found or server error';
        showToast(state.error, 'error');
      } finally {
        state.loading = false;
        render();
      }
    });
  }

  render();
}
