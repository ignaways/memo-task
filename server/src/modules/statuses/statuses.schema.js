import { z } from "zod";

export const STATUS_COLORS = ["stone", "sky", "amber", "emerald", "rose", "violet", "pink", "teal", "orange", "indigo"];
export const STATUS_KINDS = ["todo", "progress", "complete"];

const name = z.string({ error: "Nama grup wajib diisi." }).trim().min(1, "Nama grup wajib diisi.").max(40, "Nama grup maksimal 40 karakter.");
const color = z.enum(STATUS_COLORS, { error: "Warna grup tidak valid." });
const kind = z.enum(STATUS_KINDS, { error: "Jenis grup harus todo, progress, atau complete." });
export const statusKey = z.string().regex(/^[a-z0-9_-]{1,40}$/, "Key grup tidak valid.");

export const statusParamsSchema = z.object({
  categoryId: z.uuid("ID kategori tidak valid."),
  statusKey,
});

export const createStatusSchema = z.object({
  name,
  color: color.default("stone"),
  kind: kind.default("progress"),
});

export const updateStatusSchema = z
  .object({ name: name.optional(), color: color.optional(), kind: kind.optional() })
  .refine((value) => Object.keys(value).length > 0, "Tidak ada data yang diubah.");

export const deleteStatusQuerySchema = z.object({
  moveTo: statusKey.optional(),
});
