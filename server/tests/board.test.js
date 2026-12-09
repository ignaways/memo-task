import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { api, createUser, pool, setupDatabase } from "./helpers.js";

let owner;
let stranger;
let categoryId;

const titlesByStatus = async (status) => {
  const res = await api(owner.token).get(`/api/categories/${categoryId}/tasks`);
  return res.body.data.filter((task) => task.status === status).map((task) => task.title);
};

const createTask = async (title, extra = {}) => {
  const res = await api(owner.token).post(`/api/categories/${categoryId}/tasks`, { title, ...extra });
  assert.equal(res.status, 201);
  return res.body.data;
};

before(async () => {
  await setupDatabase();
  owner = await createUser();
  stranger = await createUser();
});

after(() => pool.end());

describe("Categories", () => {
  test("membuat dan menampilkan kategori milik user", async () => {
    const created = await api(owner.token).post("/api/categories", {
      name: "  Perkuliahan  ",
      description: "Semester ganjil",
    });

    assert.equal(created.status, 201);
    assert.equal(created.body.data.name, "Perkuliahan");
    assert.equal(created.body.data.taskCount, 0);
    assert.equal(created.body.data.icon, "book");
    assert.equal(created.body.data.color, "#f59e0b");
    categoryId = created.body.data.id;

    const list = await api(owner.token).get("/api/categories");
    assert.equal(list.body.data.length, 1);
  });

  test("user lain tidak bisa melihat atau mengubah kategori", async () => {
    assert.equal((await api(stranger.token).get("/api/categories")).body.data.length, 0);
    assert.equal((await api(stranger.token).get(`/api/categories/${categoryId}`)).status, 404);
    assert.equal((await api(stranger.token).patch(`/api/categories/${categoryId}`, { name: "Hack" })).status, 404);
    assert.equal((await api(stranger.token).get(`/api/categories/${categoryId}/tasks`)).status, 404);
  });

  test("mengubah ikon dan warna kategori", async () => {
    const updated = await api(owner.token).patch(`/api/categories/${categoryId}`, { icon: "code", color: "#0EA5E9" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.icon, "code");
    assert.equal(updated.body.data.color, "#0ea5e9");

    const emoji = await api(owner.token).patch(`/api/categories/${categoryId}`, { icon: "👨‍💻" });
    assert.equal(emoji.status, 200);
    assert.equal(emoji.body.data.icon, "👨‍💻");
  });

  test("menolak ikon dan warna yang tidak valid", async () => {
    for (const body of [{ icon: "roket" }, { icon: "🚀🚀" }, { icon: "a" }, { color: "amber" }, { color: "#fff" }]) {
      const res = await api(owner.token).post("/api/categories", { name: "Lain", ...body });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  test("ID tidak valid ditolak dengan 400", async () => {
    const res = await api(owner.token).get("/api/categories/bukan-uuid");
    assert.equal(res.status, 400);
  });
});

describe("Tasks", () => {
  test("membuat task lengkap dengan tag dan checklist", async () => {
    const task = await createTask("Makalah Basis Data", {
      description: "Normalisasi",
      priority: "high",
      deadline: "2026-12-01",
      tags: ["Basis Data", "#makalah", "makalah"],
      checklist: [{ text: "Cari referensi" }, { text: "Kerangka", done: true }],
    });

    assert.equal(task.status, "new");
    assert.equal(task.priority, "high");
    assert.equal(task.deadline, "2026-12-01");
    assert.deepEqual(task.tags, ["basis-data", "makalah"]);
    assert.deepEqual(
      task.checklist.map(({ text, done }) => [text, done]),
      [
        ["Cari referensi", false],
        ["Kerangka", true],
      ]
    );

    const category = await api(owner.token).get(`/api/categories/${categoryId}`);
    assert.equal(category.body.data.taskCount, 1);
  });

  test("memvalidasi priority dan deadline", async () => {
    const res = await api(owner.token).post(`/api/categories/${categoryId}/tasks`, {
      title: "X",
      priority: "urgent",
      deadline: "01-12-2026",
    });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.error.details.map((detail) => detail.field).sort(), ["deadline", "priority"]);
  });

  test("edit task dan ganti checklist", async () => {
    const task = await createTask("Draft", { checklist: [{ text: "Lama" }] });

    const res = await api(owner.token).patch(`/api/tasks/${task.id}`, {
      title: "Final",
      deadline: null,
      checklist: [{ id: task.checklist[0].id, text: "Lama diubah", done: true }, { text: "Baru" }],
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, "Final");
    assert.equal(res.body.data.deadline, null);
    assert.equal(res.body.data.checklist[0].id, task.checklist[0].id);
    assert.deepEqual(
      res.body.data.checklist.map(({ text, done }) => [text, done]),
      [
        ["Lama diubah", true],
        ["Baru", false],
      ]
    );
  });

  test("toggle item checklist", async () => {
    const task = await createTask("Checklist", { checklist: [{ text: "Item" }] });
    const itemId = task.checklist[0].id;

    const res = await api(owner.token).patch(`/api/tasks/${task.id}/checklist/${itemId}`, { done: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.done, true);

    const forbidden = await api(stranger.token).patch(`/api/tasks/${task.id}/checklist/${itemId}`, { done: false });
    assert.equal(forbidden.status, 404);
  });

  test("move: pindah kolom dan urutkan atas-bawah", async () => {
    await pool.query("DELETE FROM tasks WHERE category_id = $1", [categoryId]);
    const a = await createTask("A");
    const b = await createTask("B");
    const c = await createTask("C");

    assert.deepEqual(await titlesByStatus("new"), ["A", "B", "C"]);

    await api(owner.token).patch(`/api/tasks/${c.id}/move`, { status: "new", beforeId: a.id });
    assert.deepEqual(await titlesByStatus("new"), ["C", "A", "B"]);

    await api(owner.token).patch(`/api/tasks/${a.id}/move`, { status: "progress", beforeId: null });
    assert.deepEqual(await titlesByStatus("new"), ["C", "B"]);
    assert.deepEqual(await titlesByStatus("progress"), ["A"]);

    await api(owner.token).patch(`/api/tasks/${b.id}/move`, { status: "progress", beforeId: a.id });
    assert.deepEqual(await titlesByStatus("progress"), ["B", "A"]);

    await api(owner.token).patch(`/api/tasks/${c.id}/move`, { status: "new" });
    assert.deepEqual(await titlesByStatus("new"), ["C"]);
  });

  test("move menolak status tidak valid dan task milik user lain", async () => {
    const task = await createTask("Milik owner");

    assert.equal((await api(owner.token).patch(`/api/tasks/${task.id}/move`, { status: "done" })).status, 400);
    assert.equal((await api(stranger.token).patch(`/api/tasks/${task.id}/move`, { status: "complete" })).status, 404);
  });

  test("membuat sub-task di bawah task induk", async () => {
    const parent = await createTask("Induk", { startDate: "2026-11-01", deadline: "2026-11-10" });
    assert.equal(parent.parentId, null);
    assert.equal(parent.startDate, "2026-11-01");

    const first = await api(owner.token).post(`/api/tasks/${parent.id}/subtasks`, {
      title: "Sub 1",
      priority: "high",
      tags: ["#Detail"],
      checklist: [{ text: "langkah" }],
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.data.parentId, parent.id);
    assert.equal(first.body.data.categoryId, categoryId);
    assert.deepEqual(first.body.data.tags, ["detail"]);
    assert.equal(first.body.data.checklist.length, 1);

    const second = await api(owner.token).post(`/api/tasks/${parent.id}/subtasks`, { title: "Sub 2" });
    assert.equal(second.body.data.position, 1);

    const category = await api(owner.token).get(`/api/categories/${categoryId}`);
    const all = await api(owner.token).get(`/api/categories/${categoryId}/tasks`);
    const topLevel = all.body.data.filter((task) => task.parentId === null);
    assert.equal(category.body.data.taskCount, topLevel.length);
  });

  test("sub-task tidak bisa punya sub-task dan task orang lain ditolak", async () => {
    const parent = await createTask("Induk 2");
    const child = await api(owner.token).post(`/api/tasks/${parent.id}/subtasks`, { title: "Anak" });

    const nested = await api(owner.token).post(`/api/tasks/${child.body.data.id}/subtasks`, { title: "Cucu" });
    assert.equal(nested.status, 400);
    assert.equal(nested.body.error.code, "SUBTASK_DEPTH_EXCEEDED");

    assert.equal((await api(stranger.token).post(`/api/tasks/${parent.id}/subtasks`, { title: "Hack" })).status, 404);
  });

  test("move sub-task hanya mengurutkan di antara saudaranya", async () => {
    const parent = await createTask("Induk 3");
    const a = (await api(owner.token).post(`/api/tasks/${parent.id}/subtasks`, { title: "A" })).body.data;
    const b = (await api(owner.token).post(`/api/tasks/${parent.id}/subtasks`, { title: "B" })).body.data;

    const moved = await api(owner.token).patch(`/api/tasks/${b.id}/move`, { status: "new", beforeId: a.id });
    assert.equal(moved.status, 200);
    assert.equal(moved.body.data.position, 0);

    const { rows } = await pool.query("SELECT position FROM tasks WHERE id = $1", [parent.id]);
    assert.equal(rows[0].position, parent.position);
  });

  test("hapus task induk ikut menghapus sub-task", async () => {
    const parent = await createTask("Induk 4");
    const child = (await api(owner.token).post(`/api/tasks/${parent.id}/subtasks`, { title: "Anak" })).body.data;

    assert.equal((await api(owner.token).delete(`/api/tasks/${parent.id}`)).status, 204);
    const { rows } = await pool.query("SELECT count(*)::int AS total FROM tasks WHERE id = $1", [child.id]);
    assert.equal(rows[0].total, 0);
  });

  test("validasi rentang tanggal mulai dan deadline", async () => {
    const invalid = await api(owner.token).post(`/api/categories/${categoryId}/tasks`, {
      title: "Terbalik",
      startDate: "2026-11-10",
      deadline: "2026-11-01",
    });
    assert.equal(invalid.status, 400);

    const task = await createTask("Jadwal", { startDate: "2026-11-01", deadline: "2026-11-05" });

    const shifted = await api(owner.token).patch(`/api/tasks/${task.id}`, { startDate: "2026-11-03", deadline: "2026-11-08" });
    assert.equal(shifted.status, 200);
    assert.equal(shifted.body.data.startDate, "2026-11-03");
    assert.equal(shifted.body.data.deadline, "2026-11-08");

    const partial = await api(owner.token).patch(`/api/tasks/${task.id}`, { startDate: "2026-11-20" });
    assert.equal(partial.status, 400);
    assert.equal(partial.body.error.details[0].field, "startDate");
  });

  test("ikon task: preset, emoji, hapus, dan validasi", async () => {
    const task = await createTask("Berikon", { icon: "rocket" });
    assert.equal(task.icon, "rocket");

    const emoji = await api(owner.token).patch(`/api/tasks/${task.id}`, { icon: "📚" });
    assert.equal(emoji.status, 200);
    assert.equal(emoji.body.data.icon, "📚");

    const cleared = await api(owner.token).patch(`/api/tasks/${task.id}`, { icon: null });
    assert.equal(cleared.body.data.icon, null);

    for (const icon of ["roket", "📚📚", "a"]) {
      assert.equal((await api(owner.token).patch(`/api/tasks/${task.id}`, { icon })).status, 400, icon);
    }
    assert.equal((await createTask("Tanpa ikon")).icon, null);
  });

  test("detail singkat task bisa diisi, diubah, dan dikosongkan", async () => {
    const task = await createTask("Dengan detail", { summary: "  Ringkasan singkat  " });
    assert.equal(task.summary, "Ringkasan singkat");
    assert.equal((await createTask("Tanpa detail")).summary, "");

    const cleared = await api(owner.token).patch(`/api/tasks/${task.id}`, { summary: "" });
    assert.equal(cleared.body.data.summary, "");
    assert.equal((await api(owner.token).patch(`/api/tasks/${task.id}`, { summary: "x".repeat(201) })).status, 400);
  });

  test("judul checklist bisa diganti dan dikosongkan kembali", async () => {
    const task = await createTask("Checklist custom", { checklistTitle: "  Materi  " });
    assert.equal(task.checklistTitle, "Materi");

    const renamed = await api(owner.token).patch(`/api/tasks/${task.id}`, { checklistTitle: "Sesi kuliah" });
    assert.equal(renamed.body.data.checklistTitle, "Sesi kuliah");

    const reset = await api(owner.token).patch(`/api/tasks/${task.id}`, { checklistTitle: "   " });
    assert.equal(reset.body.data.checklistTitle, null);

    assert.equal((await api(owner.token).patch(`/api/tasks/${task.id}`, { checklistTitle: "x".repeat(61) })).status, 400);
  });

  test("grup status: tambah, ubah, pindah task, dan hapus dengan grup tujuan", async () => {
    const category = (await api(owner.token).get(`/api/categories/${categoryId}`)).body.data;
    assert.deepEqual(category.statuses.map((status) => status.key).slice(0, 3), ["new", "progress", "complete"]);

    const created = await api(owner.token).post(`/api/categories/${categoryId}/statuses`, { name: "Review", color: "violet" });
    assert.equal(created.status, 201);
    const key = created.body.data.key;
    assert.equal(created.body.data.statuses.at(-1).name, "Review");

    const renamed = await api(owner.token).patch(`/api/categories/${categoryId}/statuses/${key}`, { name: "QA", kind: "complete" });
    assert.equal(renamed.body.data.statuses.find((status) => status.key === key).kind, "complete");

    const task = await createTask("Masuk QA");
    assert.equal((await api(owner.token).patch(`/api/tasks/${task.id}/move`, { status: key })).body.data.status, key);
    assert.equal((await api(owner.token).patch(`/api/tasks/${task.id}/move`, { status: "tidak-ada" })).status, 400);

    const noTarget = await api(owner.token).delete(`/api/categories/${categoryId}/statuses/${key}`);
    assert.equal(noTarget.body.error.code, "MOVE_TARGET_REQUIRED");

    const removed = await api(owner.token).delete(`/api/categories/${categoryId}/statuses/${key}?moveTo=progress`);
    assert.equal(removed.status, 200);
    assert.equal(removed.body.data.movedTasks, 1);
    assert.ok((await titlesByStatus("progress")).includes("Masuk QA"));

    const stranger404 = await api(stranger.token).post(`/api/categories/${categoryId}/statuses`, { name: "X" });
    assert.equal(stranger404.status, 404);
  });

  test("grup terakhir tidak bisa dihapus dan task baru masuk ke grup pertama", async () => {
    const own = (await api(owner.token).post("/api/categories", { name: "Satu grup" })).body.data;
    await api(owner.token).delete(`/api/categories/${own.id}/statuses/new`);
    await api(owner.token).delete(`/api/categories/${own.id}/statuses/progress`);
    const last = await api(owner.token).delete(`/api/categories/${own.id}/statuses/complete`);
    assert.equal(last.body.error.code, "LAST_STATUS");

    const task = await api(owner.token).post(`/api/categories/${own.id}/tasks`, { title: "Langsung selesai" });
    assert.equal(task.body.data.status, "complete");
  });

  test("hapus task dan kategori (cascade)", async () => {
    const task = await createTask("Hapus saya");

    assert.equal((await api(stranger.token).delete(`/api/tasks/${task.id}`)).status, 404);
    assert.equal((await api(owner.token).delete(`/api/tasks/${task.id}`)).status, 204);
    assert.equal((await api(owner.token).delete(`/api/tasks/${task.id}`)).status, 404);

    assert.equal((await api(owner.token).delete(`/api/categories/${categoryId}`)).status, 204);
    const { rows } = await pool.query("SELECT count(*)::int AS total FROM tasks WHERE category_id = $1", [categoryId]);
    assert.equal(rows[0].total, 0);
  });
});
