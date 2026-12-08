import useTranslation from "../../hooks/useTranslation";

export default function EmptyColumn({ isFiltering }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-black/10 px-3 py-4 text-center text-xs text-stone-400">
      {isFiltering ? t("board.emptyFiltered") : t("board.emptyColumn")}
    </div>
  );
}
