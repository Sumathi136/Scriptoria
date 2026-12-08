import {
  ArrowRight,
  CalendarDays,
  Clapperboard,
  FileText,
  Film,
  LogIn,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const PILLARS = [
  { icon: FileText, title: 'Generate Screenplays' },
  { icon: Users, title: 'Create Character Profiles' },
  { icon: CalendarDays, title: 'Plan Production' },
  { icon: Zap, title: 'Boost Creativity' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070514] text-slate-100 flex flex-col">
      {/* Hero Section */}
      <div
        className="relative min-h-screen flex flex-col justify-between overflow-hidden"
        style={{
          backgroundImage: "url('/images/studio-bg.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#070514]/90 via-[#070514]/65 to-[#0d0824]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070514]/90 via-transparent to-[#070514]/60" />

        {/* Top Navigation */}
        <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-md shadow-violet-900/40">
              <Clapperboard className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-wider text-white block leading-none">
                SCRIPTORIA
              </span>
              <span className="text-[11px] text-violet-300/80 tracking-wide">
                Dream • Plan • Create
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-2 bg-[#0e0b22]/80 border border-violet-500/20 rounded-full px-3 py-1.5 backdrop-blur-md">
            <a
              href="#home"
              className="px-4 py-1.5 rounded-full bg-violet-600/25 text-violet-200 text-xs font-semibold"
            >
              Home
            </a>
            <a
              href="#features"
              className="px-4 py-1.5 rounded-full text-slate-300 hover:text-white text-xs font-medium transition-colors"
            >
              Features
            </a>
            <a
              href="#about"
              className="px-4 py-1.5 rounded-full text-slate-300 hover:text-white text-xs font-medium transition-colors"
            >
              About
            </a>
          </nav>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold shadow-md shadow-violet-900/30 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Login
          </Link>
        </header>

        {/* Hero Content */}
        <section id="home" className="relative z-10 max-w-7xl w-full mx-auto px-6 py-12 md:py-16">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              GenAI • Film • Creativity
            </div>

            <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-none font-display">
              <span className="text-white">SCRIPT</span>
              <span className="text-violet-400">ORIA</span>
            </h1>

            <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 leading-snug">
              Generative AI-Powered{' '}
              <span className="text-violet-400">Film</span> Pre-Production System
            </h2>

            <p className="text-base text-slate-300 max-w-xl leading-relaxed">
              This AI-powered application supports filmmakers by generating screenplays,
              character profiles, and production plans from simple ideas. It streamlines the
              pre-production process and enhances creative productivity.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-violet-950/50 transition-all"
              >
                <Film className="w-4 h-4" />
                Start Creating
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Bottom 4 Feature Pillars */}
        <section id="features" className="relative z-10 max-w-7xl w-full mx-auto px-6 pb-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-violet-500/15 pt-6">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 rounded-xl bg-[#0e0b22]/70 border border-violet-500/15 px-4 py-3 backdrop-blur-sm"
                >
                  <div className="w-9 h-9 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-300 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-200">
                    {item.title}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer
        id="about"
        className="border-t border-violet-500/10 py-6 px-6 text-center text-xs text-slate-500 bg-[#070514]"
      >
        SCRIPTORIA — Dream • Plan • Create • Generative AI Film Pre-Production System
      </footer>
    </div>
  );
}
