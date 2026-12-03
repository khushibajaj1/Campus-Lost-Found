import { Item } from '../models/Item.js';
import { Claim } from '../models/Claim.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { serializeItem } from '../services/itemService.js';
import { serializeClaim } from '../services/claimService.js';

// Student dashboard: every number comes from the database
export const studentDashboard = asyncHandler(async (req, res) => {
  const me = req.user._id;
  const [activeLost, activeFound, myListings, myActiveListings, pendingForMe, myClaimsTotal, recent, myClaims, activity] =
    await Promise.all([
      Item.countDocuments({ itemType: 'lost', listingStatus: 'active' }),
      Item.countDocuments({ itemType: 'found', listingStatus: 'active' }),
      Item.countDocuments({ owner: me, listingStatus: { $ne: 'removed' } }),
      Item.countDocuments({ owner: me, listingStatus: 'active' }),
      Claim.countDocuments({ listingOwner: me, claimStatus: 'pending' }),
      Claim.countDocuments({ claimant: me }),
      Item.find({ listingStatus: 'active' }).populate('owner', 'name').sort({ createdAt: -1 }).limit(6),
      Claim.find({ claimant: me }).populate('item', 'title itemType listingStatus images').sort({ createdAt: -1 }).limit(4),
      Notification.find({ recipient: me }).sort({ createdAt: -1 }).limit(6),
    ]);
  ok(res, {
    stats: { activeLost, activeFound, myListings, myActiveListings, pendingForMe, myClaims: myClaimsTotal },
    recentItems: recent.map((i) => serializeItem(i, req.user)),
    myClaims: myClaims.map((c) => serializeClaim(c, req.user)),
    activity: activity.map((n) => ({ id: n._id, type: n.notificationType, message: n.message, createdAt: n.createdAt, itemId: n.relatedItem, claimId: n.relatedClaim, isRead: n.readStatus })),
  });
});
