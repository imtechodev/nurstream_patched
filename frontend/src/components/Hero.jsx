import React from 'react';
import './Hero.css';

export function Hero({ movies }) {
  const [currentIndex, setCurrentIndex] = React.useState(0);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % Math.max(movies.length, 1));
    }, 6000);
    return () => clearInterval(timer);
  }, [movies.length]);

  if (!movies.length) return null;

  const current = movies[currentIndex];
  const backdropUrl = current.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${current.backdrop_path}`
    : 'https://via.placeholder.com/1280x720';

  return (
    <section className="hero">
      <div className="hero-background" style={{ backgroundImage: `url(${backdropUrl})` }}></div>
      <div className="hero-overlay"></div>
      <div className="hero-content">
        <div className="hero-badge">🔥 Популярное</div>
        <h1>{current.title || current.name}</h1>
        <p>{current.overview}</p>
        <div className="hero-buttons">
          <button className="btn-play">▶ Смотреть</button>
          <button className="btn-info">ⓘ Подробнее</button>
        </div>
      </div>
      <div className="hero-dots">
        {movies.slice(0, 5).map((_, idx) => (
          <span
            key={idx}
            className={`dot ${idx === currentIndex ? 'active' : ''}`}
            onClick={() => setCurrentIndex(idx)}
          ></span>
        ))}
      </div>
    </section>
  );
}
