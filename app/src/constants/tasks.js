import { PRIORITY } from "./priorities";

export const createDraftTask = (title) => ({
  title,
  summary: "",
  icon: null,
  description: "",
  priority: PRIORITY.MEDIUM,
  startDate: "",
  deadline: "",
  tags: [],
  checklist: [],
});

// Event global untuk membuka input "tambah kategori" di sidebar dari halaman lain.
export const ADD_CATEGORY_EVENT = "memo:add-category";
