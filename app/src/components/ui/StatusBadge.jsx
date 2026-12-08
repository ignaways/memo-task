import useStatuses from "../../hooks/useStatuses";

export default function StatusBadge({ status, className = "" }) {
  const { getColumn, label } = useStatuses();
  const column = getColumn(status);
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${column.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${column.dot}`} />
      {label(status)}
    </span>
  );
}
