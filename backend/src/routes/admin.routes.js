import { Router } from 'express';
import * as c from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import * as v from '../validators/admin.validators.js';

const r = Router();
// Server-side role check on every admin route
r.use(authenticate, authorize('admin'));
r.get('/dashboard', c.dashboard);
r.get('/users', validate({ query: v.adminUsersQuery }), c.users);
r.patch('/users/:id/status', validate({ params: idParam, body: v.userStatusBody }), c.setUserStatus);
r.get('/items', validate({ query: v.adminItemsQuery }), c.items);
r.get('/claims', validate({ query: v.adminClaimsQuery }), c.claims);
r.get('/reports', validate({ query: v.adminReportsQuery }), c.reports);
r.patch('/reports/:id', validate({ params: idParam, body: v.updateReportBody }), c.updateReport);
export default r;
