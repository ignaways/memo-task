import { ChecklistIcon } from "../ui/Icons";
import useTranslation from "../../hooks/useTranslation";

// Tinggi kira-kira 3 item; sisanya di-scroll di dalam kartu.
const MAX_LIST_HEIGHT = "4.5rem";

export default function TaskChecklist({ items, title, onToggle }) {
  const { t } = useTranslation();
  const done = items.filter((item) => item.done).length;
  const percent = Math.round((done / items.length) * 100);

  return (
    <div className="mt-3 rounded-lg bg-stone-50 p-2.5">
      <div className="flex items-center justify-between text-xs font-medium text-stone-600">
        <span className="inline-flex items-center gap-1">
          <ChecklistIcon />
          <span className="truncate">{title || t("board.checklist")}</span>
        </span>
        <span className={done === items.length ? "text-emerald-600" : ""}>
          {done}/{items.length}
        </span>
      </div>

      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
      </div>

      <ul
        className="mt-2 space-y-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]"
        style={{ maxHeight: MAX_LIST_HEIGHT }}
      >
        {items.map((item) => (
          <li key={item.id}>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => onToggle(item.id)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary-700"
              />
              <span className={item.done ? "text-stone-400 line-through" : "text-stone-700"}>{item.text}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
