import { useState } from "react";
import PriorityBadge from "../ui/PriorityBadge";
import StatusBadge from "../ui/StatusBadge";
import TagChip from "../ui/TagChip";
import TaskIcon from "../ui/TaskIcon";
import { ChevronDownIcon, ChevronRightIcon, PlusIcon, SubtaskIcon } from "../ui/Icons";
import useStatuses from "../../hooks/useStatuses";
import { formatRange, getDeadlineState } from "../../utils/date";
import useTranslation from "../../hooks/useTranslation";

const GRID = "grid grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[1fr_8rem_6rem_10rem]";

function TaskRow({ task, depth = 0, subtasks = [], expanded, isSelected, onToggleExpand, onOpen, onToggleComplete }) {
  const { t, locale } = useTranslation();
  const statuses = useStatuses();
  const isComplete = statuses.isComplete(task.status);
  const range = formatRange(task, locale);
  const isOverdue = getDeadlineState(task.deadline, isComplete) === "overdue";
  const done = subtasks.filter((item) => statuses.isComplete(item.status)).length;

  return (
    <div
      role="row"
      className={`${GRID} border-b border-stone-100 px-3 py-2 transition ${
        isSelected ? "bg-secondary-50" : "hover:bg-stone-50"
      }`}
    >
      <div role="cell" className="flex min-w-0 items-center gap-2" style={{ paddingLeft: depth * 28 }}>
        {depth === 0 &&
          (subtasks.length > 0 ? (
            <button
              type="button"
              onClick={() => onToggleExpand(task.id)}
              aria-expanded={expanded}
              aria-label={t(expanded ? "list.collapse" : "list.expand", { title: task.title })}
              className="rounded p-0.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
            >
              {expanded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
            </button>
          ) : (
            <span className="w-[18px] shrink-0" />
          ))}
        {depth > 0 && <SubtaskIcon size={13} className="shrink-0 text-stone-300" />}
        <input
          type="checkbox"
          checked={isComplete}
          onChange={() => onToggleComplete(task)}
          aria-label={t(isComplete ? "detail.markIncomplete" : "detail.markComplete", { title: task.title })}
          className="h-4 w-4 shrink-0 accent-primary-700"
        />
        <button
          type="button"
          onClick={() => onOpen(task)}
          className={`flex min-w-0 items-center gap-1.5 rounded text-left text-sm font-medium hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
            isComplete ? "text-stone-400 line-through" : "text-stone-900"
          }`}
        >
          <TaskIcon icon={task.icon} size={14} className="text-stone-500" />
          <span className="truncate">{task.title}</span>
        </button>
        {subtasks.length > 0 && (
          <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-500">
            {done}/{subtasks.length}
          </span>
        )}
        <span className="hidden min-w-0 gap-1 overflow-hidden lg:flex">
          {task.tags.slice(0, 3).map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
        </span>
      </div>
      <div role="cell" className="hidden md:block">
        <StatusBadge status={task.status} />
      </div>
      <div role="cell" className="hidden md:block">
        <PriorityBadge priority={task.priority} />
      </div>
      <div
        role="cell"
        className={`text-right text-xs tabular-nums md:text-left ${isOverdue ? "font-medium text-red-600" : "text-stone-500"}`}
      >
        {range || <span className="text-stone-300">—</span>}
      </div>
    </div>
  );
}

export default function ListView({
  tasks,
  subtasksByParent,
  selectedId,
  isFiltering,
  onOpen,
  onMove,
  onAddTask,
}) {
  const statuses = useStatuses();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(() => new Set());

  const parentsWithChildren = tasks.filter((task) => subtasksByParent.get(task.id)?.length);
  const allExpanded = parentsWithChildren.length > 0 && parentsWithChildren.every((task) => expanded.has(task.id));

  const toggleExpand = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setExpanded(allExpanded ? new Set() : new Set(parentsWithChildren.map((task) => task.id)));

  const toggleComplete = (task) => onMove(task.id, statuses.toggleTarget(task.status));

  return (
    <div className="mt-6">
      {parentsWithChildren.length > 0 && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={toggleAll}
            className="rounded text-xs font-medium text-stone-500 hover:text-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
          >
            {allExpanded ? t("list.collapseAll") : t("list.expandAll")}
          </button>
        </div>
      )}

      <div role="table" aria-label={t("views.list")} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <div
          role="row"
          className={`${GRID} border-b border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-stone-500`}
        >
          <div role="columnheader" className="pl-[26px]">
            {t("list.title")}
          </div>
          <div role="columnheader" className="hidden md:block">
            {t("list.status")}
          </div>
          <div role="columnheader" className="hidden md:block">
            {t("list.priority")}
          </div>
          <div role="columnheader" className="text-right md:text-left">
            {t("list.dates")}
          </div>
        </div>

        {tasks.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-stone-400">
            {isFiltering ? t("list.emptyFiltered") : t("list.empty")}
          </p>
        )}

        {tasks.map((task) => {
          const subtasks = subtasksByParent.get(task.id) ?? [];
          const isExpanded = expanded.has(task.id);
          return (
            <div key={task.id} role="rowgroup">
              <TaskRow
                task={task}
                subtasks={subtasks}
                expanded={isExpanded}
                isSelected={selectedId === task.id}
                onToggleExpand={toggleExpand}
                onOpen={onOpen}
                onToggleComplete={toggleComplete}
              />
              {isExpanded &&
                subtasks.map((subtask) => (
                  <TaskRow
                    key={subtask.id}
                    task={subtask}
                    depth={1}
                    isSelected={selectedId === subtask.id}
                    onOpen={onOpen}
                    onToggleComplete={toggleComplete}
                  />
                ))}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onAddTask}
          className="flex w-full items-center gap-2 px-3 py-2.5 pl-[38px] text-left text-sm text-stone-400 transition hover:bg-stone-50 hover:text-stone-700 focus:outline-none focus-visible:bg-stone-50"
        >
          <PlusIcon size={14} />
          {t("list.newTask")}
        </button>
      </div>
    </div>
  );
}
