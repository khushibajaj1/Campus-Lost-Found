import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/response.js';
import * as claimService from '../services/claimService.js';

export const create = asyncHandler(async (req, res) => {
  created(res, { claim: await claimService.create(req.user, req.valid.body) }, 'Claim submitted');
});

export const mine = asyncHandler(async (req, res) => {
  const { items, total } = await claimService.listMine(req.user, req.valid.query);
  paginated(res, items, { page: req.valid.query.page, limit: req.valid.query.limit, total });
});

export const forItem = asyncHandler(async (req, res) => {
  ok(res, { claims: await claimService.listForItem(req.valid.params.itemId, req.user) });
});

export const getOne = asyncHandler(async (req, res) => {
  ok(res, { claim: await claimService.getOne(req.valid.params.claimId, req.user) });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.valid.body;
  ok(res, { claim: await claimService.updateStatus(req.valid.params.claimId, req.user, status, note) }, 'Claim updated');
});
