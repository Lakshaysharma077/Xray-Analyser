import axios from 'axios';

const api = axios.create({ baseURL: '/api', timeout: 30000 });

api.interceptors.request.use(config => {
  const stored = localStorage.getItem('xrayai-auth');
  if (stored) {
    const { state } = JSON.parse(stored);
    if (state?.token) config.headers.Authorization = `Bearer ${state.token}`;
  }
  return config;
});

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) {
    localStorage.removeItem('xrayai-auth');
    window.location.href = '/login';
  }
  return Promise.reject(err);
});

export default api;

export const authAPI = {
  login: d => api.post('/auth/login', d),
  register: d => api.post('/auth/register', d),
  getMe: () => api.get('/auth/me'),
  updateProfile: d => api.put('/auth/profile', d),
  changePassword: d => api.put('/auth/change-password', d),
};

export const xrayAPI = {
  upload: (formData, onProgress) => api.post('/xray/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress?.(Math.round((e.loaded * 100) / e.total)),
  }),
  getReports: (p) => api.get('/xray/reports', { params: p }),
  getReport: (id) => api.get(`/xray/reports/${id}`),
  deleteReport: (id) => api.delete(`/xray/reports/${id}`),
  getStats: () => api.get('/xray/stats'),
};

export const notifAPI = {
  getAll: () => api.get('/notifications'),
  markAllRead: () => api.patch('/notifications/read-all'),
  markOneRead: (id) => api.patch(`/notifications/${id}/read`),
};

export const contactAPI = {
  submit: (d) => api.post('/contact', d),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (p) => api.get('/admin/users', { params: p }),
  toggleUser: (id) => api.patch(`/admin/users/${id}/toggle`),
  getReports: (p) => api.get('/admin/reports', { params: p }),
  getContacts: (p) => api.get('/contact', { params: p }),
};
