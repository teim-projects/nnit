// src/utils/axios.js
import axios from 'axios';
import { getStoredToken, logoutUser, refreshAccessToken } from './auth';

// Create an axios instance with base URL from environment
const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach token to every request
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: try refreshing token on CRM 401 before logging out
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isUpstreamError = Boolean(
      error.response?.data &&
      (error.response.data.upstream_response !== undefined ||
        error.response.data.upstream_status !== undefined)
    );
    if (
      error.response &&
      error.response.status === 401 &&
      !isUpstreamError &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken(import.meta.env.VITE_BASE_API_URL);
      if (newToken) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      }
      logoutUser(true);
    }
    return Promise.reject(error);
  }
);

export default api;