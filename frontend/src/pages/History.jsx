import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { moviesAPI } from '../services/api';
import '../styles/Favorites.css';

export function History() {
  const { user, token } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;

    const fetchHistory = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await moviesAPI.getHistory();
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

        setHistory(movies.filter(Boolean));
      } catch (err) {
        setError(err.response?.data?.error || 'Не удалось загрузить историю просмотров');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [token]);

  if (!user) {
    return (
      <div className="auth-required">
        <h2>Требуется вход</h2>
        <p>Пожалуйста, <Link to="/login">войдите</Link>, чтобы просмотреть историю</p>
      </div>
    );
  }

  return (
    <div className="favorites-page">
      <h1>⏱️ История просмотров</h1>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : history.length === 0 ? (
        <div className="empty-state">
          <p>История просмотров пока пуста</p>
          <Link to="/catalog" className="btn-browse">Перейти в каталог</Link>
        </div>
      ) : (
        <div className="favorites-list">
          {history.map((movie) => (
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
