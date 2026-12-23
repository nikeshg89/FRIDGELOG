import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/auth/password', payload).then((r) => r.data),
};

export const dashboardApi = {
  summary: () => api.get('/dashboard/summary').then((r) => r.data),
  expiry: () => api.get('/dashboard/expiry').then((r) => r.data),
  recent: () => api.get('/dashboard/recent').then((r) => r.data),
};

export const foodApi = {
  list: (params) => api.get('/food', { params }).then((r) => r.data),
  get: (id) => api.get(`/food/${id}`).then((r) => r.data),
  create: (payload) => api.post('/food', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/food/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/food/${id}`).then((r) => r.data),
  consume: (id, payload = {}) => api.patch(`/food/${id}/consume`, payload).then((r) => r.data),
};

export const recipeApi = {
  list: (params) => api.get('/recipes', { params }).then((r) => r.data),
  match: (payload) => api.post('/recipes/match', payload).then((r) => r.data),
  aiGenerate: (payload) => api.post('/recipes/ai-generate', payload).then((r) => r.data),
  favorites: () => api.get('/recipes/favorites').then((r) => r.data),
  saveFavorite: (payload) => api.post('/recipes/favorites', payload).then((r) => r.data),
  deleteFavorite: (id) => api.delete(`/recipes/favorites/${id}`).then((r) => r.data),
};

export const analyticsApi = {
  summary: (params) => api.get('/analytics/summary', { params }).then((r) => r.data),
  monthly: (params) => api.get('/analytics/monthly', { params }).then((r) => r.data),
  categories: (params) => api.get('/analytics/categories', { params }).then((r) => r.data),
};

export const shoppingApi = {
  list: (params) => api.get('/shopping', { params }).then((r) => r.data),
  create: (payload) => api.post('/shopping', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/shopping/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/shopping/${id}`).then((r) => r.data),
  togglePurchase: (id) => api.patch(`/shopping/${id}/purchase`).then((r) => r.data),
};

export const notificationApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};

export const productApi = {
  catalog: (params) => api.get('/products/catalog', { params }).then((r) => r.data),
  lookupBarcode: (barcode) => api.get(`/products/barcode/${encodeURIComponent(barcode)}`).then((r) => r.data),
};
