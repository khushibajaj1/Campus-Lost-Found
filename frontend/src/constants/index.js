export const CATEGORIES = [
  { value: 'electronics', label: 'Electronics' },
  { value: 'books-stationery', label: 'Books & stationery' },
  { value: 'id-documents', label: 'ID cards & documents' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'keys', label: 'Keys' },
  { value: 'wallets', label: 'Wallets' },
  { value: 'bags', label: 'Bags' },
  { value: 'other', label: 'Other' },
];
export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));

export const LOCATIONS = [
  'Main Library', 'Student Center', 'Cafeteria', 'Computer Lab', 'Sports Complex',
  'Hostel Block A', 'Hostel Block B', 'Lecture Hall Complex', 'Admin Building',
  'Parking Area', 'Auditorium', 'Other',
];

export const LISTING_STATUS = {
  active: { label: 'Active', tone: 'emerald' },
  claimed: { label: 'Claim in progress', tone: 'amber' },
  returned: { label: 'Returned', tone: 'brand' },
  closed: { label: 'Closed', tone: 'slate' },
  removed: { label: 'Removed', tone: 'rose' },
};
export const CLAIM_STATUS = {
  pending: { label: 'Pending', tone: 'amber' },
  approved: { label: 'Approved', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'rose' },
  completed: { label: 'Completed', tone: 'brand' },
};
export const REPORT_STATUS = {
  open: { label: 'Open', tone: 'amber' },
  reviewed: { label: 'Reviewed', tone: 'brand' },
  dismissed: { label: 'Dismissed', tone: 'slate' },
  action_taken: { label: 'Action taken', tone: 'emerald' },
};
export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'fraud', label: 'Looks fraudulent' },
  { value: 'duplicate', label: 'Duplicate listing' },
  { value: 'other', label: 'Something else' },
];
