import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (username, email, password, plan) => api.post('/auth/register', { username, email, password, plan }),
  logout: () => api.post('/auth/logout')
};

// Movies
export const moviesAPI = {
  getPopular: (page) => api.get('/movies/popular', { params: { page } }),
  getTopRated: (page) => api.get('/movies/top-rated', { params: { page } }),
  getUpcoming: (page) => api.get('/movies/upcoming', { params: { page } }),
  search: (query, page) => api.get('/movies/search', { params: { q: query, page } }),
  getDetails: (id) => api.get(`/movies/details/${id}`),
  getGenres: () => api.get('/movies/genres'),
  filter: (params) => api.get('/movies/filter', { params }),
  addToFavorites: (movieId) => api.post('/movies/favorites', { movieId }),
  removeFromFavorites: (movieId) => api.delete(`/movies/favorites/${movieId}`),
  getFavorites: () => api.get('/movies/favorites'),
  addToHistory: (movieId) => api.post('/movies/history', { movieId }),
  getHistory: () => api.get('/movies/history')
};

// Comments
export const commentsAPI = {
  create: (movieId, text, rating) => api.post('/comments', { movieId, text, rating }),
  getByMovie: (movieId) => api.get(`/comments/movie/${movieId}`),
  delete: (commentId) => api.delete(`/comments/${commentId}`)
};

// Users
export const usersAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data)
};

// Admin
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  deleteUser: (userId) => api.delete(`/admin/users/${userId}`)
};

export default api;

