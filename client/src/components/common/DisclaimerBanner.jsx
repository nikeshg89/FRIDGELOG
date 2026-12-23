import { Info } from 'lucide-react';

export function DisclaimerBanner({ text, compact = false }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-forest-200/70 bg-forest-50/70 text-forest-900 dark:border-forest-900/70 dark:bg-forest-950/40 dark:text-forest-200 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs leading-relaxed'
      }`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
      <p>{text}</p>
    </div>
  );
}
