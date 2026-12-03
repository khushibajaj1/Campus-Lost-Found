import { z } from 'zod';
import { CLAIM_STATUSES } from '../config/constants.js';
import { objectId, pageQuery } from './common.js';

export const createClaimBody = z.object({
  itemId: objectId,
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(1000),
  verificationDetails: z.string().trim().max(1000).optional(),
});

export const claimStatusBody = z.object({
  status: z.enum(CLAIM_STATUSES),
  note: z.string().trim().max(300).optional(),
});

export const claimIdParam = z.object({ claimId: objectId });
export const itemIdParam = z.object({ itemId: objectId });
export const myClaimsQuery = z.object({ ...pageQuery, status: z.enum(CLAIM_STATUSES).optional() });
