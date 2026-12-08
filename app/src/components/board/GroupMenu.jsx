import { useCallback, useEffect, useRef, useState } from "react";
import Popover from "../ui/Popover";
import { MoreIcon, TrashIcon } from "../ui/Icons";
import { STATUS_COLOR_IDS, STATUS_COLORS, STATUS_KINDS } from "../../constants/columns";
import useTranslation from "../../hooks/useTranslation";

/** Menu "···" di header kolom: ganti nama, warna, jenis, dan hapus grup. */
export default function GroupMenu({ column, label, canDelete, onUpdate, onDelete }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(label);
  const close = useCallback(() => setOpen(false), []);
  const sentRef = useRef(label);

  useEffect(() => {
    if (!open) return;
    setName(label);
    sentRef.current = label;
  }, [open, label]);

  const commitName = () => {
    const next = name.replace(/\s+/g, " ").trim();
    if (!next) {
      setName(label);
      return;
    }
    // Blur dan penutupan popover bisa memanggil ini berurutan; kirim sekali saja.
    if (next !== sentRef.current) {
      sentRef.current = next;
      onUpdate({ name: next });
    }
  };

  return (
    <Popover
      open={open}
      onClose={() => {
        commitName();
        close();
      }}
      align="right"
      className="w-60 p-3"
      trigger={
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={t("board.groupMenu", { name: label })}
          title={t("board.groupMenu", { name: label })}
          className={`rounded-md p-1 text-stone-400 transition hover:bg-white/80 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
            open ? "bg-white/80 text-stone-700" : ""
          }`}
        >
          <MoreIcon size={16} />
        </button>
      }
    >
      <label className="block text-[11px] font-medium text-stone-500" htmlFor={`group-name-${column.id}`}>
        {t("board.groupName")}
      </label>
      <input
        id={`group-name-${column.id}`}
        value={name}
        maxLength={40}
        autoFocus
        onChange={(event) => setName(event.target.value)}
        onBlur={commitName}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            commitName();
            close();
          }
        }}
        className="mt-1 w-full rounded-md border border-stone-200 px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
      />

      <p className="mt-3 text-[11px] font-medium text-stone-500">{t("board.groupColor")}</p>
      <div role="radiogroup" aria-label={t("board.groupColor")} className="mt-1.5 grid grid-cols-5 gap-1.5">
        {STATUS_COLOR_IDS.map((color) => {
          const active = column.color === color;
          return (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={t(`board.colors.${color}`)}
              title={t(`board.colors.${color}`)}
              onClick={() => !active && onUpdate({ color })}
              className={`flex h-7 items-center justify-center rounded-md border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
                active ? "border-stone-900" : "border-transparent hover:border-stone-300"
              }`}
            >
              <span className={`h-4 w-4 rounded-full ${STATUS_COLORS[color].swatch}`} />
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] font-medium text-stone-500">{t("board.groupKind")}</p>
      <div role="radiogroup" aria-label={t("board.groupKind")} className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-stone-100 p-0.5">
        {STATUS_KINDS.map((kind) => {
          const active = column.kind === kind;
          return (
            <button
              key={kind}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => !active && onUpdate({ kind })}
              className={`rounded-md px-1 py-1 text-[11px] font-medium transition ${
                active ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {t(`board.statusKinds.${kind}`)}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-stone-400">{t("board.groupKindHint")}</p>

      <div className="mt-3 border-t border-stone-100 pt-2">
        <button
          type="button"
          disabled={!canDelete}
          title={canDelete ? undefined : t("board.lastGroup")}
          onClick={() => {
            close();
            onDelete();
          }}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:text-stone-300 disabled:hover:bg-transparent"
        >
          <TrashIcon size={14} />
          {t("board.deleteGroup")}
        </button>
        {!canDelete && <p className="px-2 text-[11px] text-stone-400">{t("board.lastGroup")}</p>}
      </div>
    </Popover>
  );
}
