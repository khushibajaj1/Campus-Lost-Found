import { api, unwrap } from './api';

export const authApi = {
  register: (body) => unwrap(api.post('/auth/register', body)),
  login: (body) => unwrap(api.post('/auth/login', body)),
  logout: () => unwrap(api.post('/auth/logout')),
  me: () => unwrap(api.get('/auth/me')),
  updateProfile: (body) => unwrap(api.patch('/auth/profile', body)),
  changePassword: (body) => unwrap(api.patch('/auth/change-password', body)),
};

export const itemsApi = {
  list: (params) => unwrap(api.get('/items', { params })),
  mine: (params) => unwrap(api.get('/items/my-listings', { params })),
  get: (id) => unwrap(api.get(`/items/${id}`)),
  create: (formData) => unwrap(api.post('/items', formData)),
  update: (id, formData) => unwrap(api.patch(`/items/${id}`, formData)),
  setStatus: (id, status, note) => unwrap(api.patch(`/items/${id}/status`, { status, note })),
  remove: (id) => unwrap(api.delete(`/items/${id}`)),
  dashboard: () => unwrap(api.get('/dashboard')),
};

export const claimsApi = {
  create: (body) => unwrap(api.post('/claims', body)),
  mine: (params) => unwrap(api.get('/claims/my-claims', { params })),
  forItem: (itemId) => unwrap(api.get(`/claims/item/${itemId}`)),
  get: (id) => unwrap(api.get(`/claims/${id}`)),
  setStatus: (id, status, note) => unwrap(api.patch(`/claims/${id}/status`, { status, note })),
};

export const notificationsApi = {
  list: (params) => unwrap(api.get('/notifications', { params })),
  markRead: (id) => unwrap(api.patch(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(api.patch('/notifications/read-all')),
};

export const reportsApi = { create: (body) => unwrap(api.post('/reports', body)) };

export const adminApi = {
  dashboard: () => unwrap(api.get('/admin/dashboard')),
  users: (params) => unwrap(api.get('/admin/users', { params })),
  setUserStatus: (id, isActive) => unwrap(api.patch(`/admin/users/${id}/status`, { isActive })),
  items: (params) => unwrap(api.get('/admin/items', { params })),
  claims: (params) => unwrap(api.get('/admin/claims', { params })),
  reports: (params) => unwrap(api.get('/admin/reports', { params })),
  updateReport: (id, body) => unwrap(api.patch(`/admin/reports/${id}`, body)),
};
