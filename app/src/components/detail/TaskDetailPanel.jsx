import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import IconButton from "../ui/IconButton";
import Popover from "../ui/Popover";
import DatePicker from "../ui/DatePicker";
import PriorityBadge from "../ui/PriorityBadge";
import StatusBadge from "../ui/StatusBadge";
import TagInput from "../modal/TagInput";
import TaskIcon from "../ui/TaskIcon";
import TaskIconPicker from "./TaskIconPicker";
import PanelResizeHandle from "./PanelResizeHandle";
import usePanelWidth from "./usePanelWidth";
import {
  CalendarIcon,
  ChecklistIcon,
  ChevronRightIcon,
  CloseIcon,
  FlagIcon,
  PanelCloseIcon,
  PlusIcon,
  SubtaskIcon,
  TargetIcon,
  TrashIcon,
} from "../ui/Icons";
import { STATUS_KINDS } from "../../constants/columns";
import useStatuses from "../../hooks/useStatuses";
import { PRIORITIES, PRIORITY } from "../../constants/priorities";
import { formatRange } from "../../utils/date";
import { createId } from "../../utils/id";
import useTranslation from "../../hooks/useTranslation";

const EMPTY_SUBTASK = {
  description: "",
  priority: PRIORITY.MEDIUM,
  startDate: "",
  deadline: "",
  tags: [],
  checklist: [],
};

const isModalOpen = () => Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));

const autoResize = (element) => {
  if (!element) return;
  element.style.height = "auto";
  element.style.height = `${element.scrollHeight}px`;
};

/** Textarea tanpa border yang menyimpan saat blur. Draft lokal diganti hanya jika nilai dari server berubah. */
function InlineText({ value, onSave, placeholder, className, allowEmpty = true, singleLine = false, inputRef, ...props }) {
  const [draft, setDraft] = useState(value);
  const localRef = useRef(null);
  const ref = inputRef ?? localRef;

  useEffect(() => setDraft(value), [value]);
  useLayoutEffect(() => autoResize(ref.current), [draft, ref]);

  const commit = () => {
    const next = singleLine ? draft.replace(/\s+/g, " ").trim() : draft.trim();
    if (!allowEmpty && !next) {
      setDraft(value);
      return;
    }
    if (next !== value) onSave(next);
    else setDraft(value);
  };

  return (
    <textarea
      ref={ref}
      rows={1}
      value={draft}
      placeholder={placeholder}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          setDraft(value);
          event.currentTarget.blur();
        }
        if (singleLine && event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      className={`block w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-stone-300 ${className}`}
      {...props}
    />
  );
}

function Property({ icon: Icon, label, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
        <Icon size={13} />
        {label}
      </p>
      {children}
    </div>
  );
}

const triggerClass =
  "-mx-1.5 flex min-h-8 items-center rounded-md px-1.5 py-1 text-left text-sm transition hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400";

