import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// Cross-site cookies (SameSite=None) are exposed to CSRF, so every state-changing
// request must carry a custom header. Browsers will not let a cross-site form send it,
// and CORS blocks cross-origin JavaScript from adding it unless the origin is allowed.
export const csrfGuard = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || env.isTest) return next();
  if (req.get('X-Requested-With') !== 'XMLHttpRequest')
    return next(ApiError.forbidden('Missing required request header'));
  return next();
};

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 10000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isTest ? 100000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down.' },
});
