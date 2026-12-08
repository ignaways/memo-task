import { BoardIcon, ListIcon, TimelineIcon } from "../ui/Icons";
import useTranslation from "../../hooks/useTranslation";

export const VIEWS = [
  { id: "board", icon: BoardIcon },
  { id: "timeline", icon: TimelineIcon },
  { id: "list", icon: ListIcon },
];

export const DEFAULT_VIEW = VIEWS[0].id;

export const isView = (value) => VIEWS.some((view) => view.id === value);

export default function ViewTabs({ value, onChange }) {
  const { t } = useTranslation();

  const handleKeyDown = (event) => {
    const index = VIEWS.findIndex((view) => view.id === value);
    const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    const next = VIEWS[(index + offset + VIEWS.length) % VIEWS.length];
    onChange(next.id);
    document.getElementById(`view-tab-${next.id}`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={t("views.aria")}
      onKeyDown={handleKeyDown}
      className="inline-flex gap-1 rounded-xl bg-stone-100 p-1"
    >
      {VIEWS.map(({ id, icon: Icon }) => {
        const selected = id === value;
        return (
          <button
            key={id}
            id={`view-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`view-panel-${id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
              selected ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"
            }`}
          >
            <Icon size={15} />
            {t(`views.${id}`)}
          </button>
        );
      })}
    </div>
  );
}
