import { useState } from 'react';
import api from '../api/axios';
import {
  FaSearch,
  FaExclamationCircle,
  FaPrint,
  FaGraduationCap,
  FaIdBadge,
  FaCheckCircle,
  FaTimesCircle,
  FaFileAlt,
} from 'react-icons/fa';

const PASS_THRESHOLD = 33;

export default function StudentSearch() {
  const [rollNumber, setRollNumber] = useState('');
  const [examName, setExamName] = useState('CT-1');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!rollNumber.trim()) {
      setError('Please enter Roll Number');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await api.get('/results/search', {
        params: {
          rollNumber: rollNumber.trim(),
          examName: examName
        }
      });

      if (response.data && response.data.data) {
        setResult(response.data.data);
      } else {
        setResult(response.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Result not found or server error');
    } finally {
      setLoading(false);
    }
  };

  const percentage =
    result && result.totalMarks != null && result.outOf
      ? Math.round((result.totalMarks / result.outOf) * 100)
      : null;

  const isPass = percentage !== null ? percentage >= PASS_THRESHOLD : null;

  // Circle progress geometry for the percentage ring
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = percentage !== null ? circumference - (percentage / 100) * circumference : circumference;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-200px)] max-w-7xl flex-col justify-center py-6">

      {/* Search + Banner */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 print:hidden">

        {/* Search Form */}
        <div className="relative flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-md shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none md:col-span-5">

          {/* Decorative accent */}
          <div className="glow-orb -right-16 -top-16 size-48 bg-indigo-600/10 dark:bg-indigo-500/20" />

          <span className="relative mb-4 inline-flex w-fit items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            Student Result Portal
          </span>

          <div className="relative mb-7">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Check Your Internal
              <br />
              Assessment Marks
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Enter your roll number and select your exam to view your detailed result.
            </p>
          </div>

          <form onSubmit={handleSearch} className="relative space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Roll Number
                </label>
                <div className="relative">
                  <FaIdBadge className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. 220101"
                    className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 dark:focus:bg-white/10"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Exam
                </label>
                <select
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 dark:focus:bg-white/10"
                >
                  <option value="CT-1">CT-1</option>
                  <option value="CT-2">CT-2</option>
                  <option value="CT-3">CT-3</option>
                  <option value="Re-Test">Re-Test</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <FaSearch />
              )}
              <span>{loading ? 'Searching...' : 'Search Result'}</span>
            </button>
          </form>

          <p className="relative mt-4 flex items-center gap-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
            <span>⚡ Quick</span>
            <span>🔒 Secure</span>
            <span>✅ Reliable</span>
          </p>

          {error && (
            <div className="relative mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              <FaExclamationCircle className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Illustration Panel */}
        <div className="relative min-h-[280px] overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-indigo-950 via-[#0b1120] to-violet-950 shadow-md dark:border-white/10 md:col-span-7">
          <div className="glow-orb left-1/4 top-1/4 size-64 bg-indigo-500/30" />
          <div className="glow-orb bottom-0 right-0 size-72 bg-violet-500/25" />

          <div className="relative flex h-full flex-col items-center justify-center gap-6 p-8 text-center text-white">
            <div className="relative grid size-32 place-items-center rounded-3xl border border-white/15 bg-white/5 backdrop-blur">
              <FaFileAlt className="size-12 text-indigo-300" aria-hidden="true" />
              <span className="absolute -bottom-4 -right-4 grid size-14 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-600/40">
                <FaSearch className="size-5" aria-hidden="true" />
              </span>
            </div>
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-violet-200 backdrop-blur-sm">
                <FaGraduationCap className="size-3.5" />
                <span className="text-xs font-bold uppercase tracking-wider">Rajkiya Engineering College Bijnor</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">Academic Evaluation System</h2>
              <p className="mt-1 text-sm text-slate-300">Official internal assessment verification portal.</p>
            </div>
          </div>
        </div>

      </div>

      {/* Result Display Card */}
      {result && (
        <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none print:m-0 print:rounded-none print:border-none print:shadow-none">

          {/* Congratulations / Status Strip */}
          {percentage !== null && (
            <div className="flex flex-col gap-4 border-b border-slate-100 p-6 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between print:hidden">
              <div className="flex items-center gap-4">
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${
                    isPass
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
                  }`}
                >
                  {isPass ? <FaCheckCircle /> : <FaTimesCircle />}
                  {isPass ? 'PASS' : 'FAIL'}
                </span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {isPass ? 'Congratulations!' : 'Keep working hard!'}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {isPass ? 'You have successfully cleared this exam.' : 'You did not meet the passing criteria this time.'}
                  </p>
                </div>
              </div>

              <div className="relative mx-auto grid size-24 shrink-0 place-items-center sm:mx-0">
                <svg viewBox="0 0 100 100" className="size-24 -rotate-90">
                  <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="9" className="stroke-slate-100 dark:stroke-white/10" />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className={isPass ? 'stroke-emerald-500' : 'stroke-rose-500'}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-lg font-extrabold text-slate-900 dark:text-white">{percentage}%</span>
                  <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Total</span>
                </div>
              </div>
            </div>
          )}

          {/* Header strip */}
          <div className="flex flex-col gap-4 bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between print:bg-white print:text-black print:p-0 print:pb-4">
            <div>
              <h2 className="text-2xl font-extrabold capitalize tracking-tight print:text-black">
                {result.studentName}
              </h2>
              <p className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-sm text-indigo-100 print:text-slate-700">
                <span>Roll No: <b className="font-semibold text-white print:text-black">{result.rollNumber}</b></span>
                <span className="opacity-50 print:hidden">|</span>
                <span>Branch: <b className="font-semibold text-white print:text-black">{result.branch} (Sem {result.semester})</b></span>
                <span className="opacity-50 print:hidden">|</span>
                <span>Exam: <b className="font-semibold text-white print:text-black">{result.examName}</b></span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              {percentage !== null && (
                <div className="rounded-xl bg-white/15 px-4 py-2 text-center backdrop-blur-sm print:hidden">
                  <p className="text-xs font-semibold uppercase tracking-wide text-indigo-100">Score</p>
                  <p className="text-xl font-extrabold">{percentage}%</p>
                </div>
              )}
              <button
                onClick={() => window.print()}
                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50 active:scale-[0.98] print:hidden"
              >
                <FaPrint />
                <span>Print</span>
              </button>
            </div>
          </div>

          <div className="p-6 print:p-0 print:pt-4">
            {/* Marks Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-white/10 print:border-none">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 print:bg-slate-100 print:text-black">
                    <th className="p-3.5">Code</th>
                    <th className="p-3.5">Subject Name</th>
                    <th className="p-3.5 text-center">Marks Obtained</th>
                    <th className="p-3.5 text-center">Max Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/10 print:divide-slate-200">
                  {result.subjects && result.subjects.length > 0 ? (
                    result.subjects.map((sub, idx) => (
                      <tr
                        key={idx}
                        className="transition-colors hover:bg-slate-50 dark:hover:bg-white/5 print:hover:bg-transparent"
                      >
                        <td className="p-3.5 font-semibold text-slate-900 dark:text-white print:text-black">{sub.subjectCode}</td>
                        <td className="p-3.5 text-slate-700 dark:text-slate-300 print:text-black">{sub.subjectName}</td>
                        <td className="p-3.5 text-center font-bold text-indigo-600 dark:text-indigo-400 print:text-black">{sub.marksObtained}</td>
                        <td className="p-3.5 text-center text-slate-500 print:text-slate-700">{sub.maxMarks}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="p-6 text-center text-slate-500 dark:text-slate-400">
                        No subjects found in this result.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Total Marks Footer */}
            <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-slate-50 p-5 dark:bg-white/5 print:bg-slate-100 print:text-black sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 print:text-slate-700">
                  Total Marks
                </p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white print:text-black">
                  {result.totalMarks} <span className="text-base font-medium text-slate-400">/ {result.outOf}</span>
                </p>
              </div>
              {percentage !== null && (
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10 sm:w-56 print:hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}