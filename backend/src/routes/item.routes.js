import { Router } from 'express';
import * as c from '../controllers/item.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import * as v from '../validators/item.validators.js';

const r = Router();
r.get('/', optionalAuth, validate({ query: v.listItemsQuery }), c.list);
// must be declared before '/:id'
r.get('/my-listings', authenticate, validate({ query: v.myListingsQuery }), c.mine);
r.post('/', authenticate, uploadImages, validate({ body: v.createItemBody }), c.create);
r.get('/:id', optionalAuth, validate({ params: idParam }), c.getOne);
r.patch('/:id', authenticate, uploadImages, validate({ params: idParam, body: v.updateItemBody }), c.update);
r.patch('/:id/status', authenticate, validate({ params: idParam, body: v.itemStatusBody }), c.setStatus);
r.delete('/:id', authenticate, validate({ params: idParam }), c.remove);
export default r;
