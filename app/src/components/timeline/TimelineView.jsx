import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import StatusBadge from "../ui/StatusBadge";
import TaskIcon from "../ui/TaskIcon";
import { ChevronLeftIcon, ChevronRightIcon, SubtaskIcon } from "../ui/Icons";
import useStatuses from "../../hooks/useStatuses";
import {
  addDays,
  diffInDays,
  formatRange,
  formatShortDate,
  getTaskRange,
  parseDateInput,
  toDateInput,
  todayInput,
} from "../../utils/date";
import useTranslation from "../../hooks/useTranslation";

const DAY_WIDTH = 44;
const ROW_HEIGHT = 60;
const DRAG_THRESHOLD = 4;
// Kartu yang lebih sempit dari ini menampilkan judul di sebelah kanan kartu.
const MIN_LABEL_WIDTH = 150;

const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);

// Jendela timeline: Senin sebelum tanggal 1 sampai Minggu setelah akhir bulan.
const buildWindow = (month) => {
  const first = new Date(month);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  last.setDate(last.getDate() + ((7 - last.getDay()) % 7));

  const start = toDateInput(first);
  const total = diffInDays(start, toDateInput(last)) + 1;
  return Array.from({ length: total }, (_, index) => addDays(start, index));
};

const overlaps = (range, from, to) => range.start <= to && range.end >= from;

const shiftRange = (mode, range, days) => {
  if (mode === "move") return { start: addDays(range.start, days), end: addDays(range.end, days) };
  if (mode === "start") {
    const start = addDays(range.start, days);
    return { start: start > range.end ? range.end : start, end: range.end };
  }
  const end = addDays(range.end, days);
  return { start: range.start, end: end < range.start ? range.start : end };
};

