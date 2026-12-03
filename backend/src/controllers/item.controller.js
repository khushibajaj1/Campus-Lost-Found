import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/response.js';
import * as itemService from '../services/itemService.js';
import { saveImages } from '../services/uploadService.js';

export const list = asyncHandler(async (req, res) => {
  const { items, total } = await itemService.listPublic(req.valid.query, req.user);
  paginated(res, items, { page: req.valid.query.page, limit: req.valid.query.limit, total });
});

export const mine = asyncHandler(async (req, res) => {
  const { items, total } = await itemService.listMine(req.valid.query, req.user);
  paginated(res, items, { page: req.valid.query.page, limit: req.valid.query.limit, total });
});

export const getOne = asyncHandler(async (req, res) => {
  ok(res, { item: await itemService.getOne(req.valid.params.id, req.user) });
});

export const create = asyncHandler(async (req, res) => {
  const images = await saveImages(req.files);
  const item = await itemService.create(req.user, req.valid.body, images);
  created(res, { item }, 'Listing created');
});

export const update = asyncHandler(async (req, res) => {
  const { removeImages, ...data } = req.valid.body;
  const remove = removeImages === undefined ? [] : [].concat(removeImages);
  const images = await saveImages(req.files);
  const item = await itemService.update(req.valid.params.id, req.user, data, images, remove);
  ok(res, { item }, 'Listing updated');
});

export const setStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.valid.body;
  ok(res, { item: await itemService.setStatus(req.valid.params.id, req.user, status, note) }, 'Status updated');
});

export const remove = asyncHandler(async (req, res) => {
  await itemService.remove(req.valid.params.id, req.user);
  ok(res, null, 'Listing deleted');
});
