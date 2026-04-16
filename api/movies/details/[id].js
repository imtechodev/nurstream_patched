import { tmdbFetch } from '../../_lib/tmdb.js';

export default async function handler(req, res) {
  try {
    const { id } = req.query;
    const result = await tmdbFetch(`/movie/${id}`, { append_to_response: 'videos' });
    res.status(result.status).json(result.data);
  } catch (e) {
    res.status(500).json({ error: 'Failed to load movie details' });
  }
}

