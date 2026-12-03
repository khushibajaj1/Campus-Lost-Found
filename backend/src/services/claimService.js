import { Claim } from '../models/Claim.js';
import { Item } from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';
import { idEq } from '../utils/helpers.js';
import { CLAIM_TRANSITIONS } from '../config/constants.js';
import { notify, notifyMany } from './notificationService.js';

const isStaff = (u) => u?.role === 'admin';

export function serializeClaim(claim, viewer) {
  const c = claim.toObject ? claim.toObject() : claim;
  const isOwner = idEq(c.listingOwner, viewer._id) || isStaff(viewer);
  const isClaimant = idEq(c.claimant, viewer._id);
  const out = {
    id: c._id,
    kind: c.kind,
    message: c.message,
    claimStatus: c.claimStatus,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    statusHistory: c.statusHistory,
    item: c.item?.title
      ? { id: c.item._id, title: c.item.title, itemType: c.item.itemType, listingStatus: c.item.listingStatus,
          category: c.item.category, location: c.item.location, image: c.item.images?.[0]?.url }
      : { id: c.item },
    claimant: c.claimant?.name ? { id: c.claimant._id, name: c.claimant.name } : { id: c.claimant },
    listingOwner: c.listingOwner?.name ? { id: c.listingOwner._id, name: c.listingOwner.name } : { id: c.listingOwner },
    isOwnerView: isOwner,
    isClaimantView: isClaimant,
  };
  if (isOwner || isClaimant) out.verificationDetails = c.verificationDetails;
  // Contact details are only revealed after approval
  if (['approved', 'completed'].includes(c.claimStatus)) {
    if (isOwner && c.claimant?.email) out.contact = { email: c.claimant.email, phone: c.claimant.profile?.phone || '' };
    if (isClaimant && c.listingOwner?.email)
      out.contact = { email: c.listingOwner.email, phone: c.listingOwner.profile?.phone || '', note: c.item?.contactNote };
  }
  return out;
}

const POPULATE = [
  { path: 'item', select: 'title itemType listingStatus category location images contactNote' },
  { path: 'claimant', select: 'name email profile.phone' },
  { path: 'listingOwner', select: 'name email profile.phone' },
];

export async function create(user, { itemId, message, verificationDetails }) {
  const item = await Item.findById(itemId);
  if (!item || item.listingStatus === 'removed') throw ApiError.notFound('Item not found');
  if (idEq(item.owner, user._id)) throw ApiError.forbidden('You cannot claim your own listing');
  if (item.listingStatus !== 'active') throw ApiError.conflict('This listing is no longer accepting claims');

  const kind = item.itemType === 'found' ? 'ownership' : 'found_response';
  let claim;
  try {
    claim = await Claim.create({
      item: item._id, claimant: user._id, listingOwner: item.owner, kind, message,
      verificationDetails, statusHistory: [{ status: 'pending', changedBy: user._id }],
    });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('You already have an active claim on this item');
    throw err;
  }
  await notify(
    item.owner, 'claim_received',
    kind === 'ownership'
      ? `${user.name} submitted a claim on "${item.title}"`
      : `${user.name} says they found "${item.title}"`,
    { item: item._id, claim: claim._id },
  );
  return serializeClaim(await claim.populate(POPULATE), user);
}

export async function listMine(user, { page, limit, status }) {
  const filter = { claimant: user._id, ...(status ? { claimStatus: status } : {}) };
  const [items, total] = await Promise.all([
    Claim.find(filter).populate(POPULATE).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Claim.countDocuments(filter),
  ]);
  return { items: items.map((c) => serializeClaim(c, user)), total };
}

export async function listForItem(itemId, user) {
  const item = await Item.findById(itemId);
  if (!item) throw ApiError.notFound('Item not found');
  if (!idEq(item.owner, user._id) && !isStaff(user)) throw ApiError.forbidden('Only the listing owner can view its claims');
  const claims = await Claim.find({ item: itemId }).populate(POPULATE).sort({ createdAt: -1 });
  return claims.map((c) => serializeClaim(c, user));
}

export async function getOne(claimId, user) {
  const claim = await Claim.findById(claimId).populate(POPULATE);
  if (!claim) throw ApiError.notFound('Claim not found');
  const allowed = idEq(claim.claimant, user._id) || idEq(claim.listingOwner, user._id) || isStaff(user);
  if (!allowed) throw ApiError.forbidden('You cannot view this claim');
  return serializeClaim(claim, user);
}

