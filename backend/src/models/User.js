import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLES } from '../config/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'student' },
    isActive: { type: Boolean, default: true },
    profile: {
      phone: { type: String, trim: true, maxlength: 20, default: '' },
      department: { type: String, trim: true, maxlength: 80, default: '' },
      year: { type: String, trim: true, maxlength: 20, default: '' },
    },
  },
  { timestamps: true },
);

userSchema.index({ name: 'text', email: 'text' });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafe = function toSafe() {
  return {
    id: this._id, name: this.name, email: this.email, role: this.role,
    isActive: this.isActive, profile: this.profile, createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
