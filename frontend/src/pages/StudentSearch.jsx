import { useState } from 'react';
import api from '../api/axios';
import heroImage from '../assets/hero.png';
import { FaAward, FaBookOpen, FaIdCard, FaSearch } from 'react-icons/fa';

const StudentSearch = () => {
  const [rollNumber, setRollNumber] = useState('');
  const [examName, setExamName] = useState('CT-1');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);

    try {
      // Hits GET /api/results/search?rollNumber=...&examName=...
      const response = await api.get(`${import.meta.env.VITE_API_BASE_URL}/api/results/search`, {
        params: { rollNumber, examName }
      });
      setResult(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Result not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <section className="grid overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm lg:grid-cols-[1.05fr_0.95fr]">
        <div className="p-5 sm:p-8 lg:p-10">
          <p className="mb-3 inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <FaAward aria-hidden="true" />
            Student Result
          </p>
          <h1 className="max-w-xl text-3xl font-bold tracking-normal text-slate-950 sm:text-4xl">Check your CT result instantly.</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
            Enter your roll number and exam name to view subject-wise marks and total score.
          </p>

        <form onSubmit={handleSearch} className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto]">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">Roll Number</label>
            <input
              type="text"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              required
              placeholder="e.g. 21001"
              className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">Exam Name</label>
            <input
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              required
              placeholder="e.g. CT-1"
              className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto"
            >
              <FaSearch aria-hidden="true" />
              {loading ? 'Searching...' : 'Search Result'}
            </button>
          </div>
        </form>
        </div>

        <div className="relative min-h-56 bg-slate-900 lg:min-h-full">
          <img src={heroImage} alt="Students checking academic results" className="h-full w-full object-cover opacity-90" />
          <div className="absolute inset-x-0 bottom-0 bg-slate-950/70 p-4 text-sm font-medium text-white sm:p-5">
            Fast lookup for class test marks and subject performance.
          </div>
        </div>
      </section>

      {error && <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {result && (
        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {/* Header Info */}
          <div className="mb-5 grid grid-cols-1 gap-3 border-b border-slate-200 pb-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Student Name</p>
              <p className="mt-1 font-bold text-slate-900">{result.studentName}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Roll Number</p>
              <p className="mt-1 font-bold text-slate-900">{result.rollNumber}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Branch / Sem</p>
              <p className="mt-1 font-bold text-slate-900">{result.branch} (Sem {result.semester})</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Exam</p>
              <p className="mt-1 font-bold text-slate-900">{result.examName}</p>
            </div>
          </div>

          {/* Marks Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                  <th className="px-4 py-3">Subject Code</th>
                  <th className="px-4 py-3">Subject Name</th>
                  <th className="px-4 py-3 text-right">Marks Obtained</th>
                  <th className="px-4 py-3 text-right">Max Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.subjects?.map((sub, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3 font-semibold text-slate-800"><FaIdCard className="mr-2 inline text-slate-400" aria-hidden="true" />{sub.subjectCode}</td>
                    <td className="px-4 py-3 text-slate-600"><FaBookOpen className="mr-2 inline text-slate-400" aria-hidden="true" />{sub.subjectName}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">{sub.marksObtained}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{sub.maxMarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Grand Total */}
          <div className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
            <span>Total Score</span>
            <span>{result.totalMarks} / {result.outOf}</span>
          </div>
        </section>
      )}
    </div>
  );
};

export default StudentSearch;
