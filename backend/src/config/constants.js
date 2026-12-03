export const ROLES = ['student', 'admin'];
export const CATEGORIES = [
  'electronics', 'books-stationery', 'id-documents', 'clothing',
  'accessories', 'keys', 'wallets', 'bags', 'other',
];
export const LOCATIONS = [
  'Main Library', 'Student Center', 'Cafeteria', 'Computer Lab', 'Sports Complex',
  'Hostel Block A', 'Hostel Block B', 'Lecture Hall Complex', 'Admin Building',
  'Parking Area', 'Auditorium', 'Other',
];
export const ITEM_TYPES = ['lost', 'found'];
export const ITEM_STATUSES = ['active', 'claimed', 'returned', 'closed', 'removed'];
export const PUBLIC_ITEM_STATUSES = ['active', 'claimed', 'returned'];
export const CLAIM_STATUSES = ['pending', 'approved', 'rejected', 'completed'];
// Allowed claim transitions: from -> [to]
export const CLAIM_TRANSITIONS = {
  pending: ['approved', 'rejected'],
  approved: ['completed', 'rejected'],
  rejected: [],
  completed: [],
};
export const NOTIFICATION_TYPES = [
  'claim_received', 'claim_approved', 'claim_rejected', 'claim_completed', 'item_update',
];
export const REPORT_STATUSES = ['open', 'reviewed', 'dismissed', 'action_taken'];
