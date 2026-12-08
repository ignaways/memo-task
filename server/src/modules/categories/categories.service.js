import { query, withTransaction } from "../../db/pool.js";
import { STATUSES_JSON, ensureDefaultStatuses, insertDefaultStatuses } from "../statuses/statuses.service.js";
import AppError from "../../utils/AppError.js";

const toCategory = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  icon: row.icon,
  color: row.color,
  taskCount: row.task_count ?? 0,
  statuses: row.statuses ?? [],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const SELECT_WITH_COUNT = `
  SELECT c.*, COUNT(t.id)::int AS task_count, ${STATUSES_JSON} AS statuses
  FROM categories c
  LEFT JOIN tasks t ON t.category_id = c.id AND t.parent_id IS NULL
`;

export const assertOwnedCategory = async (db, userId, categoryId) => {
  const { rows } = await db.query("SELECT id FROM categories WHERE id = $1 AND user_id = $2", [categoryId, userId]);
  if (!rows[0]) throw AppError.notFound("Kategori tidak ditemukan.", "CATEGORY_NOT_FOUND");
};

export const list = async (userId) => {
  await ensureDefaultStatuses({ query }, userId);
  const { rows } = await query(
    `${SELECT_WITH_COUNT} WHERE c.user_id = $1 GROUP BY c.id ORDER BY c.created_at ASC`,
    [userId]
  );
  return rows.map(toCategory);
};

export const getById = async (userId, categoryId) => {
  const { rows } = await query(`${SELECT_WITH_COUNT} WHERE c.id = $1 AND c.user_id = $2 GROUP BY c.id`, [
    categoryId,
    userId,
  ]);
  if (!rows[0]) throw AppError.notFound("Kategori tidak ditemukan.", "CATEGORY_NOT_FOUND");
  return toCategory(rows[0]);
};

export const create = async (userId, { name, description, icon, color }) => {
  const id = await withTransaction(async (db) => {
    const { rows } = await db.query(
      "INSERT INTO categories (user_id, name, description, icon, color) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [userId, name, description, icon, color]
    );
    await insertDefaultStatuses(db, rows[0].id);
    return rows[0].id;
  });
  return getById(userId, id);
};

export const update = async (userId, categoryId, changes) => {
  const { rows } = await query(
    `UPDATE categories
     SET name = COALESCE($3, name),
         description = COALESCE($4, description),
         icon = COALESCE($5, icon),
         color = COALESCE($6, color),
         updated_at = now()
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [categoryId, userId, changes.name ?? null, changes.description ?? null, changes.icon ?? null, changes.color ?? null]
  );
  if (!rows[0]) throw AppError.notFound("Kategori tidak ditemukan.", "CATEGORY_NOT_FOUND");
  return getById(userId, categoryId);
};

export const remove = async (userId, categoryId) => {
  const { rowCount } = await query("DELETE FROM categories WHERE id = $1 AND user_id = $2", [categoryId, userId]);
  if (rowCount === 0) throw AppError.notFound("Kategori tidak ditemukan.", "CATEGORY_NOT_FOUND");
};
