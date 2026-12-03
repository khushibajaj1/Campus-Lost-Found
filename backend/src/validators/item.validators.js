import { z } from 'zod';
import { CATEGORIES, ITEM_TYPES, ITEM_STATUSES, PUBLIC_ITEM_STATUSES } from '../config/constants.js';
import { pageQuery } from './common.js';

const pastDate = z.coerce.date().refine((d) => d.getTime() <= Date.now() + 24 * 3600 * 1000, 'Date cannot be in the future');

const itemFields = {
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().trim().min(10, 'Please describe the item (10+ characters)').max(2000),
  category: z.enum(CATEGORIES),
  location: z.string().trim().min(2, 'Location is required').max(120),
  eventDate: pastDate,
  additionalDetails: z.string().trim().max(1000).optional(),
  handoverLocation: z.string().trim().max(120).optional(),
  contactNote: z.string().trim().max(200).optional(),
};

export const createItemBody = z.object({ itemType: z.enum(ITEM_TYPES), ...itemFields });

export const updateItemBody = z
  .object(itemFields)
  .partial()
  .extend({ removeImages: z.union([z.string(), z.array(z.string())]).optional() });

export const listItemsQuery = z.object({
  ...pageQuery,
  q: z.string().trim().max(100).optional(),
  itemType: z.enum(ITEM_TYPES).optional(),
  category: z.enum(CATEGORIES).optional(),
  location: z.string().trim().max(120).optional(),
  status: z.enum(ITEM_STATUSES).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  sort: z.enum(['newest', 'oldest', 'event']).default('newest'),
});

export const myListingsQuery = listItemsQuery.pick({ page: true, limit: true, itemType: true, status: true, sort: true });

export const itemStatusBody = z.object({
  status: z.enum(ITEM_STATUSES.filter((s) => s !== 'claimed')),
  note: z.string().trim().max(300).optional(),
});

export { PUBLIC_ITEM_STATUSES };
