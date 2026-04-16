import { tmdbFetch } from '../_lib/tmdb.js';

export default async function handler(req, res) {
  try {
    const page = req.query.page || 1;
    const result = await tmdbFetch('/movie/popular', { page });
    res.status(result.status).json(result.data);
  } catch (e) {
    res.status(500).json({ error: 'Failed to load popular movies' });
  }
}

