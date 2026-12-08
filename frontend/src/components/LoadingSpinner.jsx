import { Film } from 'lucide-react';

export default function LoadingSpinner({ label = 'Generating...', size = 'md' }) {
  const sizes = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-6">
      <div className="relative flex items-center justify-center">
        <div
          className={`${sizes[size] || sizes.md} animate-spin rounded-full border-2 border-zinc-800 border-t-amber-500`}
        />
        <Film className="w-3.5 h-3.5 text-amber-400 absolute" />
      </div>
      {label && <p className="text-sm text-zinc-400 animate-pulse">{label}</p>}
    </div>
  );
}