function StatusField({ status, onChange }) {
  const { t } = useTranslation();
  const { columns } = useStatuses();
  const groups = STATUS_KINDS.map((kind) => ({ kind, items: columns.filter((column) => column.kind === kind) })).filter(
    (group) => group.items.length > 0
  );
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <Popover
      open={open}
      onClose={close}
      className="w-56"
      trigger={
        <button type="button" onClick={() => setOpen((prev) => !prev)} aria-haspopup="listbox" aria-expanded={open} className={triggerClass}>
          <StatusBadge status={status} />
        </button>
      }
    >
      <ul role="listbox" aria-label={t("detail.status")}>
        {groups.map((group, index) => (
          <li key={group.kind} className={index > 0 ? "mt-1 border-t border-stone-100 pt-1" : ""}>
            <p className="px-2 pt-1 pb-0.5 text-[11px] font-medium text-stone-400">{t(`board.statusKinds.${group.kind}`)}</p>
            <ul>
              {group.items.map((column) => (
                <li key={column.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={status === column.id}
                    onClick={() => {
                      if (status !== column.id) onChange(column.id);
                      close();
                    }}
                    className={`flex w-full rounded-md px-2 py-1 hover:bg-stone-100 ${status === column.id ? "bg-stone-50" : ""}`}
                  >
                    <StatusBadge status={column.id} />
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Popover>
  );
}

function PriorityField({ priority, onChange }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <Popover
      open={open}
      onClose={close}
      className="w-44"
      trigger={
        <button type="button" onClick={() => setOpen((prev) => !prev)} aria-haspopup="listbox" aria-expanded={open} className={triggerClass}>
          <PriorityBadge priority={priority} />
        </button>
      }
    >
      <ul role="listbox" aria-label={t("detail.priority")}>
        {PRIORITIES.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              role="option"
              aria-selected={priority === item.id}
              onClick={() => {
                if (priority !== item.id) onChange(item.id);
                close();
              }}
              className={`flex w-full rounded-md px-2 py-1.5 hover:bg-stone-100 ${priority === item.id ? "bg-stone-50" : ""}`}
            >
              <PriorityBadge priority={item.id} />
            </button>
          </li>
        ))}
      </ul>
    </Popover>
  );
}

function DateField({ task, onChange }) {
  const { t, locale } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const range = formatRange(task, locale);

  return (
    <Popover
      open={open}
      onClose={close}
      align="right"
      trigger={
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={`${triggerClass} ${range ? "text-stone-800" : "text-stone-400"}`}
        >
          {range || t("detail.empty")}
        </button>
      }
    >
      <DatePicker key={task.id} startDate={task.startDate} deadline={task.deadline} onChange={onChange} />
    </Popover>
  );
}

/** Judul bagian checklist yang bisa diganti. Kosong atau sama dengan label default disimpan sebagai null. */
function ChecklistHeading({ value, onSave }) {
  const { t } = useTranslation();
  const fallback = t("detail.checklist");
  const shown = value || fallback;
  const [draft, setDraft] = useState(shown);

  useEffect(() => setDraft(shown), [shown]);

  const commit = () => {
    const next = draft.replace(/\s+/g, " ").trim();
    const normalized = next && next !== fallback ? next : null;
    setDraft(normalized ?? fallback);
    if (normalized !== (value || null)) onSave(normalized);
  };

  return (
    <input
      value={draft}
      maxLength={60}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          event.stopPropagation();
          setDraft(shown);
          event.currentTarget.blur();
        }
      }}
      aria-label={t("detail.checklistTitle")}
      title={t("detail.checklistTitleHint")}
      style={{ width: `${Math.max(draft.length, 4) + 1}ch` }}
      className="-mx-1 max-w-full min-w-0 rounded bg-transparent px-1 text-xl font-semibold text-stone-900 outline-none transition hover:bg-stone-100 focus:bg-stone-100"
    />
  );
}

function ChecklistEditor({ items, title, onTitleChange, onChange, onToggle }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const done = items.filter((item) => item.done).length;

  const add = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onChange([...items, { id: createId(), text, done: false }]);
    setDraft("");
  };

  return (
    <section className="mt-8">
      <h3 className="flex items-center gap-2 text-xl font-semibold text-stone-900">
        <ChecklistIcon className="shrink-0" />
        <ChecklistHeading value={title} onSave={onTitleChange} />
        {items.length > 0 && (
          <span className="text-xs font-medium text-stone-500">
            {done}/{items.length}
          </span>
        )}
      </h3>
      <ul className="mt-2 -mx-2">
        {items.map((item) => (
          <li key={item.id} className="group flex items-center gap-2.5 rounded-md px-2 py-1 hover:bg-stone-50">
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => onToggle(item.id)}
              aria-label={t("task.checklistMark", { text: item.text })}
              className="h-4 w-4 shrink-0 accent-primary-700"
            />
            <InlineText
              value={item.text}
              singleLine
              allowEmpty={false}
              aria-label={t("task.checklistText")}
              onSave={(text) => onChange(items.map((entry) => (entry.id === item.id ? { ...entry, text } : entry)))}
              className={`text-sm ${item.done ? "text-stone-400 line-through" : "text-stone-800"}`}
            />
            <IconButton
              tone="danger"
              onClick={() => onChange(items.filter((entry) => entry.id !== item.id))}
              aria-label={t("task.checklistRemove", { text: item.text })}
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            >
              <CloseIcon />
            </IconButton>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-1 flex items-center gap-2.5 px-0.5">
        <PlusIcon size={14} className="shrink-0 text-stone-400" />
        <input
          value={draft}
          maxLength={200}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t("task.checklistPlaceholder")}
          aria-label={t("task.checklistPlaceholder")}
          className="min-w-0 flex-1 bg-transparent py-1 text-sm text-stone-800 outline-none placeholder:text-stone-400"
        />
      </form>
    </section>
  );
}

