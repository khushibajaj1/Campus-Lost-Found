import { Report } from '../models/Report.js';
import { Item } from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';
import { idEq } from '../utils/helpers.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created } from '../utils/response.js';

export const create = asyncHandler(async (req, res) => {
  const { reportedItem, reason, description } = req.valid.body;
  const item = await Item.findById(reportedItem);
  if (!item || item.listingStatus === 'removed') throw ApiError.notFound('Item not found');
  if (idEq(item.owner, req.user._id)) throw ApiError.badRequest('You cannot report your own listing');
  try {
    const report = await Report.create({ reporter: req.user._id, reportedItem, reason, description });
    created(res, { report: { id: report._id, status: report.status } }, 'Report submitted. Thank you.');
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('You have already reported this listing');
    throw err;
  }
});
