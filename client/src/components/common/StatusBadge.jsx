import { STATUS_STYLES } from '../../utils/constants';

export function StatusBadge({ status, showDot = true, className = '' }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Fresh;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.badge} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />}
      {status}
    </span>
  );
}
