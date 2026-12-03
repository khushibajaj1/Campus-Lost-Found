import { Router } from 'express';
import * as c from '../controllers/claim.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as v from '../validators/claim.validators.js';

const r = Router();
r.use(authenticate);
r.post('/', validate({ body: v.createClaimBody }), c.create);
r.get('/my-claims', validate({ query: v.myClaimsQuery }), c.mine);
r.get('/item/:itemId', validate({ params: v.itemIdParam }), c.forItem);
r.get('/:claimId', validate({ params: v.claimIdParam }), c.getOne);
r.patch('/:claimId/status', validate({ params: v.claimIdParam, body: v.claimStatusBody }), c.updateStatus);
export default r;
