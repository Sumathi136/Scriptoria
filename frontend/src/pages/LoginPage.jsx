import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clapperboard,
  Sparkles,
  UserPlus,
  Users,
  Zap,
  LogIn,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import FormInput from '../components/FormInput';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const HIGHLIGHTS = [
  { icon: Sparkles, label: 'Generate Screenplays' },
  { icon: Users, label: 'Create Characters' },
  { icon: CalendarDays, label: 'Plan Production' },
  { icon: Zap, label: 'Boost Creativity' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(1);
  const [resetError, setResetError] = useState('');

  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ email, password });
      addToast('Signed in to Scriptoria Studio.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setResetError('');
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail });
      setResetCode(res.data.resetCode || '');
      setResetStep(2);
      addToast(res.data.message || 'Check your email for the reset code.', 'info');
    } catch (err) {
      setResetError(err.response?.data?.error || 'Could not generate reset code.');
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setResetError('');
    try {
      await api.post('/auth/reset-password', { resetCode, newPassword });
      addToast('Password reset! Please sign in with your new password.', 'success');
      setForgotOpen(false);
      setResetStep(1);
      setEmail(resetEmail);
      setPassword('');
    } catch (err) {
      setResetError(err.response?.data?.error || 'Password reset failed.');
    }
  };

  return (
    <div
      className="min-h-screen text-slate-100 flex relative overflow-hidden"
      style={{
        backgroundImage: "url('/images/login-reel.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-[#070514]/85 via-[#0b0720]/70 to-[#070514]/85" />

      {/* Left Studio Info Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative z-10 flex-col justify-between p-12">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-violet-300 transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <div className="space-y-6 max-w-lg">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-md shadow-violet-900/40">
              <Clapperboard className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-2xl tracking-wider text-white block leading-none">
                SCRIPTORIA
              </span>
              <span className="text-xs text-violet-300/80 tracking-wide">
                Dream • Plan • Create
              </span>
            </div>
          </div>

          <h2 className="text-3xl font-bold text-white leading-snug">
            Generative AI-Powered{' '}
            <span className="text-violet-400">Film</span> Pre-Production System
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed border-l-2 border-violet-500/50 pl-4">
            Turn your ideas into cinematic stories. Generate screenplays, character profiles,
            and production plans with the power of AI.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl bg-[#0e0b22]/75 border border-violet-500/20 px-3.5 py-2.5"
                >
                  <Icon className="w-4 h-4 text-violet-400 shrink-0" />
                  <span className="text-xs font-medium text-slate-200">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-sm italic text-violet-300/80">
          Your Story... Our AI Magic...
        </p>
      </div>

      {/* Right Login Card */}
      <div className="w-full lg:w-1/2 relative z-10 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-violet-500/25 bg-[#0e0b22]/85 backdrop-blur-md p-8 shadow-2xl shadow-black/60">
          <div className="text-center mb-6">
            <div className="w-11 h-11 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center mx-auto mb-3">
              <Clapperboard className="w-5 h-5 text-violet-400" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              Welcome to <span className="text-violet-400">SCRIPTORIA</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">Login to continue your creative journey</p>
          </div>

          {/* Login / Register Switch */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070514]/80 border border-violet-500/20 mb-5">
            <div className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold">
              <LogIn className="w-3.5 h-3.5" />
              Login
            </div>
            <Link
              to="/register"
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-slate-400 hover:text-white text-xs font-semibold transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register
            </Link>
          </div>

          <ErrorMessage message={error} />

          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              required
            />
            <FormInput
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetStep(1);
                  setResetError('');
                  setForgotOpen(true);
                }}
                className="text-xs text-violet-400 hover:text-violet-300 cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-violet-950/50"
            >
              {loading ? 'Signing In...' : 'Login'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-violet-400 hover:text-violet-300 font-semibold">
              Register here →
            </Link>
          </p>
        </div>
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Your Password"
      >
        <ErrorMessage message={resetError} />
        {resetStep === 1 ? (
          <form onSubmit={handleRequestReset} className="space-y-4 mt-2">
            <p className="text-xs text-slate-400">
              Enter your account email address to receive a password reset code.
            </p>
            <FormInput
              label="Account Email"
              name="resetEmail"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              required
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm cursor-pointer"
            >
              Send Reset Code
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset} className="space-y-4 mt-2">
            <FormInput
              label="Reset Code"
              name="resetCode"
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              required
            />
            <FormInput
              label="New Password"
              name="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 chars, upper, lower & number"
              required
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm cursor-pointer"
            >
              Update Password
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
