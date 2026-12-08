// Grup status (kolom board) kini data per kategori: { key, name, color, kind }.
// Tiga grup default memakai key lama; `name` null berarti label default yang diterjemahkan.
export const STATUS_KIND = {
  TODO: "todo",
  PROGRESS: "progress",
  COMPLETE: "complete",
};

export const STATUS_KINDS = [STATUS_KIND.TODO, STATUS_KIND.PROGRESS, STATUS_KIND.COMPLETE];

const DEFAULT_KEYS = ["new", "progress", "complete"];

export const DEFAULT_STATUSES = [
  { key: "new", name: null, color: "sky", kind: STATUS_KIND.TODO },
  { key: "progress", name: null, color: "amber", kind: STATUS_KIND.PROGRESS },
  { key: "complete", name: null, color: "emerald", kind: STATUS_KIND.COMPLETE },
];

// Class Tailwind ditulis utuh supaya terdeteksi saat build.
// soft: latar kolom, border: garis tepi kolom, pill: label di header kolom, action: tombol "+ Task baru".
export const STATUS_COLORS = {
  stone: {
    swatch: "bg-stone-400", dot: "bg-stone-500", ring: "ring-stone-400", soft: "bg-stone-50", border: "border-stone-200/80",
    badge: "bg-stone-100 text-stone-700", pill: "bg-stone-200/70 text-stone-800", action: "text-stone-600 hover:bg-stone-200/60", bar: "border-l-stone-400",
  },
  sky: {
    swatch: "bg-sky-400", dot: "bg-sky-500", ring: "ring-sky-400", soft: "bg-sky-50/70", border: "border-sky-100",
    badge: "bg-sky-50 text-sky-700", pill: "bg-sky-100 text-sky-800", action: "text-sky-700 hover:bg-sky-100", bar: "border-l-sky-500",
  },
  amber: {
    swatch: "bg-amber-400", dot: "bg-amber-500", ring: "ring-amber-400", soft: "bg-amber-50/70", border: "border-amber-100",
    badge: "bg-amber-50 text-amber-700", pill: "bg-amber-100 text-amber-800", action: "text-amber-700 hover:bg-amber-100", bar: "border-l-amber-500",
  },
  emerald: {
    swatch: "bg-emerald-400", dot: "bg-emerald-500", ring: "ring-emerald-400", soft: "bg-emerald-50/70", border: "border-emerald-100",
    badge: "bg-emerald-50 text-emerald-700", pill: "bg-emerald-100 text-emerald-800", action: "text-emerald-700 hover:bg-emerald-100", bar: "border-l-emerald-500",
  },
  rose: {
    swatch: "bg-rose-400", dot: "bg-rose-500", ring: "ring-rose-400", soft: "bg-rose-50/70", border: "border-rose-100",
    badge: "bg-rose-50 text-rose-700", pill: "bg-rose-100 text-rose-800", action: "text-rose-700 hover:bg-rose-100", bar: "border-l-rose-500",
  },
  violet: {
    swatch: "bg-violet-400", dot: "bg-violet-500", ring: "ring-violet-400", soft: "bg-violet-50/70", border: "border-violet-100",
    badge: "bg-violet-50 text-violet-700", pill: "bg-violet-100 text-violet-800", action: "text-violet-700 hover:bg-violet-100", bar: "border-l-violet-500",
  },
  pink: {
    swatch: "bg-pink-400", dot: "bg-pink-500", ring: "ring-pink-400", soft: "bg-pink-50/70", border: "border-pink-100",
    badge: "bg-pink-50 text-pink-700", pill: "bg-pink-100 text-pink-800", action: "text-pink-700 hover:bg-pink-100", bar: "border-l-pink-500",
  },
  teal: {
    swatch: "bg-teal-400", dot: "bg-teal-500", ring: "ring-teal-400", soft: "bg-teal-50/70", border: "border-teal-100",
    badge: "bg-teal-50 text-teal-700", pill: "bg-teal-100 text-teal-800", action: "text-teal-700 hover:bg-teal-100", bar: "border-l-teal-500",
  },
  orange: {
    swatch: "bg-orange-400", dot: "bg-orange-500", ring: "ring-orange-400", soft: "bg-orange-50/70", border: "border-orange-100",
    badge: "bg-orange-50 text-orange-700", pill: "bg-orange-100 text-orange-800", action: "text-orange-700 hover:bg-orange-100", bar: "border-l-orange-500",
  },
  indigo: {
    swatch: "bg-indigo-400", dot: "bg-indigo-500", ring: "ring-indigo-400", soft: "bg-indigo-50/70", border: "border-indigo-100",
    badge: "bg-indigo-50 text-indigo-700", pill: "bg-indigo-100 text-indigo-800", action: "text-indigo-700 hover:bg-indigo-100", bar: "border-l-indigo-500",
  },
};

export const STATUS_COLOR_IDS = Object.keys(STATUS_COLORS);

const toColumn = (status) => ({
  id: status.key,
  name: status.name,
  color: status.color,
  kind: status.kind,
  ...(STATUS_COLORS[status.color] ?? STATUS_COLORS.stone),
});

/**
 * Helper status untuk satu kategori. Status yang tidak dikenal (mis. data lama) tetap tampil
 * dengan warna abu-abu supaya tidak error.
 */
export const createStatusSet = (statuses, t) => {
  const columns = (statuses?.length ? statuses : DEFAULT_STATUSES).map(toColumn);
  const byId = new Map(columns.map((column) => [column.id, column]));
  const getColumn = (status) =>
    byId.get(status) ?? toColumn({ key: status, name: null, color: "stone", kind: STATUS_KIND.TODO });
  const firstOf = (kind) => columns.find((column) => column.kind === kind)?.id;

  const label = (status) => {
    const column = getColumn(status);
    if (column.name) return column.name;
    return DEFAULT_KEYS.includes(column.id) ? t(`columns.${column.id}`) : column.id;
  };
  const isComplete = (status) => getColumn(status).kind === STATUS_KIND.COMPLETE;
  const completeStatus = firstOf(STATUS_KIND.COMPLETE) ?? columns.at(-1).id;
  const openStatus = firstOf(STATUS_KIND.TODO) ?? columns[0].id;

  return {
    columns,
    getColumn,
    getIndex: (status) => columns.findIndex((column) => column.id === status),
    label,
    isComplete,
    firstStatus: columns[0].id,
    // Checkbox "selesai" di List dan sub-task: bolak-balik antara grup selesai pertama dan grup belum mulai pertama.
    toggleTarget: (status) => (isComplete(status) ? openStatus : completeStatus),
  };
};
