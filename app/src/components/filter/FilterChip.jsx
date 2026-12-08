import { useCallback, useEffect, useRef, useState } from "react";
import Popover from "../ui/Popover";
import MonthCalendar, { monthStart } from "../ui/MonthCalendar";
import PriorityBadge from "../ui/PriorityBadge";
import StatusBadge from "../ui/StatusBadge";
import TagChip from "../ui/TagChip";
import { ChevronDownIcon, MoreIcon, TrashIcon } from "../ui/Icons";
import FieldIcon from "./FieldIcon";
import {
  DATE_OPERATORS,
  RELATIVE_UNITS,
  RELATIVE_WHEN,
  getDateFilterRange,
  getField,
  isFilterActive,
} from "../../utils/taskFilters";
import { formatShortDate, todayInput } from "../../utils/date";
import useTranslation from "../../hooks/useTranslation";
import useStatuses from "../../hooks/useStatuses";

const selectClass =
  "rounded-md border border-stone-200 bg-white px-1.5 py-1 text-xs text-stone-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-secondary-300";

const searchClass =
  "w-full rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm text-stone-900 outline-none placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-secondary-300";

function renderOption(fieldId, value) {
  if (fieldId === "status") return <StatusBadge status={value} />;
  if (fieldId === "priority") return <PriorityBadge priority={value} />;
  return <TagChip tag={value} />;
}

export function useFilterSummary() {
  const { t, locale } = useTranslation();
  const statuses = useStatuses();

  return (filter) => {
    if (!isFilterActive(filter)) return "";
    const field = getField(filter.field);
    const { operator, value } = filter;

    if (field.type === "text") return `"${value.trim()}"`;

    if (field.type === "options") {
      const labels = value.map((item) => {
        if (filter.field === "status") return statuses.label(item);
        if (filter.field === "priority") return t(`priorities.${item}`);
        return `#${item}`;
      });
      return labels.length > 2 ? `${labels.slice(0, 2).join(", ")} +${labels.length - 2}` : labels.join(", ");
    }

    if (operator === "relative") return t(`filter.relative.${value.when}.${value.unit}`);
    if (operator === "empty" || operator === "notEmpty") return t(`filter.operators.${operator}`);
    if (operator === "between") return `${formatShortDate(value.start, locale)} → ${formatShortDate(value.end, locale)}`;
    if (operator === "on") return formatShortDate(value, locale);
    return `${t(`filter.operators.${operator}`)} ${formatShortDate(value, locale)}`;
  };
}

function TextEditor({ filter, onChange }) {
  const { t } = useTranslation();
  return (
    <input
      autoFocus
      value={filter.value}
      maxLength={150}
      onChange={(event) => onChange({ value: event.target.value })}
      placeholder={t("filter.typeValue")}
      aria-label={t("filter.typeValue")}
      className={searchClass}
    />
  );
}

