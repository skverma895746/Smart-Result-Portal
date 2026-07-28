import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { FaColumns, FaGraduationCap, FaSearch, FaSignOutAlt, FaUserShield } from 'react-icons/fa';

const Navbar = () => {
  const navigate = useNavigate();
  const isAuthenticated = localStorage.getItem('isAdminAuthenticated') === 'true';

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
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-950 transition hover:text-blue-700">
        <span className="grid size-9 place-items-center rounded-lg bg-blue-700 text-white">
          <FaGraduationCap aria-hidden="true" />
        </span>
        <span>Result Portal</span>
      </Link>
      
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/" className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950">
          <FaSearch aria-hidden="true" />
          <span>Search</span>
        </Link>
        {isAuthenticated ? (
          <>
            <Link to="/admin/dashboard" className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950">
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
              className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
            >
            Admin  Register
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
      </div>
      </div>
    </nav>
  );
};

export default Navbar;
