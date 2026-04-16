import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import '../styles/Profile.css';

export function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || ''
  });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setFormData({
      username: user?.username || '',
      email: user?.email || ''
    });
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');

    try {
      await updateProfile(formData);
      setStatus('Профиль успешно обновлён');
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось обновить профиль');
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container">
        <h1>👤 Мой профиль</h1>

        <div className="profile-card">
          <div className="profile-header">
            <img
              src={`https://ui-avatars.com/api/?name=${user?.username}&background=e63946&color=fff&size=100`}
              alt="profile"
              className="profile-avatar"
            />
            <div className="profile-info">
              <h2>{user?.username || 'Гость'}</h2>
              <p className="plan-badge">{user?.plan === 'premium' ? '⭐ Premium' : '📺 Free'}</p>
            </div>
          </div>

          <form className="profile-form" onSubmit={handleSubmit}>
            {error && <div className="error">{error}</div>}
            {status && <div className="success">{status}</div>}
            <div className="form-group">
              <label>Имя пользователя</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            <button type="submit" className="btn-save">
              Сохранить изменения
            </button>
          </form>

          <div className="profile-actions">
            <Link to="/favorites" className="btn-link">🎬 Мое избранное</Link>
            <Link to="/history" className="btn-link">⏱️ История просмотров</Link>
            <button onClick={logout} className="btn-logout">
              🚪 Выход
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
