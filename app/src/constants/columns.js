export const STATUS = {
  NEW: "new",
  PROGRESS: "progress",
  COMPLETE: "complete",
};

// soft: latar kolom board, pill: label status di header kolom (lebih pekat dari latar kolom),
// action: tombol "+ Task baru" di dalam kolom.
export const COLUMNS = [
  {
    id: STATUS.NEW,
    dot: "bg-sky-500",
    ring: "ring-sky-400",
    soft: "bg-sky-50/70",
    badge: "bg-sky-50 text-sky-700",
    pill: "bg-sky-100 text-sky-800",
    action: "text-sky-700 hover:bg-sky-100",
    bar: "border-l-sky-500",
  },
  {
    id: STATUS.PROGRESS,
    dot: "bg-amber-500",
    ring: "ring-amber-400",
    soft: "bg-amber-50/70",
    badge: "bg-amber-50 text-amber-700",
    pill: "bg-amber-100 text-amber-800",
    action: "text-amber-700 hover:bg-amber-100",
    bar: "border-l-amber-500",
  },
  {
    id: STATUS.COMPLETE,
    dot: "bg-emerald-500",
    ring: "ring-emerald-400",
    soft: "bg-emerald-50/70",
    badge: "bg-emerald-50 text-emerald-700",
    pill: "bg-emerald-100 text-emerald-800",
    action: "text-emerald-700 hover:bg-emerald-100",
    bar: "border-l-emerald-500",
  },
];

export const getColumnIndex = (status) => COLUMNS.findIndex((column) => column.id === status);

export const getColumn = (status) => COLUMNS.find((column) => column.id === status) ?? COLUMNS[0];
