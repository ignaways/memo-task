import { useEffect, useMemo, useRef, useState } from "react";
import { useMatch, useNavigate, useSearchParams } from "react-router-dom";
import SidebarCategory from "./SidebarCategory";
import CategoryModal from "../category/CategoryModal";
import ConfirmDialog from "../modal/ConfirmDialog";
import LanguageSwitcher from "../ui/LanguageSwitcher";
import IconButton from "../ui/IconButton";
import { CloseIcon, LogoutIcon, PlusIcon, SOCIAL_ICONS } from "../ui/Icons";
import { DEFAULT_CATEGORY_COLOR, DEFAULT_CATEGORY_ICON } from "../../constants/categoryIcons";
import { LOAD_STATUS } from "../../constants/loadStatus";
import { ADD_CATEGORY_EVENT, createDraftTask } from "../../constants/tasks";
import { BRAND } from "../../constants/brand";
import useAuth from "../../hooks/useAuth";
import useMemoStore from "../../hooks/useMemoStore";
import useToast from "../../hooks/useToast";
import useTranslation from "../../hooks/useTranslation";

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const {
    categories,
    categoriesStatus,
    tasks,
    taskLoad,
    taskCountByCategory,
    loadTasks,
    addCategory,
    updateCategory,
    deleteCategory,
    addTask,
  } = useMemoStore();
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const match = useMatch("/categories/:categoryId");
  const activeCategoryId = match?.params.categoryId ?? null;
  const activeTaskId = activeCategoryId ? searchParams.get("task") : null;

  const [expanded, setExpanded] = useState(() => new Set());
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const addInputRef = useRef(null);

  // Task induk per kategori, untuk daftar di bawah kategori yang dibuka.
  const rootTasksByCategory = useMemo(() => {
    const map = new Map();
    tasks.forEach((task) => {
      if (task.parentId) return;
      if (!map.has(task.categoryId)) map.set(task.categoryId, []);
      map.get(task.categoryId).push(task);
    });
    return map;
  }, [tasks]);

  useEffect(() => {
    if (activeCategoryId) setExpanded((prev) => (prev.has(activeCategoryId) ? prev : new Set(prev).add(activeCategoryId)));
  }, [activeCategoryId]);

  useEffect(() => {
    const openAdd = () => setAdding(true);
    window.addEventListener(ADD_CATEGORY_EVENT, openAdd);
    return () => window.removeEventListener(ADD_CATEGORY_EVENT, openAdd);
  }, []);

  useEffect(() => {
    if (adding) addInputRef.current?.focus();
  }, [adding]);

  const toggle = (categoryId) => {
    const willExpand = !expanded.has(categoryId);
    if (willExpand && !taskLoad[categoryId]) loadTasks(categoryId);
    setExpanded((prev) => {
      const next = new Set(prev);
      if (willExpand) next.add(categoryId);
      else next.delete(categoryId);
      return next;
    });
  };

  // Pertahankan view yang sedang aktif saat membuka task di kategori yang sama.
  const taskLink = (categoryId, taskId) => {
    const params = new URLSearchParams();
    const view = categoryId === activeCategoryId ? searchParams.get("view") : null;
    if (view) params.set("view", view);
    params.set("task", taskId);
    return `/categories/${categoryId}?${params}`;
  };

  const handleAddTask = async (category) => {
    try {
      const task = await addTask(category.id, createDraftTask(t("task.untitled")));
      setExpanded((prev) => new Set(prev).add(category.id));
      navigate(`${taskLink(category.id, task.id)}&new=1`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const cancelAdd = () => {
    setAdding(false);
    setNewName("");
  };

  const submitCategory = async (event) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name || saving) return;
    setSaving(true);
    try {
      const category = await addCategory({ name, description: "", icon: DEFAULT_CATEGORY_ICON, color: DEFAULT_CATEGORY_COLOR });
      cancelAdd();
      navigate(`/categories/${category.id}`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    const { id } = deleting;
    await deleteCategory(id);
    if (id === activeCategoryId) navigate("/", { replace: true });
  };

  const deletingCount = deleting ? taskCountByCategory[deleting.id] || 0 : 0;

  return (
    <>
      {open && <div className="animate-fade-in fixed inset-0 z-40 bg-stone-900/40 lg:hidden" onClick={onClose} />}
      <aside
        aria-label={t("sidebar.aria")}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-stone-200 bg-stone-50 transition-transform lg:static lg:z-auto lg:w-64 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 px-3 pt-3 pb-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-800 text-sm font-semibold text-white"
          >
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-stone-800">{t("header.greeting", { name: user.name })}</p>
            <p className="truncate text-[11px] text-stone-500">Memo Board</p>
          </div>
          <IconButton onClick={onClose} aria-label={t("common.close")} className="lg:hidden">
            <CloseIcon size={18} />
          </IconButton>
        </div>


        <nav className="flex-1 overflow-y-auto px-2 pb-4">
          <div className="group flex items-center justify-between px-1.5 pt-2 pb-1">
            <h2 className="text-xs font-semibold text-stone-500">{t("sidebar.categories")}</h2>
            <button
              type="button"
              onClick={() => setAdding(true)}
              aria-label={t("sidebar.addCategory")}
              title={t("sidebar.addCategory")}
              className="rounded p-0.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
            >
              <PlusIcon size={14} />
            </button>
          </div>

          {categoriesStatus === LOAD_STATUS.LOADING && categories.length === 0 && (
            <div className="space-y-2 px-2 py-1" aria-busy="true">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-5 animate-pulse rounded bg-stone-200" />
              ))}
            </div>
          )}

          <ul className="space-y-0.5">
            {categories.map((category) => (
              <SidebarCategory
                key={category.id}
                category={category}
                isActive={category.id === activeCategoryId}
                activeTaskId={category.id === activeCategoryId ? activeTaskId : null}
                expanded={expanded.has(category.id)}
                tasks={rootTasksByCategory.get(category.id) ?? []}
                loadStatus={taskLoad[category.id]?.status}
                taskLink={taskLink}
                onToggle={() => toggle(category.id)}
                onAddTask={handleAddTask}
                onEdit={setEditing}
                onDelete={setDeleting}
              />
            ))}
          </ul>

          {adding ? (
            <form onSubmit={submitCategory} className="mt-1 px-1.5">
              <input
                ref={addInputRef}
                value={newName}
                maxLength={80}
                disabled={saving}
                onChange={(event) => setNewName(event.target.value)}
                onBlur={() => !newName.trim() && cancelAdd()}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.stopPropagation();
                    cancelAdd();
                  }
                }}
                placeholder={t("sidebar.categoryPlaceholder")}
                aria-label={t("sidebar.addCategory")}
                className="w-full rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
              />
              <p className="mt-1 px-0.5 text-[11px] text-stone-400">{t("sidebar.categoryHint")}</p>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm text-stone-500 transition hover:bg-stone-200/50 hover:text-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
            >
              <PlusIcon size={14} />
              {t("sidebar.addCategory")}
            </button>
          )}
        </nav>

        <div className="space-y-1 border-t border-stone-200 px-2 pt-2 pb-1">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-xs font-medium text-stone-500">{t("common.language")}</span>
            <LanguageSwitcher variant="light" />
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-stone-600 transition hover:bg-stone-200/50 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
          >
            <LogoutIcon size={15} />
            {t("header.logout")}
          </button>
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-stone-200 px-3 py-2.5">
          <p className="truncate text-[11px] text-stone-400">
            &copy; {new Date().getFullYear()} {BRAND.name}
          </p>
          <ul className="flex gap-0.5">
            {BRAND.socials.map(({ label, href, icon }) => {
              const Icon = SOCIAL_ICONS[icon];
              return (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="flex h-6 w-6 items-center justify-center rounded text-stone-400 transition hover:bg-stone-200 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
                  >
                    {Icon && <Icon size={13} />}
                  </a>
                </li>
              );
            })}
          </ul>
        </footer>
      </aside>

      <CategoryModal
        open={Boolean(editing)}
        category={editing}
        onClose={() => setEditing(null)}
        onSubmit={(data) => updateCategory(editing.id, data)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t("category.deleteTitle")}
        message={
          deletingCount > 0
            ? t("category.deleteWithTasks", { name: deleting?.name, count: deletingCount })
            : t("category.deleteEmpty", { name: deleting?.name })
        }
      />
    </>
  );
}
