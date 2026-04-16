import { getDatabase } from '../models/database.js';

const HOLD_MINUTES = 15;
const MAX_SEATS_PER_BOOKING = 8; // BUG FIX: нельзя захватить весь зал за раз

const VALID_TIMES = new Set(['10:00','12:30','14:45','17:00','19:30','21:45']);
const VALID_HALLS = new Set(['main','vip','imax']);

function isValidSeatId(seatId) {
  if (typeof seatId !== 'string') return false;
  const parts = seatId.split('-');
  if (parts.length !== 2) return false;
  const row = Number(parts[0]);
  const col = Number(parts[1]);
  return Number.isInteger(row) && Number.isInteger(col) && row >= 1 && row <= 10 && col >= 1 && col <= 14;
}

// BUG FIX: валидация формата даты (YYYY-MM-DD) и диапазона (не в прошлом, не > 30 дней)
function isValidDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  const today = new Date(); today.setHours(0,0,0,0);
  const maxDate = new Date(today); maxDate.setDate(today.getDate() + 30);
  return d >= today && d <= maxDate;
}

async function cleanupExpiredHolds(db) {
  await db.run(
    `UPDATE bookings
     SET status = 'expired'
     WHERE status = 'held'
       AND expires_at IS NOT NULL
       AND datetime(expires_at) <= datetime('now')`
  );
}

function buildSessionKey(movieId, showDate, showTime, hallId) {
  return `${movieId}:${showDate}:${showTime}:${hallId}`;
}

export async function getSeatStatus(req, res) {
  try {
    const { movieId, date, time, hall } = req.query;
    if (!movieId || !date || !time || !hall) {
      return res.status(400).json({ error: 'movieId, date, time, hall are required' });
    }
    // BUG FIX: валидируем параметры запроса
    if (!isValidDate(date)) return res.status(400).json({ error: 'Invalid date' });
    if (!VALID_TIMES.has(time)) return res.status(400).json({ error: 'Invalid time' });
    if (!VALID_HALLS.has(hall)) return res.status(400).json({ error: 'Invalid hall' });

    const db = await getDatabase();
    await cleanupExpiredHolds(db);

    const sessionKey = buildSessionKey(movieId, date, time, hall);
    const rows = await db.all(
      `SELECT seat_id, status
       FROM bookings
       WHERE session_key = ?
         AND (
           status = 'confirmed'
           OR (status = 'held' AND datetime(expires_at) > datetime('now'))
         )`,
      [sessionKey]
    );

    return res.json({
      sessionKey,
      seats: rows.map((row) => ({
        seatId: row.seat_id,
        status: row.status === 'confirmed' ? 'sold' : 'held'
      }))
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load seat status' });
  }
}

export async function holdSeats(req, res) {
  try {
    const { movieId, date, time, hall, seats, sessionId } = req.body;
    if (!movieId || !date || !time || !hall || !Array.isArray(seats) || seats.length === 0 || !sessionId) {
      return res.status(400).json({ error: 'Invalid hold payload' });
    }

    // BUG FIX: валидация даты, времени, зала
    if (!isValidDate(date)) return res.status(400).json({ error: 'Invalid date' });
    if (!VALID_TIMES.has(time)) return res.status(400).json({ error: 'Invalid time' });
    if (!VALID_HALLS.has(hall)) return res.status(400).json({ error: 'Invalid hall' });

    // BUG FIX: лимит мест за одно бронирование
    if (seats.length > MAX_SEATS_PER_BOOKING) {
      return res.status(400).json({ error: `Максимум ${MAX_SEATS_PER_BOOKING} мест за одно бронирование` });
    }

    if (!seats.every((seat) => isValidSeatId(seat.seatId) && ['standard', 'vip', 'child'].includes(seat.type))) {
      return res.status(400).json({ error: 'Invalid seats payload' });
    }

    const db = await getDatabase();
    await cleanupExpiredHolds(db);

    const sessionKey = buildSessionKey(movieId, date, time, hall);
    const seatIds = seats.map((seat) => seat.seatId);
    const placeholders = seatIds.map(() => '?').join(',');

    const taken = await db.all(
      `SELECT seat_id
       FROM bookings
       WHERE session_key = ?
         AND seat_id IN (${placeholders})
         AND (
           status = 'confirmed'
           OR (status = 'held' AND datetime(expires_at) > datetime('now'))
         )`,
      [sessionKey, ...seatIds]
    );

    if (taken.length > 0) {
      return res.status(409).json({
        error: 'Some seats are no longer available',
        takenSeatIds: taken.map((row) => row.seat_id)
      });
    }

    const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000).toISOString();
    // BUG FIX: сохраняем user_id из токена авторизации
    const userId = req.user ? req.user.id : null;
    for (const seat of seats) {
      await db.run(
        `INSERT INTO bookings
         (session_key, session_id, movie_id, show_date, show_time, hall_id, seat_id, ticket_type, status, expires_at, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'held', ?, ?)`,
        [sessionKey, sessionId, movieId, date, time, hall, seat.seatId, seat.type, expiresAt, userId]
      );
    }

    return res.json({ ok: true, expiresAt });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to hold seats' });
  }
}

export async function confirmHeldSeats(req, res) {
  try {
    const { movieId, date, time, hall, sessionId } = req.body;
    if (!movieId || !date || !time || !hall || !sessionId) {
      return res.status(400).json({ error: 'Invalid confirmation payload' });
    }

    // BUG FIX: валидация параметров
    if (!isValidDate(date)) return res.status(400).json({ error: 'Invalid date' });
    if (!VALID_TIMES.has(time)) return res.status(400).json({ error: 'Invalid time' });
    if (!VALID_HALLS.has(hall)) return res.status(400).json({ error: 'Invalid hall' });

    const db = await getDatabase();
    await cleanupExpiredHolds(db);
    const sessionKey = buildSessionKey(movieId, date, time, hall);

    // BUG FIX: проверяем что sessionId принадлежит текущему пользователю
    const userId = req.user ? req.user.id : null;
    const heldSeats = await db.all(
      `SELECT id
       FROM bookings
       WHERE session_key = ?
         AND session_id = ?
         AND status = 'held'
         AND datetime(expires_at) > datetime('now')
         AND (user_id = ? OR user_id IS NULL)`,
      [sessionKey, sessionId, userId]
    );

    if (heldSeats.length === 0) {
      return res.status(409).json({ error: 'No active held seats to confirm' });
    }

    await db.run(
      `UPDATE bookings
       SET status = 'confirmed', expires_at = NULL
       WHERE session_key = ?
         AND session_id = ?
         AND status = 'held'
         AND datetime(expires_at) > datetime('now')
         AND (user_id = ? OR user_id IS NULL)`,
      [sessionKey, sessionId, userId]
    );

    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to confirm seats' });
  }
}

