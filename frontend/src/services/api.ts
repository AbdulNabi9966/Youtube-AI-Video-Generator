import axios from 'axios';

const API = 'http://localhost:8000';

const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) { 
      localStorage.removeItem('token'); 
      window.location.href = '/login'; 
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (email: string, password: string) => {
    return api.post('/api/login', { email, password });
  },
  register: (data: any) => api.post('/api/register', data),
};

export const settingsAPI = {
  get: () => api.get('/api/settings'),
  update: (data: any) => api.put('/api/settings', data),
  getKeys: () => api.get('/api/keys'),
  addKey: (data: any) => api.post('/api/keys', data),
  deleteKey: (id: string) => api.delete(`/api/keys/${id}`),
};

export const scriptAPI = {
  generate: (data: any) => api.post('/api/script/generate', data),
};

export const imageAPI = {
  generate: (data: any) => api.post('/api/image/generate', data),
};

export const voiceAPI = {
  generate: (data: any) => api.post('/api/voice/generate', data),
};

export const videoAPI = {
  generate: (data: any) => api.post('/api/generate', data),
};

export default api;