import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import {
  FaBoxOpen,
  FaCloudUploadAlt,
  FaCog,
  FaColumns,
  FaEdit,
  FaExclamationTriangle,
  FaPlus,
  FaSave,
  FaSearch,
  FaSignOutAlt,
  FaTimes,
  FaTrash,
  FaUpload,
  FaUsers,
  FaUserShield,
} from 'react-icons/fa';

const emptySubject = { subjectCode: '', subjectName: '', marksObtained: '', maxMarks: 30 };
const PAGE_SIZE = 8;

const AdminDashboard = () => {
  const navigate = useNavigate();

  // ----- Data / API state (unchanged logic) -----
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState(null);

  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteAllLoading, setDeleteAllLoading] = useState(false);

  const [studentName, setStudentName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [examName, setExamName] = useState('CT-1');
  const [semester, setSemester] = useState(1);
  const [branch, setBranch] = useState('CSE');
  const [subjects, setSubjects] = useState([emptySubject]);

  // ----- Structural UI state: which sidebar section is active -----
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | upload | manage | settings

  const adminUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('adminUser'))?.username || 'Administrator';
    } catch {
      return 'Administrator';
    }
  })();

  const fetchResults = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/admin/results');
      setResults(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch results from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const filteredResults = results.filter((result) => {
    const searchText = `${result.rollNumber} ${result.studentName} ${result.examName} ${result.branch}`.toLowerCase();
    return searchText.includes(query.toLowerCase());
  });

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const pagedResults = filteredResults.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSubjectChange = (index, field, value) => {
    const updatedSubjects = [...subjects];
    updatedSubjects[index] = { ...updatedSubjects[index], [field]: value };
    setSubjects(updatedSubjects);
  };

  const addSubjectField = () => {
    setSubjects([...subjects, emptySubject]);
  };

  const removeSubjectField = (index) => {
    if (subjects.length > 1) {
      setSubjects(subjects.filter((_, i) => i !== index));
    }
  };

  // Resets/prefills the Upload Result form. Used for both "Add" and "Edit" flows.
  const resetFormFields = (result = null) => {
    if (result) {
      setEditingId(result._id);
      setStudentName(result.studentName);
      setRollNumber(result.rollNumber);
      setExamName(result.examName || 'CT-1');
      setSemester(result.semester);
      setBranch(result.branch);
      setSubjects(result.subjects?.length ? result.subjects : [emptySubject]);
    } else {
      setEditingId(null);
      setStudentName('');
      setRollNumber('');
      setExamName('CT-1');
      setSemester(1);
      setBranch('CSE');
      setSubjects([emptySubject]);
    }
    setError('');
  };

  const goToUpload = (result = null) => {
    resetFormFields(result);
    setActiveTab('upload');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const formattedSubjects = subjects.map((subject) => ({
      subjectCode: subject.subjectCode.trim(),
      subjectName: subject.subjectName.trim(),
      marksObtained: Number(subject.marksObtained),
      maxMarks: Number(subject.maxMarks || 30),
    }));

    const payload = {
      studentName: studentName.trim(),
      rollNumber: rollNumber.trim(),
      examName: examName.trim(),
      semester: Number(semester),
      branch: branch.trim(),
      subjects: formattedSubjects,
    };

    try {
      if (editingId) {
        await api.put(`/admin/results/${editingId}`, payload);
      } else {
        await api.post('/admin/results', payload);
      }

      resetFormFields(null);
      setActiveTab('manage');
      fetchResults();
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving result');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this result?')) {
      try {
        await api.delete(`/admin/results/${id}`);
        fetchResults();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete result');
      }
    }
  };

  const handleDeleteAll = async () => {
    if (deleteConfirmText !== 'DELETE') return;

    setDeleteAllLoading(true);
    try {
      await api.delete('/admin/deleteAllResults');
      setIsDeleteAllModalOpen(false);
      setDeleteConfirmText('');
      fetchResults();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete all results');
    } finally {
      setDeleteAllLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/admin/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('isAdminAuthenticated');
      localStorage.removeItem('adminUser');
      navigate('/admin/login');
    }
  };

  const branchCount = new Set(results.map((item) => item.branch)).size;
  const examCount = new Set(results.map((item) => item.examName)).size;
  const recentResults = [...results].slice(-4).reverse();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FaColumns },
    { id: 'upload', label: 'Upload Result', icon: FaUpload },
    { id: 'manage', label: 'Manage Students', icon: FaUsers },
    { id: 'settings', label: 'Settings', icon: FaCog },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-start">

      {/* ===== Sidebar ===== */}
      <aside className="w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none lg:sticky lg:top-20 lg:w-64">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => (id === 'upload' ? goToUpload(null) : setActiveTab(id))}
              className={`flex h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-semibold transition ${
                activeTab === id
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/25'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              <Icon aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-white/10 lg:mt-6 lg:pt-6">
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-11 w-full items-center gap-3 rounded-xl px-4 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
          >
            <FaSignOutAlt aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      {/* ===== Main Content ===== */}
      <div className="min-w-0 flex-1 space-y-6">

        {/* Top bar: title + admin badge */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {activeTab === 'dashboard' && 'Welcome back, manage your student results here.'}
              {activeTab === 'upload' && (editingId ? 'Update an existing student record.' : 'Add a new student result to the portal.')}
              {activeTab === 'manage' && 'Add, edit, or remove student results.'}
              {activeTab === 'settings' && 'Account and portal preferences.'}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-white/5">
            <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <FaUserShield className="text-xs" aria-hidden="true" />
            </span>
            <span className="text-sm">
              <span className="block font-semibold text-slate-900 dark:text-white leading-tight">{adminUser}</span>
              <span className="block text-xs text-slate-400">Administrator</span>
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* ================= DASHBOARD TAB ================= */}
        {activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="Total Students" value={results.length} icon={FaUsers} tone="indigo" />
              <StatCard label="Total Branches" value={branchCount} icon={FaBoxOpen} tone="emerald" />
              <StatCard label="Total Exams" value={examCount} icon={FaColumns} tone="amber" />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Quick Actions */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
                <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Quick Actions</h2>
                <button
                  type="button"
                  onClick={() => goToUpload(null)}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-white/15 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/5"
                >
                  <FaCloudUploadAlt className="text-3xl text-indigo-500" aria-hidden="true" />
                  <span className="font-bold text-slate-800 dark:text-slate-100">Upload New Result</span>
                  <span className="text-xs text-slate-400">Click to add a student record</span>
                </button>
              </div>

              {/* Recent Uploads */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Recent Uploads</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('manage')}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    View All
                  </button>
                </div>

                {recentResults.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">No results uploaded yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-white/10">
                    {recentResults.map((r) => (
                      <li key={r._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{r.studentName}</p>
                          <p className="text-xs text-slate-400">{r.rollNumber} · {r.examName} · {r.branch}</p>
                        </div>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                          Added
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}

        {/* ================= UPLOAD RESULT TAB ================= */}
        {activeTab === 'upload' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Student Name" value={studentName} onChange={setStudentName} />
                <Field label="Roll Number" value={rollNumber} onChange={setRollNumber} />

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                    Exam Name / CT
                  </label>
                  <select
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    required
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500"
                  >
                    <option value="CT-1">CT-1</option>
                    <option value="CT-2">CT-2</option>
                    <option value="CT-3">CT-3</option>
                    <option value="Re-Test">Re-Test</option>
                  </select>
                </div>

                <Field label="Branch" value={branch} onChange={setBranch} placeholder="e.g. CSE" />
                <Field label="Semester" type="number" value={semester} onChange={setSemester} />
              </div>

              {/* Dynamic Subjects Section */}
              <div className="border-t border-slate-200 pt-5 dark:border-white/10">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <label className="text-sm font-bold text-slate-800 dark:text-slate-200">Subjects and Marks</label>
                  <button
                    type="button"
                    onClick={addSubjectField}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-50 px-3 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                  >
                    <FaPlus aria-hidden="true" />
                    Subject
                  </button>
                </div>

                <div className="space-y-3">
                  {subjects.map((subject, index) => (
                    <div key={index} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 dark:border-white/10 dark:bg-white/5 sm:grid-cols-12">
                      <input
                        type="text"
                        placeholder="Code"
                        value={subject.subjectCode}
                        onChange={(e) => handleSubjectChange(index, 'subjectCode', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-3"
                      />
                      <input
                        type="text"
                        placeholder="Subject name"
                        value={subject.subjectName}
                        onChange={(e) => handleSubjectChange(index, 'subjectName', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-4"
                      />
                      <input
                        type="number"
                        placeholder="Marks"
                        value={subject.marksObtained}
                        onChange={(e) => handleSubjectChange(index, 'marksObtained', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-2"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={subject.maxMarks}
                        onChange={(e) => handleSubjectChange(index, 'maxMarks', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-indigo-500 sm:col-span-2"
                      />
                      {subjects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSubjectField(index)}
                          className="inline-flex h-10 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 sm:col-span-1"
                          aria-label="Remove subject"
                        >
                          <FaTimes aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 dark:border-white/10 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => { resetFormFields(null); setActiveTab('manage'); }}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
                >
                  <FaSave aria-hidden="true" />
                  {editingId ? 'Update Result' : 'Save Result'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= MANAGE STUDENTS TAB ================= */}
        {activeTab === 'manage' && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex h-11 w-full items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 sm:max-w-sm">
                <FaSearch className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  placeholder="Search roll number, name, exam, or branch..."
                  className="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                />
              </div>

              <div className="flex items-center gap-2">
                {results.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsDeleteAllModalOpen(true)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98] dark:bg-rose-700 dark:hover:bg-rose-800"
                  >
                    <FaTrash aria-hidden="true" />
                    Delete All
                  </button>
                )}

                <button
                  onClick={() => goToUpload(null)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
                >
                  <FaPlus aria-hidden="true" />
                  Add Result
                </button>
              </div>
            </div>

            {loading ? (
              <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Loading results...</p>
            ) : filteredResults.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">No results found.</p>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600 dark:bg-white/5 dark:text-slate-400">
                        <th className="px-4 py-3">Roll No</th>
                        <th className="px-4 py-3">Student Name</th>
                        <th className="px-4 py-3">Exam</th>
                        <th className="px-4 py-3">Branch / Sem</th>
                        <th className="px-4 py-3">Total Marks</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                      {pagedResults.map((result) => (
                        <tr key={result._id} className="transition hover:bg-slate-50 dark:hover:bg-white/5">
                          <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{result.rollNumber}</td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{result.studentName}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{result.examName}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{result.branch} (Sem {result.semester})</td>
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{result.totalMarks} / {result.outOf}</td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => goToUpload(result)}
                                className="inline-flex size-9 items-center justify-center rounded-lg bg-amber-500 text-white transition hover:bg-amber-600 active:scale-95"
                                title="Edit result"
                                aria-label="Edit result"
                              >
                                <FaEdit aria-hidden="true" />
                              </button>
                              <button
                                onClick={() => handleDelete(result._id)}
                                className="inline-flex size-9 items-center justify-center rounded-lg bg-rose-600 text-white transition hover:bg-rose-700 active:scale-95"
                                title="Delete result"
                                aria-label="Delete result"
                              >
                                <FaTrash aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="grid gap-3 p-4 md:hidden">
                  {pagedResults.map((result) => (
                    <article key={result._id} className="rounded-xl border border-slate-200 p-4 dark:border-white/10 dark:bg-white/5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{result.rollNumber}</p>
                          <h2 className="mt-1 text-base font-bold text-slate-950 dark:text-white">{result.studentName}</h2>
                        </div>
                        <p className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">{result.examName}</p>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Branch / Sem</p>
                          <p className="font-semibold text-slate-900 dark:text-slate-200">{result.branch} (Sem {result.semester})</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Total Marks</p>
                          <p className="font-semibold text-slate-900 dark:text-slate-200">{result.totalMarks} / {result.outOf}</p>
                        </div>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <button
                          onClick={() => goToUpload(result)}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 text-sm font-semibold text-white transition hover:bg-amber-600 active:scale-[0.98]"
                        >
                          <FaEdit aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(result._id)}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-rose-600 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98]"
                        >
                          <FaTrash aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Pagination footer */}
                <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 p-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400 sm:flex-row">
                  <p>
                    Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filteredResults.length)} of {filteredResults.length} students
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                    >
                      Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition ${
                          p === page
                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={page === totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* ================= SETTINGS TAB ================= */}
        {activeTab === 'settings' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
            <h2 className="mb-1 text-lg font-bold text-slate-950 dark:text-white">Account</h2>
            <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">Signed in as <span className="font-semibold text-slate-800 dark:text-slate-200">{adminUser}</span>.</p>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98]"
            >
              <FaSignOutAlt aria-hidden="true" />
              Logout
            </button>
          </div>
        )}
      </div>

      {/* MODAL: Confirmation for Delete All Results */}
      {isDeleteAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#0b1120]">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-500">
              <FaExclamationTriangle className="text-2xl shrink-0" />
              <h2 className="text-lg font-bold text-slate-950 dark:text-white">Delete All Results?</h2>
            </div>

            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              This action will permanently wipe <strong className="text-slate-900 dark:text-white">{results.length} student records</strong> from the database. This action cannot be undone.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Type <span className="font-bold text-rose-600 dark:text-rose-400">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-rose-600 focus:ring-2 focus:ring-rose-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-rose-500 dark:focus:ring-rose-900/50"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteAllModalOpen(false);
                  setDeleteConfirmText('');
                }}
                disabled={deleteAllLoading}
                className="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAll}
                disabled={deleteConfirmText !== 'DELETE' || deleteAllLoading}
                className="h-10 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rose-700 dark:hover:bg-rose-800"
              >
                {deleteAllLoading ? 'Deleting...' : 'Confirm Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Sub-component: stat card used on the Dashboard tab
const toneClasses = {
  indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
};

const StatCard = ({ label, value, icon: Icon, tone }) => (
  <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none">
    <span className={`grid size-12 shrink-0 place-items-center rounded-xl text-lg ${toneClasses[tone]}`}>
      <Icon aria-hidden="true" />
    </span>
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-2xl font-bold text-slate-950 dark:text-white">{value}</p>
    </div>
  </div>
);

// Sub-component for inputs
const Field = ({ label, value, onChange, type = 'text', placeholder = '' }) => (
  <div>
    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      placeholder={placeholder}
      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder-slate-500 dark:focus:border-indigo-500"
    />
  </div>
);

export default AdminDashboard;
