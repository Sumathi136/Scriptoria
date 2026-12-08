export default function FeatureCard({ icon: Icon, title, description, badge, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`group rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 transition-all duration-300 hover:border-amber-500/40 hover:bg-zinc-900 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
          {Icon && <Icon className="w-5 h-5 text-amber-400" />}
        </div>
        {badge && (
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
            {badge}
          </span>
        )}
      </div>
      <h3 className="text-base font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
        {title}
      </h3>
      <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{description}</p>
    </div>
  );
}
