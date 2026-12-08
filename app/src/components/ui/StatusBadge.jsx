import { getColumn } from "../../constants/columns";
import useTranslation from "../../hooks/useTranslation";

export default function StatusBadge({ status, className = "" }) {
  const { t } = useTranslation();
  const column = getColumn(status);
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${column.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${column.dot}`} />
      {t(`columns.${column.id}`)}
    </span>
  );
}