function SubtaskRow({ task, onToggle, onOpen }) {
  const { t, locale } = useTranslation();
  const { isComplete: isCompleteStatus } = useStatuses();
  const isComplete = isCompleteStatus(task.status);
  const range = formatRange(task, locale);

  return (
    <li className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-stone-50">
      <input
        type="checkbox"
        checked={isComplete}
        onChange={() => onToggle(task)}
        aria-label={t(isComplete ? "detail.markIncomplete" : "detail.markComplete", { title: task.title })}
        className="h-4 w-4 shrink-0 accent-primary-700"
      />
      <button
        type="button"
        onClick={() => onOpen(task.id)}
        aria-label={t("detail.openSubtask", { title: task.title })}
        className={`flex min-w-0 flex-1 items-center gap-1.5 rounded text-left text-sm hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
          isComplete ? "text-stone-400 line-through" : "text-stone-800"
        }`}
      >
        <TaskIcon icon={task.icon} size={14} className="text-stone-500" />
        <span className="truncate">{task.title}</span>
      </button>
      {range && <span className="hidden shrink-0 text-xs text-stone-500 sm:inline">{range}</span>}
      <StatusBadge status={task.status} />
    </li>
  );
}

export default function TaskDetailPanel({
  task,
  parent,
  subtasks,
  tagSuggestions,
  autoFocusTitle,
  onClose,
  onOpenTask,
  onDelete,
  onPatch,
  onMove,
  onAddSubtask,
  onToggleChecklist,
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const titleRef = useRef(null);
  const panel = usePanelWidth();
  const isSubtask = Boolean(task.parentId);
  const statuses = useStatuses();
  const subtasksDone = subtasks.filter((item) => statuses.isComplete(item.status)).length;
  const patch = (changes) => onPatch(task.id, changes);

  useEffect(() => {
    setDraft("");
    setError("");
    if (autoFocusTitle) {
      titleRef.current?.focus();
      titleRef.current?.select();
    }
  }, [task.id, autoFocusTitle]);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape" && !isModalOpen()) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const toggleSubtask = (subtask) =>
    onMove(subtask.id, statuses.toggleTarget(subtask.status));

  const submitDraft = async (event) => {
    event.preventDefault();
    const title = draft.trim();
    if (!title || adding) return;
    setAdding(true);
    setError("");
    try {
      await onAddSubtask(task.id, { ...EMPTY_SUBTASK, title });
      setDraft("");
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <div className="animate-fade-in fixed inset-0 z-30 bg-stone-900/30 lg:hidden" onClick={onClose} />
      <aside
        aria-label={t("detail.aria")}
        style={panel.isDesktop ? { width: panel.width } : undefined}
        className="animate-slide-in fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-stone-200 bg-white shadow-2xl sm:w-[32rem] lg:sticky lg:top-0 lg:z-10 lg:h-dvh lg:shrink-0 lg:self-start lg:shadow-[-6px_0_16px_-8px_rgba(28,25,23,0.12)]"
      >
        {panel.isDesktop && (
          <PanelResizeHandle width={panel.width} onResize={panel.resize} onCommit={panel.commit} onClose={onClose} />
        )}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5">
          <IconButton onClick={onClose} aria-label={t("detail.close")} title={t("detail.close")}>
            <PanelCloseIcon size={18} />
          </IconButton>
          <IconButton tone="danger" onClick={() => onDelete(task)} aria-label={t("detail.delete")} title={t("detail.delete")}>
            <TrashIcon />
          </IconButton>
        </div>

        <div className="scrollbar-slim flex-1 overflow-y-auto px-6 pb-16 sm:px-12">
          {parent && (
            <button
              type="button"
              onClick={() => onOpenTask(parent.id)}
              className="mt-2 inline-flex max-w-full items-center gap-1 rounded text-xs font-medium text-stone-500 hover:text-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
            >
              <span className="shrink-0">{t("detail.parent")}:</span>
              <span className="truncate">{parent.title}</span>
              <ChevronRightIcon size={14} />
            </button>
          )}

          <div className="group mt-4">
            <TaskIconPicker icon={task.icon} onChange={(icon) => patch({ icon })} />
          </div>

          <InlineText
            inputRef={titleRef}
            value={task.title}
            singleLine
            allowEmpty={false}
            maxLength={150}
            aria-label={t("task.title")}
            placeholder={t("task.untitled")}
            onSave={(title) => patch({ title })}
            className="mt-1 text-3xl leading-tight font-bold text-stone-900"
          />

          <InlineText
            value={task.summary ?? ""}
            singleLine
            maxLength={200}
            aria-label={t("detail.summary")}
            placeholder={t("detail.summaryPlaceholder")}
            onSave={(summary) => patch({ summary })}
            className="mt-1.5 text-sm text-stone-500"
          />

          <div className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
            <Property icon={TargetIcon} label={t("detail.status")}>
              <StatusField status={task.status} onChange={(status) => onMove(task.id, status)} />
            </Property>
            <Property icon={FlagIcon} label={t("detail.priority")}>
              <PriorityField priority={task.priority} onChange={(priority) => patch({ priority })} />
            </Property>
            <Property icon={CalendarIcon} label={t("detail.dates")}>
              <DateField task={task} onChange={patch} />
            </Property>
          </div>

          <div className="mt-4">
            <p className="mb-1 text-xs font-medium text-stone-500">{t("detail.tags")}</p>
            <TagInput id={`tags-${task.id}`} tags={task.tags} onChange={(tags) => patch({ tags })} suggestions={tagSuggestions} />
          </div>

          <section className="mt-8 border-t border-stone-100 pt-6">
            <h3 className="text-xl font-semibold text-stone-900">{t("detail.description")}</h3>
            <InlineText
              value={task.description}
              maxLength={2000}
              aria-label={t("detail.description")}
              placeholder={t("detail.descriptionPlaceholder")}
              onSave={(description) => patch({ description })}
              className="mt-2 min-h-12 text-sm leading-relaxed text-stone-700"
            />
          </section>

          {!isSubtask && (
            <section className="mt-8">
              <h3 className="inline-flex items-center gap-2 text-xl font-semibold text-stone-900">
                <SubtaskIcon />
                {t("detail.subtasks")}
                {subtasks.length > 0 && (
                  <span className="text-xs font-medium text-stone-500">
                    {subtasksDone}/{subtasks.length}
                  </span>
                )}
              </h3>

              {subtasks.length > 0 && (
                <ul className="mt-2 -mx-2">
                  {subtasks.map((subtask) => (
                    <SubtaskRow key={subtask.id} task={subtask} onToggle={toggleSubtask} onOpen={onOpenTask} />
                  ))}
                </ul>
              )}

              <form onSubmit={submitDraft} className="mt-1 flex items-center gap-2.5 px-0.5">
                <PlusIcon size={14} className="shrink-0 text-stone-400" />
                <input
                  value={draft}
                  maxLength={150}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={t("detail.subtaskPlaceholder")}
                  aria-label={t("detail.addSubtask")}
                  disabled={adding}
                  className="min-w-0 flex-1 bg-transparent py-1 text-sm text-stone-800 outline-none placeholder:text-stone-400"
                />
              </form>
              {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
            </section>
          )}

          <ChecklistEditor
            items={task.checklist}
            title={task.checklistTitle}
            onTitleChange={(checklistTitle) => patch({ checklistTitle })}
            onChange={(checklist) => patch({ checklist })}
            onToggle={(itemId) => onToggleChecklist(task.id, itemId)}
          />
        </div>
      </aside>
    </>
  );
}
