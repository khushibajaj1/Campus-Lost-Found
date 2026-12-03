import { Router } from 'express';
import * as c from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import { notificationsQuery } from '../validators/admin.validators.js';

const r = Router();
r.use(authenticate);
r.get('/', validate({ query: notificationsQuery }), c.list);
r.patch('/read-all', c.markAllRead);
r.patch('/:id/read', validate({ params: idParam }), c.markRead);
export default r;
