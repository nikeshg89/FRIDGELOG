import { AlertCircle, RefreshCw } from 'lucide-react';

export function ErrorState({ message = 'Unable to load data.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200/80 bg-red-50/50 px-6 py-10 text-center dark:border-red-900/50 dark:bg-red-950/20">
      <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
      <h3 className="mt-3 text-sm font-semibold text-red-900 dark:text-red-200">
        Something went wrong
      </h3>
      <p className="mt-1 max-w-md text-sm text-red-700/90 dark:text-red-300/90">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      )}
    </div>
  );
}
