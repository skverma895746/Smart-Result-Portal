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
    <div className="mx-auto grid min-h-[calc(100vh-120px)] max-w-6xl place-items-center">
      <div className="grid w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-[1.05fr_1fr]">
        
        {/* 🟢 Left Branding Side (REC Bijnor Background Image) */}
        <section className="relative hidden p-8 text-white md:flex md:flex-col md:justify-between overflow-hidden min-h-[480px]">
          {/* Background Image with Fallback */}
          <img 
            src="recb.png" 
            alt="Rajkiya Engineering College Bijnor"
            onError={(e) => {
              e.target.onerror = null; 
              e.target.src = "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=1200&auto=format&fit=crop";
            }}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          />

          {/* Dark Overlay for Text Readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-blue-950/80 to-slate-950/60" />

          {/* Content Overlay */}
          <div className="relative z-10 inline-flex size-12 items-center justify-center rounded-lg bg-emerald-500 shadow-md">
            <FaUserPlus className="text-xl" aria-hidden="true" />
          </div>

          <div className="relative z-10 mt-auto">
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-300">Create Admin</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight">Set up access for result management.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-200">
              Rajkiya Engineering College Bijnor — Register an admin account, then sign in to manage student results.
            </p>
          </div>
        </section>

        {/* Right Form Side */}
        <section className="p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 md:hidden">
              <FaUserPlus aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Admin Register</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create a new admin account.</p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              {success}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">Username</label>
              <div className="flex h-11 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-blue-500 dark:focus-within:ring-blue-900/50">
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
              <div className="flex h-11 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-blue-500 dark:focus-within:ring-blue-900/50">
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
              <div className="flex h-11 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-blue-500 dark:focus-within:ring-blue-900/50">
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
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-400 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:disabled:bg-slate-700"
            >
              <FaUserPlus aria-hidden="true" />
              {loading ? 'Creating...' : 'Create Admin'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
            Already registered?{' '}
            <Link to="/admin/login" className="font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default AdminRegister;