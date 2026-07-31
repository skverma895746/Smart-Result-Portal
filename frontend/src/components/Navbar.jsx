import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { 
  FaColumns, 
  FaGraduationCap, 
  FaSearch, 
  FaSignOutAlt, 
  FaUserShield, 
  FaSun, 
  FaMoon 
} from 'react-icons/fa';

const Navbar = () => {
  const navigate = useNavigate();
  const isAuthenticated = localStorage.getItem('isAdminAuthenticated') === 'true';

  // 1. Initial State से ही localStorage चेक करें
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  // 2. DOM अपडेट्स: <html> टैग पर class टोगल करेगा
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

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 transition-colors duration-200 print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        
        {/* Logo Section */}
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-950 dark:text-white transition hover:text-blue-700 dark:hover:text-blue-400">
          <span className="grid size-9 place-items-center rounded-lg bg-blue-700 text-white">
            <FaGraduationCap aria-hidden="true" />
          </span>
          <span>CT-Result Portal</span>
        </Link>
        
        {/* Navigation Links and Actions */}
        <div className="flex flex-wrap items-center gap-2">
          
          <Link to="/" className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white">
            <FaSearch aria-hidden="true" />
            <span>Search</span>
          </Link>

          {isAuthenticated ? (
            <>
              <Link to="/admin/dashboard" className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white">
                <FaColumns aria-hidden="true" />
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3 text-sm font-semibold text-white transition hover:bg-rose-700"
              >
                <FaSignOutAlt aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/admin/register"
                className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white"
              >
                Admin Register
              </Link>
              <Link
                to="/admin/login"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                <FaUserShield aria-hidden="true" />
                Admin Login
              </Link>
            </>
          )}

          {/* ☀️/🌙 Toggle Button */}
          <button
            onClick={toggleTheme}
            type="button"
            aria-label="Toggle Theme"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-400 transition hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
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