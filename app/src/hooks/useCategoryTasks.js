import { useEffect, useMemo } from "react";
import useMemoStore from "./useMemoStore";
import { useStatusSet } from "./useStatuses";
import { LOAD_STATUS } from "../constants/loadStatus";

export default function useCategoryTasks(categoryId) {
  const { tasks, taskLoad, loadTasks, getCategory } = useMemoStore();
  const { isComplete } = useStatusSet(getCategory(categoryId)?.statuses);

  useEffect(() => {
    loadTasks(categoryId);
  }, [categoryId, loadTasks]);

  const categoryTasks = useMemo(() => tasks.filter((task) => task.categoryId === categoryId), [tasks, categoryId]);

  const rootTasks = useMemo(() => categoryTasks.filter((task) => !task.parentId), [categoryTasks]);

  const subtasksByParent = useMemo(() => {
    const map = new Map();
    categoryTasks.forEach((task) => {
      if (!task.parentId) return;
      if (!map.has(task.parentId)) map.set(task.parentId, []);
      map.get(task.parentId).push(task);
    });
    return map;
  }, [categoryTasks]);

  const allTags = useMemo(
    () => [...new Set(categoryTasks.flatMap((task) => task.tags))].sort((a, b) => a.localeCompare(b)),
    [categoryTasks]
  );

  const stats = useMemo(() => {
    const total = rootTasks.length;
    const done = rootTasks.filter((task) => isComplete(task.status)).length;
    const percent = total ? Math.round((done / total) * 100) : 0;
    return { total, done, percent };
  }, [rootTasks, isComplete]);

  const load = taskLoad[categoryId] ?? { status: LOAD_STATUS.LOADING, error: "" };

  return {
    tasks: categoryTasks,
    rootTasks,
    subtasksByParent,
    allTags,
    stats,
    status: load.status,
    error: load.error,
    reload: () => loadTasks(categoryId),
  };
}
