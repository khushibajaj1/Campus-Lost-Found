import mongoose from 'mongoose';

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const isObjectId = (v) => mongoose.isValidObjectId(v) && String(v).length === 24;
export const idEq = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);
