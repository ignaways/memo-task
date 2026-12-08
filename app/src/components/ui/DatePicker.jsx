import { useState } from "react";
import MonthCalendar, { monthStart } from "./MonthCalendar";
import { diffInDays, formatDeadline, todayInput } from "../../utils/date";
import useTranslation from "../../hooks/useTranslation";

export function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm text-stone-700 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
    >
      {label}
      <span className={`relative h-4 w-7 rounded-full transition ${checked ? "bg-primary-800" : "bg-stone-300"}`}>
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${checked ? "left-3.5" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

/**
 * Pemilih tanggal untuk task. Tanpa "Tanggal akhir": satu tanggal disimpan sebagai deadline.
 * Dengan "Tanggal akhir": klik pertama memilih tanggal mulai, klik kedua memilih deadline.
 */
export default function DatePicker({ startDate, deadline, onChange }) {
  const { t, locale } = useTranslation();
  const [month, setMonth] = useState(() => monthStart(deadline || startDate || todayInput()));
  const [isRange, setIsRange] = useState(Boolean(startDate && deadline));
  const [picking, setPicking] = useState("start");

  const pick = (day) => {
    if (!isRange) {
      onChange({ startDate: null, deadline: day });
      return;
    }
    if (picking === "start" || !startDate) {
      onChange({ startDate: day, deadline: deadline && deadline >= day ? deadline : day });
      setPicking("end");
      return;
    }
    if (day < startDate) {
      onChange({ startDate: day, deadline: startDate });
    } else {
      onChange({ startDate, deadline: day });
    }
    setPicking("start");
  };

  const toggleRange = (next) => {
    setIsRange(next);
    setPicking("end");
    const anchor = deadline || startDate;
    if (!anchor) return;
    onChange(next ? { startDate: anchor, deadline: anchor } : { startDate: null, deadline: anchor });
  };

  const rangeStart = startDate || deadline;
  const rangeEnd = deadline || startDate;

  const summary = rangeStart
    ? rangeStart === rangeEnd
      ? formatDeadline(rangeStart, locale)
      : `${formatDeadline(rangeStart, locale)} → ${formatDeadline(rangeEnd, locale)}`
    : t("detail.noDate");

  return (
    <div className="w-72 p-1.5">
      <div className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm text-stone-800">{summary}</div>
      {isRange && (
        <p className="mt-1.5 px-1 text-xs text-stone-500">
          {picking === "start" ? t("datePicker.pickStart") : t("datePicker.pickEnd")}
        </p>
      )}

      <div className="mt-3">
        <MonthCalendar month={month} onMonthChange={setMonth} range={{ start: rangeStart, end: rangeEnd }} onPick={pick} />
      </div>

      <div className="mt-2 border-t border-stone-100 pt-1.5">
        <Switch checked={isRange} onChange={toggleRange} label={t("datePicker.endDate")} />
        <button
          type="button"
          onClick={() => {
            setPicking("start");
            onChange({ startDate: null, deadline: null });
          }}
          className="w-full rounded-md px-2 py-1.5 text-left text-sm text-stone-700 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
        >
          {t("datePicker.clear")}
        </button>
      </div>
      {rangeStart && rangeStart !== rangeEnd && (
        <p className="px-2 pb-1 text-[11px] text-stone-400">
          {t("datePicker.duration", { days: diffInDays(rangeStart, rangeEnd) + 1 })}
        </p>
      )}
    </div>
  );
}
