# DEPLOY.md

## Локальный запуск

1. Установите зависимости для всего проекта:
   ```powershell
   npm install
   npm --workspace=frontend install
   npm --workspace=backend install
   ```
2. Настройте переменные окружения для бэкенда в файле `backend/.env`:
   ```text
   NODE_ENV=development
   JWT_SECRET=your_secret_key
   TMDB_API_KEY=your_tmdb_api_key
   ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
   ```
3. Запустите бэкенд:
   ```powershell
   npm --workspace=backend run dev
   ```
4. Запустите фронтенд:
   ```powershell
   npm --workspace=frontend run dev
   ```
5. Откройте браузер:
   ```text
   http://localhost:3000
   ```

## Деплой на Vercel

1. Перейдите в Vercel Dashboard и создайте новый проект.
2. Выберите репозиторий `nurstream_patched`.
3. В `vercel.json` уже настроено:
   - `frontend/package.json` как `@vercel/static-build`
   - `api/index.js` как `@vercel/node`
   - маршрут `/api/(.*)` перенаправляется на `api/index.js`
4. В разделе Environment Variables добавьте:
   - `TMDB_API_KEY` — ключ TMDB
   - `JWT_SECRET` — секретный ключ для JWT
   - `ALLOWED_ORIGINS` — допустимые домены, например:
     ```text
     https://<your-vercel-app>.vercel.app,http://localhost:3000,http://localhost:5173
     ```
   - `NODE_ENV=production`
5. Деплой завершится автоматически.

## Особенности на Vercel

- В Vercel backend запускается как serverless function через `api/index.js`.
- Фронтенд использует относительные запросы `/api/...`, поэтому маршруты работают сразу.
- `backend/models/database.js` использует SQLite и на Vercel будет работать в `TMPDIR`.
  Это подходит для теста, но не для стабильного продакшна, потому что данные не сохраняются надёжно.

## Рекомендации для продакшна

- Заменить SQLite на внешний сервис базы данных (Postgres, MySQL, MongoDB и т.д.).
- Или хостить бэкенд отдельно (не через Vercel functions), если нужно постоянное хранилище.

## Проверка

- Убедитесь, что `TMDB_API_KEY` действителен.
- Используйте `GET /api/health` для проверки API.