function OptionsEditor({ filter, options, onChange }) {
  const { t } = useTranslation();
  const statuses = useStatuses();
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase().replace(/^#/, "");
  const label = (value) =>
    filter.field === "status"
      ? statuses.label(value)
      : filter.field === "priority"
        ? t(`priorities.${value}`)
        : value;
  const visible = options.filter((value) => label(value).toLowerCase().includes(normalized));

  const toggle = (value) =>
    onChange({
      value: filter.value.includes(value) ? filter.value.filter((item) => item !== value) : [...filter.value, value],
    });

  return (
    <div>
      <input
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("filter.selectOptions")}
        aria-label={t("filter.selectOptions")}
        className={searchClass}
      />
      <ul className="mt-1.5 max-h-56 overflow-y-auto" role="listbox" aria-multiselectable="true">
        {visible.length === 0 && <li className="px-2 py-2 text-xs text-stone-400">{t("filter.noOptions")}</li>}
        {visible.map((value) => {
          const checked = filter.value.includes(value);
          return (
            <li key={value}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-stone-100">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(value)}
                  className="h-4 w-4 shrink-0 accent-primary-700"
                />
                {renderOption(filter.field, value)}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DateEditor({ filter, onChange }) {
  const { t } = useTranslation();
  const today = todayInput();
  const range = getDateFilterRange(filter, today);
  const [month, setMonth] = useState(() => monthStart(range?.start ?? today));
  const { operator, value } = filter;

  const pick = (day) => {
    if (operator !== "between") {
      onChange({ value: day });
      return;
    }
    // Klik pertama memulai rentang baru, klik kedua menutupnya.
    if (!value?.start || value.end) onChange({ value: { start: day, end: "" } });
    else if (day < value.start) onChange({ value: { start: day, end: value.start } });
    else onChange({ value: { start: value.start, end: day } });
  };

  const showCalendar = !["empty", "notEmpty"].includes(operator);
  const calendarRange =
    operator === "between" && value?.start && !value.end ? { start: value.start, end: value.start } : range;

  return (
    <div>
      {operator === "relative" && (
        <select
          value={`${value.when}:${value.unit}`}
          onChange={(event) => {
            const [when, unit] = event.target.value.split(":");
            onChange({ value: { when, unit } });
          }}
          aria-label={t("filter.relativeWhen")}
          className={`${selectClass} w-full py-1.5 text-sm`}
        >
          {RELATIVE_UNITS.map((unit) =>
            RELATIVE_WHEN.map((when) => (
              <option key={`${when}:${unit}`} value={`${when}:${unit}`}>
                {t(`filter.relative.${when}.${unit}`)}
              </option>
            ))
          )}
        </select>
      )}

      {showCalendar && (
        <div className="mt-3">
          <MonthCalendar
            month={month}
            onMonthChange={setMonth}
            range={calendarRange}
            onPick={operator === "relative" ? undefined : pick}
          />
        </div>
      )}

      {operator === "relative" && <p className="mt-2 border-t border-stone-100 pt-2 text-[11px] text-stone-400">{t("filter.relativeHint")}</p>}
      {operator === "between" && <p className="mt-2 text-[11px] text-stone-400">{value?.start && !value.end ? t("datePicker.pickEnd") : t("datePicker.pickStart")}</p>}
    </div>
  );
}

const defaultDateValue = (operator) => {
  if (operator === "relative") return { when: "this", unit: "week" };
  if (operator === "between") return { start: "", end: "" };
  if (operator === "empty" || operator === "notEmpty") return null;
  return todayInput();
};

export default function FilterChip({ filter, options, open, onOpenChange, onChange, onRemove }) {
  const { t } = useTranslation();
  const summary = useFilterSummary()(filter);
  const field = getField(filter.field);
  const isActive = isFilterActive(filter);
  const [menuOpen, setMenuOpen] = useState(false);
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const chipRef = useRef(null);

  useEffect(() => {
    if (!open) setMenuOpen(false);
  }, [open]);

  const fieldLabel = t(`filter.fields.${filter.field}`);
  const operatorLabel =
    field.type === "text" ? t("filter.operators.contains") : field.type === "options" ? t("filter.operators.is") : null;

  return (
    <Popover
      open={open}
      onClose={close}
      className="w-72 p-2.5"
      trigger={
        <button
          ref={chipRef}
          type="button"
          onClick={() => onOpenChange(!open)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={`relative inline-flex max-w-xs items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
            isActive
              ? "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100"
              : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
          }`}
        >
          <FieldIcon field={filter.field} />
          <span className="shrink-0">{fieldLabel}</span>
          {summary && <span className="truncate font-normal">: {summary}</span>}
          <ChevronDownIcon size={12} className="shrink-0" />
          {isActive && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-secondary-500 ring-2 ring-white" />}
        </button>
      }
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-stone-500">
          <span className="shrink-0 font-medium text-stone-700">{fieldLabel}</span>
          {operatorLabel ? (
            <span className="font-semibold text-stone-700">{operatorLabel}</span>
          ) : (
            <select
              value={filter.operator}
              onChange={(event) =>
                onChange({ operator: event.target.value, value: defaultDateValue(event.target.value) })
              }
              aria-label={t("filter.operator")}
              className={selectClass}
            >
              {DATE_OPERATORS.map((operator) => (
                <option key={operator} value={operator}>
                  {t(`filter.operators.${operator}`)}
                </option>
              ))}
            </select>
          )}
        </div>
        <Popover
          open={menuOpen}
          onClose={closeMenu}
          align="right"
          className="w-44"
          trigger={
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={t("filter.more")}
              className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
            >
              <MoreIcon size={14} />
            </button>
          }
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeMenu();
              onRemove();
              chipRef.current?.blur();
            }}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-rose-600 hover:bg-rose-50"
          >
            <TrashIcon size={14} />
            {t("filter.delete")}
          </button>
        </Popover>
      </div>

      {field.type === "text" && <TextEditor filter={filter} onChange={onChange} />}
      {field.type === "options" && <OptionsEditor filter={filter} options={options} onChange={onChange} />}
      {field.type === "date" && <DateEditor filter={filter} onChange={onChange} />}
    </Popover>
  );
}
