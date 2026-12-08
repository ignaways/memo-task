import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../sidebar/Sidebar";
import IconButton from "../ui/IconButton";
import { MenuIcon } from "../ui/Icons";
import { ADD_CATEGORY_EVENT } from "../../constants/tasks";
import useTranslation from "../../hooks/useTranslation";

export default function WorkspaceLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const open = () => setSidebarOpen(true);
    window.addEventListener(ADD_CATEGORY_EVENT, open);
    return () => window.removeEventListener(ADD_CATEGORY_EVENT, open);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden bg-white">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-stone-200 px-3 py-2 lg:hidden">
          <IconButton onClick={() => setSidebarOpen(true)} aria-label={t("sidebar.open")}>
            <MenuIcon size={20} />
          </IconButton>
          <span className="text-sm font-semibold text-stone-800">Memo Board</span>
        </div>
        <div className="min-h-0 flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
