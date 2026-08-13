import { useState, useEffect } from 'react';
import api from '../api/axios';
import { FaEdit, FaPlus, FaSave, FaSearch, FaTimes, FaTrash, FaExclamationTriangle } from 'react-icons/fa';

const emptySubject = { subjectCode: '', subjectName: '', marksObtained: '', maxMarks: 30 };

const AdminDashboard = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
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

  const openModal = (result = null) => {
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
    setIsModalOpen(true);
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

      setIsModalOpen(false);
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

  return (
    <div className="mx-auto max-w-7xl">
      {/* Top Header & Analytics Section */}
      <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">Admin Dashboard</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">Manage Student Results</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create, update, search, and remove exam records.</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[420px]">
            <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">Records</p>
              <p className="mt-1 text-2xl font-bold text-indigo-950 dark:text-indigo-300">{results.length}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Branches</p>
              <p className="mt-1 text-2xl font-bold text-emerald-950 dark:text-emerald-300">{new Set(results.map((item) => item.branch)).size}</p>
            </div>
            <div className="col-span-2 rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40 sm:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">Exams</p>
              <p className="mt-1 text-2xl font-bold text-amber-950 dark:text-amber-300">{new Set(results.map((item) => item.examName)).size}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Results Data Table / Search Container */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/50 transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex h-11 w-full items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 sm:max-w-sm">
            <FaSearch className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roll, name, exam, branch"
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
              onClick={() => openModal()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
            >
              <FaPlus aria-hidden="true" />
              Add Result
            </button>
          </div>
        </div>

        {error && <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">{error}</div>}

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
                  <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
                    <th className="px-4 py-3">Roll No</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Exam</th>
                    <th className="px-4 py-3">Branch / Sem</th>
                    <th className="px-4 py-3">Total Marks</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredResults.map((result) => (
                    <tr key={result._id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{result.rollNumber}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{result.studentName}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{result.examName}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{result.branch} (Sem {result.semester})</td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{result.totalMarks} / {result.outOf}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openModal(result)}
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
              {filteredResults.map((result) => (
                <article key={result._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 dark:bg-slate-800/30">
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
                      onClick={() => openModal(result)}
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
          </>
        )}
      </section>

      {/* Modal for Add / Edit Result */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">{editingId ? 'Update Record' : 'New Record'}</p>
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">{editingId ? 'Edit Result' : 'Add Student Result'}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Close modal"
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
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
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500"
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
              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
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
                    <div key={index} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-12">
                      <input
                        type="text"
                        placeholder="Code"
                        value={subject.subjectCode}
                        onChange={(e) => handleSubjectChange(index, 'subjectCode', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500 sm:col-span-3"
                      />
                      <input
                        type="text"
                        placeholder="Subject name"
                        value={subject.subjectName}
                        onChange={(e) => handleSubjectChange(index, 'subjectName', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500 sm:col-span-4"
                      />
                      <input
                        type="number"
                        placeholder="Marks"
                        value={subject.marksObtained}
                        onChange={(e) => handleSubjectChange(index, 'marksObtained', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500 sm:col-span-2"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={subject.maxMarks}
                        onChange={(e) => handleSubjectChange(index, 'maxMarks', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500 sm:col-span-2"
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
              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
                >
                  <FaSave aria-hidden="true" />
                  Save Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Confirmation for Delete All Results */}
      {isDeleteAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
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
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-rose-600 focus:ring-2 focus:ring-rose-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-rose-500 dark:focus:ring-rose-900/50"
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
                className="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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
      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500 dark:focus:border-indigo-500"
    />
  </div>
);

export default AdminDashboard;