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
    <div className="mx-auto grid min-h-[calc(100vh-120px)] max-w-6xl place-items-center">
      <div className="grid w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-[1fr_1.05fr]">
        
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
          <div className="relative z-10 inline-flex size-12 items-center justify-center rounded-lg bg-blue-600 shadow-md">
            <FaUserShield className="text-xl" aria-hidden="true" />
          </div>

          <div className="relative z-10 mt-auto">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-300">Admin Access</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight">Manage results with a focused, secure workspace.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-200">
              Rajkiya Engineering College Bijnor — Add, edit, and review student marks from one clean dashboard.
            </p>
          </div>
        </section>

        {/* Right Form Side */}
        <section className="p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 md:hidden">
              <FaUserShield aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Admin Login</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to open the result dashboard.</p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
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
                  className="w-full bg-transparent text-sm text-slate-900 outline-none dark:text-white dark:placeholder-slate-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 text-sm font-semibold text-white transition hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <FaSignInAlt aria-hidden="true" />
              Sign In
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
            New admin?{' '}
            <Link to="/admin/register" className="font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
              Create account
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default AdminLogin;