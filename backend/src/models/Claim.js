import mongoose from 'mongoose';
import { CLAIM_STATUSES } from '../config/constants.js';

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: CLAIM_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listingOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // ownership: someone claims a found item. found_response: someone says they found a lost item.
    kind: { type: String, enum: ['ownership', 'found_response'], required: true },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    verificationDetails: { type: String, trim: true, maxlength: 1000, default: '' },
    claimStatus: { type: String, enum: CLAIM_STATUSES, default: 'pending' },
    // true while pending/approved. Drives the partial unique index below.
    isActive: { type: Boolean, default: true },
    statusHistory: [historySchema],
  },
  { timestamps: true },
);

// One active claim per user per item (race-safe, enforced by the database)
claimSchema.index(
  { item: 1, claimant: 1 },
  { unique: true, partialFilterExpression: { isActive: true } },
);
claimSchema.index({ claimant: 1, createdAt: -1 });
claimSchema.index({ listingOwner: 1, claimStatus: 1, createdAt: -1 });
claimSchema.index({ item: 1, claimStatus: 1 });

export const Claim = mongoose.model('Claim', claimSchema);
