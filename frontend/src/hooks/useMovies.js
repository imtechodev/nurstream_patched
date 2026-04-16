import { useState, useEffect } from 'react';
import { moviesAPI } from '../services/api';

export function useMovies(type, page = 1) {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    const fetchMovies = async () => {
      try {
        let response;
        if (type === 'popular') {
          response = await moviesAPI.getPopular(page);
        } else if (type === 'top-rated') {
          response = await moviesAPI.getTopRated(page);
        } else if (type === 'upcoming') {
          response = await moviesAPI.getUpcoming(page);
        }
        setMovies(response.data.results || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, [type, page]);

  return { movies, loading, error };
}

export function useMovieDetails(movieId) {
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!movieId) return;

    setLoading(true);
    const fetchMovie = async () => {
      try {
        const response = await moviesAPI.getDetails(movieId);
        setMovie(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMovie();
  }, [movieId]);

  return { movie, loading, error };
}

export function useSearch(query, page = 1) {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!query) {
      setMovies([]);
      return;
    }

    setLoading(true);
    const fetchMovies = async () => {
      try {
        const response = await moviesAPI.search(query, page);
        setMovies(response.data.results || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, [query, page]);

  return { movies, loading, error };
}
