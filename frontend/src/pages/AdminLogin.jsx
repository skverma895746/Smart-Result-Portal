import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { FaLock, FaSignInAlt, FaUserShield } from 'react-icons/fa';

const AdminLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await api.post('/admin/login', { username, password });
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }

      localStorage.setItem('isAdminAuthenticated', 'true');
      localStorage.setItem('adminUser', JSON.stringify({ username: response.data.username }));
      
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-200px)] max-w-6xl place-items-center">
      <div className="grid w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md shadow-slate-200/50 transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none md:grid-cols-[1fr_1.05fr]">
        
        {/* Left Branding Side */}
        <section className="relative hidden p-8 text-white md:flex md:flex-col md:justify-between overflow-hidden min-h-[480px]">
          <img 
            src="/recb1.png" 
            alt="Rajkiya Engineering College Bijnor"
            onError={(e) => {
              e.target.onerror = null; 
              e.target.src = "/recb1.png";
            }}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-indigo-950 via-indigo-950/80 to-indigo-950/50" />

          <div className="relative z-10 inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 shadow-lg shadow-indigo-600/30">
            <FaUserShield className="text-xl" aria-hidden="true" />
          </div>

          <div className="relative z-10 mt-auto">
            <p className="text-sm font-semibold uppercase tracking-widest text-violet-300">Admin Access</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight">Manage results with a focused, secure workspace.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-200">
              Rajkiya Engineering College Bijnor — Add, edit, and review student marks from one clean dashboard.
            </p>
          </div>
        </section>

        {/* Right Form Side */}
        <section className="p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300 md:hidden">
              <FaUserShield aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Admin Login</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to open the result dashboard.</p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">Username</label>
              <div className="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-indigo-500">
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
              <div className="flex h-11 items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-indigo-500">
                <FaLock className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
            >
              <FaSignInAlt aria-hidden="true" />
              Sign In
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
            New admin?{' '}
            <Link to="/admin/register" className="font-semibold text-indigo-700 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">
              Create account
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default AdminLogin;