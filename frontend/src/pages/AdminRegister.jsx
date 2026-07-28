import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { FaLock, FaUserPlus, FaUserShield } from 'react-icons/fa';

const AdminRegister = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await api.post(`${import.meta.env.VITE_API_BASE_URL}/api/admin/register`, { username, password });
      setSuccess('Admin registered successfully. Redirecting to login...');
      setTimeout(() => navigate('/admin/login'), 900);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-120px)] max-w-6xl place-items-center">
      <div className="grid w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:grid-cols-[1.05fr_1fr]">
        <section className="hidden bg-blue-950 p-8 text-white md:flex md:flex-col md:justify-between">
          <div className="inline-flex size-12 items-center justify-center rounded-lg bg-emerald-500">
            <FaUserPlus className="text-xl" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-200">Create Admin</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight">Set up access for result management.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-blue-100">
              Register an admin account, then sign in to manage student results.
            </p>
          </div>
        </section>

        <section className="p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 md:hidden">
              <FaUserPlus aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-slate-950">Admin Register</h2>
            <p className="mt-1 text-sm text-slate-500">Create a new admin account.</p>
          </div>

          {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          {success && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Username</label>
              <div className="flex h-11 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                <FaUserShield className="text-slate-400" aria-hidden="true" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password</label>
              <div className="flex h-11 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                <FaLock className="text-slate-400" aria-hidden="true" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm Password</label>
              <div className="flex h-11 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                <FaLock className="text-slate-400" aria-hidden="true" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              <FaUserPlus aria-hidden="true" />
              {loading ? 'Creating...' : 'Create Admin'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/admin/login" className="font-semibold text-blue-700 hover:text-blue-800">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default AdminRegister;
