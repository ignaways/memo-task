import { api } from "./apiClient";

export const categoryService = {
  list: () => api.get("/categories"),
  create: (payload) => api.post("/categories", payload),
  update: (id, payload) => api.patch(`/categories/${id}`, payload),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const statusService = {
  create: (categoryId, payload) => api.post(`/categories/${categoryId}/statuses`, payload),
  update: (categoryId, key, payload) => api.patch(`/categories/${categoryId}/statuses/${key}`, payload),
  remove: (categoryId, key, moveTo) =>
    api.delete(`/categories/${categoryId}/statuses/${key}${moveTo ? `?moveTo=${encodeURIComponent(moveTo)}` : ""}`),
};
