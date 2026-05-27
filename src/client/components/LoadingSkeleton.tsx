type LoadingSkeletonProps = {
  darkMode: boolean;
};

export const LoadingSkeleton = ({ darkMode }: LoadingSkeletonProps) => (
  <div className="space-y-4">
    {[1, 2, 3].map((item) => (
      <div
        key={item}
        className={`overflow-hidden rounded-2xl border p-6 ${
          darkMode
            ? 'border-white/10 bg-white/[0.05]'
            : 'border-slate-300 bg-white shadow-sm shadow-slate-300/60'
        }`}
      >
        <div className="animate-shimmer space-y-5">
          <div
            className={`h-6 w-3/4 rounded ${darkMode ? 'bg-white/10' : 'bg-slate-300'}`}
          />
          <div
            className={`h-4 w-1/3 rounded ${darkMode ? 'bg-white/10' : 'bg-slate-300'}`}
          />
          <div className="space-y-3">
            <div
              className={`h-4 rounded ${darkMode ? 'bg-white/10' : 'bg-slate-300'}`}
            />
            <div
              className={`h-4 w-5/6 rounded ${darkMode ? 'bg-white/10' : 'bg-slate-300'}`}
            />
          </div>
          <div className="flex gap-3">
            <div
              className={`h-11 w-32 rounded-xl ${darkMode ? 'bg-white/10' : 'bg-emerald-100'}`}
            />
            <div
              className={`h-11 w-32 rounded-xl ${darkMode ? 'bg-white/10' : 'bg-rose-100'}`}
            />
          </div>
        </div>
      </div>
    ))}
  </div>
);
