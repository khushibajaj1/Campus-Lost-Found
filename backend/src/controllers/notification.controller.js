import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, paginated } from '../utils/response.js';

const shape = (n) => ({
  id: n._id, type: n.notificationType, message: n.message, isRead: n.readStatus, createdAt: n.createdAt,
  itemId: n.relatedItem, claimId: n.relatedClaim,
});

export const list = asyncHandler(async (req, res) => {
  const { page, limit, unread } = req.valid.query;
  const filter = { recipient: req.user._id, ...(unread === 'true' ? { readStatus: false } : {}) };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, readStatus: false }),
  ]);
  const body = { items: items.map(shape), pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) }, unreadCount };
  res.json({ success: true, message: 'OK', data: body });
});

export const markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: req.valid.params.id, recipient: req.user._id }, { readStatus: true }, { returnDocument: 'after' },
  );
  if (!n) throw ApiError.notFound('Notification not found');
  ok(res, { notification: shape(n) });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const r = await Notification.updateMany({ recipient: req.user._id, readStatus: false }, { readStatus: true });
  ok(res, { updated: r.modifiedCount }, 'All notifications marked as read');
});

export { paginated };
