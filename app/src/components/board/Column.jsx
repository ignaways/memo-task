import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import SortableTaskCard from "./SortableTaskCard";
import EmptyColumn from "./EmptyColumn";
import { toColumnId } from "../../constants/dnd";
import GroupMenu from "./GroupMenu";
import { PlusIcon } from "../ui/Icons";
import useTranslation from "../../hooks/useTranslation";

export default function Column({
  column,
  title,
  canDelete,
  onUpdateGroup,
  onDeleteGroup,
  taskIds,
  taskMap,
  isHighlighted,
  isFiltering,
  subtasksByParent,
  taskTitles,
  selectedId,
  onOpen,
  onMove,
  onCreate,
  onEdit,
  onDelete,
  onToggleChecklist,
}) {
  const { t } = useTranslation();
  const { setNodeRef } = useDroppable({ id: toColumnId(column.id) });
  const tasks = taskIds.map((id) => taskMap.get(id)).filter(Boolean);

  return (
    <section
      aria-label={title}
      className={`flex w-72 shrink-0 flex-col rounded-xl border p-2.5 transition duration-200 ${column.soft} ${column.border} ${
        isHighlighted ? `ring-2 ${column.ring}` : ""
      }`}
    >
      <header className="mb-2.5 flex items-center gap-2 px-1">
        <h2 className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${column.pill}`}>
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${column.dot}`} />
          <span className="truncate">{title}</span>
        </h2>
        <span key={tasks.length} className="animate-pop-in text-xs font-medium text-stone-500">
          {tasks.length}
        </span>
        {onUpdateGroup && (
          <div className="ml-auto">
            <GroupMenu
              column={column}
              label={title}
              canDelete={canDelete}
              onUpdate={(changes) => onUpdateGroup(column.id, changes)}
              onDelete={() => onDeleteGroup(column.id)}
            />
          </div>
        )}
      </header>

      <SortableContext id={column.id} items={taskIds} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex min-h-16 flex-1 flex-col gap-2">
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              subtasks={subtasksByParent?.get(task.id)}
              parentTitle={task.parentId ? taskTitles?.get(task.parentId) : null}
              isSelected={selectedId === task.id}
              onOpen={onOpen}
              onMove={onMove}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggleChecklist={onToggleChecklist}
            />
          ))}
          {tasks.length === 0 && <EmptyColumn isFiltering={isFiltering} />}
        </div>
      </SortableContext>

      {onCreate && (
        <button
          type="button"
          onClick={() => onCreate(column.id)}
          className={`mt-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${column.action}`}
        >
          <PlusIcon size={14} />
          {t("board.newTask")}
        </button>
      )}
    </section>
  );
}
