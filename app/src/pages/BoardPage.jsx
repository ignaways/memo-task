import { useParams } from "react-router-dom";
import CategoryBoard from "../components/board/CategoryBoard";
import BoardSkeleton from "../components/board/BoardSkeleton";
import ErrorState from "../components/ui/ErrorState";
import NotFoundPage from "./NotFoundPage";
import { LOAD_STATUS } from "../constants/loadStatus";
import useMemoStore from "../hooks/useMemoStore";
import useTranslation from "../hooks/useTranslation";

export default function BoardPage() {
  const { categoryId } = useParams();
  const { t } = useTranslation();
  const { getCategory, categoriesStatus, categoriesError, loadCategories } = useMemoStore();
  const category = getCategory(categoryId);

  if (!category && categoriesStatus === LOAD_STATUS.ERROR) {
    return (
      <div className="h-full overflow-y-auto p-8">
        <ErrorState message={categoriesError} onRetry={loadCategories} />
      </div>
    );
  }

  if (!category && categoriesStatus !== LOAD_STATUS.READY) {
    return (
      <div className="h-full overflow-y-auto px-6 sm:px-10 lg:px-16 xl:px-24 py-10 lg:py-14" aria-busy="true">
        <div className="h-9 w-56 animate-pulse rounded bg-stone-200" />
        <BoardSkeleton />
      </div>
    );
  }

  if (!category) {
    return (
      <div className="h-full overflow-y-auto">
        <NotFoundPage message={t("notFound.category")} />
      </div>
    );
  }

  return <CategoryBoard key={category.id} category={category} />;
}
