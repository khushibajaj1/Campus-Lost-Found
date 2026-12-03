import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created } from '../utils/response.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd || env.cookieSameSite === 'none',
  sameSite: env.cookieSameSite,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

function issueSession(res, user) {
  const token = jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  res.cookie('token', token, cookieOptions());
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.valid.body;
  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');
  const user = await User.create({ name, email, password, role: 'student' });
  issueSession(res, user);
  created(res, { user: user.toSafe() }, 'Account created');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');
  issueSession(res, user);
  ok(res, { user: user.toSafe() }, 'Logged in');
});

export const logout = (_req, res) => {
  res.clearCookie('token', { ...cookieOptions(), maxAge: undefined });
  ok(res, null, 'Logged out');
};

export const me = (req, res) => ok(res, { user: req.user.toSafe() });

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, department, year } = req.valid.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.profile.phone = phone;
  if (department !== undefined) req.user.profile.department = department;
  if (year !== undefined) req.user.profile.year = year;
  await req.user.save();
  ok(res, { user: req.user.toSafe() }, 'Profile updated');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) throw ApiError.badRequest('Current password is incorrect');
  user.password = newPassword;
  await user.save();
  ok(res, null, 'Password changed');
});
