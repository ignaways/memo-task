import { useCallback, useState } from "react";
import Popover from "../ui/Popover";
import TaskIcon from "../ui/TaskIcon";
import CategoryIconSelect from "../category/CategoryIconSelect";
import { isPresetIcon } from "../../constants/categoryIcons";
import { SmileIcon } from "../ui/Icons";
import useTranslation from "../../hooks/useTranslation";

/** Ikon besar di atas judul task, seperti Notion. Tanpa ikon, muncul tombol "Tambah ikon" saat hover. */
export default function TaskIconPicker({ icon, onChange }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <Popover
      open={open}
      onClose={close}
      className="w-80 p-3"
      trigger={
        icon ? (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={t("detail.changeIcon")}
            title={t("detail.changeIcon")}
            className="-ml-1 rounded-lg p-1 text-stone-700 transition hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
          >
            <TaskIcon icon={icon} size={48} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 group-hover:opacity-100 ${
              open ? "opacity-100" : "opacity-0"
            }`}
          >
            <SmileIcon size={14} />
            {t("detail.addIcon")}
          </button>
        )
      }
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-stone-600">{t("detail.icon")}</span>
        {icon && (
          <button
            type="button"
            onClick={() => {
              onChange(null);
              close();
            }}
            className="rounded px-1.5 py-0.5 text-xs font-medium text-stone-500 hover:bg-stone-100 hover:text-rose-600"
          >
            {t("detail.removeIcon")}
          </button>
        )}
      </div>
      <CategoryIconSelect
        value={icon ?? ""}
        onChange={(next) => {
          if (next === icon) return;
          onChange(next);
          // Ikon preset dipilih sekali klik; emoji yang diketik tidak menutup popover.
          if (isPresetIcon(next)) close();
        }}
      />
    </Popover>
  );
}
