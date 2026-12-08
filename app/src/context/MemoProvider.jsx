import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MemoContext } from "./MemoContext";
import { categoryService, statusService } from "../services/categoryService";
import { taskService } from "../services/taskService";
import { LOAD_STATUS } from "../constants/loadStatus";
import useToast from "../hooks/useToast";
import useTranslation from "../hooks/useTranslation";

const reorder = (tasks, id, status, beforeId) => {
  const task = tasks.find((item) => item.id === id);
  if (!task) return tasks;

  const rest = tasks.filter((item) => item.id !== id);
  let index = beforeId ? rest.findIndex((item) => item.id === beforeId) : -1;

  if (index === -1) {
    const lastIndex = rest.findLastIndex(
      (item) => item.categoryId === task.categoryId && item.parentId === task.parentId && item.status === status
    );
    index = lastIndex === -1 ? rest.length : lastIndex + 1;
  }

  rest.splice(index, 0, { ...task, status });
  return rest;
};

export default function MemoProvider({ children }) {
  const toast = useToast();
  const { t } = useTranslation();
  const [categories, setCategories] = useState([]);
  const [categoriesStatus, setCategoriesStatus] = useState(LOAD_STATUS.IDLE);
  const [categoriesError, setCategoriesError] = useState("");
  const [tasks, setTasks] = useState([]);
  const [taskLoad, setTaskLoad] = useState({});
  const tasksRef = useRef(tasks);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const loadCategories = useCallback(async () => {
    setCategoriesStatus(LOAD_STATUS.LOADING);
    setCategoriesError("");
    try {
      setCategories(await categoryService.list());
      setCategoriesStatus(LOAD_STATUS.READY);
    } catch (error) {
      setCategoriesError(error.message);
      setCategoriesStatus(LOAD_STATUS.ERROR);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const loadTasks = useCallback(async (categoryId) => {
    setTaskLoad((prev) => ({
      ...prev,
      [categoryId]: { status: prev[categoryId]?.status === LOAD_STATUS.READY ? LOAD_STATUS.READY : LOAD_STATUS.LOADING, error: "" },
    }));
    try {
      const data = await taskService.listByCategory(categoryId);
      setTasks((prev) => [...prev.filter((task) => task.categoryId !== categoryId), ...data]);
      setTaskLoad((prev) => ({ ...prev, [categoryId]: { status: LOAD_STATUS.READY, error: "" } }));
    } catch (error) {
      setTaskLoad((prev) => ({ ...prev, [categoryId]: { status: LOAD_STATUS.ERROR, error: error.message } }));
    }
  }, []);

  const resync = useCallback(
    (categoryId, error) => {
      toast.error(t("errors.resync", { message: error.message }));
      loadTasks(categoryId);
    },
    [toast, loadTasks, t]
  );

  const getCategory = useCallback((id) => categories.find((category) => category.id === id), [categories]);

  const addCategory = useCallback(
    async (data) => {
      const category = await categoryService.create(data);
      setCategories((prev) => [...prev, category]);
      toast.success(t("category.created", { name: category.name }));
      return category;
    },
    [toast, t]
  );

  const updateCategory = useCallback(
    async (id, data) => {
      const category = await categoryService.update(id, data);
      setCategories((prev) => prev.map((item) => (item.id === id ? category : item)));
      toast.success(t("category.updated", { name: category.name }));
      return category;
    },
    [toast, t]
  );

  const deleteCategory = useCallback(
    async (id) => {
      const category = categories.find((item) => item.id === id);
      await categoryService.remove(id);
      setCategories((prev) => prev.filter((item) => item.id !== id));
      setTasks((prev) => prev.filter((task) => task.categoryId !== id));
      setTaskLoad((prev) => {
        const { [id]: _removed, ...rest } = prev;
        return rest;
      });
      toast.success(t("category.deleted", { name: category?.name ?? "" }));
    },
    [categories, toast, t]
  );

  const setStatuses = useCallback((categoryId, statuses) => {
    setCategories((prev) => prev.map((item) => (item.id === categoryId ? { ...item, statuses } : item)));
  }, []);

  const addStatus = useCallback(
    async (categoryId, data) => {
      const result = await statusService.create(categoryId, data);
      setStatuses(categoryId, result.statuses);
      return result.key;
    },
    [setStatuses]
  );

  // Optimistic: nama, warna, dan jenis grup langsung berubah; dikembalikan dari server jika gagal.
  const updateStatus = useCallback(
    async (categoryId, key, changes) => {
      const previous = categories.find((item) => item.id === categoryId)?.statuses ?? [];
      setStatuses(
        categoryId,
        previous.map((status) => (status.key === key ? { ...status, ...changes } : status))
      );
      try {
        const result = await statusService.update(categoryId, key, changes);
        setStatuses(categoryId, result.statuses);
      } catch (error) {
        setStatuses(categoryId, previous);
        toast.error(error.message);
      }
    },
    [categories, setStatuses, toast]
  );

  const removeStatus = useCallback(
    async (categoryId, key, moveTo) => {
      const result = await statusService.remove(categoryId, key, moveTo);
      setStatuses(categoryId, result.statuses);
      if (result.movedTasks > 0) {
        setTasks((prev) =>
          prev.map((task) => (task.categoryId === categoryId && task.status === key ? { ...task, status: moveTo } : task))
        );
        loadTasks(categoryId);
      }
    },
    [setStatuses, loadTasks]
  );

  // Server membuat task baru di grup pertama kategori; grup lain dipindah setelahnya.
  const addTask = useCallback(async (categoryId, data, status) => {
    let task = await taskService.create(categoryId, data);
    if (status && status !== task.status) task = await taskService.move(task.id, status, null);
    setTasks((prev) => [...prev, task]);
    return task;
  }, []);

  const addSubtask = useCallback(async (parentId, data) => {
    const task = await taskService.createSubtask(parentId, data);
    setTasks((prev) => [...prev, task]);
    return task;
  }, []);

  const updateTask = useCallback(async (id, data) => {
    const task = await taskService.update(id, data);
    setTasks((prev) => prev.map((item) => (item.id === id ? task : item)));
    return task;
  }, []);

  const deleteTask = useCallback(
    async (id) => {
      const task = tasksRef.current.find((item) => item.id === id);
      if (!task) return;
      setTasks((prev) => prev.filter((item) => item.id !== id && item.parentId !== id));
      try {
        await taskService.remove(id);
      } catch (error) {
        resync(task.categoryId, error);
      }
    },
    [resync]
  );

  const moveTask = useCallback(
    async (id, status, beforeId = null) => {
      const task = tasksRef.current.find((item) => item.id === id);
      if (!task) return;
      setTasks((prev) => reorder(prev, id, status, beforeId));
      try {
        await taskService.move(id, status, beforeId);
      } catch (error) {
        resync(task.categoryId, error);
      }
    },
    [resync]
  );

  // Optimistic update parsial. Respons server hanya menimpa field yang dikirim,
  // supaya respons lama tidak menimpa perubahan lain yang sedang berjalan.
  const patchTask = useCallback(
    async (id, changes) => {
      const task = tasksRef.current.find((item) => item.id === id);
      if (!task) return;
      setTasks((prev) => prev.map((item) => (item.id === id ? { ...item, ...changes } : item)));
      try {
        const saved = await taskService.patch(id, changes);
        const fields = Object.fromEntries(Object.keys(changes).map((key) => [key, saved[key]]));
        setTasks((prev) =>
          prev.map((item) => (item.id === id ? { ...item, ...fields, updatedAt: saved.updatedAt } : item))
        );
      } catch (error) {
        resync(task.categoryId, error);
      }
    },
    [resync]
  );

  const toggleChecklistItem = useCallback(
    async (taskId, itemId) => {
      const task = tasksRef.current.find((item) => item.id === taskId);
      const item = task?.checklist.find((entry) => entry.id === itemId);
      if (!item) return;

      const done = !item.done;
      setTasks((prev) =>
        prev.map((entry) =>
          entry.id === taskId
            ? { ...entry, checklist: entry.checklist.map((check) => (check.id === itemId ? { ...check, done } : check)) }
            : entry
        )
      );
      try {
        await taskService.toggleChecklistItem(taskId, itemId, done);
      } catch (error) {
        resync(task.categoryId, error);
      }
    },
    [resync]
  );

  const taskCountByCategory = useMemo(() => {
    const loadedCounts = tasks.reduce((acc, task) => {
      if (task.parentId) return acc;
      acc[task.categoryId] = (acc[task.categoryId] || 0) + 1;
      return acc;
    }, {});

    return Object.fromEntries(
      categories.map((category) => [
        category.id,
        taskLoad[category.id]?.status === LOAD_STATUS.READY ? loadedCounts[category.id] || 0 : category.taskCount,
      ])
    );
  }, [categories, tasks, taskLoad]);

  const value = useMemo(
    () => ({
      categories,
      categoriesStatus,
      categoriesError,
      tasks,
      taskLoad,
      taskCountByCategory,
      loadCategories,
      loadTasks,
      getCategory,
      addCategory,
      updateCategory,
      deleteCategory,
      addStatus,
      updateStatus,
      removeStatus,
      addTask,
      addSubtask,
      updateTask,
      deleteTask,
      moveTask,
      patchTask,
      toggleChecklistItem,
    }),
    [
      categories,
      categoriesStatus,
      categoriesError,
      tasks,
      taskLoad,
      taskCountByCategory,
      loadCategories,
      loadTasks,
      getCategory,
      addCategory,
      updateCategory,
      deleteCategory,
      addStatus,
      updateStatus,
      removeStatus,
      addTask,
      addSubtask,
      updateTask,
      deleteTask,
      moveTask,
      patchTask,
      toggleChecklistItem,
    ]
  );

  return <MemoContext.Provider value={value}>{children}</MemoContext.Provider>;
}
