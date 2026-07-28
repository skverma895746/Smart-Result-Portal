import { useState, useEffect } from 'react';
import api from '../api/axios';
import { FaEdit, FaPlus, FaSave, FaSearch, FaTimes, FaTrash } from 'react-icons/fa';

const emptySubject = { subjectCode: '', subjectName: '', marksObtained: '', maxMarks: 30 };

const AdminDashboard = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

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
      const response = await api.get(`${import.meta.env.VITE_API_BASE_URL}/api/admin/results`);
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
      setExamName(result.examName);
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

  return (
    <div className="mx-auto max-w-7xl">
      <section className="mb-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Admin Dashboard</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-950 sm:text-3xl">Manage Student Results</h1>
            <p className="mt-1 text-sm text-slate-500">Create, update, search, and remove exam records.</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[420px]">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Records</p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{results.length}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Branches</p>
              <p className="mt-1 text-2xl font-bold text-emerald-950">{new Set(results.map((item) => item.branch)).size}</p>
            </div>
            <div className="col-span-2 rounded-lg bg-amber-50 p-3 sm:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Exams</p>
              <p className="mt-1 text-2xl font-bold text-amber-950">{new Set(results.map((item) => item.examName)).size}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex h-11 w-full items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 sm:max-w-sm">
            <FaSearch className="text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roll, name, exam, branch"
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <button
            onClick={() => openModal()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            <FaPlus aria-hidden="true" />
            Add Result
          </button>
        </div>

        {error && <div className="m-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading results...</p>
        ) : filteredResults.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No results found.</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                    <th className="px-4 py-3">Roll No</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Exam</th>
                    <th className="px-4 py-3">Branch / Sem</th>
                    <th className="px-4 py-3">Total Marks</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResults.map((result) => (
                    <tr key={result._id} className="transition hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-900">{result.rollNumber}</td>
                      <td className="px-4 py-3 text-slate-700">{result.studentName}</td>
                      <td className="px-4 py-3 text-slate-600">{result.examName}</td>
                      <td className="px-4 py-3 text-slate-600">{result.branch} (Sem {result.semester})</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{result.totalMarks} / {result.outOf}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openModal(result)}
                            className="inline-flex size-9 items-center justify-center rounded-lg bg-amber-500 text-white transition hover:bg-amber-600"
                            title="Edit result"
                            aria-label="Edit result"
                          >
                            <FaEdit aria-hidden="true" />
                          </button>
                          <button
                            onClick={() => handleDelete(result._id)}
                            className="inline-flex size-9 items-center justify-center rounded-lg bg-rose-600 text-white transition hover:bg-rose-700"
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

            <div className="grid gap-3 p-4 md:hidden">
              {filteredResults.map((result) => (
                <article key={result._id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{result.rollNumber}</p>
                      <h2 className="mt-1 text-base font-bold text-slate-950">{result.studentName}</h2>
                    </div>
                    <p className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{result.examName}</p>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Branch / Sem</p>
                      <p className="font-semibold text-slate-900">{result.branch} (Sem {result.semester})</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Total Marks</p>
                      <p className="font-semibold text-slate-900">{result.totalMarks} / {result.outOf}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => openModal(result)}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 text-sm font-semibold text-white transition hover:bg-amber-600"
                    >
                      <FaEdit aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(result._id)}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-rose-600 text-sm font-semibold text-white transition hover:bg-rose-700"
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

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">{editingId ? 'Update Record' : 'New Record'}</p>
                <h2 className="text-lg font-bold text-slate-950">{editingId ? 'Edit Result' : 'Add Student Result'}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close modal"
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Student Name" value={studentName} onChange={setStudentName} />
                <Field label="Roll Number" value={rollNumber} onChange={setRollNumber} />
                <Field label="Exam Name" value={examName} onChange={setExamName} placeholder="e.g. CT-1" />
                <Field label="Branch" value={branch} onChange={setBranch} placeholder="e.g. CSE" />
                <Field label="Semester" type="number" value={semester} onChange={setSemester} />
              </div>

              <div className="border-t border-slate-200 pt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <label className="text-sm font-bold text-slate-800">Subjects and Marks</label>
                  <button
                    type="button"
                    onClick={addSubjectField}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-100 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                  >
                    <FaPlus aria-hidden="true" />
                    Subject
                  </button>
                </div>

                <div className="space-y-3">
                  {subjects.map((subject, index) => (
                    <div key={index} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12">
                      <input
                        type="text"
                        placeholder="Code"
                        value={subject.subjectCode}
                        onChange={(e) => handleSubjectChange(index, 'subjectCode', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:col-span-3"
                      />
                      <input
                        type="text"
                        placeholder="Subject name"
                        value={subject.subjectName}
                        onChange={(e) => handleSubjectChange(index, 'subjectName', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:col-span-4"
                      />
                      <input
                        type="number"
                        placeholder="Marks"
                        value={subject.marksObtained}
                        onChange={(e) => handleSubjectChange(index, 'marksObtained', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:col-span-2"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={subject.maxMarks}
                        onChange={(e) => handleSubjectChange(index, 'maxMarks', e.target.value)}
                        required
                        className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:col-span-2"
                      />
                      {subjects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSubjectField(index)}
                          className="inline-flex h-10 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50 sm:col-span-1"
                          aria-label="Remove subject"
                        >
                          <FaTimes aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  <FaSave aria-hidden="true" />
                  Save Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const Field = ({ label, value, onChange, type = 'text', placeholder = '' }) => (
  <div>
    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      placeholder={placeholder}
      className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
    />
  </div>
);

export default AdminDashboard;
