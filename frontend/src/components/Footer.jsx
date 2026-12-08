import { Clapperboard } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-zinc-950 text-zinc-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <Clapperboard className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <p className="font-display text-sm font-bold text-zinc-200 tracking-wider">SCRIPTORIA</p>
            <p className="text-xs text-zinc-500">Your Story. Our Intelligence. — From Imagination to Production.</p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs">
          <Link to="/dashboard" className="hover:text-amber-400 transition-colors">
            Dashboard
          </Link>
          <Link to="/projects/new" className="hover:text-amber-400 transition-colors">
            New Project
          </Link>
          <Link to="/login" className="hover:text-amber-400 transition-colors">
            Sign In
          </Link>
        </div>

        <p className="text-xs text-zinc-600">
          © {new Date().getFullYear()} Scriptoria AI Studio. Phase 1 Frontend Build.
        </p>
      </div>
    </footer>
  );
}
