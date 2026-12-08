import { Clapperboard, Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Clapperboard className="w-5 h-5 text-zinc-950" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-wider text-zinc-100 group-hover:text-amber-400 transition-colors">
              SCRIPTORIA
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300">
          <a href="/#features" className="hover:text-amber-400 transition-colors">
            Features
          </a>
          <a href="/#workflow" className="hover:text-amber-400 transition-colors">
            Workflow
          </a>
          <a href="/#modules" className="hover:text-amber-400 transition-colors">
            Studio Modules
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <span className="text-xs text-zinc-400 mr-1">Hi, {user?.name}</span>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                Studio Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 hover:text-zinc-100 hover:bg-zinc-900 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold transition-colors shadow-lg shadow-amber-500/15"
              >
                Start Free
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg text-zinc-300 hover:bg-zinc-900"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-zinc-950 px-4 py-4 space-y-3">
          <a
            href="/#features"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-zinc-300 hover:text-amber-400"
          >
            Features
          </a>
          <a
            href="/#workflow"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-zinc-300 hover:text-amber-400"
          >
            Workflow
          </a>
          <a
            href="/#modules"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-zinc-300 hover:text-amber-400"
          >
            Studio Modules
          </a>
          <div className="pt-3 border-t border-zinc-800 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm"
                >
                  Studio Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl border border-zinc-800 text-zinc-300 text-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl border border-zinc-800 text-zinc-200 text-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm"
                >
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
