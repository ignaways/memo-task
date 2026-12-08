import { useCallback, useEffect, useState } from "react";
import Popover from "../ui/Popover";
import { PlusIcon } from "../ui/Icons";
import FilterChip from "./FilterChip";
import FieldIcon from "./FieldIcon";
import { FILTER_FIELDS } from "../../utils/taskFilters";
import useTranslation from "../../hooks/useTranslation";

function AddFilterMenu({ open, onOpenChange, onAdd }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const normalized = query.trim().toLowerCase();
  const fields = FILTER_FIELDS.filter((field) => t(`filter.fields.${field.id}`).toLowerCase().includes(normalized));

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  return (
    <Popover
      open={open}
      onClose={close}
      className="w-60"
      trigger={
        <button
          type="button"
          onClick={() => onOpenChange(!open)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
        >
          <PlusIcon size={12} />
          {t("filter.add")}
        </button>
      }
    >
      <input
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && fields[0]) {
            event.preventDefault();
            onAdd(fields[0].id);
          }
        }}
        placeholder={t("filter.filterBy")}
        aria-label={t("filter.filterBy")}
        className="w-full rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm outline-none placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-secondary-300"
      />
      <ul role="menu" className="mt-1.5">
        {fields.map((field) => (
          <li key={field.id}>
            <button
              type="button"
              role="menuitem"
              onClick={() => onAdd(field.id)}
              className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm text-stone-700 hover:bg-stone-100 focus:bg-stone-100 focus:outline-none"
            >
              <span className="text-stone-500">
                <FieldIcon field={field.id} size={15} />
              </span>
              {t(`filter.fields.${field.id}`)}
            </button>
          </li>
        ))}
        {fields.length === 0 && <li className="px-2 py-2 text-xs text-stone-400">{t("filter.noOptions")}</li>}
      </ul>
    </Popover>
  );
}

export default function FilterBar({ filters, options, autoOpenAdd, onAdd, onChange, onRemove, onReset }) {
  const { t } = useTranslation();
  const [openId, setOpenId] = useState(null);
  const [addOpen, setAddOpen] = useState(Boolean(autoOpenAdd));

  const handleAdd = (fieldId) => {
    const filter = onAdd(fieldId);
    setAddOpen(false);
    setOpenId(filter.id);
  };

  const handleRemove = (id) => {
    setOpenId(null);
    onRemove(id);
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <FilterChip
          key={filter.id}
          filter={filter}
          options={options[filter.field] ?? []}
          open={openId === filter.id}
          onOpenChange={(next) => setOpenId(next ? filter.id : null)}
          onChange={(changes) => onChange(filter.id, changes)}
          onRemove={() => handleRemove(filter.id)}
        />
      ))}

      <AddFilterMenu open={addOpen} onOpenChange={setAddOpen} onAdd={handleAdd} />

      {filters.length > 0 && (
        <button
          type="button"
          onClick={() => {
            setOpenId(null);
            onReset();
          }}
          className="ml-auto rounded px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
        >
          {t("filter.reset")}
        </button>
      )}
    </div>
  );
}
