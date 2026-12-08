import { useEffect, useState } from "react";
import ConfirmDialog from "../modal/ConfirmDialog";
import useStatuses from "../../hooks/useStatuses";
import useTranslation from "../../hooks/useTranslation";

/**
 * Konfirmasi hapus grup. Jika grup berisi task, pengguna memilih grup tujuan
 * untuk task-task tersebut sebelum grup dihapus.
 */
export default function DeleteGroupDialog({ groupKey, taskCount, onClose, onConfirm }) {
  const { t } = useTranslation();
  const statuses = useStatuses();
  const targets = statuses.columns.filter((column) => column.id !== groupKey);
  const [moveTo, setMoveTo] = useState("");

  useEffect(() => {
    if (groupKey) setMoveTo(targets[0]?.id ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupKey]);

  const name = groupKey ? statuses.label(groupKey) : "";

  return (
    <ConfirmDialog
      open={Boolean(groupKey)}
      onClose={onClose}
      onConfirm={() => onConfirm(groupKey, taskCount > 0 ? moveTo : undefined)}
      title={t("board.deleteGroupTitle", { name })}
      message={taskCount > 0 ? t("board.deleteGroupMove", { count: taskCount, name }) : t("board.deleteGroupEmpty", { name })}
      confirmLabel={t("board.deleteGroup")}
    >
      {taskCount > 0 && (
        <div role="radiogroup" aria-label={t("board.moveTasksTo")} className="space-y-1">
          {targets.map((column) => (
            <label
              key={column.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition ${
                moveTo === column.id ? "border-stone-900 bg-stone-50" : "border-stone-200 hover:border-stone-300"
              }`}
            >
              <input
                type="radio"
                name="move-to"
                value={column.id}
                checked={moveTo === column.id}
                onChange={() => setMoveTo(column.id)}
                className="accent-stone-900"
              />
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${column.pill}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${column.dot}`} />
                {statuses.label(column.id)}
              </span>
            </label>
          ))}
        </div>
      )}
    </ConfirmDialog>
  );
}
