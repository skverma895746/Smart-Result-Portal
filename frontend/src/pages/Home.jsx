import { Link } from 'react-router-dom';
import {
  FaArrowRight,
  FaBolt,
  FaCheckCircle,
  FaGraduationCap,
  FaMousePointer,
  FaShieldAlt,
  FaUserShield,
} from 'react-icons/fa';

const features = [
  { icon: FaBolt, label: 'Fast & Secure' },
  { icon: FaMousePointer, label: 'Easy to Use' },
  { icon: FaCheckCircle, label: '100% Accurate' },
];

export default function Home() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-200px)] max-w-7xl flex-col justify-center">
      <div className="relative grid gap-8 overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-md shadow-slate-200/50 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#0b1120] dark:via-[#0a0f1e] dark:to-[#0d0a1f] dark:shadow-none sm:p-10 md:grid-cols-2 md:items-center lg:p-14">

        {/* Decorative glow accents (dark mode) */}
        <div className="glow-orb -left-24 -top-24 hidden size-72 bg-indigo-600/30 dark:block" />
        <div className="glow-orb -bottom-24 right-0 hidden size-80 bg-violet-600/25 dark:block" />

        {/* Left: Copy */}
        <div className="relative">
          <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            Welcome to
          </span>

          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-5xl">
            Rajkiya Engineering
            <br />
            <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
              College, Bijnor
            </span>
          </h1>

          <p className="mt-4 text-lg font-semibold text-slate-800 dark:text-slate-200">CT Result Portal</p>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
            Check your internal assessment marks, stay updated with your academic performance.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/search"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 hover:brightness-105 active:scale-[0.98]"
            >
              <FaGraduationCap aria-hidden="true" />
              Enter Student Portal
              <FaArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
            >
              <FaUserShield aria-hidden="true" />
              Admin Login
            </Link>
          </div>

          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3">
            {features.map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                <Icon className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* Right: College emblem card */}
        <div className="relative flex items-center justify-center">
          <div className="glow-orb size-64 bg-indigo-500/20 dark:bg-indigo-500/25" />
          <div className="relative w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60 dark:border-white/10 dark:bg-white/5 dark:shadow-none dark:backdrop-blur">
            <div className="mx-auto grid size-24 place-items-center rounded-full border-4 border-indigo-100 bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30 dark:border-indigo-500/20">
              <FaGraduationCap className="text-4xl" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-lg font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
              Rajkiya Engineering College
              <br />
              Bijnor
            </h2>
            <p className="mt-3 text-sm italic text-slate-500 dark:text-slate-400">"Knowledge Builds Future"</p>
            <div className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <FaShieldAlt aria-hidden="true" />
              Official Result Portal
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}