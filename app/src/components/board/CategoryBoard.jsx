import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProgressBar from "./ProgressBar";
import Board from "./Board";
import BoardSkeleton from "./BoardSkeleton";
import FilterBar from "../filter/FilterBar";
import ConfirmDialog from "../modal/ConfirmDialog";
import CategoryIconTile from "../category/CategoryIconTile";
import ViewTabs, { DEFAULT_VIEW, isView } from "../views/ViewTabs";
import ListView from "../list/ListView";
import TimelineView from "../timeline/TimelineView";
import TaskDetailPanel from "../detail/TaskDetailPanel";
import Button from "../ui/Button";
import ErrorState from "../ui/ErrorState";
import ServerWakeHint from "../ui/ServerWakeHint";
import IconButton from "../ui/IconButton";
import { FilterIcon, PlusIcon } from "../ui/Icons";
import DeleteGroupDialog from "./DeleteGroupDialog";
import AddGroupButton from "./AddGroupButton";
import { StatusContext, useStatusSet } from "../../hooks/useStatuses";
import { PRIORITIES } from "../../constants/priorities";
import { LOAD_STATUS } from "../../constants/loadStatus";
import { createDraftTask } from "../../constants/tasks";
import useMemoStore from "../../hooks/useMemoStore";
import useCategoryTasks from "../../hooks/useCategoryTasks";
import useTaskFilters from "../../hooks/useTaskFilters";
import useToast from "../../hooks/useToast";
import useTranslation from "../../hooks/useTranslation";