function TimelineBar({ task, range, windowStart, isSelected, isDragging, onPointerDown, onKeyDown }) {
  const { t, locale } = useTranslation();
  const statuses = useStatuses();
  const column = statuses.getColumn(task.status);
  const offset = diffInDays(windowStart, range.start);
  const span = diffInDays(range.start, range.end) + 1;
  const width = span * DAY_WIDTH - 6;
  const isNarrow = width < MIN_LABEL_WIDTH;
  const isComplete = statuses.isComplete(task.status);
  const dates = range.start === range.end ? formatShortDate(range.start, locale) : formatRange({ startDate: range.start, deadline: range.end }, locale);

  const label = (
    <>
      <div className="flex items-center gap-1.5">
        {task.parentId && <SubtaskIcon size={12} className="shrink-0 text-stone-400" />}
        <TaskIcon icon={task.icon} size={13} className="text-stone-600" />
        <span className={`truncate text-xs font-semibold ${isComplete ? "text-stone-400 line-through" : "text-stone-900"}`}>
          {task.title}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <StatusBadge status={task.status} className="!px-1.5 !py-0 text-[10px]" />
        <span className="truncate text-[11px] text-stone-500">{dates}</span>
      </div>
    </>
  );

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${task.title}, ${dates}`}
      aria-describedby="timeline-drag-hint"
      onPointerDown={(event) => onPointerDown(event, task, range, "move")}
      onKeyDown={(event) => onKeyDown(event, task, range)}
      className={`group absolute top-1.5 touch-none select-none rounded-lg border border-l-4 bg-white transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
        column.bar
      } border-stone-200 ${isSelected ? "ring-2 ring-primary-500" : ""} ${
        isDragging ? "z-20 cursor-grabbing shadow-xl" : "z-10 cursor-grab shadow-sm hover:shadow-md"
      }`}
      style={{ left: offset * DAY_WIDTH + 3, width, height: ROW_HEIGHT - 12 }}
    >
      <span
        aria-label={t("timeline.resizeStart")}
        onPointerDown={(event) => onPointerDown(event, task, range, "start")}
        className="absolute inset-y-0 -left-1 w-2.5 cursor-ew-resize rounded-l-lg opacity-0 transition group-hover:bg-stone-300/60 group-hover:opacity-100"
      />
      {!isNarrow && <div className="overflow-hidden px-2.5 py-1.5">{label}</div>}
      <span
        aria-label={t("timeline.resizeEnd")}
        onPointerDown={(event) => onPointerDown(event, task, range, "end")}
        className="absolute inset-y-0 -right-1 w-2.5 cursor-ew-resize rounded-r-lg opacity-0 transition group-hover:bg-stone-300/60 group-hover:opacity-100"
      />
      {isNarrow && (
        <div className="pointer-events-none absolute top-1/2 left-full ml-2 w-56 -translate-y-1/2 overflow-hidden">{label}</div>
      )}
    </div>
  );
}

export default function TimelineView({ tasks, subtasksByParent, selectedId, onOpen, onReschedule }) {
  const { t, locale } = useTranslation();
  const statuses = useStatuses();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [preview, setPreview] = useState(null);
  const dragRef = useRef(null);
  const scrollRef = useRef(null);
  const today = todayInput();

  const days = useMemo(() => buildWindow(month), [month]);
  const windowStart = days[0];
  const windowEnd = days[days.length - 1];
  const weeks = useMemo(() => Array.from({ length: days.length / 7 }, (_, index) => days.slice(index * 7, index * 7 + 7)), [days]);

  const { rows, unscheduled } = useMemo(() => {
    const scheduled = [];
    const missing = [];
    tasks.forEach((task) => {
      [task, ...(subtasksByParent.get(task.id) ?? [])].forEach((item) => {
        const range = getTaskRange(item);
        if (!range) missing.push(item);
        else if (overlaps(range, windowStart, windowEnd)) scheduled.push({ task: item, range });
      });
    });
    return { rows: scheduled, unscheduled: missing };
  }, [tasks, subtasksByParent, windowStart, windowEnd]);

  const scrollToDate = useCallback(
    (date, behavior = "smooth") => {
      const container = scrollRef.current;
      const index = diffInDays(windowStart, date);
      if (!container || index < 0) return;
      container.scrollTo({ left: Math.max(0, index * DAY_WIDTH - container.clientWidth / 3), behavior });
    },
    [windowStart]
  );

  useLayoutEffect(() => {
    if (today >= windowStart && today <= windowEnd) scrollToDate(today, "auto");
    else scrollRef.current?.scrollTo({ left: 0 });
  }, [windowStart, windowEnd, today, scrollToDate]);

  const shiftMonth = (amount) => setMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + amount, 1));

  const goToday = () => {
    const current = startOfMonth(new Date());
    if (current.getTime() === month.getTime()) scrollToDate(today);
    else setMonth(current);
  };

  const commit = (task, original, next) => {
    if (next.start === original.start && next.end === original.end) return;
    onReschedule(task.id, { startDate: next.start, deadline: next.end });
  };

  const handlePointerDown = (event, task, range, mode) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { task, range, mode, originX: event.clientX, moved: false };
    setPreview({ id: task.id, range });
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.originX;
    if (Math.abs(dx) > DRAG_THRESHOLD) drag.moved = true;
    if (!drag.moved) return;
    setPreview({ id: drag.task.id, range: shiftRange(drag.mode, drag.range, Math.round(dx / DAY_WIDTH)) });
  };

  const handlePointerUp = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setPreview(null);

    if (!drag.moved) {
      onOpen(drag.task);
      return;
    }
    const days = Math.round((event.clientX - drag.originX) / DAY_WIDTH);
    commit(drag.task, drag.range, shiftRange(drag.mode, drag.range, days));
  };

  const cancelDrag = () => {
    dragRef.current = null;
    setPreview(null);
  };

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape" && dragRef.current) cancelDrag();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Keyboard: Enter membuka detail, panah kiri/kanan menggeser jadwal, Shift+panah mengubah tanggal akhir.
  const handleKeyDown = (event, task, range) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(task);
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    commit(task, range, shiftRange(event.shiftKey ? "end" : "move", range, step));
  };

  const monthLabel = month.toLocaleDateString(locale, { month: "long", year: "numeric" });
  const todayIndex = diffInDays(windowStart, today);
  const width = days.length * DAY_WIDTH;

  return (
    <div className="mt-6">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={goToday}>
          {t("timeline.today")}
        </Button>
        <div className="flex items-center gap-1">
          <IconButton onClick={() => shiftMonth(-1)} aria-label={t("timeline.prev")}>
            <ChevronLeftIcon size={18} />
          </IconButton>
          <h2 className="min-w-36 text-center text-sm font-semibold capitalize text-stone-900" aria-live="polite">
            {monthLabel}
          </h2>
          <IconButton onClick={() => shiftMonth(1)} aria-label={t("timeline.next")}>
            <ChevronRightIcon size={18} />
          </IconButton>
        </div>
        <p id="timeline-drag-hint" className="text-xs text-stone-500 sm:ml-auto">
          {t("timeline.dragHint")}
        </p>
      </div>

      <div ref={scrollRef} className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <div className="relative" style={{ width, minWidth: "100%" }}>
          <div className="flex border-b border-stone-200 bg-stone-50">
            {weeks.map((week) => (
              <div
                key={week[0]}
                className="truncate border-r border-stone-200 px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-stone-500"
                style={{ width: 7 * DAY_WIDTH }}
              >
                {formatShortDate(week[0], locale)} – {formatShortDate(week[6], locale)}
              </div>
            ))}
          </div>

          <div className="flex border-b border-stone-200">
            {days.map((day) => {
              const date = parseDateInput(day);
              const isToday = day === today;
              const inMonth = date.getMonth() === month.getMonth();
              return (
                <div
                  key={day}
                  className={`flex flex-col items-center border-r border-stone-100 py-1.5 text-[11px] ${
                    inMonth ? "text-stone-600" : "text-stone-300"
                  }`}
                  style={{ width: DAY_WIDTH }}
                >
                  <span>{date.toLocaleDateString(locale, { weekday: "narrow" })}</span>
                  <span
                    className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded-full font-semibold ${
                      isToday ? "bg-primary-800 text-white" : ""
                    }`}
                  >
                    {date.getDate()}
                  </span>
                </div>
              );
            })}
          </div>

          <div
            className="relative"
            style={{ minHeight: Math.max(rows.length, 3) * ROW_HEIGHT }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={cancelDrag}
          >
            <div className="pointer-events-none absolute inset-0 flex" aria-hidden="true">
              {days.map((day) => {
                const weekday = parseDateInput(day).getDay();
                return (
                  <div
                    key={day}
                    className={`h-full border-r border-stone-100 ${weekday === 0 || weekday === 6 ? "bg-stone-50" : ""}`}
                    style={{ width: DAY_WIDTH }}
                  />
                );
              })}
            </div>

            {todayIndex >= 0 && todayIndex < days.length && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-0 w-px bg-primary-400"
                style={{ left: todayIndex * DAY_WIDTH + DAY_WIDTH / 2 }}
              />
            )}

            {rows.length === 0 && (
              <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-stone-400">
                {t("timeline.empty")}
              </p>
            )}

            {rows.map(({ task, range }, index) => {
              const isDragging = preview?.id === task.id;
              return (
                <div key={task.id} className="absolute inset-x-0 overflow-hidden" style={{ top: index * ROW_HEIGHT, height: ROW_HEIGHT }}>
                  <TimelineBar
                    task={task}
                    range={isDragging ? preview.range : range}
                    windowStart={windowStart}
                    isSelected={selectedId === task.id}
                    isDragging={isDragging}
                    onPointerDown={handlePointerDown}
                    onKeyDown={handleKeyDown}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {unscheduled.length > 0 && (
        <section className="mt-4 rounded-xl border border-dashed border-stone-300 p-4">
          <h3 className="text-sm font-semibold text-stone-800">{t("timeline.unscheduled", { count: unscheduled.length })}</h3>
          <p className="mt-0.5 text-xs text-stone-500">{t("timeline.unscheduledHint")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {unscheduled.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onOpen(task)}
                className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border border-l-4 border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
                  statuses.getColumn(task.status).bar
                }`}
              >
                {task.parentId && <SubtaskIcon size={12} className="shrink-0 text-stone-400" />}
                <TaskIcon icon={task.icon} size={13} />
                <span className="truncate">{task.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
