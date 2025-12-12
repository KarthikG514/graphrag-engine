import axios, { type AxiosInstance, type AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000, // 2 minutes for long queries
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    if (import.meta.env.DEV) {
      console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, config.data);
    }
    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(`[API] Response:`, response.data);
    }
    return response;
  },
  (error: AxiosError) => {
    if (import.meta.env.DEV) {
      console.error('[API] Response error:', error.response?.data || error.message);
    }
    
    // Transform error for better UX
    if (error.response) {
      const message = (error.response.data as any)?.detail || error.response.statusText;
      return Promise.reject(new Error(message));
    }
    
    if (error.request) {
      return Promise.reject(new Error('Network error: Could not reach the server'));
    }
    
    return Promise.reject(error);
  }
);

// Update base URL dynamically
export const updateApiBaseURL = (url: string) => {
  apiClient.defaults.baseURL = url;
};

