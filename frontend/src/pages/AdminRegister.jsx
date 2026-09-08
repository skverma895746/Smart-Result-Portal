import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { FaGraduationCap, FaLock, FaShieldAlt, FaUserPlus, FaUserShield } from 'react-icons/fa';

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
      await api.post(`/admin/register`, { username, password });
      setSuccess('Admin registered successfully. Redirecting to login...');
      setTimeout(() => navigate('/admin/login'), 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-200px)] max-w-6xl place-items-center">
      <div className="grid w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md shadow-slate-200/50 transition-colors duration-200 dark:border-white/10 dark:bg-[#0b1120] dark:shadow-none md:grid-cols-[1.05fr_1fr]">

        {/* Left Branding Side */}
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-violet-950 via-[#0b1120] to-fuchsia-950 p-8 text-white md:flex md:min-h-[520px] md:flex-col md:items-center md:justify-center md:gap-6 md:text-center">
          <div className="glow-orb -left-16 -top-16 size-56 bg-violet-500/30" />
          <div className="glow-orb -bottom-16 -right-10 size-64 bg-fuchsia-500/25" />

          <div className="relative mx-auto grid size-24 place-items-center rounded-full border-4 border-white/10 bg-gradient-to-br from-violet-600 to-fuchsia-600 shadow-lg shadow-violet-600/30">
            <FaGraduationCap className="text-4xl" aria-hidden="true" />
          </div>

          <div className="relative">
            <h1 className="text-xl font-extrabold leading-snug">
              Rajkiya Engineering College
              <br />
              Bijnor
            </h1>
            <p className="mt-3 text-sm font-semibold uppercase tracking-widest text-violet-300">Create Admin</p>
            <p className="mt-3 max-w-xs text-sm leading-6 text-slate-300">
              Register an admin account, then sign in to manage student results.
            </p>
          </div>
        </section>

        {/* Right Form Side */}
        <section className="p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300 md:hidden">
              <FaUserPlus aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Admin Register</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create a new admin account.</p>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              <FaShieldAlt className="shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              {success}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">Username</label>
              <div className="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:border-indigo-500">
                <FaUserShield className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">Password</label>
              <div className="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:border-indigo-500">
                <FaLock className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">Confirm Password</label>
              <div className="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:border-indigo-500">
                <FaLock className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:shadow-violet-600/40 hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <FaUserPlus aria-hidden="true" />
              {loading ? 'Creating...' : 'Create Admin'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
            Already registered?{' '}
            <Link to="/admin/login" className="font-semibold text-indigo-700 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default AdminRegister;
