import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { moviesAPI } from '../services/api';
import '../styles/Catalog.css';

export function MovieDetails() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trailerKey, setTrailerKey] = useState('');

  useEffect(() => {
    const loadMovie = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await moviesAPI.getDetails(id);
        setMovie(response.data);
        const videos = response.data.videos?.results || [];
        const trailer = videos.find(
          (video) => video.site === 'YouTube' && video.type === 'Trailer' && video.key
        ) || videos.find((video) => video.site === 'YouTube' && video.key);
        setTrailerKey(trailer?.key || '');
      } catch (err) {
        setError(err.response?.data?.error || 'Не удалось загрузить данные фильма');
      } finally {
        setLoading(false);
      }
    };

    loadMovie();
  }, [id]);

  const handleAddFavorite = async () => {
    try {
      await moviesAPI.addToFavorites(movie.id);
      alert('Фильм добавлен в избранное');
    } catch (err) {
      alert(err.response?.data?.error || 'Не удалось добавить в избранное');
    }
  };

  const handleAddHistory = async () => {
    try {
      await moviesAPI.addToHistory(movie.id);
      alert('Фильм добавлен в историю');
    } catch (err) {
      alert(err.response?.data?.error || 'Не удалось сохранить историю');
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!movie) {
    return null;
  }

  const posterUrl = movie.poster_path ? `https://image.tmdb.org/t/p/w342${movie.poster_path}` : 'https://via.placeholder.com/342x513?text=No+Image';

  return (
    <div className="movie-details-page">
      <div className="movie-details-card">
        <Link to="/catalog" className="btn-link">← Назад к каталогу</Link>
        <div className="movie-details-top">
          <img src={posterUrl} alt={movie.title || movie.name} />
          <div className="movie-details-info">
            <h1>{movie.title || movie.name}</h1>
            <p className="movie-details-meta">
              {movie.release_date ? `Год: ${movie.release_date.slice(0, 4)}` : ''}
              {movie.runtime ? ` • ${movie.runtime} мин.` : ''}
              {movie.vote_average ? ` • Рейтинг: ${movie.vote_average.toFixed(1)}` : ''}
            </p>
            <p>{movie.overview}</p>
            <div className="movie-details-actions">
              <button className="btn-play" onClick={handleAddHistory}>Смотреть позже</button>
              <button className="btn-favorite" onClick={handleAddFavorite}>В избранное</button>
            </div>
          </div>
        </div>

        {trailerKey && (
          <div className="movie-trailer">
            <h2>Трейлер</h2>
            <iframe
              width="100%"
              height="500"
              src={`https://www.youtube.com/embed/${trailerKey}`}
              title="Movie trailer"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        )}
      </div>
    </div>
  );
}
