import { Item } from '../models/Item.js';
import { Claim } from '../models/Claim.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, idEq } from '../utils/helpers.js';
import { PUBLIC_ITEM_STATUSES } from '../config/constants.js';
import { deleteImages } from './uploadService.js';
import * as claimService from './claimService.js';

const SORTS = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, event: { eventDate: -1 } };
const OWNER_FIELDS = 'name';

const isStaff = (u) => u?.role === 'admin';

/**
 * Privacy rules:
 *  - owner's email/phone are never in public responses
 *  - on FOUND items, "additionalDetails" are hidden so claimants must prove ownership
 *  - contact info is revealed only to the other party of an approved claim
 */
export function serializeItem(item, viewer, { viewerClaim, canSeeContact } = {}) {
  const o = item.toObject ? item.toObject() : item;
  const isOwner = viewer && idEq(o.owner, viewer._id);
  const privileged = isOwner || isStaff(viewer);
  const revealDetails = o.itemType === 'lost' || privileged;
  const out = {
    id: o._id,
    title: o.title,
    description: o.description,
    category: o.category,
    itemType: o.itemType,
    location: o.location,
    eventDate: o.eventDate,
    images: (o.images || []).map((i) => ({ url: i.url })),
    handoverLocation: o.handoverLocation,
    listingStatus: o.listingStatus,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    owner: o.owner?.name ? { id: o.owner._id, name: o.owner.name } : { id: o.owner },
    isOwner: Boolean(isOwner),
    additionalDetails: revealDetails ? o.additionalDetails : undefined,
    hasHiddenDetails: !revealDetails && Boolean(o.additionalDetails),
    viewerClaim: viewerClaim ? { id: viewerClaim._id, claimStatus: viewerClaim.claimStatus } : undefined,
  };
  if (privileged) out.contactNote = o.contactNote;
  if (canSeeContact && o.owner?.email) {
    out.contact = { email: o.owner.email, phone: o.owner.profile?.phone || '', note: o.contactNote };
    out.additionalDetails = o.additionalDetails;
  }
  return out;
}

export function buildFilter(query, viewer) {
  const f = {};
  if (query.q) f.$text = { $search: query.q };
  if (query.itemType) f.itemType = query.itemType;
  if (query.category) f.category = query.category;
  if (query.location) f.location = new RegExp(escapeRegex(query.location), 'i');
  if (query.dateFrom || query.dateTo) {
    f.eventDate = {};
    if (query.dateFrom) f.eventDate.$gte = query.dateFrom;
    if (query.dateTo) f.eventDate.$lte = query.dateTo;
  }
  const status = query.status || 'active';
  f.listingStatus = isStaff(viewer) || PUBLIC_ITEM_STATUSES.includes(status) ? status : '__none__';
  return f;
}

async function paginate(filter, { page, limit, sort }) {
  const [items, total] = await Promise.all([
    Item.find(filter).populate('owner', OWNER_FIELDS).sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit).limit(limit),
    Item.countDocuments(filter),
  ]);
  return { items, total };
}

export async function listPublic(query, viewer) {
  const { items, total } = await paginate(buildFilter(query, viewer), query);
  return { items: items.map((i) => serializeItem(i, viewer)), total };
}

export async function listMine(query, user) {
  const filter = { owner: user._id };
  if (query.itemType) filter.itemType = query.itemType;
  if (query.status) filter.listingStatus = query.status;
  else filter.listingStatus = { $ne: 'removed' };
  const { items, total } = await paginate(filter, query);
  const counts = await Claim.aggregate([
    { $match: { item: { $in: items.map((i) => i._id) }, claimStatus: 'pending' } },
    { $group: { _id: '$item', n: { $sum: 1 } } },
  ]);
  const byItem = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return {
    items: items.map((i) => ({ ...serializeItem(i, user), pendingClaims: byItem[String(i._id)] || 0 })),
    total,
  };
}

export async function getOne(id, viewer) {
  const item = await Item.findById(id).populate('owner', 'name email profile.phone');
  if (!item) throw ApiError.notFound('Item not found');
  const privileged = viewer && (idEq(item.owner, viewer._id) || isStaff(viewer));
  if (!privileged && !PUBLIC_ITEM_STATUSES.includes(item.listingStatus)) throw ApiError.notFound('Item not found');

  let viewerClaim = null;
  if (viewer && !privileged)
    viewerClaim = await Claim.findOne({ item: item._id, claimant: viewer._id }).sort({ createdAt: -1 });
  const canSeeContact = Boolean(viewerClaim && ['approved', 'completed'].includes(viewerClaim.claimStatus));
  return serializeItem(item, viewer, { viewerClaim, canSeeContact });
}

export async function create(user, data, images) {
  const item = await Item.create({ ...data, images, owner: user._id });
  return serializeItem(await item.populate('owner', OWNER_FIELDS), user);
}

async function loadOwned(id, user) {
  const item = await Item.findById(id);
  if (!item || (item.listingStatus === 'removed' && !isStaff(user))) throw ApiError.notFound('Item not found');
  if (!idEq(item.owner, user._id) && !isStaff(user)) throw ApiError.forbidden('You can only modify your own listings');
  return item;
}

export async function update(id, user, data, newImages, removeImages = []) {
  const item = await loadOwned(id, user);
  if (['returned', 'removed'].includes(item.listingStatus))
    throw ApiError.conflict('This listing is closed and can no longer be edited');
  const toRemove = item.images.filter((i) => removeImages.includes(i.url));
  const kept = item.images.filter((i) => !removeImages.includes(i.url));
  if (kept.length + newImages.length > 4) throw ApiError.badRequest('A listing can have at most 4 images');
  Object.assign(item, data, { images: [...kept, ...newImages] });
  await item.save();
  await deleteImages(toRemove);
  return serializeItem(await item.populate('owner', OWNER_FIELDS), user);
}

// Owner transitions. Admin may also use 'removed' and restore.
const OWNER_TRANSITIONS = {
  active: ['closed', 'returned'],
  claimed: ['closed', 'returned'],
  closed: ['active'],
  returned: [],
  removed: [],
};
const ADMIN_TARGETS = ['active', 'closed', 'returned', 'removed'];

export async function setStatus(id, user, status, note) {
  const item = await loadOwned(id, user);
  const from = item.listingStatus;
  if (from === status) throw ApiError.conflict(`Listing is already ${status}`);
  const allowed = isStaff(user) ? ADMIN_TARGETS.includes(status) : OWNER_TRANSITIONS[from].includes(status);
  if (!allowed) throw ApiError.conflict(`Cannot change a ${from} listing to ${status}`);

  // Atomic: only succeeds if the status is still what we read
  const updated = await Item.findOneAndUpdate(
    { _id: item._id, listingStatus: from }, { listingStatus: status }, { returnDocument: 'after' },
  );
  if (!updated) throw ApiError.conflict('Listing changed while you were editing. Please refresh.');

  if (['returned', 'closed', 'removed'].includes(status))
    await claimService.settleClaimsForItem(updated, status, user, note);
  return serializeItem(await updated.populate('owner', OWNER_FIELDS), user);
}

export async function remove(id, user) {
  const item = await loadOwned(id, user);
  if (item.listingStatus === 'claimed') throw ApiError.conflict('Resolve the approved claim before deleting this listing');
  await claimService.settleClaimsForItem(item, 'removed', user, 'Listing deleted by owner');
  await Claim.deleteMany({ item: item._id });
  await deleteImages(item.images);
  await item.deleteOne();
}
