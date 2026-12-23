export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500 dark:text-slate-400">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-forest-200 border-t-forest-700 dark:border-forest-900 dark:border-t-forest-400" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card animate-pulse p-5">
      <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-4 h-8 w-16 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-3 h-3 w-32 rounded bg-slate-100 dark:bg-slate-800/70" />
    </div>
  );
}
