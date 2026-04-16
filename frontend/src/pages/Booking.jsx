import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/Catalog.css';

export function Booking() {
  return (
    <div className="booking-page">
      <div className="booking-container">
        <h1>🎟️ Бронирование</h1>
        <p>Функция бронирования на данный момент доступна в будущем обновлении.</p>
        <p>Вы можете просматривать фильмы, добавлять их в избранное и сохранять историю просмотра.</p>
        <Link to="/catalog" className="btn-browse">Перейти в каталог</Link>
      </div>
    </div>
  );
}
