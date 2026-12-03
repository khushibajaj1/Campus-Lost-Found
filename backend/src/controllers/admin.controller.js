import { User } from '../models/User.js';
import { Item } from '../models/Item.js';
import { Claim } from '../models/Claim.js';
import { Report } from '../models/Report.js';
import { ApiError } from '../utils/ApiError.js';
import { idEq, escapeRegex } from '../utils/helpers.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, paginated } from '../utils/response.js';
import { serializeItem } from '../services/itemService.js';
import { serializeClaim } from '../services/claimService.js';
import { notify } from '../services/notificationService.js';
import * as itemService from '../services/itemService.js';

const skipLimit = ({ page, limit }) => ({ skip: (page - 1) * limit, limit });

export const dashboard = asyncHandler(async (_req, res) => {
  const [users, listings, lost, found, returned, pendingClaims, openReports, byCategory, recentItems, recentClaims, daily] =
    await Promise.all([
      User.countDocuments(),
      Item.countDocuments({ listingStatus: { $ne: 'removed' } }),
      Item.countDocuments({ itemType: 'lost', listingStatus: { $ne: 'removed' } }),
      Item.countDocuments({ itemType: 'found', listingStatus: { $ne: 'removed' } }),
      Item.countDocuments({ listingStatus: 'returned' }),
      Claim.countDocuments({ claimStatus: 'pending' }),
      Report.countDocuments({ status: 'open' }),
      Item.aggregate([{ $match: { listingStatus: { $ne: 'removed' } } }, { $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Item.find().populate('owner', 'name').sort({ createdAt: -1 }).limit(5),
      Claim.find().populate('item', 'title').populate('claimant', 'name').sort({ createdAt: -1 }).limit(5),
      Item.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 14 * 24 * 3600 * 1000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);
  const recovery = found + lost ? Math.round((returned / (found + lost)) * 100) : 0;
  ok(res, {
    stats: { users, listings, lost, found, returned, pendingClaims, openReports, recoveryRate: recovery },
    byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
    dailyListings: daily.map((d) => ({ date: d._id, count: d.count })),
    recentItems: recentItems.map((i) => ({ id: i._id, title: i.title, itemType: i.itemType, listingStatus: i.listingStatus, owner: i.owner?.name, createdAt: i.createdAt })),
    recentClaims: recentClaims.map((c) => ({ id: c._id, item: c.item?.title, claimant: c.claimant?.name, claimStatus: c.claimStatus, createdAt: c.createdAt })),
  });
});

export const users = asyncHandler(async (req, res) => {
  const q = req.valid.query;
  const filter = {};
  if (q.q) filter.$or = [{ name: new RegExp(escapeRegex(q.q), 'i') }, { email: new RegExp(escapeRegex(q.q), 'i') }];
  if (q.role) filter.role = q.role;
  if (q.isActive) filter.isActive = q.isActive === 'true';
  const [list, total, counts] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skipLimit(q).skip).limit(q.limit),
    User.countDocuments(filter),
    Item.aggregate([{ $group: { _id: '$owner', n: { $sum: 1 } } }]),
  ]);
  const byUser = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  paginated(res, list.map((u) => ({ ...u.toSafe(), listings: byUser[String(u._id)] || 0 })), { page: q.page, limit: q.limit, total });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.valid.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (idEq(user._id, req.user._id)) throw ApiError.badRequest('You cannot change your own account status');
  if (user.role === 'admin') throw ApiError.forbidden('Admin accounts cannot be suspended here');
  user.isActive = req.valid.body.isActive;
  await user.save();
  ok(res, { user: user.toSafe() }, user.isActive ? 'Account reactivated' : 'Account suspended');
});

export const items = asyncHandler(async (req, res) => {
  const q = req.valid.query;
  const filter = {};
  if (q.q) filter.$text = { $search: q.q };
  if (q.itemType) filter.itemType = q.itemType;
  if (q.status) filter.listingStatus = q.status;
  const [list, total] = await Promise.all([
    Item.find(filter).populate('owner', 'name').sort({ createdAt: -1 }).skip(skipLimit(q).skip).limit(q.limit),
    Item.countDocuments(filter),
  ]);
  paginated(res, list.map((i) => serializeItem(i, req.user)), { page: q.page, limit: q.limit, total });
});

export const claims = asyncHandler(async (req, res) => {
  const q = req.valid.query;
  const filter = q.status ? { claimStatus: q.status } : {};
  const [list, total] = await Promise.all([
    Claim.find(filter).populate('item', 'title itemType listingStatus images').populate('claimant', 'name').populate('listingOwner', 'name')
      .sort({ createdAt: -1 }).skip(skipLimit(q).skip).limit(q.limit),
    Claim.countDocuments(filter),
  ]);
  paginated(res, list.map((c) => serializeClaim(c, req.user)), { page: q.page, limit: q.limit, total });
});

export const reports = asyncHandler(async (req, res) => {
  const q = req.valid.query;
  const filter = q.status ? { status: q.status } : {};
  const [list, total] = await Promise.all([
    Report.find(filter).populate('reporter', 'name').populate('reportedItem', 'title itemType listingStatus')
      .sort({ createdAt: -1 }).skip(skipLimit(q).skip).limit(q.limit),
    Report.countDocuments(filter),
  ]);
  paginated(res, list.map((r) => ({
    id: r._id, reason: r.reason, description: r.description, status: r.status, adminNote: r.adminNote, createdAt: r.createdAt,
    reporter: r.reporter ? { id: r.reporter._id, name: r.reporter.name } : null,
    item: r.reportedItem ? { id: r.reportedItem._id, title: r.reportedItem.title, itemType: r.reportedItem.itemType, listingStatus: r.reportedItem.listingStatus } : null,
  })), { page: q.page, limit: q.limit, total });
});

export const updateReport = asyncHandler(async (req, res) => {
  const { status, adminNote, removeItem } = req.valid.body;
  const report = await Report.findById(req.valid.params.id);
  if (!report) throw ApiError.notFound('Report not found');
  if (removeItem) {
    const item = await Item.findById(report.reportedItem);
    if (item && item.listingStatus !== 'removed') {
      await itemService.setStatus(item._id, req.user, 'removed', 'Removed by moderator');
      await notify(item.owner, 'item_update', `Your listing "${item.title}" was removed by a moderator.`, { item: item._id });
    }
  }
  report.status = removeItem ? 'action_taken' : status;
  report.adminNote = adminNote ?? report.adminNote;
  report.reviewedBy = req.user._id;
  await report.save();
  ok(res, { report: { id: report._id, status: report.status, adminNote: report.adminNote } }, 'Report updated');
});
