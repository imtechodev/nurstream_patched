import { getSessionKey, holdSeats } from '../_lib/bookingStore.js';

function isValidSeatId(seatId) {
  if (typeof seatId !== 'string') return false;
  const parts = seatId.split('-');
  if (parts.length !== 2) return false;
  const row = Number(parts[0]);
  const col = Number(parts[1]);
  return Number.isInteger(row) && Number.isInteger(col) && row >= 1 && row <= 10 && col >= 1 && col <= 14;
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { movieId, date, time, hall, seats, sessionId } = req.body || {};

    if (!movieId || !date || !time || !hall || !sessionId || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({ error: 'Invalid hold payload' });
    }

    if (!seats.every((seat) => isValidSeatId(seat.seatId) && ['standard', 'vip', 'child'].includes(seat.type))) {
      return res.status(400).json({ error: 'Invalid seats payload' });
    }

    const sessionKey = getSessionKey(movieId, date, time, hall);
    const result = holdSeats(sessionKey, sessionId, seats);
    if (!result.ok) {
      return res.status(409).json({ error: 'Some seats are no longer available', takenSeatIds: result.conflicts });
    }
    return res.json({ ok: true, expiresAt: result.expiresAt });
  } catch (e) {
    return res.status(500).json({ error: 'Failed to hold seats' });
  }
}

