import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './Navbar.css';

export function Navbar() {
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      navigate(`/catalog?q=${encodeURIComponent(query)}`);
    } else {
      navigate('/catalog');
    }
    setMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="nav-inner">
        <Link to="/" className="logo">NUR<span>STREAM</span></Link>

        <div className="nav-links">
          <Link to="/">Главная</Link>
          <Link to="/catalog">Каталог</Link>
          <Link to="/booking">Бронирование</Link>
        </div>

        <form className="nav-search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Поиск фильмов..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" aria-label="Поиск">🔍</button>
        </form>

        <div className="nav-actions">
          {user ? (
            <div className="profile-menu">
              <button onClick={() => setProfileOpen(!profileOpen)}>
                <img src={`https://ui-avatars.com/api/?name=${user.username}`} alt="avatar" />
              </button>
              {profileOpen && (
                <div className="dropdown">
                  <Link to="/profile" onClick={() => setProfileOpen(false)}>Профиль</Link>
                  <Link to="/favorites" onClick={() => setProfileOpen(false)}>Избранное</Link>
                  <button onClick={() => { logout(); setProfileOpen(false); }}>Выход</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-login">Войти</Link>
              <Link to="/register" className="btn-signup">Регистрация</Link>
            </>
          )}
          <button className="burger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu">
          <Link to="/" onClick={() => setMenuOpen(false)}>Главная</Link>
          <Link to="/catalog" onClick={() => setMenuOpen(false)}>Каталог</Link>
          <Link to="/booking" onClick={() => setMenuOpen(false)}>Бронирование</Link>
        </div>
      )}
    </nav>
  );
}
