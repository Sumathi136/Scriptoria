import { Clapperboard } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Clapperboard,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-amber-400" />
      </div>
      <h3 className="text-lg font-semibold text-zinc-100">{title}</h3>
      {description && <p className="text-sm text-zinc-400 max-w-md mt-2">{description}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-5 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
