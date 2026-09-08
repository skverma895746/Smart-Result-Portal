import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import {
  FaColumns,
  FaGraduationCap,
  FaHome,
  FaSearch,
  FaSignOutAlt,
  FaUserShield,
  FaSun,
  FaMoon
} from 'react-icons/fa';

const Navbar = () => {
  const navigate = useNavigate();
  const isAuthenticated = localStorage.getItem('isAdminAuthenticated') === 'true';

  // Theme defaults to "dark" to match the CT-Result Portal reference design
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const handleLogout = async () => {
    try {
      await api.post('/admin/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('isAdminAuthenticated');
      localStorage.removeItem('adminUser');
      navigate('/admin/login');
    }
  };

  const linkClass = ({ isActive }) =>
    `inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-950 dark:hover:text-white'
    }`;

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-[#05070f]/95 transition-colors duration-200 print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">

        {/* Logo Section */}
        <Link
          to="/"
          className="flex items-center gap-2 text-lg font-bold text-slate-950 dark:text-white transition hover:opacity-80"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/30">
            <FaGraduationCap aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span>CT-Result Portal</span>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">Rajkiya Engineering College, Bijnor</span>
          </span>
        </Link>

        {/* Navigation Links and Actions */}
        <div className="flex flex-wrap items-center gap-2">

          <NavLink to="/" end className={linkClass}>
            <FaHome aria-hidden="true" />
            <span>Home</span>
          </NavLink>

          <NavLink to="/search" className={linkClass}>
            <FaSearch aria-hidden="true" />
            <span>Search Result</span>
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/admin/dashboard" className={linkClass}>
                <FaColumns aria-hidden="true" />
                Dashboard
              </NavLink>
              <button
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-95"
              >
                <FaSignOutAlt aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/admin/register" className={linkClass}>
                Admin Register
              </NavLink>
              <Link
                to="/admin/login"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-95"
              >
                <FaUserShield aria-hidden="true" />
                Admin Login
              </Link>
            </>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            type="button"
            aria-label="Toggle Theme"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-amber-400 transition hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 cursor-pointer"
          >
            {theme === 'dark' ? (
              <FaSun className="size-4" />
            ) : (
              <FaMoon className="size-4 text-slate-700" />
            )}
          </button>

        </div>
      </div>
    </nav>
  );
};

export default Navbar;
