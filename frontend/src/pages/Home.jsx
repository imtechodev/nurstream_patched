import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMovies } from '../hooks/useMovies';
import { MovieCard } from '../components/MovieCard';
import { Hero } from '../components/Hero';
import '../styles/Home.css';

export function Home() {
  const navigate = useNavigate();
  const { movies: popular } = useMovies('popular', 1);
  const { movies: topRated } = useMovies('top-rated', 1);
  const { movies: upcoming } = useMovies('upcoming', 1);

  const handlePlay = (movie) => {
    navigate(`/details/${movie.id}`);
  };

  const handleFavorite = (movie) => {
    navigate(`/details/${movie.id}`);
  };

  return (
    <div className="home">
      {popular.length > 0 && <Hero movies={popular.slice(0, 5)} />}

      <section className="movies-section">
        <h2>🔥 Популярные</h2>
        <div className="movies-grid">
          {popular.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onPlay={handlePlay}
              onFavorite={handleFavorite}
            />
          ))}
        </div>
      </section>

      <section className="movies-section">
        <h2>⭐ Высокие рейтинги</h2>
        <div className="movies-grid">
          {topRated.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onPlay={handlePlay}
              onFavorite={handleFavorite}
            />
          ))}
        </div>
      </section>

      <section className="movies-section">
        <h2>🎬 Скоро в кинотеатре</h2>
        <div className="movies-grid">
          {upcoming.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onPlay={handlePlay}
              onFavorite={handleFavorite}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