const CLAIM_NOTE = {
  approved: (t) => `Your claim on "${t}" was approved. Check the claim for contact details.`,
  rejected: (t) => `Your claim on "${t}" was not approved.`,
  completed: (t) => `The handover of "${t}" was marked complete.`,
};
const NOTIFY_TYPE = { approved: 'claim_approved', rejected: 'claim_rejected', completed: 'claim_completed' };

/**
 * Status machine. Every write uses the expected current state in its filter,
 * so two concurrent requests cannot both succeed (no multi-document transaction needed).
 */
export async function updateStatus(claimId, user, to, note = '') {
  const claim = await Claim.findById(claimId);
  if (!claim) throw ApiError.notFound('Claim not found');
  if (!idEq(claim.listingOwner, user._id) && !isStaff(user))
    throw ApiError.forbidden('Only the listing owner can review this claim');

  const from = claim.claimStatus;
  if (!CLAIM_TRANSITIONS[from].includes(to)) throw ApiError.conflict(`A ${from} claim cannot become ${to}`);
  const item = await Item.findById(claim.item);
  if (!item) throw ApiError.notFound('Item no longer exists');

  // 1. Move the item first (guarded), so claim and item cannot disagree
  if (to === 'approved') {
    const moved = await Item.findOneAndUpdate({ _id: item._id, listingStatus: 'active' }, { listingStatus: 'claimed' });
    if (!moved) throw ApiError.conflict('Another claim was already approved for this item');
  } else if (to === 'completed') {
    const moved = await Item.findOneAndUpdate({ _id: item._id, listingStatus: 'claimed' }, { listingStatus: 'returned' });
    if (!moved) throw ApiError.conflict('Item is not awaiting handover');
  } else if (to === 'rejected' && from === 'approved') {
    await Item.findOneAndUpdate({ _id: item._id, listingStatus: 'claimed' }, { listingStatus: 'active' });
  }

  // 2. Move the claim (guarded by expected status)
  const finished = ['rejected', 'completed'].includes(to);
  const updated = await Claim.findOneAndUpdate(
    { _id: claim._id, claimStatus: from },
    { claimStatus: to, ...(finished ? { isActive: false } : {}),
      $push: { statusHistory: { status: to, changedBy: user._id, note } } },
    { returnDocument: 'after' },
  );
  if (!updated) {
    // Roll the item back if the claim lost a race
    if (to === 'approved') await Item.updateOne({ _id: item._id, listingStatus: 'claimed' }, { listingStatus: 'active' });
    throw ApiError.conflict('This claim was changed by someone else. Please refresh.');
  }

  await notify(claim.claimant, NOTIFY_TYPE[to], CLAIM_NOTE[to](item.title), { item: item._id, claim: claim._id });

  // 3. Approving one claim rejects every other pending claim
  if (to === 'approved') await rejectOthers(item, claim._id, user, 'Another claim was approved');
  return serializeClaim(await updated.populate(POPULATE), user);
}

async function rejectOthers(item, exceptId, user, note) {
  const others = await Claim.find({ item: item._id, claimStatus: 'pending', _id: { $ne: exceptId } });
  if (!others.length) return;
  await Claim.updateMany(
    { _id: { $in: others.map((c) => c._id) }, claimStatus: 'pending' },
    { claimStatus: 'rejected', isActive: false, $push: { statusHistory: { status: 'rejected', changedBy: user._id, note } } },
  );
  await notifyMany(others.map((c) => ({
    recipient: c.claimant, notificationType: 'claim_rejected',
    message: `Your claim on "${item.title}" was closed: ${note.toLowerCase()}.`,
    relatedItem: item._id, relatedClaim: c._id,
  })));
}

/** Called when an item becomes returned / closed / removed so claims never dangle. */
export async function settleClaimsForItem(item, newStatus, user, note = '') {
  const open = await Claim.find({ item: item._id, isActive: true });
  if (!open.length) return;
  const reason = newStatus === 'returned' ? 'Item was returned' : 'Listing was closed';
  for (const c of open) {
    const completing = newStatus === 'returned' && c.claimStatus === 'approved';
    const to = completing ? 'completed' : 'rejected';
    await Claim.updateOne(
      { _id: c._id, isActive: true },
      { claimStatus: to, isActive: false, $push: { statusHistory: { status: to, changedBy: user._id, note: note || reason } } },
    );
    await notify(
      c.claimant, completing ? 'claim_completed' : 'claim_rejected',
      completing ? `The handover of "${item.title}" was marked complete.` : `Your claim on "${item.title}" was closed: ${reason.toLowerCase()}.`,
      { item: item._id, claim: c._id },
    );
  }
}
