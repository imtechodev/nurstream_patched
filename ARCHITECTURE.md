# 📊 Архитектура NurStream

## Обзор системы

```
┌─────────────────────────────────────────────────────────────────┐
│                        NURSTREAM                                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  FRONTEND (React + Vite)                  BROWSER               │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Pages:                                                   │  │
│  │ • Home.jsx          - Главная со слайдером              │  │
│  │ • Catalog.jsx       - Каталог с фильтрацией             │  │
│  │ • Profile.jsx       - Профиль пользователя              │  │
│  │ • Favorites.jsx     - Избранные фильмы                  │  │
│  │ • Login/Register    - Аутентификация                    │  │
│  │                                                          │  │
│  │ Components:          Hooks:           Services:          │  │
│  │ • Navbar            • useAuth         • api.js           │  │
│  │ • MovieCard         • useMovies       (Axios)            │  │
│  │ • Hero                                                   │  │
│  └──────────────────────────────────────────────────────────┘  │
│                    ↓ (HTTP/REST)                                │
└─────────────────────────────────────────────────────────────────┘
                           ⬇️ PORT 3000
                    http://localhost:3000
                           ⬇️
                        NETWORK
                           ⬇️
                    http://localhost:5000
                           ⬇️
┌─────────────────────────────────────────────────────────────────┐
│  BACKEND (Express.js + SQLite)                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Routes:          Controllers:         Middleware:        │  │
│  │ • /auth          • authController     • auth.js         │  │
│  │ • /movies        • movieController    (JWT)             │  │
│  │ • /users         • commentController                    │  │
│  │ • /admin                                                │  │
│  │ • /comments      Models:                                │  │
│  │                  • database.js    Database:             │  │
│  │                  (SQLite3)         • nurstream.db       │  │
│  │                                    (Users, Movies,      │  │
│  │                                     History, etc)       │  │
│  └──────────────────────────────────────────────────────────┘  │
│                    ↓ (HTTP/External API)                        │
└─────────────────────────────────────────────────────────────────┘
                           ⬇️
                    THE MOVIE DATABASE
                        (TMDB API)
                           ⬇️
              https://api.themoviedb.org/3/
```

## 📁 Структура папок

### Frontend (`/frontend/`)

```
frontend/
├── src/
│   ├── components/              # Переиспользуемые компоненты
│   │   ├── Navbar.jsx          # Навигация и поиск
│   │   ├── MovieCard.jsx       # Карточка фильма
│   │   ├── Hero.jsx            # Слайдер популярных
│   │   ├── *.css               # Стили компонентов
│   │
│   ├── pages/                   # Страницы приложения
│   │   ├── Home.jsx            # Главная
│   │   ├── Catalog.jsx         # Каталог
│   │   ├── Login.jsx           # Вход
│   │   ├── Register.jsx        # Регистрация
│   │   ├── Profile.jsx         # Профиль
│   │   └── Favorites.jsx       # Избранное
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── useAuth.jsx         # Аутентификация (Context API)
│   │   └── useMovies.js        # Загрузка фильмов
│   │
│   ├── services/                # API сервисы
│   │   └── api.js              # Axios instance + endpoints
│   │
│   ├── styles/                  # Глобальные стили
│   │   ├── Home.css
│   │   ├── Auth.css
│   │   └── Catalog.css
│   │
│   ├── App.jsx                 # Главный компонент
│   ├── App.css                 # Глобальные стили
│   └── main.jsx                # Entry point
│
├── public/                      # Статические файлы
├── vite.config.js              # Vite конфигурация
├── index.html                  # HTML шаблон
├── package.json
├── .env                        # Переменные окружения
└── .env.example
```

### Backend (`/backend/`)

```
backend/
├── routes/                      # API маршруты
│   ├── auth.js                 # Регистрация, вход
│   ├── movies.js               # TMDB фильмы
│   ├── users.js                # Профиль пользователя
│   ├── comments.js             # Комментарии
│   └── admin.js                # Админ панель
│
├── controllers/                 # Бизнес-логика
│   ├── authController.js       # Логика аутентификации
│   ├── movieController.js      # Работа с фильмами
│   └── commentController.js    # Управление кометариями
│
├── models/                      # Модели данных
│   └── database.js             # SQLite инициализация
│
├── middleware/                  # Express middleware
│   ├── auth.js                 # JWT верификация
│   └── ...
│
├── server.js                   # Main entry point
├── package.json
├── .env                        # Переменные окружения
└── .env.example
```

---

## 🔄 Data Flow

### AUTH Flow (Регистрация → Вход)

```
1. User вводит данные в Register форму
   ↓
2. Frontend отправляет POST /api/auth/register
   ↓
3. Backend хеширует пароль (bcrypt)
   ↓
4. Сохраняет в базу (users таблица)
   ↓
5. User логинится: POST /api/auth/login
   ↓
6. Backend проверяет пароль
   ↓
7. Генерирует JWT токен
   ↓
8. Frontend сохраняет токен в localStorage
   ↓
9. Все следующие запросы включают Authorization header
```

### MOVIES Flow

