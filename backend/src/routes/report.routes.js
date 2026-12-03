import { Router } from 'express';
import * as c from '../controllers/report.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createReportBody } from '../validators/admin.validators.js';

const r = Router();
r.post('/', authenticate, validate({ body: createReportBody }), c.create);
export default r;
