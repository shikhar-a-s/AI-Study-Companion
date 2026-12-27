import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // LLM requests might take time
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for consistent error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export const documentsApi = {
  upload: (formData, onProgress) =>
    api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    }),
  list: () => api.get('/documents'),
  delete: (id) => api.delete(`/documents/${id}`),
  get: (id) => api.get(`/documents/${id}`),
};

export const chatApi = {
  send: (data) => api.post('/chat', data),
  getHistory: (sessionId) => api.get(`/chat/history?session_id=${sessionId}`),
  clearHistory: (sessionId) => api.delete(`/chat/history?session_id=${sessionId}`),
};

export const summariesApi = {
  generate: (data) => api.post('/summaries/generate', data),
};

export const quizApi = {
  generate: (data) => api.post('/quizzes/generate', data),
  submit: (data) => api.post('/quizzes/submit', data),
  getHistory: () => api.get('/quizzes/history'),
};

export const puzzlesApi = {
  generate: (data) => api.post('/puzzles/generate', data),
};

export const progressApi = {
  get: () => api.get('/progress'),
};

export const healthApi = {
  check: () => api.get('/health'),
};

export default api;
