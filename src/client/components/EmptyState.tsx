type EmptyStateProps = {
  icon: string;
  title: string;
  description: string;
  darkMode: boolean;
};

export const EmptyState = ({
  icon,
  title,
  description,
  darkMode,
}: EmptyStateProps) => (
  <div
    className={`rounded-2xl border p-10 text-center transition ${
      darkMode
        ? 'border-white/10 bg-white/[0.05] text-white shadow-black/30'
        : 'border-slate-300 bg-white text-slate-950 shadow-sm shadow-slate-300/60'
    }`}
  >
    <div className="text-5xl">{icon}</div>
    <h2 className="mt-5 text-2xl font-black tracking-tight">{title}</h2>
    <p
      className={`mx-auto mt-3 max-w-md text-sm leading-6 ${
        darkMode ? 'text-slate-300' : 'text-slate-700'
      }`}
    >
      {description}
    </p>
  </div>
);
