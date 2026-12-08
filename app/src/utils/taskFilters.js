import { addDays, parseDateInput, toDateInput, todayInput } from "./date";

export const FILTER_FIELDS = [
  { id: "title", type: "text" },
  { id: "status", type: "options" },
  { id: "priority", type: "options" },
  { id: "tags", type: "options" },
  { id: "startDate", type: "date" },
  { id: "deadline", type: "date" },
];

export const DATE_OPERATORS = ["relative", "on", "before", "after", "between", "empty", "notEmpty"];
export const RELATIVE_WHEN = ["last", "this", "next"];
export const RELATIVE_UNITS = ["day", "week", "month"];

export const getField = (id) => FILTER_FIELDS.find((field) => field.id === id);

export const createFilter = (fieldId) => {
  const field = getField(fieldId);
  const id = `${fieldId}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  if (field.type === "text") return { id, field: fieldId, operator: "contains", value: "" };
  if (field.type === "options") return { id, field: fieldId, operator: "is", value: [] };
  return { id, field: fieldId, operator: "relative", value: { when: "this", unit: "week" } };
};

// Rentang tanggal untuk operator "relatif terhadap hari ini". Minggu dimulai hari Senin.
export const getRelativeRange = ({ when, unit }, today = todayInput()) => {
  const step = { last: -1, this: 0, next: 1 }[when] ?? 0;

  if (unit === "day") {
    const day = addDays(today, step);
    return { start: day, end: day };
  }

  if (unit === "week") {
    const date = parseDateInput(today);
    const monday = addDays(today, -((date.getDay() + 6) % 7) + step * 7);
    return { start: monday, end: addDays(monday, 6) };
  }

  const date = parseDateInput(today);
  const first = new Date(date.getFullYear(), date.getMonth() + step, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  return { start: toDateInput(first), end: toDateInput(last) };
};

export const getDateFilterRange = (filter, today) => {
  const { operator, value } = filter;
  if (operator === "relative") return getRelativeRange(value, today);
  if (operator === "on" && value) return { start: value, end: value };
  if (operator === "between" && value?.start) return { start: value.start, end: value.end || value.start };
  if ((operator === "before" || operator === "after") && value) return { start: value, end: value };
  return null;
};

// Filter tanpa nilai (mis. multi-select kosong) tetap tampil sebagai chip tetapi tidak menyaring apa pun.
export const isFilterActive = (filter) => {
  const field = getField(filter.field);
  if (!field) return false;
  if (field.type === "text") return filter.value.trim().length > 0;
  if (field.type === "options") return filter.value.length > 0;
  if (["relative", "empty", "notEmpty"].includes(filter.operator)) return true;
  if (filter.operator === "between") return Boolean(filter.value?.start && filter.value?.end);
  return Boolean(filter.value);
};

const matchesDate = (date, filter, today) => {
  if (filter.operator === "empty") return !date;
  if (filter.operator === "notEmpty") return Boolean(date);
  if (!date) return false;
  if (filter.operator === "before") return date < filter.value;
  if (filter.operator === "after") return date > filter.value;
  const range = getDateFilterRange(filter, today);
  return Boolean(range) && date >= range.start && date <= range.end;
};

export const matchesFilter = (task, filter, today = todayInput()) => {
  if (!isFilterActive(filter)) return true;
  const field = getField(filter.field);

  if (field.type === "text") return task.title.toLowerCase().includes(filter.value.trim().toLowerCase());
  if (filter.field === "tags") return task.tags.some((tag) => filter.value.includes(tag));
  if (field.type === "options") return filter.value.includes(task[filter.field]);
  return matchesDate(task[filter.field], filter, today);
};

// Semua filter digabung dengan AND.
export const matchesAll = (task, filters, today = todayInput()) => filters.every((filter) => matchesFilter(task, filter, today));
