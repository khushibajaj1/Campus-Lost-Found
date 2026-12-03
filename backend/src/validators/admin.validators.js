import { z } from 'zod';
import { CLAIM_STATUSES, ITEM_STATUSES, ITEM_TYPES, REPORT_STATUSES, ROLES } from '../config/constants.js';
import { pageQuery } from './common.js';

export const createReportBody = z.object({
  reportedItem: z.string().regex(/^[a-f\d]{24}$/i),
  reason: z.enum(['spam', 'inappropriate', 'fraud', 'duplicate', 'other']),
  description: z.string().trim().max(1000).optional(),
});

export const updateReportBody = z.object({
  status: z.enum(REPORT_STATUSES.filter((s) => s !== 'open')),
  adminNote: z.string().trim().max(500).optional(),
  removeItem: z.boolean().optional(),
});

export const adminUsersQuery = z.object({
  ...pageQuery,
  q: z.string().trim().max(100).optional(),
  role: z.enum(ROLES).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export const adminItemsQuery = z.object({
  ...pageQuery,
  q: z.string().trim().max(100).optional(),
  itemType: z.enum(ITEM_TYPES).optional(),
  status: z.enum(ITEM_STATUSES).optional(),
});

export const adminClaimsQuery = z.object({ ...pageQuery, status: z.enum(CLAIM_STATUSES).optional() });
export const adminReportsQuery = z.object({ ...pageQuery, status: z.enum(REPORT_STATUSES).optional() });
export const userStatusBody = z.object({ isActive: z.boolean() });
export const notificationsQuery = z.object({ ...pageQuery, unread: z.enum(['true', 'false']).optional() });
