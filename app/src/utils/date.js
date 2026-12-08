const DAY_IN_MS = 86400000;

export const toDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const parseDateInput = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const formatDeadline = (value, locale = "id-ID") =>
  parseDateInput(value).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const getDeadlineState = (value, isComplete) => {
  if (!value) return null;
  if (isComplete) return "done";

  const today = parseDateInput(toDateInput(new Date()));
  const diff = Math.round((parseDateInput(value) - today) / DAY_IN_MS);

  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff <= 3) return "soon";
  return "upcoming";
};

export const addDays = (value, days) => {
  const date = parseDateInput(value);
  date.setDate(date.getDate() + days);
  return toDateInput(date);
};

export const diffInDays = (from, to) => Math.round((parseDateInput(to) - parseDateInput(from)) / DAY_IN_MS);

export const todayInput = () => toDateInput(new Date());

export const formatShortDate = (value, locale = "id-ID") =>
  parseDateInput(value).toLocaleDateString(locale, { day: "numeric", month: "short" });

// Rentang task untuk timeline: start_date..deadline. Jika hanya salah satu terisi, task dianggap satu hari.
export const getTaskRange = (task) => {
  const start = task.startDate || task.deadline;
  const end = task.deadline || task.startDate;
  return start ? { start, end } : null;
};

export const formatRange = (task, locale = "id-ID") => {
  const range = getTaskRange(task);
  if (!range) return "";
  if (range.start === range.end) return formatShortDate(range.start, locale);
  return `${formatShortDate(range.start, locale)} → ${formatShortDate(range.end, locale)}`;
};
