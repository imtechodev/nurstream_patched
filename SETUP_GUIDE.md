# 🚀 Руководство по установке и запуску NurStream

## Требования

- **Node.js** >= 14.0.0
- **npm** >= 6.0.0

## 📦 Установка

### На Windows

1. **Откройте Command Prompt или PowerShell** в папке проекта

2. **Запустите скрипт установки:**
```bash
setup.bat
```

Или установите зависимости вручную:

```bash
# Backend
cd backend
npm install

# Frontend (в новой папке)
cd ..\frontend
npm install
```

### На macOS / Linux

1. **Откройте Terminal** в папке проекта

2. **Запустите скрипт установки:**
```bash
bash setup.sh
```

Или установите зависимости вручную:

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

## 🏃 Запуск проекта

You need to run **two separate terminals** - one for backend and one for frontend.

### Terminal 1: Backend (порт 5000)

```bash
cd backend
npm run dev
```

**Ожидаемый вывод:**
```
✅ Database initialized
🚀 NurStream Backend running on http://localhost:5000
```

### Terminal 2: Frontend (порт 3000)

```bash
cd frontend
npm run dev
```

**Ожидаемый вывод:**
```
  ➜  Local:   http://localhost:3000/
```

### 3️⃣ Откройте браузер

Перейдите на **http://localhost:3000** 

🎉 **Готово!** Курсовая работа работает на полной мощности!

---

## 🔧 Конфигурация

### Backend `.env`

```
PORT=5000
NODE_ENV=development
JWT_SECRET=your_secret_key_here
TMDB_API_KEY=8265bd1679663a7ea12ac168da84d2e8
DATABASE_PATH=./nurstream.db
```

### Frontend `.env`

```
VITE_API_URL=http://localhost:5000/api
```

---

## 🧪 Тестирование

### Создать аккаунт
1. Перейти на `/register`
2. Заполнить форму:
   - Username: `testuser`
   - Email: `test@example.com`
   - Password: `123456`
   - Plan: `free` или `premium`

### Войти
1. Перейти на `/login`
2. Использовать учётные данные из регистрации

### Протестировать функционал
- ✅ Главная страница с популярными фильмами
- ✅ Слайдер с автопрокруткой
- ✅ Каталог с фильтрами
- ✅ Профиль пользователя
- ✅ Избранное
- ✅ Поиск фильмов

---

## 🐛 Решение проблем

### Ошибка: "Port 5000 already in use"
```bash
# Измените PORT в backend/.env
PORT=5001
```

### Ошибка: "Port 3000 already in use"
```bash
# Укажите другой порт при запуске Vite
npm run dev -- --port 3001
```

### Ошибка: "Module not found"
```bash
# Переставьте зависимости
npm install
rm -rf node_modules
npm install
```

### База данных не создаётся
- Удалите `backend/nurstream.db` если существует
- Перезапустите backend сервер
- База создастся автоматически

---

## 📚 API Документация

Все API endpoints доступны на:
- **Health check:** `GET http://localhost:5000/api/health`
- **Популярные фильмы:** `GET http://localhost:5000/api/movies/popular`

Полная документация API смотрите в `backend/routes/`

---

## 🎓 Структура проекта

```
nurstream_new/
├── backend/           # Express.js сервер
│   ├── models/       # Database
│   ├── controllers/  # Бизнес-логика
│   ├── routes/       # API endpoints
│   └── server.js     # Entry point
│
├── frontend/         # React приложение
│   ├── src/
│   │   ├── components/   # React компоненты
│   │   ├── pages/        # Страницы
│   │   ├── hooks/        # Custom hooks
│   │   └── services/     # API клиент
│   └── vite.config.js
│
├── setup.bat         # Setup скрипт для Windows
└── setup.sh          # Setup скрипт для Unix
```

---

## 🎬 Используемые технологии

### Frontend
- React 18
- React Router v6
- Vite
- Axios
- CSS3

### Backend
- Node.js
- Express.js
- SQLite3
- JWT Authentication
- bcrypt

### API
- TMDB API (Кино базе данных)
- RESTful API

---

## 📞 Контакты и поддержка

Если у вас возникли проблемы:

1. Проверьте что Node.js установлен: `node --version`
2. Проверьте что npm работает: `npm --version`
3. Удалите папку `node_modules` и пересоздайте кэш:
   ```bash
   npm cache clean --force
   npm install --force
   ```

---

## ✅ Чек-лист перед сдачей

- [ ] Backend запускается без ошибок
- [ ] Frontend загружается на http://localhost:3000
- [ ] Можно создать аккаунт
- [ ] Можно войти в аккаунт
- [ ] Отображаются фильмы с TMDB API
- [ ] Работает поиск
- [ ] Работает каталог с фильтрами
- [ ] Профиль пользователя загружается
- [ ] База данных создана (`nurstream.db`)

---

**Готово к использованию! 🚀**