export default function CategoryBoard({ category }) {
  const { addTask, addSubtask, deleteTask, moveTask, patchTask, toggleChecklistItem, addStatus, updateStatus, removeStatus } =
    useMemoStore();
  const statuses = useStatusSet(category.statuses);
  const [groupToDelete, setGroupToDelete] = useState(null);
  const { tasks, rootTasks, subtasksByParent, allTags, stats, status, error, reload } = useCategoryTasks(category.id);
  const filter = useTaskFilters(category.id);
  const [filterBarOpen, setFilterBarOpen] = useState(() => filter.filters.length > 0);
  const [autoOpenAdd, setAutoOpenAdd] = useState(false);

  const filterOptions = useMemo(
    () => ({
      status: statuses.columns.map((column) => column.id),
      priority: PRIORITIES.map((priority) => priority.id),
      tags: allTags,
    }),
    [allTags, statuses]
  );

  // Board menampilkan task induk dan sub-task sebagai kartu. List dan Timeline tetap hierarkis:
  // task induk tampil jika dirinya atau salah satu sub-task-nya cocok dengan filter.
  const boardTasks = useMemo(
    () => (filter.isFiltering ? tasks.filter(filter.matches) : tasks),
    [tasks, filter.isFiltering, filter.matches]
  );

  const { visibleRoots, visibleSubtasks } = useMemo(() => {
    if (!filter.isFiltering) return { visibleRoots: rootTasks, visibleSubtasks: subtasksByParent };
    const subtasks = new Map();
    subtasksByParent.forEach((items, parentId) => subtasks.set(parentId, items.filter(filter.matches)));
    const roots = rootTasks.filter((task) => filter.matches(task) || subtasks.get(task.id)?.length);
    return { visibleRoots: roots, visibleSubtasks: subtasks };
  }, [rootTasks, subtasksByParent, filter.isFiltering, filter.matches]);

  const taskTitles = useMemo(() => new Map(tasks.map((task) => [task.id, task.title])), [tasks]);

  const toggleFilterBar = () => {
    if (filterBarOpen && filter.filters.length === 0) {
      setFilterBarOpen(false);
      return;
    }
    setAutoOpenAdd(filter.filters.length === 0);
    setFilterBarOpen(true);
  };
  const [pendingDelete, setPendingDelete] = useState(null);
  const [focusTitleId, setFocusTitleId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const { t } = useTranslation();

  const view = isView(searchParams.get("view")) ? searchParams.get("view") : DEFAULT_VIEW;
  const selectedTask = tasks.find((task) => task.id === searchParams.get("task")) ?? null;
  const selectedParent = selectedTask?.parentId ? tasks.find((task) => task.id === selectedTask.parentId) : null;

  const updateParams = useCallback(
    (changes) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
          return next;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  // Task yang baru dibuat dari sidebar datang dengan ?new=1: fokuskan judulnya.
  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    setFocusTitleId(searchParams.get("task"));
    updateParams({ new: null });
  }, [searchParams, updateParams]);

  const setView = (next) => updateParams({ view: next === DEFAULT_VIEW ? null : next });
  const openTaskById = useCallback(
    (id) => {
      setFocusTitleId(null);
      updateParams({ task: id });
    },
    [updateParams]
  );
  const openTask = useCallback((task) => openTaskById(task.id), [openTaskById]);
  const closePanel = useCallback(() => openTaskById(null), [openTaskById]);

  const isLoading = status === LOAD_STATUS.LOADING;

  // Task baru langsung dibuat dengan judul default, lalu diedit di panel samping.
  const createTask = async (targetStatus) => {
    if (creating) return;
    setCreating(true);
    try {
      const task = await addTask(category.id, createDraftTask(t("task.untitled")), targetStatus);
      openTask(task);
      setFocusTitleId(task.id);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const confirmDelete = async () => {
    const task = pendingDelete;
    if (selectedTask && (selectedTask.id === task.id || selectedTask.parentId === task.id)) {
      updateParams({ task: task.parentId });
    }
    await deleteTask(task.id);
  };

  const pendingSubtaskCount = pendingDelete ? (subtasksByParent.get(pendingDelete.id)?.length ?? 0) : 0;

  const renderView = () => {
    const hierarchy = {
      tasks: visibleRoots,
      subtasksByParent: visibleSubtasks,
      selectedId: selectedTask?.id,
      onOpen: openTask,
    };

    if (view === "timeline") {
      return <TimelineView {...hierarchy} onReschedule={patchTask} />;
    }

    if (view === "list") {
      return <ListView {...hierarchy} isFiltering={filter.isFiltering} onAddTask={() => createTask()} />;
    }

    return (
      <Board
        tasks={boardTasks}
        subtasksByParent={subtasksByParent}
        taskTitles={taskTitles}
        selectedId={selectedTask?.id}
        onOpen={openTask}
        isFiltering={filter.isFiltering}
        onMove={moveTask}
        onCreate={createTask}
        onDelete={deleteTask}
        onToggleChecklist={toggleChecklistItem}
        onUpdateGroup={(key, changes) => updateStatus(category.id, key, changes)}
        onDeleteGroup={setGroupToDelete}
      />
    );
  };

  const groupTaskCount = groupToDelete ? tasks.filter((task) => task.status === groupToDelete).length : 0;

  const renderContent = () => {
    if (isLoading) {
      return (
        <>
          <BoardSkeleton />
          <div className="mt-6">
            <ServerWakeHint active />
          </div>
        </>
      );
    }

    if (status === LOAD_STATUS.ERROR) {
      return (
        <div className="mt-8">
          <ErrorState message={error} onRetry={reload} />
        </div>
      );
    }

    return (
      <>
        <ProgressBar done={stats.done} total={stats.total} percent={stats.percent} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
          <ViewTabs value={view} onChange={setView} />
          <div className="flex items-center gap-2">
            <IconButton
              onClick={toggleFilterBar}
              aria-label={t("filter.toggle")}
              aria-expanded={filterBarOpen}
              title={t("filter.toggle")}
              className={`relative p-1.5 ${filterBarOpen ? "bg-stone-100 text-stone-700" : ""}`}
            >
              <FilterIcon size={18} />
              {filter.isFiltering && (
                <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full bg-secondary-500 ring-2 ring-white" />
              )}
            </IconButton>
            {view !== "timeline" && view !== "list" && <AddGroupButton onAdd={(name) => addStatus(category.id, { name })} />}
            <Button size="toolbar" onClick={() => createTask()} disabled={creating}>
              <PlusIcon size={14} />
              {t("board.addTask")}
            </Button>
          </div>
        </div>

        {filterBarOpen && (
          <FilterBar
            key={autoOpenAdd ? "auto" : "manual"}
            filters={filter.filters}
            options={filterOptions}
            autoOpenAdd={autoOpenAdd}
            onAdd={filter.addFilter}
            onChange={filter.updateFilter}
            onRemove={filter.removeFilter}
            onReset={filter.resetFilters}
          />
        )}

        <div role="tabpanel" id={`view-panel-${view}`} aria-labelledby={`view-tab-${view}`}>
          {renderView()}
        </div>
      </>
    );
  };

  return (
    <StatusContext.Provider value={statuses}>
    {/* Satu wadah scroll untuk board dan panel: scrollbar vertikal di tepi kanan layar, panel detail tetap diam (sticky). */}
    <div className="scrollbar-slim h-full overflow-y-auto">
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <div className="px-6 sm:px-10 lg:px-16 xl:px-24 py-10 lg:py-14">
          <CategoryIconTile icon={category.icon} color={category.color} size="lg" />
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">{category.name}</h1>
          {category.description && <p className="mt-1.5 text-sm text-stone-500">{category.description}</p>}

          <div className="mt-6">{renderContent()}</div>
        </div>
      </div>

      {selectedTask && (
        <TaskDetailPanel
          task={selectedTask}
          parent={selectedParent}
          subtasks={subtasksByParent.get(selectedTask.id) ?? []}
          tagSuggestions={allTags}
          autoFocusTitle={focusTitleId === selectedTask.id}
          onClose={closePanel}
          onOpenTask={openTaskById}
          onDelete={setPendingDelete}
          onPatch={patchTask}
          onMove={moveTask}
          onAddSubtask={addSubtask}
          onToggleChecklist={toggleChecklistItem}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title={t("detail.deleteTitle")}
        message={
          pendingDelete
            ? pendingSubtaskCount > 0
              ? t("detail.deleteWithSubtasks", { title: pendingDelete.title, count: pendingSubtaskCount })
              : t("detail.deleteMessage", { title: pendingDelete.title })
            : ""
        }
        confirmLabel={t("common.delete")}
      />

      <DeleteGroupDialog
        groupKey={groupToDelete}
        taskCount={groupTaskCount}
        onClose={() => setGroupToDelete(null)}
        onConfirm={(key, moveTo) => removeStatus(category.id, key, moveTo)}
      />
    </div>
    </div>
    </StatusContext.Provider>
  );
}
