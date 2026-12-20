import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 45000,
  headers: { 'Content-Type': 'application/json' }
});

export const TOKEN_KEY = 'deployiq_token';
export const USER_KEY = 'deployiq_user';

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event('deployiq:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const getApiError = (error) => {
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (error?.request && !error?.response) {
    return 'Cannot reach the DeployIQ API. Make sure the backend server is running.';
  }
  return error?.message || 'Something went wrong. Please try again.';
};

export default api;
