import mongoose from 'mongoose';
import { REPORT_STATUSES } from '../config/constants.js';

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    reason: { type: String, enum: ['spam', 'inappropriate', 'fraud', 'duplicate', 'other'], required: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: REPORT_STATUSES, default: 'open' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    adminNote: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

reportSchema.index({ reporter: 1, reportedItem: 1 }, { unique: true });
reportSchema.index({ status: 1, createdAt: -1 });

export const Report = mongoose.model('Report', reportSchema);