```
1. Frontend запрашивает: GET /api/movies/popular
   ↓
2. Backend отправляет запрос к TMDB API
   ↓
3. Получает список фильмов с постерами
   ↓
4. Возвращает Frontend-у JSON
   ↓
5. React рендерит MovieCard компоненты
   ↓
6. User может добавить в избранное
   ↓
7. Frontend отправляет: POST /api/movies/favorites
   ↓
8. Backend сохраняет в БД (favorites таблица)
```

---

## 🗃️ База Данных (SQLite)

### Таблицы

```sql
-- Пользователи
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,    -- bcrypt хеш
  plan TEXT DEFAULT 'free',   -- free или premium
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Фильмы
CREATE TABLE movies (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  genres TEXT,
  rating REAL,
  release_date TEXT,
  poster_path TEXT,
  backdrop_path TEXT,
  runtime INTEGER,
  tmdb_id INTEGER UNIQUE
);

-- Избранные фильмы
CREATE TABLE favorites (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  movie_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id),
  UNIQUE(user_id, movie_id)
);

-- История просмотров
CREATE TABLE history (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  movie_id INTEGER NOT NULL,
  watched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Комментарии
CREATE TABLE comments (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  movie_id INTEGER NOT NULL,
  text TEXT NOT NULL,
  rating INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);
```

---

## 🔐 Аутентификация

### JWT Token Structure

```
Header: {
  "alg": "HS256",
  "typ": "JWT"
}

Payload: {
  "id": 1,
  "username": "test_user",
  "email": "test@example.com",
  "plan": "premium",
  "iat": 1234567890,
  "exp": 1234654290
}

Signature: HMAC-SHA256(secret)
```

### Токен использование

```
Request Headers:
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

---

## 🌐 API Endpoints

### Authentication
```
POST   /api/auth/register        - Регистрация
POST   /api/auth/login           - Вход
POST   /api/auth/logout          - Выход
```

### Movies (Public)
```
GET    /api/movies/popular       - Популярные
GET    /api/movies/top-rated     - Высокие рейтинги
GET    /api/movies/upcoming      - Скоро в кинотеатре
GET    /api/movies/search        - Поиск фильмов
GET    /api/movies/details/:id    - Детали фильма
GET    /api/movies/genres        - Список жанров
GET    /api/movies/filter        - Фильтрация
```

### Movies (Protected)
```
POST   /api/movies/favorites      - Добавить в избранное
DELETE /api/movies/favorites/:id  - Удалить из избранного
GET    /api/movies/favorites     - Получить избранное
POST   /api/movies/history        - Добавить в историю
GET    /api/movies/history       - История просмотров
```

### Comments
```
POST   /api/comments             - Создать комментарий
GET    /api/comments/movie/:id   - Получить комментарии
DELETE /api/comments/:id         - Удалить комментарий
```

### Users (Protected)
```
GET    /api/users/profile        - Профиль пользователя
PUT    /api/users/profile        - Обновить профиль
```

### Admin (Protected + Admin role)
```
GET    /api/admin/stats          - Статистика
GET    /api/admin/users          - Все пользователи
DELETE /api/admin/users/:id      - Удалить пользователя
```

---

## 🚀 Запуск компонентов

### Backend запуск
```bash
cd backend
npm install
npm run dev    # Или npm start для production
# Сервер на http://localhost:5000
```

### Frontend запуск
```bash
cd frontend
npm install
npm run dev
# Приложение на http://localhost:3000
```

### Docker
```bash
docker-compose up -d
# Backend: http://localhost:5000
# Frontend: http://localhost:3000
```

---

## 🎯 Технологический стек

### Фронтенд
- **React 18** - UI фреймворк
- **Vite** - Build tool
- **React Router v6** - Маршрутизация
- **Axios** - HTTP клиент
- **Context API** - State management
- **CSS3** - Стилизация

### Бэкенд
- **Node.js 14+** - Runtime
- **Express.js 4** - Веб-фреймворк
- **SQLite3** - База данных
- **JWT** - Аутентификация
- **bcryptjs** - Хеширование паролей
- **CORS** - Cross-origin requests
- **Axios** - HTTP клиент для TMDB

### Внешние API
- **TMDB API** - Данные о фильмах, постеры, трейлеры

---

## 📋 Разработка

### Pre-requisites
- Node.js >= 14
- npm >= 6 или yarn
- SQLite3 (встроена в npm пакет)

### IDE рекомендации
- Visual Studio Code
- Extensions:
  - ES7+ React/Redux/React-Native snippets
  - Thunder Client (для тестирования API)
  - Prettier
  - ESLint

---

## ✨ Особенности

✅ **Архитектура**: Разделение фронтенда и бэкенда
✅ **Аутентификация**: JWT с хешированием паролей
✅ **Реальные данные**: Интеграция с TMDB API
✅ **Адаптивный дизайн**: Mobile-first подход
✅ **Локальное хранилище**: SQLite база для пользователей
✅ **REST API**: Полностью RESTful  
✅ **Масштабируемость**: Готов к Docker deployment

---

**Разработано как курсовая работа по веб-разработке - React + Node.js**
