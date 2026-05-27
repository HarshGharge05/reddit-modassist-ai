type TabButtonProps = {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  darkMode: boolean;
};

export const TabButton = ({
  label,
  count,
  active,
  onClick,
  darkMode,
}: TabButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`min-h-11 rounded-xl px-4 py-2.5 text-sm font-bold transition duration-300 hover:-translate-y-0.5 ${
      active
        ? darkMode
          ? 'bg-white text-slate-950 shadow-lg shadow-white/10'
          : 'bg-slate-950 text-white shadow-lg shadow-slate-950/20'
        : darkMode
          ? 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1] hover:text-white'
          : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-orange-50 hover:text-slate-950 hover:ring-orange-200'
    }`}
  >
    <span>{label}</span>
    <span
      className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
        active
          ? darkMode
            ? 'bg-slate-950/10 text-slate-950'
            : 'bg-white/20 text-white ring-1 ring-white/25'
          : darkMode
            ? 'bg-white/10'
            : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
      }`}
    >
      {count}
    </span>
  </button>
);
