import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
  getPopular,
  getTopRated,
  getUpcoming,
  searchMovies,
  getMovieDetails,
  getGenres,
  filterMovies,
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  addToHistory,
  getHistory
} from '../controllers/movieController.js';

const router = express.Router();

// Public endpoints
router.get('/popular', getPopular);
router.get('/top-rated', getTopRated);
router.get('/upcoming', getUpcoming);
router.get('/search', searchMovies);
router.get('/details/:id', getMovieDetails);
router.get('/genres', getGenres);
router.get('/filter', filterMovies);

// Protected endpoints
router.post('/favorites', authenticateToken, addToFavorites);
router.delete('/favorites/:movieId', authenticateToken, removeFromFavorites);
router.get('/favorites', authenticateToken, getFavorites);
router.post('/history', authenticateToken, addToHistory);
router.get('/history', authenticateToken, getHistory);

export default router;
