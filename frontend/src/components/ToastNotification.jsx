import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: 'border-emerald-500/40 bg-zinc-900/95 text-emerald-200',
  error: 'border-rose-500/40 bg-zinc-900/95 text-rose-200',
  warning: 'border-amber-500/40 bg-zinc-900/95 text-amber-200',
  info: 'border-zinc-700 bg-zinc-900/95 text-zinc-100',
};

const ICONS = {
  success: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
  error: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
  warning: <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />,
  info: <Info className="w-5 h-5 text-amber-400 shrink-0" />,
};

export default function ToastNotification({ message, type = 'info', onClose }) {
  return (
    <div
      role="alert"
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all ${
        STYLES[type] || STYLES.info
      }`}
    >
      {ICONS[type] || ICONS.info}
      <p className="text-sm leading-snug flex-1">{message}</p>
      {onClose && (
        <button
          onClick={onClose}
          className="text-zinc-400 hover:text-zinc-100 transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
