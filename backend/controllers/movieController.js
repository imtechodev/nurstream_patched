import axios from 'axios';
import { getDatabase } from '../models/database.js';

const TMDB_BASE = 'https://api.themoviedb.org/3';

async function fetchFromTMDB(path, params = {}) {
  const tmdbKey = process.env.TMDB_API_KEY;

  if (!tmdbKey) {
    return { error: 'TMDB API key is not configured', results: [] };
  }

  try {
    const response = await axios.get(`${TMDB_BASE}${path}`, {
      params: {
        api_key: tmdbKey,
        language: params.language || 'ru-RU',
        ...params
      }
    });
    return response.data;
  } catch (error) {
    const status = error.response?.status;
    const message = status === 401
      ? 'TMDB API key is invalid or expired'
      : `TMDB request failed with status ${status || 'unknown'}`;
    console.error('TMDB API error:', message);
    return { error: message, results: [] };
  }
}

export async function getPopular(req, res) {
  try {
    const page = req.query.page || 1;
    const data = await fetchFromTMDB('/movie/popular', { page });
    if (data.error) return res.status(502).json(data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getTopRated(req, res) {
  try {
    const page = req.query.page || 1;
    const data = await fetchFromTMDB('/movie/top_rated', { page });
    if (data.error) return res.status(502).json(data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getUpcoming(req, res) {
  try {
    const page = req.query.page || 1;
    const data = await fetchFromTMDB('/movie/upcoming', { page });
    if (data.error) return res.status(502).json(data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function searchMovies(req, res) {
  try {
    const query = req.query.q;
    const page = req.query.page || 1;
    
    if (!query) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const data = await fetchFromTMDB('/search/movie', { query, page });
    if (data.error) return res.status(502).json(data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getMovieDetails(req, res) {
  try {
    const movieId = req.params.id;
    const data = await fetchFromTMDB(`/movie/${movieId}`, { 
      append_to_response: 'videos'
    });
    if (data.error) return res.status(502).json(data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getGenres(req, res) {
  try {
    const data = await fetchFromTMDB('/genre/movie/list');
    if (data.error) return res.status(502).json(data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function filterMovies(req, res) {
  try {
    const { genre, year, sortBy, page } = req.query;
    const params = { page: page || 1 };

    if (genre) params.with_genres = genre;
    if (year) params['primary_release_year'] = year;
    if (sortBy) params.sort_by = sortBy;

    const data = await fetchFromTMDB('/discover/movie', params);
    if (data.error) return res.status(502).json(data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function addToFavorites(req, res) {
  try {
    const db = await getDatabase();
    const { movieId } = req.body;
    const userId = req.user.id;

    await db.run(
      'INSERT INTO favorites (user_id, movie_id) VALUES (?, ?)',
      [userId, movieId]
    );

    res.status(201).json({ message: 'Added to favorites' });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ error: 'Already in favorites' });
    }
    res.status(500).json({ error: error.message });
  }
}

export async function removeFromFavorites(req, res) {
  try {
    const db = await getDatabase();
    const { movieId } = req.params;
    const userId = req.user.id;

    await db.run(
      'DELETE FROM favorites WHERE user_id = ? AND movie_id = ?',
      [userId, movieId]
    );

    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getFavorites(req, res) {
  try {
    const db = await getDatabase();
    const userId = req.user.id;

    const favorites = await db.all(
      'SELECT movie_id FROM favorites WHERE user_id = ?',
      [userId]
    );

    res.json(favorites);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function addToHistory(req, res) {
  try {
    const db = await getDatabase();
    const { movieId } = req.body;
    const userId = req.user.id;

    await db.run(
      'INSERT INTO history (user_id, movie_id) VALUES (?, ?)',
      [userId, movieId]
    );

    res.status(201).json({ message: 'Added to history' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getHistory(req, res) {
  try {
    const db = await getDatabase();
    const userId = req.user.id;

    const history = await db.all(
      'SELECT DISTINCT movie_id FROM history WHERE user_id = ? ORDER BY watched_at DESC LIMIT 50',
      [userId]
    );

    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
