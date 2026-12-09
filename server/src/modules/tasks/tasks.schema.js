import { z } from "zod";
import { statusKey } from "../statuses/statuses.schema.js";
import { CATEGORY_ICONS, isSingleEmoji } from "../categories/categories.schema.js";

export const PRIORITIES = ["low", "medium", "high"];

const title = z.string({ error: "Title wajib diisi." }).trim().min(1, "Title wajib diisi.").max(150, "Title maksimal 150 karakter.");
const description = z.string().trim().max(2000, "Deskripsi maksimal 2000 karakter.");
const priority = z.enum(PRIORITIES, { error: "Priority harus low, medium, atau high." });
const deadline = z.iso.date("Format deadline harus YYYY-MM-DD.").nullable();
// Ikon task memakai aturan yang sama dengan ikon kategori; null berarti tanpa ikon.
const icon = z
  .string({ error: "Ikon task tidak valid." })
  .trim()
  .max(30, "Ikon task tidak valid.")
  .refine((value) => CATEGORY_ICONS.includes(value) || isSingleEmoji(value), "Ikon harus dari daftar atau satu emoji.")
  .nullable();
// String kosong disimpan sebagai null supaya kembali ke label default.
const checklistTitle = z
  .string()
  .trim()
  .max(60, "Judul checklist maksimal 60 karakter.")
  .nullable()
  .transform((value) => value || null);
const summary = z.string().trim().max(200, "Detail task maksimal 200 karakter.");
const startDate = z.iso.date("Format tanggal mulai harus YYYY-MM-DD.").nullable();

const DATE_RANGE_ERROR = { message: "Tanggal mulai tidak boleh setelah deadline.", path: ["startDate"] };
const hasValidRange = (value) => !value.startDate || !value.deadline || value.startDate <= value.deadline;

const tag = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => value.replace(/^#/, "").replace(/\s+/g, "-"))
  .pipe(z.string().min(1, "Tag tidak boleh kosong.").max(30, "Tag maksimal 30 karakter."));

const tags = z
  .array(tag)
  .max(10, "Maksimal 10 tag per task.")
  .transform((values) => [...new Set(values)]);

const checklistItem = z.object({
  id: z.uuid().optional(),
  text: z.string().trim().min(1, "Teks checklist tidak boleh kosong.").max(200, "Teks checklist maksimal 200 karakter."),
  done: z.boolean().default(false),
});

const checklist = z.array(checklistItem).max(50, "Maksimal 50 item checklist per task.");

export const taskParamsSchema = z.object({
  taskId: z.uuid("ID task tidak valid."),
});

export const checklistItemParamsSchema = taskParamsSchema.extend({
  itemId: z.uuid("ID checklist tidak valid."),
});

export const createTaskSchema = z
  .object({
    title,
    summary: summary.default(""),
    icon: icon.default(null),
    description: description.default(""),
    priority: priority.default("medium"),
    startDate: startDate.default(null),
    deadline: deadline.default(null),
    tags: tags.default([]),
    checklist: checklist.default([]),
    checklistTitle: checklistTitle.default(null),
  })
  .refine(hasValidRange, DATE_RANGE_ERROR);

export const updateTaskSchema = z
  .object({
    title: title.optional(),
    summary: summary.optional(),
    icon: icon.optional(),
    description: description.optional(),
    priority: priority.optional(),
    startDate: startDate.optional(),
    deadline: deadline.optional(),
    tags: tags.optional(),
    checklist: checklist.optional(),
    checklistTitle: checklistTitle.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Tidak ada data yang diubah.")
  .refine(hasValidRange, DATE_RANGE_ERROR);

export const moveTaskSchema = z.object({
  status: statusKey,
  beforeId: z.uuid("ID task tujuan tidak valid.").nullable().default(null),
});

export const toggleChecklistSchema = z.object({
  done: z.boolean({ error: "Field done harus boolean." }),
});
