# 🎬 NurStream — Быстрый охват

## ✅ Что было создано

### Backend (Express.js)
- ✅ Express сервер с CORS
- ✅ SQLite база данных
- ✅ JWT аутентификация
- ✅ API для фильмов (TMDB интеграция)
- ✅ Управление пользователями
- ✅ Система комментариев
- ✅ Админ панель API
- ✅ Middleware для защиты маршрутов

### Frontend (React)
- ✅ React приложение с Vite
- ✅ React Router для навигации
- ✅ Context API для управления состоянием
- ✅ Axios интеграция для API
- ✅ Все уникальные страницы
- ✅ Адаптивный дизайн
- ✅ Custom React hooks

### Компоненты & Страницы
- ✅ Navbar (навигация, поиск, профиль)
- ✅ Hero (слайдер популярных фильмов)
- ✅ MovieCard (элемент каталога)
- ✅ Home (главная со всеми секциями)
- ✅ Catalog (каталог с фильтрацией и пагинацией)
- ✅ Login / Register (аутентификация)
- ✅ Profile (профиль пользователя)
- ✅ Favorites (избранные фильмы)

### DevOps & Конфигурация  
- ✅ Docker & Docker Compose
- ✅ Environment переменные (.env)
- ✅ Setup скрипты (setup.bat, setup.sh)
- ✅ .gitignore
- ✅ Package.json файлы

### Документация
- ✅ SETUP_GUIDE.md (пошаговая установка)
- ✅ ARCHITECTURE.md (описание архитектуры)
- ✅ README.md (общая информация)
- ✅ Этот файл (QUICK_REFERENCE.md)

---

## 🚀 Быстрый старт (30 сек)

### Windows
```bash
setup.bat
# Откроет 2 терминала:
# Terminal 1 (Backend): cd backend && npm run dev
# Terminal 2 (Frontend): cd frontend && npm run dev
```

### macOS / Linux
```bash
bash setup.sh
# Откроет 2 терминала
```

### Или вручную
```bash
# Terminal 1
cd backend
npm install
npm run dev

# Terminal 2 (новый терминал)
cd frontend  
npm install
npm run dev
```

**Откройте:** http://localhost:3000

---

## 📁 Файловая структура

```
nurstream_new/
├── backend/                      # Express API
│   ├── routes/                  # API endpoints
│   ├── controllers/             # Бизнес-логика
│   ├── models/database.js       # SQLite
│   ├── middleware/auth.js       # JWT
│   ├── server.js
│   └── package.json
│
├── frontend/                     # React приложение
│   ├── src/
│   │   ├── components/          # React компоненты
│   │   ├── pages/               # Страницы
│   │   ├── hooks/               # useAuth, useMovies
│   │   ├── services/api.js      # Axios
│   │   └── styles/              # CSS
│   ├── vite.config.js
│   └── package.json
│
├── SETUP_GUIDE.md               # Установка
├── ARCHITECTURE.md              # Архитектура
├── docker-compose.yml           # Docker
└── README.md
```

---

## 🔑 Ключевые Переменные

### Backend (.env)
```
PORT=5000
TMDB_API_KEY=8265bd1679663a7ea12ac168da84d2e8
JWT_SECRET=your_secret_key
DATABASE_PATH=./nurstream.db
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

---

## 🌐 API Endpoint'ы (основные)

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout

GET    /api/movies/popular
GET    /api/movies/search?q=query
GET    /api/movies/details/:id

POST   /api/movies/favorites      (нужен токен)
GET    /api/movies/favorites      (нужен токен)

GET    /api/users/profile         (нужен токен)
POST   /api/comments              (нужен токен)
```

---

## 🧪 Тестирование

### Создать тестового пользователя
```
Email: test@example.com
Password: 123456
Username: testuser
```

### Проверить функционал
- [ ] Регистрация работает
- [ ] Вход работает
- [ ] Главная загружается с фильмами
- [ ] Поиск работает
- [ ] Каталог загружается
- [ ] Профиль показывает данные
- [ ] Добавление в избранное работает

---

## 📊 Каршруты React Router

```
/              - Главная (Home.jsx)
/catalog       - Каталог (Catalog.jsx)
/login         - Вход (Login.jsx)
/register      - Регистрация (Register.jsx)
/profile       - Профиль (Profile.jsx)
/favorites     - Избранное (Favorites.jsx)
```

---

## 🗄️ Таблицы БД

```
users          - Пользователи (email, пароль, план)
movies         - Фильмы (кеш TMDB данных)
favorites      - Избранные фильмы (user_id, movie_id)
history        - История просмотров (user_id, movie_id)
comments       - Комментарии (user_id, movie_id, текст)
```

---

## 🐛 Типичные ошибки и решения

| Проблема | Решение |
|----------|---------|
| Port 5000 занят | Измените PORT в backend/.env |
| Module not found | `npm install` в папке |
| TMDB ошибки | Проверьте интернет соединение |
| DB errors | Удалите nurstream.db и перезапустите |
| CORS ошибки | Проверьте VITE_API_URL в frontend/.env |

---

## 🎯 Функциональность

### Пользователь может:
- ✅ Зарегистрироваться
- ✅ Войти/выйти
- ✅ Смотреть популярные фильмы
- ✅ Искать фильмы
- ✅ Фильтровать по жанру, году
- ✅ Добавлять в избранное
- ✅ Смотреть профиль
- ✅ Писать комментарии

### Админ может:
- ✅ Видеть статистику
- ✅ Управлять пользователями
- ✅ Видеть все фильмы

---

## 📞 Помощь

### Проверь версию Node
```bash
node --version    # должно быть >= 14
npm --version     # должно быть >= 6
```

### Перестройте проект
```bash
# В backend и frontend
rm -rf node_modules
npm cache clean --force
npm install
```

### Посмотрите логи
```bash
# Backend логи в терминале с "npm run dev"
# Frontend logи в браузере Console (F12)
```

---

## 🚀 Production Deploy

```bash
# Build frontend
cd frontend
npm run build

# Build backend (уже готов)
cd ../backend
npm install --production
NODE_ENV=production npm start
```

### С Docker
```bash
docker-compose up -d
# Будет доступно на http://localhost:3000
```

---

## 🎓 Обучающие ресурсы

- React Docs: https://react.dev
- Express Docs: https://expressjs.com
- TMDB API: https://www.themoviedb.org/settings/api
- Vite Docs: https://vitejs.dev

---

## 📝 Чек-лист сдачи

- [ ] Оба сервера запускаются без ошибок
- [ ] Frontend загружается на localhost:3000
- [ ] Фильмы загружаются с TMDB API
- [ ] Можно создать аккаунт и войти
- [ ] JWT tokens работают
- [ ] SQLite база работает
- [ ] Все компоненты отрендерены
- [ ] Адаптивный дизайн работает
- [ ] Нет ошибок в консоли браузера
- [ ] Docker compose работает (опционально)

---

**🎉 Готово к использованию!**

**Версия:** 1.0.0  
**Last Updated:** 2024  
**Author:** AI Assistant
