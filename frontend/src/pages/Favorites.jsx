import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { moviesAPI } from '../services/api';
import '../styles/Favorites.css';

export function Favorites() {
  const { user, token } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;

    const fetchFavorites = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await moviesAPI.getFavorites();
        const ids = response.data.map((item) => item.movie_id);

        const movies = await Promise.all(
          ids.map(async (id) => {
            try {
              const details = await moviesAPI.getDetails(id);
              return details.data;
            } catch {
              return null;
            }
          })
        );

        setFavorites(movies.filter(Boolean));
      } catch (err) {
        setError(err.response?.data?.error || 'Не удалось загрузить избранное');
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [token]);

  if (!user) {
    return (
      <div className="auth-required">
        <h2>Требуется вход</h2>
        <p>Пожалуйста, <Link to="/login">войдите</Link>, чтобы просмотреть избранное</p>
      </div>
    );
  }

  return (
    <div className="favorites-page">
      <h1>🎬 Мое избранное</h1>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : favorites.length === 0 ? (
        <div className="empty-state">
          <p>У вас нет избранных фильмов</p>
          <Link to="/catalog" className="btn-browse">Обзор каталога</Link>
        </div>
      ) : (
        <div className="favorites-list">
          {favorites.map((movie) => (
            <Link key={movie.id} to={`/details/${movie.id}`} className="favorite-item">
              <img
                src={movie.poster_path ? `https://image.tmdb.org/t/p/w154${movie.poster_path}` : 'https://via.placeholder.com/154x231?text=No+Image'}
                alt={movie.title}
              />
              <div>
                <h3>{movie.title || movie.name}</h3>
                <p>Рейтинг: {(movie.vote_average || 0).toFixed(1)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
