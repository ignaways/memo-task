import * as statusService from "./statuses.service.js";

export const create = async (req, res) => {
  const result = await statusService.create(req.user.id, req.valid.params.categoryId, req.valid.body);
  res.status(201).json({ data: result });
};

export const update = async (req, res) => {
  const { categoryId, statusKey } = req.valid.params;
  const result = await statusService.update(req.user.id, categoryId, statusKey, req.valid.body);
  res.json({ data: result });
};

export const remove = async (req, res) => {
  const { categoryId, statusKey } = req.valid.params;
  const result = await statusService.remove(req.user.id, categoryId, statusKey, req.valid.query.moveTo);
  res.json({ data: result });
};
