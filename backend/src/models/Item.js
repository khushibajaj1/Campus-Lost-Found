import mongoose from 'mongoose';
import { CATEGORIES, ITEM_TYPES, ITEM_STATUSES } from '../config/constants.js';

const itemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    itemType: { type: String, enum: ITEM_TYPES, required: true },
    location: { type: String, required: true, trim: true, maxlength: 120 },
    eventDate: { type: Date, required: true },
    images: [{ url: { type: String, required: true }, publicId: String, _id: false }],
    // Private identifying details. Hidden from public on found items.
    additionalDetails: { type: String, trim: true, maxlength: 1000, default: '' },
    // Optional place where a found item is kept
    handoverLocation: { type: String, trim: true, maxlength: 120, default: '' },
    // Shown only to the other party after a claim is approved
    contactNote: { type: String, trim: true, maxlength: 200, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listingStatus: { type: String, enum: ITEM_STATUSES, default: 'active' },
  },
  { timestamps: true },
);

itemSchema.index({ title: 'text', description: 'text', location: 'text', category: 'text' },
  { weights: { title: 10, category: 5, location: 3, description: 1 } });
itemSchema.index({ itemType: 1, listingStatus: 1, createdAt: -1 });
itemSchema.index({ category: 1, location: 1 });
itemSchema.index({ owner: 1, createdAt: -1 });

export const Item = mongoose.model('Item', itemSchema);
