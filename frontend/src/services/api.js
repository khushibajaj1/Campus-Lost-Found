import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  withCredentials: true, // send the httpOnly auth cookie
  headers: { 'X-Requested-With': 'XMLHttpRequest' }, // required by the server's CSRF guard
});

// A 401 on a normal request means the session ended: let AuthContext know.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.startsWith('/auth/'))
      window.dispatchEvent(new Event('auth:expired'));
    return Promise.reject(err);
  },
);

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || (err?.request && !err?.response ? 'Cannot reach the server. Check your connection.' : fallback);

export const getFieldErrors = (err) =>
  Object.fromEntries((err?.response?.data?.errors || []).map((e) => [e.field, e.message]));

// Images are served by Cloudinary (absolute URL) or by the API itself in development
const origin = /^https?:/.test(baseURL) ? new URL(baseURL).origin : '';
export const imageUrl = (url) => (url?.startsWith('/uploads') ? `${origin}${url}` : url);

export const unwrap = (promise) => promise.then((r) => r.data.data);
