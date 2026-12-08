import { randomBytes } from "node:crypto";
import { withTransaction } from "../../db/pool.js";
import AppError from "../../utils/AppError.js";

// Grup default untuk setiap kategori. Key lama dipertahankan supaya data task tidak perlu diubah.
const DEFAULTS_SQL = `
  SELECT c.id, s.key, s.color, s.kind, s.position
  FROM categories c
  CROSS JOIN (
    VALUES ('new', 'sky', 'todo', 0), ('progress', 'amber', 'progress', 1), ('complete', 'emerald', 'complete', 2)
  ) AS s (key, color, kind, position)
`;

export const STATUSES_JSON = `
  (SELECT COALESCE(
     json_agg(json_build_object('key', s.key, 'name', s.name, 'color', s.color, 'kind', s.kind) ORDER BY s.position),
     '[]'
   ) FROM task_statuses s WHERE s.category_id = c.id)
`;

const statusNotFound = () => AppError.notFound("Grup tidak ditemukan.", "STATUS_NOT_FOUND");
const invalidStatus = () => AppError.badRequest("Grup tujuan tidak ditemukan di kategori ini.", "INVALID_STATUS");

export const insertDefaultStatuses = (db, categoryId) =>
  db.query(
    `INSERT INTO task_statuses (category_id, key, color, kind, position) ${DEFAULTS_SQL} WHERE c.id = $1
     ON CONFLICT (category_id, key) DO NOTHING`,
    [categoryId]
  );

// Kategori yang belum punya grup (mis. dibuat sebelum migrasi 006 di-deploy) mendapat grup default.
export const ensureDefaultStatuses = (db, userId) =>
  db.query(
    `INSERT INTO task_statuses (category_id, key, color, kind, position) ${DEFAULTS_SQL}
     WHERE c.user_id = $1 AND NOT EXISTS (SELECT 1 FROM task_statuses x WHERE x.category_id = c.id)
     ON CONFLICT (category_id, key) DO NOTHING`,
    [userId]
  );

// Untuk satu kategori: isi grup default hanya jika kategori belum punya grup sama sekali,
// supaya grup default yang sengaja dihapus tidak muncul lagi.
const ensureCategoryStatuses = (db, categoryId) =>
  db.query(
    `INSERT INTO task_statuses (category_id, key, color, kind, position) ${DEFAULTS_SQL}
     WHERE c.id = $1 AND NOT EXISTS (SELECT 1 FROM task_statuses x WHERE x.category_id = c.id)
     ON CONFLICT (category_id, key) DO NOTHING`,
    [categoryId]
  );

export const assertStatusInCategory = async (db, categoryId, key) => {
  await ensureCategoryStatuses(db, categoryId);
  const { rows } = await db.query("SELECT 1 FROM task_statuses WHERE category_id = $1 AND key = $2", [categoryId, key]);
  if (!rows[0]) throw invalidStatus();
};

const assertOwnedCategory = async (db, userId, categoryId) => {
  const { rows } = await db.query("SELECT id FROM categories WHERE id = $1 AND user_id = $2 FOR UPDATE", [categoryId, userId]);
  if (!rows[0]) throw AppError.notFound("Kategori tidak ditemukan.", "CATEGORY_NOT_FOUND");
  await ensureCategoryStatuses(db, categoryId);
};

const listStatuses = async (db, categoryId) => {
  const { rows } = await db.query(
    "SELECT key, name, color, kind FROM task_statuses WHERE category_id = $1 ORDER BY position, created_at",
    [categoryId]
  );
  return rows;
};

const renumber = (db, categoryId) =>
  db.query(
    `UPDATE task_statuses AS s SET position = ordered.position - 1
     FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY position, created_at) AS position FROM task_statuses WHERE category_id = $1) AS ordered
     WHERE s.id = ordered.id`,
    [categoryId]
  );

export const create = (userId, categoryId, { name, color, kind }) =>
  withTransaction(async (db) => {
    await assertOwnedCategory(db, userId, categoryId);
    const key = `s${randomBytes(5).toString("hex")}`;
    await db.query(
      `INSERT INTO task_statuses (category_id, key, name, color, kind, position)
       VALUES ($1, $2, $3, $4, $5, (SELECT COALESCE(MAX(position) + 1, 0) FROM task_statuses WHERE category_id = $1))`,
      [categoryId, key, name, color, kind]
    );
    return { key, statuses: await listStatuses(db, categoryId) };
  });

export const update = (userId, categoryId, key, changes) =>
  withTransaction(async (db) => {
    await assertOwnedCategory(db, userId, categoryId);
    const { rowCount } = await db.query(
      `UPDATE task_statuses
       SET name = COALESCE($3, name), color = COALESCE($4, color), kind = COALESCE($5, kind)
       WHERE category_id = $1 AND key = $2`,
      [categoryId, key, changes.name ?? null, changes.color ?? null, changes.kind ?? null]
    );
    if (rowCount === 0) throw statusNotFound();
    return { statuses: await listStatuses(db, categoryId) };
  });

/**
 * Menghapus grup. Task di dalamnya dipindah ke `moveTo` (wajib jika grup berisi task),
 * ditaruh di bawah task yang sudah ada di grup tujuan dengan urutan relatif tetap.
 */
export const remove = (userId, categoryId, key, moveTo) =>
  withTransaction(async (db) => {
    await assertOwnedCategory(db, userId, categoryId);
    const statuses = await listStatuses(db, categoryId);
    if (!statuses.some((status) => status.key === key)) throw statusNotFound();
    if (statuses.length === 1) throw AppError.badRequest("Kategori harus memiliki minimal satu grup.", "LAST_STATUS");

    const { rows } = await db.query("SELECT count(*)::int AS total FROM tasks WHERE category_id = $1 AND status = $2", [
      categoryId,
      key,
    ]);

    if (rows[0].total > 0) {
      if (!moveTo) throw AppError.badRequest("Pilih grup tujuan untuk task di grup ini.", "MOVE_TARGET_REQUIRED");
      if (moveTo === key || !statuses.some((status) => status.key === moveTo)) throw invalidStatus();

      await db.query(
        `UPDATE tasks AS t
         SET status = $3::varchar,
             position = t.position + COALESCE((
               SELECT MAX(x.position) + 1 FROM tasks x
               WHERE x.category_id = $1 AND x.status = $3::varchar AND x.parent_id IS NOT DISTINCT FROM t.parent_id
             ), 0),
             updated_at = now()
         WHERE t.category_id = $1 AND t.status = $2`,
        [categoryId, key, moveTo]
      );
    }

    await db.query("DELETE FROM task_statuses WHERE category_id = $1 AND key = $2", [categoryId, key]);
    await renumber(db, categoryId);
    return { movedTasks: rows[0].total, statuses: await listStatuses(db, categoryId) };
  });

