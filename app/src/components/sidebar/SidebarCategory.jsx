import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import CategoryIconTile from "../category/CategoryIconTile";
import Popover from "../ui/Popover";
import TaskIcon from "../ui/TaskIcon";
import { ChevronDownIcon, ChevronRightIcon, FileIcon, MoreIcon, PencilIcon, PlusIcon, TrashIcon } from "../ui/Icons";
import { LOAD_STATUS } from "../../constants/loadStatus";
import { useStatusSet } from "../../hooks/useStatuses";
import useTranslation from "../../hooks/useTranslation";

const rowAction =
  "rounded p-0.5 text-stone-400 transition hover:bg-stone-200 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400";

export default function SidebarCategory({
  category,
  isActive,
  activeTaskId,
  expanded,
  tasks,
  loadStatus,
  taskLink,
  onToggle,
  onAddTask,
  onEdit,
  onDelete,
}) {
  const { t } = useTranslation();
  const { isComplete } = useStatusSet(category.statuses);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <li>
      <div
        className={`group flex items-center gap-1 rounded-md px-1.5 py-1 transition ${
          isActive && !activeTaskId ? "bg-stone-200/70" : "hover:bg-stone-200/50"
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={t(expanded ? "sidebar.collapse" : "sidebar.expand", { name: category.name })}
          className={rowAction}
        >
          {expanded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
        </button>
        <Link
          to={`/categories/${category.id}`}
          aria-current={isActive ? "page" : undefined}
          className="flex min-w-0 flex-1 items-center gap-2 rounded py-0.5 text-sm font-medium text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
        >
          <CategoryIconTile icon={category.icon} color={category.color} size="xs" />
          <span className="truncate">{category.name}</span>
        </Link>
        <div
          className={`flex shrink-0 items-center gap-0.5 transition group-hover:opacity-100 focus-within:opacity-100 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        >
          <Popover
            open={menuOpen}
            onClose={closeMenu}
            align="right"
            className="w-40"
            trigger={
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={t("sidebar.more", { name: category.name })}
                className={rowAction}
              >
                <MoreIcon size={14} />
              </button>
            }
          >
            <div role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenu();
                  onEdit(category);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-stone-700 hover:bg-stone-100"
              >
                <PencilIcon size={14} />
                {t("sidebar.edit")}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenu();
                  onDelete(category);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-rose-600 hover:bg-rose-50"
              >
                <TrashIcon size={14} />
                {t("sidebar.delete")}
              </button>
            </div>
          </Popover>
          <button
            type="button"
            onClick={() => onAddTask(category)}
            aria-label={t("sidebar.addTaskTo", { name: category.name })}
            title={t("sidebar.addTaskTo", { name: category.name })}
            className={rowAction}
          >
            <PlusIcon size={14} />
          </button>
        </div>
      </div>

      {expanded && (
        <ul className="mt-0.5 mb-1">
          {loadStatus !== LOAD_STATUS.READY && tasks.length === 0 ? (
            <li className="py-1 pl-9 text-xs text-stone-400">{t("common.loading")}</li>
          ) : (
            tasks.map((task) => (
              <li key={task.id}>
                <Link
                  to={taskLink(category.id, task.id)}
                  className={`flex items-center gap-2 rounded-md py-1 pr-2 pl-9 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
                    activeTaskId === task.id ? "bg-stone-200/70 text-stone-900" : "text-stone-600 hover:bg-stone-200/50"
                  }`}
                >
                  <TaskIcon
                    icon={task.icon}
                    size={14}
                    className="text-stone-500"
                    fallback={<FileIcon size={14} className="shrink-0 text-stone-400" />}
                  />
                  <span className={`truncate ${isComplete(task.status) ? "text-stone-400 line-through" : ""}`}>
                    {task.title}
                  </span>
                </Link>
              </li>
            ))
          )}
          <li>
            <button
              type="button"
              onClick={() => onAddTask(category)}
              className="flex w-full items-center gap-2 rounded-md py-1 pr-2 pl-9 text-left text-sm text-stone-400 transition hover:bg-stone-200/50 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
            >
              <PlusIcon size={14} />
              {t("sidebar.addTask")}
            </button>
          </li>
        </ul>
      )}
    </li>
  );
}
