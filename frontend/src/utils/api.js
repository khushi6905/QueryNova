import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({ baseURL: '/api', timeout: 60000 });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    const msg = err.response?.data?.error || 'Something went wrong.';
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!['/login','/register'].includes(window.location.pathname)) window.location.href = '/login';
    }
    return Promise.reject({ message: msg, status: err.response?.status });
  }
);

export const authAPI = {
  register: d => api.post('/auth/register', d),
  login: d => api.post('/auth/login', d),
  getMe: () => api.get('/auth/me'),
  updateProfile: d => api.put('/auth/profile', d),
  changePassword: d => api.put('/auth/change-password', d)
};

export const queryAPI = {
  generate: d => api.post('/query/generate', d),
  explain: sql => api.post('/query/explain', { sql }),
  optimize: (sql, historyId) => api.post('/query/optimize', { sql, historyId }),
  autoFix: (sql, errorMessage, dbType, schemaId) => api.post('/query/autofix', { sql, errorMessage, dbType, schemaId }),
  count: () => api.get('/query/count'),
  detectDanger: sql => api.post('/query/danger', { sql }),
  validate: (sql, schemaId) => api.post('/query/validate', { sql, schemaId }),
  profile: (sql, schemaId) => api.post('/query/profile', { sql, schemaId }),
  rbacCheck: sql => api.post('/query/rbac-check', { sql }),
  analyzeDifficulty: sql => api.post('/query/difficulty', { sql })
};

export const historyAPI = {
  getAll: p => api.get('/history', { params: p }),
  getById: id => api.get(`/history/${id}`),
  getStats: () => api.get('/history/stats'),
  toggleFavorite: id => api.put(`/history/${id}/favorite`),
  delete: id => api.delete(`/history/${id}`),
  clearAll: () => api.delete('/history/clear/all')
};

export const savedAPI = {
  getAll: p => api.get('/saved', { params: p }),
  save: d => api.post('/saved', d),
  update: (id, d) => api.put(`/saved/${id}`, d),
  delete: id => api.delete(`/saved/${id}`),
  toggleFavorite: id => api.put(`/saved/${id}/favorite`)
};

export const schemaAPI = {
  getAll: () => api.get('/schema'),
  create: d => api.post('/schema', d),
  delete: id => api.delete(`/schema/${id}`)
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: p => api.get('/admin/users', { params: p }),
  toggleUser: id => api.put(`/admin/users/${id}/toggle`),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  updatePermissions: (id, permissions) => api.put(`/admin/users/${id}/permissions`, { permissions })
};

export default api;
