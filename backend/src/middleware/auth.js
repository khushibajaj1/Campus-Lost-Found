import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function resolveUser(req) {
  const token = req.cookies?.token;
  if (!token) return null;
  try {
    const { sub } = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(sub);
    return user && user.isActive ? user : null;
  } catch {
    return null;
  }
}

// Requires a valid session
export const authenticate = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(req);
  if (!user) throw ApiError.unauthorized();
  req.user = user;
  next();
});

// Attaches req.user if logged in, but never rejects
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  req.user = (await resolveUser(req)) || null;
  next();
});

// Role-based authorization: authorize('admin')
export const authorize = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(ApiError.forbidden('Admin access required'));
