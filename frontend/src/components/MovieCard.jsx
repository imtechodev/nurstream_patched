import React from 'react';
import './MovieCard.css';

export function MovieCard({ movie, onPlay, onFavorite }) {
  const posterUrl = movie.poster_path 
    ? `https://image.tmdb.org/t/p/w342${movie.poster_path}`
    : 'https://via.placeholder.com/342x513?text=No+Image';

  return (
    <div className="movie-card">
      <div className="movie-poster">
        <img src={posterUrl} alt={movie.title} />
        <div className="movie-overlay">
          <button className="btn-play" onClick={() => onPlay(movie)}>▶ Смотреть</button>
          <button className="btn-favorite" onClick={() => onFavorite(movie)}>♥ Избранное</button>
        </div>
      </div>
      <div className="movie-info">
        <h3>{movie.title || movie.name}</h3>
        <p className="movie-rating">⭐ {(movie.vote_average || 0).toFixed(1)}</p>
      </div>
    </div>
  );
}
