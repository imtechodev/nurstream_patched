import { confirmSeats, getSessionKey } from '../_lib/bookingStore.js';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { movieId, date, time, hall, sessionId } = req.body || {};
    if (!movieId || !date || !time || !hall || !sessionId) {
      return res.status(400).json({ error: 'Invalid confirmation payload' });
    }
    const sessionKey = getSessionKey(movieId, date, time, hall);
    const result = confirmSeats(sessionKey, sessionId);
    if (!result.ok) {
      return res.status(409).json({ error: 'No active held seats to confirm' });
    }
    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Failed to confirm seats' });
  }
}

