import { Navigate } from "react-router-dom";
import Button from "../components/ui/Button";
import ErrorState from "../components/ui/ErrorState";
import ServerWakeHint from "../components/ui/ServerWakeHint";
import Spinner from "../components/ui/Spinner";
import { PlusIcon } from "../components/ui/Icons";
import { LOAD_STATUS } from "../constants/loadStatus";
import { ADD_CATEGORY_EVENT } from "../constants/tasks";
import useMemoStore from "../hooks/useMemoStore";
import useTranslation from "../hooks/useTranslation";

export default function HomePage() {
  const { categories, categoriesStatus, categoriesError, loadCategories } = useMemoStore();
  const { t } = useTranslation();

  if (categoriesStatus === LOAD_STATUS.ERROR) {
    return (
      <div className="h-full overflow-y-auto p-8">
        <ErrorState message={categoriesError} onRetry={loadCategories} />
      </div>
    );
  }

  if (categoriesStatus !== LOAD_STATUS.READY) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-stone-500">
        <Spinner size={24} />
        <ServerWakeHint active />
      </div>
    );
  }

  if (categories.length > 0) return <Navigate to={`/categories/${categories[0].id}`} replace />;

  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <p className="text-lg font-semibold text-stone-800">{t("category.emptyTitle")}</p>
      <p className="mt-1 max-w-sm text-sm text-stone-500">{t("home.emptyHint")}</p>
      <Button className="mt-6" onClick={() => window.dispatchEvent(new Event(ADD_CATEGORY_EVENT))}>
        <PlusIcon />
        {t("sidebar.addCategory")}
      </Button>
    </div>
  );
}
