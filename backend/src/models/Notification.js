import mongoose from 'mongoose';
import { NOTIFICATION_TYPES } from '../config/constants.js';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    notificationType: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: String, required: true, maxlength: 300 },
    relatedItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    relatedClaim: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim' },
    readStatus: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ recipient: 1, readStatus: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
