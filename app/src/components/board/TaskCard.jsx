import IconButton from "../ui/IconButton";
import TagChip from "../ui/TagChip";
import TaskIcon from "../ui/TaskIcon";
import PriorityBadge from "../ui/PriorityBadge";
import DeadlineBadge from "../ui/DeadlineBadge";
import TaskChecklist from "./TaskChecklist";
import { ChevronLeftIcon, ChevronRightIcon, PencilIcon, SubtaskIcon, TrashIcon } from "../ui/Icons";
import useStatuses from "../../hooks/useStatuses";
import useTranslation from "../../hooks/useTranslation";

const noop = () => {};

const INTERACTIVE_SELECTOR = "button, input, label, a, textarea, select";

const getStateClass = ({ isOverlay, isPlaceholder, isRemoving, isEntering, isSelected }) => {
  if (isOverlay) return "cursor-grabbing border-primary-200 shadow-2xl shadow-primary-900/20 animate-lift";
  if (isPlaceholder) return "border-dashed border-primary-300 bg-primary-50 shadow-none";
  if (isRemoving) return "pointer-events-none border-stone-200 animate-card-out";
  const border = isSelected ? "border-primary-500 ring-1 ring-primary-500" : "border-stone-200 hover:border-stone-300";
  return `cursor-grab ${border} shadow-sm hover:shadow-md ${isEntering ? "animate-card-in" : ""}`;
};

export default function TaskCard({
  task,
  subtasks = [],
  parentTitle = null,
  isSelected = false,
  nodeRef,
  style,
  dragProps,
  isOverlay = false,
  isPlaceholder = false,
  isEntering = false,
  isRemoving = false,
  onAnimationEnd,
  onMove = noop,
  onEdit = noop,
  onDelete = noop,
  onToggleChecklist = noop,
  onOpen = noop,
}) {
  const { t } = useTranslation();
  const statuses = useStatuses();
  const index = statuses.getIndex(task.status);
  const prev = index > 0 ? statuses.columns[index - 1] : null;
  const next = index !== -1 ? statuses.columns[index + 1] : null;
  const isComplete = statuses.isComplete(task.status);
  const subtasksDone = subtasks.filter((item) => statuses.isComplete(item.status)).length;

  const handleClick = (event) => {
    if (isOverlay || event.target.closest(INTERACTIVE_SELECTOR)) return;
    onOpen(task);
  };

  return (
    <article
      ref={nodeRef}
      style={style}
      {...dragProps}
      onAnimationEnd={onAnimationEnd}
      onClick={handleClick}
      className={`group relative touch-manipulation select-none rounded-xl border bg-white p-4 transition-[box-shadow,border-color] focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${getStateClass(
        { isOverlay, isPlaceholder, isRemoving, isEntering, isSelected }
      )}`}
    >
      <div className={isPlaceholder ? "opacity-0" : ""}>
        <div className="flex items-center justify-between gap-2">
          <PriorityBadge priority={task.priority} />
          <div className="flex gap-0.5 md:opacity-0 md:transition md:group-hover:opacity-100 md:focus-within:opacity-100">
            <IconButton tone="primary" onClick={() => onEdit(task)} aria-label={t("board.editTask", { title: task.title })}>
              <PencilIcon />
            </IconButton>
            <IconButton tone="danger" onClick={() => onDelete(task.id)} aria-label={t("board.deleteTask", { title: task.title })}>
              <TrashIcon />
            </IconButton>
          </div>
        </div>

        {parentTitle && (
          <p className="mt-2 flex items-center gap-1 text-xs text-stone-500">
            <SubtaskIcon size={12} className="shrink-0" />
            <span className="truncate">{parentTitle}</span>
          </p>
        )}

        <h3 className={`${parentTitle ? "mt-1" : "mt-2"} text-sm font-semibold leading-snug text-stone-900`}>
          <button
            type="button"
            onClick={() => onOpen(task)}
            aria-label={t("board.openTask", { title: task.title })}
            className={`rounded text-left hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
              isComplete ? "line-through decoration-stone-400" : ""
            }`}
          >
            <TaskIcon icon={task.icon} size={15} className="mr-1.5 -mt-0.5 align-middle text-stone-600" />
            {task.title}
          </button>
        </h3>

        {task.description && (
          <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-stone-600">
            {task.description}
          </p>
        )}

        {task.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {task.tags.map((tag) => (
              <TagChip key={tag} tag={tag} />
            ))}
          </div>
        )}

        {subtasks.length > 0 && (
          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-stone-600">
            <SubtaskIcon size={14} />
            <span className={subtasksDone === subtasks.length ? "text-emerald-600" : ""}>
              {t("board.subtasks", { done: subtasksDone, total: subtasks.length })}
            </span>
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-stone-200">
              <span
                className="block h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${Math.round((subtasksDone / subtasks.length) * 100)}%` }}
              />
            </span>
          </div>
        )}

        {task.checklist.length > 0 && (
          <TaskChecklist items={task.checklist} title={task.checklistTitle} onToggle={(itemId) => onToggleChecklist(task.id, itemId)} />
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <DeadlineBadge deadline={task.deadline} isComplete={isComplete} />
          <div className="ml-auto flex gap-1">
            <IconButton
              disabled={!prev}
              onClick={() => prev && onMove(task.id, prev.id)}
              aria-label={prev ? t("board.moveTo", { column: statuses.label(prev.id) }) : t("board.firstColumn")}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              disabled={!next}
              onClick={() => next && onMove(task.id, next.id)}
              aria-label={next ? t("board.moveTo", { column: statuses.label(next.id) }) : t("board.lastColumn")}
            >
              <ChevronRightIcon />
            </IconButton>
          </div>
        </div>
      </div>
    </article>
  );
}
