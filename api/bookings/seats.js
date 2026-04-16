import { getSeatStatuses, getSessionKey } from '../_lib/bookingStore.js';

export default async function handler(req, res) {
  try {
    const { movieId, date, time, hall } = req.query;
    if (!movieId || !date || !time || !hall) {
      return res.status(400).json({ error: 'movieId, date, time, hall are required' });
    }
    const sessionKey = getSessionKey(movieId, date, time, hall);
    const seats = getSeatStatuses(sessionKey).map((s) => ({
      seatId: s.seatId,
      status: s.status === 'confirmed' ? 'sold' : 'held'
    }));
    return res.json({ sessionKey, seats });
  } catch (e) {
    return res.status(500).json({ error: 'Failed to load seat status' });
  }
}

