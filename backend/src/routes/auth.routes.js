import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import * as v from '../validators/auth.validators.js';

const r = Router();
r.post('/register', authLimiter, validate({ body: v.registerBody }), c.register);
r.post('/login', authLimiter, validate({ body: v.loginBody }), c.login);
r.post('/logout', c.logout);
r.get('/me', authenticate, c.me);
r.patch('/profile', authenticate, validate({ body: v.profileBody }), c.updateProfile);
r.patch('/change-password', authenticate, authLimiter, validate({ body: v.changePasswordBody }), c.changePassword);
export default r;
