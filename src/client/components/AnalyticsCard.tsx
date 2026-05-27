type AnalyticsCardProps = {
  label: string;
  value: string | number;
  detail: string;
  icon: string;
  tone: 'blue' | 'green' | 'red' | 'amber';
  darkMode: boolean;
};

const toneStyles = {
  blue: {
    icon: 'bg-blue-100 text-blue-800 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-200 dark:ring-blue-400/20',
    text: 'text-blue-700 dark:text-blue-300',
  },
  green: {
    icon: 'bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-400/20',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  red: {
    icon: 'bg-rose-100 text-rose-800 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/20',
    text: 'text-rose-700 dark:text-rose-300',
  },
  amber: {
    icon: 'bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-400/20',
    text: 'text-amber-700 dark:text-amber-300',
  },
};

export const AnalyticsCard = ({
  label,
  value,
  detail,
  icon,
  tone,
  darkMode,
}: AnalyticsCardProps) => (
  <div
    className={`group rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 ${
      darkMode
        ? 'border-white/10 bg-white/[0.06] shadow-black/20'
        : 'border-slate-300 bg-white shadow-sm shadow-slate-300/60 hover:border-slate-400 hover:shadow-lg hover:shadow-slate-300/70'
    }`}
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <p
          className={`text-sm font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}
        >
          {label}
        </p>
        <p className="mt-2 text-3xl font-black tracking-tight">{value}</p>
      </div>
      <div
        className={`grid h-11 w-11 place-items-center rounded-2xl text-lg ring-1 ${toneStyles[tone].icon}`}
      >
        {icon}
      </div>
    </div>
    <p className={`mt-4 text-sm font-semibold ${toneStyles[tone].text}`}>
      {detail}
    </p>
  </div>
);
