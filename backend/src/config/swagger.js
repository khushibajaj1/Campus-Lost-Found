// Compact OpenAPI 3 spec. Each row: [method, path, tag, summary, auth, bodyFields?]
const rows = [
  ['post', '/api/auth/register', 'Auth', 'Create a student account', 'public', ['name', 'email', 'password', 'confirmPassword']],
  ['post', '/api/auth/login', 'Auth', 'Log in (sets httpOnly cookie)', 'public', ['email', 'password']],
  ['post', '/api/auth/logout', 'Auth', 'Log out (clears cookie)', 'public'],
  ['get', '/api/auth/me', 'Auth', 'Current user', 'user'],
  ['patch', '/api/auth/profile', 'Auth', 'Update profile', 'user', ['name', 'phone', 'department', 'year']],
  ['patch', '/api/auth/change-password', 'Auth', 'Change password', 'user', ['currentPassword', 'newPassword', 'confirmPassword']],
  ['get', '/api/dashboard', 'Dashboard', 'Student dashboard data', 'user'],
  ['get', '/api/items', 'Items', 'Search, filter, sort and paginate listings (q, itemType, category, location, status, dateFrom, dateTo, sort, page, limit)', 'public'],
  ['post', '/api/items', 'Items', 'Create a listing (multipart/form-data, up to 4 images)', 'user'],
  ['get', '/api/items/my-listings', 'Items', 'Own listings', 'user'],
  ['get', '/api/items/{id}', 'Items', 'Item details', 'public'],
  ['patch', '/api/items/{id}', 'Items', 'Edit own listing (multipart)', 'user'],
  ['delete', '/api/items/{id}', 'Items', 'Delete own listing', 'user'],
  ['patch', '/api/items/{id}/status', 'Items', 'Change listing status (active, closed, returned)', 'user', ['status', 'note']],
  ['post', '/api/claims', 'Claims', 'Submit a claim', 'user', ['itemId', 'message', 'verificationDetails']],
  ['get', '/api/claims/my-claims', 'Claims', 'Claims I submitted', 'user'],
  ['get', '/api/claims/item/{itemId}', 'Claims', 'Claims on my listing', 'user'],
  ['get', '/api/claims/{claimId}', 'Claims', 'Claim details', 'user'],
  ['patch', '/api/claims/{claimId}/status', 'Claims', 'Approve, reject or complete a claim', 'user', ['status', 'note']],
  ['get', '/api/notifications', 'Notifications', 'My notifications', 'user'],
  ['patch', '/api/notifications/read-all', 'Notifications', 'Mark all as read', 'user'],
  ['patch', '/api/notifications/{id}/read', 'Notifications', 'Mark one as read', 'user'],
  ['post', '/api/reports', 'Reports', 'Report a listing', 'user', ['reportedItem', 'reason', 'description']],
  ['get', '/api/admin/dashboard', 'Admin', 'Platform statistics', 'admin'],
  ['get', '/api/admin/users', 'Admin', 'List users', 'admin'],
  ['patch', '/api/admin/users/{id}/status', 'Admin', 'Suspend or reactivate a user', 'admin', ['isActive']],
  ['get', '/api/admin/items', 'Admin', 'List all listings', 'admin'],
  ['get', '/api/admin/claims', 'Admin', 'List all claims', 'admin'],
  ['get', '/api/admin/reports', 'Admin', 'List reports', 'admin'],
  ['patch', '/api/admin/reports/{id}', 'Admin', 'Resolve a report', 'admin', ['status', 'adminNote', 'removeItem']],
  ['get', '/api/health', 'System', 'Health check', 'public'],
];

const paths = {};
for (const [method, path, tag, summary, auth, fields] of rows) {
  const op = {
    tags: [tag],
    summary: auth === 'admin' ? `${summary} (admin only)` : summary,
    responses: { 200: { description: 'Success: { success, message, data }' }, 400: { description: 'Validation error' }, 401: { description: 'Not authenticated' }, 403: { description: 'Forbidden' } },
  };
  if (auth !== 'public') op.security = [{ cookieAuth: [] }];
  const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
  if (params.length) op.parameters = params;
  if (fields)
    op.requestBody = { content: { 'application/json': { schema: { type: 'object', properties: Object.fromEntries(fields.map((f) => [f, { type: f === 'isActive' || f === 'removeItem' ? 'boolean' : 'string' }])) } } } };
  (paths[path] ||= {})[method] = op;
}

export const swaggerSpec = {
  openapi: '3.0.3',
  info: { title: 'Campus Lost & Found API', version: '1.0.0', description: 'Auth uses an httpOnly cookie named "token". State-changing requests need the header X-Requested-With: XMLHttpRequest.' },
  components: { securitySchemes: { cookieAuth: { type: 'apiKey', in: 'cookie', name: 'token' } } },
  paths,
};
