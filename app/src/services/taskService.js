import { api } from "./apiClient";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toChecklistPayload = (checklist) =>
  checklist.map(({ id, text, done }) => (UUID_PATTERN.test(id) ? { id, text, done } : { text, done }));

// Update parsial: hanya field yang dikirim yang berubah di server.
const toPatchPayload = (changes) => {
  const payload = { ...changes };
  if ("startDate" in payload) payload.startDate = payload.startDate || null;
  if ("deadline" in payload) payload.deadline = payload.deadline || null;
  if (payload.checklist) payload.checklist = toChecklistPayload(payload.checklist);
  return payload;
};

const toPayload = ({ title, summary, icon, description, priority, startDate, deadline, tags, checklist, checklistTitle }) => ({
  title,
  summary: summary ?? "",
  icon: icon || null,
  checklistTitle: checklistTitle || null,
  description,
  priority,
  startDate: startDate || null,
  deadline: deadline || null,
  tags,
  checklist: toChecklistPayload(checklist),
});

export const taskService = {
  listByCategory: (categoryId) => api.get(`/categories/${categoryId}/tasks`),
  create: (categoryId, data) => api.post(`/categories/${categoryId}/tasks`, toPayload(data)),
  createSubtask: (parentId, data) => api.post(`/tasks/${parentId}/subtasks`, toPayload(data)),
  update: (id, data) => api.patch(`/tasks/${id}`, toPayload(data)),
  patch: (id, changes) => api.patch(`/tasks/${id}`, toPatchPayload(changes)),
  move: (id, status, beforeId) => api.patch(`/tasks/${id}/move`, { status, beforeId: beforeId ?? null }),
  toggleChecklistItem: (taskId, itemId, done) => api.patch(`/tasks/${taskId}/checklist/${itemId}`, { done }),
  remove: (id) => api.delete(`/tasks/${id}`),
};
