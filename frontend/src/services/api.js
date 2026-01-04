/**
 * API Service
 * Centralized API client with interceptors and error handling
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor for auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error
      const { status, data } = error.response;
      
      if (status === 401) {
        // Clear invalid token
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
      }
      
      return Promise.reject({
        status: status,
        message: data.message || 'An error occurred',
        code: data.code
      });
    }
    
    if (error.request) {
      // Request made but no response
      return Promise.reject({
        status: 0,
        message: 'Network error. Please check your connection.'
      });
    }
    
    return Promise.reject(error);
  }
);

// API methods
export const apiService = {
  // Auth endpoints
  auth: {
    login: (credentials) => api.post('/auth/login', credentials),
    register: (data) => api.post('/auth/register', data),
    logout: () => api.post('/auth/logout'),
    getProfile: () => api.get('/auth/profile'),
    refreshToken: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
    changePassword: (data) => api.post('/auth/change-password', data)
  },

  // City endpoints
  city: {
    getSummary: () => api.get('/city/summary'),
    getAqi: () => api.get('/city/aqi'),
    getTopPolluted: (limit = 5) => api.get(`/city/top-polluted?limit=${limit}`),
    getCleanest: (limit = 5) => api.get(`/city/cleanest?limit=${limit}`),
    getAverages: (period = '24h') => api.get(`/city/averages?period=${period}`),
    compareWards: (wardIds) => api.get(`/city/compare?wards=${wardIds.join(',')}`)
  },

  // Wards endpoints
  wards: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return api.get(`/wards${query ? `?${query}` : ''}`);
    },
    getById: (id) => api.get(`/wards/${id}`),
    getHistory: (id, days = 7) => api.get(`/wards/${id}/history?days=${days}`),
    getPollution: (id) => api.get(`/wards/${id}/pollution`),
    refreshData: (id) => api.post(`/wards/${id}/refresh`)
  },

  // Alerts endpoints
  alerts: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return api.get(`/alerts${query ? `?${query}` : ''}`);
    },
    getSummary: () => api.get('/alerts/summary'),
    create: (data) => api.post('/alerts', data),
    update: (id, data) => api.put(`/alerts/${id}`, data),
    acknowledge: (id) => api.put(`/alerts/${id}/acknowledge`),
    delete: (id) => api.delete(`/alerts/${id}`),
    generate: () => api.post('/alerts/generate')
  },

  // Reports endpoints
  reports: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return api.get(`/reports${query ? `?${query}` : ''}`);
    },
    getById: (id) => api.get(`/reports/${id}`),
    create: (data) => api.post('/reports', data),
    update: (id, data) => api.put(`/reports/${id}`, data),
    verify: (id) => api.put(`/reports/${id}/verify`),
    delete: (id) => api.delete(`/reports/${id}`),
    getStatistics: () => api.get('/reports/statistics/summary')
  },

  // Real-time endpoints
  realtime: {
    getAqi: () => api.get('/realtime/aqi')
  },

  // Analytics endpoints
  analytics: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return api.get(`/analytics${query ? `?${query}` : ''}`);
    },
    getHistorical: (timeRange = '24h') => api.get(`/analytics/historical?timeRange=${timeRange}`),
    getPollutants: () => api.get('/analytics/pollutants'),
    getDistribution: () => api.get('/analytics/distribution'),
    getTimePatterns: (timeRange = '24h') => api.get(`/analytics/time-patterns?timeRange=${timeRange}`),
    getWeatherCorrelation: () => api.get('/analytics/weather-correlation'),
    getHealthImpact: (timeRange = '24h') => api.get(`/analytics/health-impact?timeRange=${timeRange}`),
    getCompliance: () => api.get('/analytics/compliance'),
    getForecast: () => api.get('/analytics/forecast')
  }
};

export default api;

