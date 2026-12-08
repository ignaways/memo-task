import IconButton from "./IconButton";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";
import { addDays, formatDeadline, parseDateInput, toDateInput, todayInput } from "../../utils/date";
import useTranslation from "../../hooks/useTranslation";

export const monthStart = (value) => {
  const date = parseDateInput(value);
  return new Date(date.getFullYear(), date.getMonth(), 1);
};

// 6 minggu mulai Senin, supaya tinggi kalender selalu sama.
const buildMonthGrid = (month) => {
  const first = new Date(month);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const start = toDateInput(first);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
};

/**
 * Kalender bulanan. `range` ({ start, end }) disorot; `onPick` opsional (tanpa onPick kalender hanya menampilkan).
 */
export default function MonthCalendar({ month, onMonthChange, range, onPick }) {
  const { t, locale } = useTranslation();
  const today = todayInput();
  const days = buildMonthGrid(month);
  const weekdays = days
    .slice(0, 7)
    .map((day) => parseDateInput(day).toLocaleDateString(locale, { weekday: "short" }).slice(0, 2));

  const shift = (amount) => onMonthChange(new Date(month.getFullYear(), month.getMonth() + amount, 1));

  return (
    <div>
      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-semibold capitalize text-stone-800">
          {month.toLocaleDateString(locale, { month: "short", year: "numeric" })}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMonthChange(monthStart(today))}
            className="rounded px-1.5 py-0.5 text-xs font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800"
          >
            {t("datePicker.today")}
          </button>
          <IconButton onClick={() => shift(-1)} aria-label={t("timeline.prev")}>
            <ChevronLeftIcon size={14} />
          </IconButton>
          <IconButton onClick={() => shift(1)} aria-label={t("timeline.next")}>
            <ChevronRightIcon size={14} />
          </IconButton>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-7 text-center text-[11px] font-medium text-stone-400">
        {weekdays.map((day, index) => (
          <span key={index} className="py-1">
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 text-center text-sm">
        {days.map((day) => {
          const date = parseDateInput(day);
          const inMonth = date.getMonth() === month.getMonth();
          const isEdge = Boolean(range?.start) && (day === range.start || day === range.end);
          const inRange = Boolean(range?.start && range?.end) && day > range.start && day < range.end;
          const isToday = day === today;
          const className = `mx-auto flex h-8 w-8 items-center justify-center rounded-md transition ${
            isEdge
              ? "bg-primary-800 font-semibold text-white"
              : inRange
                ? "bg-primary-100 text-stone-800"
                : `${onPick ? "hover:bg-stone-100" : ""} ${inMonth ? "text-stone-800" : "text-stone-300"}`
          } ${isToday && !isEdge ? "font-bold text-secondary-700" : ""}`;

          return onPick ? (
            <button
              key={day}
              type="button"
              onClick={() => onPick(day)}
              aria-pressed={isEdge}
              aria-label={formatDeadline(day, locale)}
              className={`${className} focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400`}
            >
              {date.getDate()}
            </button>
          ) : (
            <span key={day} className={className}>
              {date.getDate()}
            </span>
          );
        })}
      </div>
    </div>
  );
}
