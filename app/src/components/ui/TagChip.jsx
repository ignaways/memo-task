import { getTagStyle } from "../../utils/tags";
import useTranslation from "../../hooks/useTranslation";

export default function TagChip({ tag, onRemove }) {
  const { t } = useTranslation();
  return (
    <span style={getTagStyle(tag)} className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium">
      #{tag}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(tag)}
          aria-label={t("task.removeTag", { tag })}
          className="rounded leading-none opacity-60 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          &times;
        </button>
      )}
    </span>
  );
}
