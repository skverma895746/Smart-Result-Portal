import { useState } from 'react';
import api from '../api/axios';
import { FaSearch, FaExclamationCircle, FaPrint, FaGraduationCap } from 'react-icons/fa';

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

  return (
    <div className="mx-auto max-w-7xl py-6">
      
      {/* 🟢 print:hidden - ये पूरा सर्च फ़ॉर्म और बैनर प्रिंट के समय छिप जाएगा */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 print:hidden">
        
        {/* Search Form */}
        <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Student Result Portal</h1>
          <p className="mt-1 mb-6 text-sm text-slate-500 dark:text-slate-400">Enter details to check marks.</p>

          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-400">Roll No</label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="Enter Roll No..."
                  className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-400">Exam</label>
                <select
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <FaSearch />
              <span>{loading ? 'Searching...' : 'Search Result'}</span>
            </button>
          </form>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              <FaExclamationCircle className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Banner Section */}
        <div className="relative min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 shadow-sm dark:border-slate-800 lg:col-span-7">
          <img 
            src="recb.png" 
            alt="REC Bijnor"
            onError={(e) => {
              e.target.onerror = null; 
              e.target.src = "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=1200&auto=format&fit=crop";
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent" />
          <div className="relative flex h-full flex-col justify-end p-6 text-white">
            <div className="mb-1 flex items-center gap-2 text-blue-400">
              <FaGraduationCap />
              <span className="text-xs font-bold uppercase">Rajkiya Engineering College Bijnor</span>
            </div>
            <h2 className="text-xl font-bold">Academic Evaluation System</h2>
            <p className="mt-1 text-xs text-slate-300">Official internal assessment verification portal.</p>
          </div>
        </div>

      </div>

      {/* Result Display Card */}
      {result && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 print:m-0 print:border-none print:p-0 print:shadow-none">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white capitalize print:text-black">
                {result.studentName}
              </h2>
              <p className="text-sm text-slate-500 print:text-slate-800">
                Roll No: <span className="font-semibold text-slate-800 dark:text-slate-200 print:text-black">{result.rollNumber}</span> | 
                Branch: <span className="font-semibold text-slate-800 dark:text-slate-200 print:text-black">{result.branch} (Sem {result.semester})</span> | 
                Exam: <span className="font-semibold text-blue-600 dark:text-blue-400 print:text-black">{result.examName}</span>
              </p>
            </div>
            
            {/* 🟢 Print Button भी पेज प्रिंट होने के दौरान खुद छिप जाएगा */}
            <button
              onClick={() => window.print()}
              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 print:hidden"
            >
              <FaPrint />
              <span>Print Result</span>
            </button>
          </div>

          {/* Marks Table */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-slate-50 text-xs uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-400 print:bg-slate-100 print:text-black">
                  <th className="p-3">Code</th>
                  <th className="p-3">Subject Name</th>
                  <th className="p-3 text-center">Marks Obtained</th>
                  <th className="p-3 text-center">Max Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 print:divide-slate-200">
                {result.subjects && result.subjects.length > 0 ? (
                  result.subjects.map((sub, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-semibold dark:text-white print:text-black">{sub.subjectCode}</td>
                      <td className="p-3 dark:text-slate-300 print:text-black">{sub.subjectName}</td>
                      <td className="p-3 text-center font-bold text-blue-600 print:text-black">{sub.marksObtained}</td>
                      <td className="p-3 text-center text-slate-500 print:text-slate-700">{sub.maxMarks}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-4 text-center text-slate-500">
                      No subjects found in this result.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Total Marks Footer */}
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50 print:bg-slate-100 print:text-black sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 print:text-slate-700">Total Marks</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white print:text-black">
                {result.totalMarks} / {result.outOf}
              </p>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}