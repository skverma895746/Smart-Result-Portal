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
      // Hits POST /api/admin/login
      const response = await api.post('/admin/login', { username, password });
      
      // Save JWT token for Mobile / Cross-Site requests (Axios Interceptor reads this)
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }

      // Store user state in localStorage for UI synchronization
      localStorage.setItem('isAdminAuthenticated', 'true');
      localStorage.setItem('adminUser', JSON.stringify({ username: response.data.username }));
      
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-120px)] max-w-6xl place-items-center">
      <div className="grid w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:grid-cols-[1fr_1.05fr]">
        <section className="hidden bg-slate-950 p-8 text-white md:flex md:flex-col md:justify-between">
          <div className="inline-flex size-12 items-center justify-center rounded-lg bg-blue-600">
            <FaUserShield className="text-xl" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-200">Admin Access</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight">Manage results with a focused, secure workspace.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
              Add, edit, and review student marks from one clean dashboard.
            </p>
          </div>
        </section>

        <section className="p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700 md:hidden">
              <FaUserShield aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-slate-950">Admin Login</h2>
            <p className="mt-1 text-sm text-slate-500">Sign in to open the result dashboard.</p>
          </div>

        {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-4">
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
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            <FaSignInAlt aria-hidden="true" />
            Sign In
          </button>
        </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            New admin?{' '}
            <Link to="/admin/register" className="font-semibold text-blue-700 hover:text-blue-800">
              Create account
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default AdminLogin;