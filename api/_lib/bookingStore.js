const HOLD_MS = 15 * 60 * 1000;

/**
 * NOTE: This is an in-memory store for Vercel Serverless Functions.
 * It is best-effort and may reset on cold starts.
 */
const sessions = new Map();

function now() {
  return Date.now();
}

function cleanupSession(sessionKey) {
  const sess = sessions.get(sessionKey);
  if (!sess) return;

  for (const [seatId, seat] of sess.seats.entries()) {
    if (seat.status === 'held' && seat.expiresAt <= now()) {
      sess.seats.delete(seatId);
    }
  }
}

export function getSessionKey(movieId, date, time, hall) {
  return `${movieId}:${date}:${time}:${hall}`;
}

export function getSeatStatuses(sessionKey) {
  cleanupSession(sessionKey);
  const sess = sessions.get(sessionKey);
  if (!sess) return [];
  return Array.from(sess.seats.entries()).map(([seatId, seat]) => ({
    seatId,
    status: seat.status
  }));
}

export function holdSeats(sessionKey, sessionId, seats) {
  cleanupSession(sessionKey);
  const sess = sessions.get(sessionKey) || { seats: new Map() };
  sessions.set(sessionKey, sess);

  // Check conflicts
  const conflicts = [];
  for (const seat of seats) {
    const existing = sess.seats.get(seat.seatId);
    if (!existing) continue;

    if (existing.status === 'confirmed') {
      conflicts.push(seat.seatId);
      continue;
    }

    if (existing.status === 'held' && existing.expiresAt > now() && existing.sessionId !== sessionId) {
      conflicts.push(seat.seatId);
    }
  }

  if (conflicts.length) {
    return { ok: false, conflicts };
  }

  const expiresAt = now() + HOLD_MS;
  for (const seat of seats) {
    sess.seats.set(seat.seatId, {
      status: 'held',
      sessionId,
      ticketType: seat.type,
      expiresAt
    });
  }

  return { ok: true, expiresAt: new Date(expiresAt).toISOString() };
}

export function confirmSeats(sessionKey, sessionId) {
  cleanupSession(sessionKey);
  const sess = sessions.get(sessionKey);
  if (!sess) return { ok: false };

  let confirmed = 0;
  for (const seat of sess.seats.values()) {
    if (seat.status === 'held' && seat.sessionId === sessionId && seat.expiresAt > now()) {
      seat.status = 'confirmed';
      delete seat.expiresAt;
      confirmed += 1;
    }
  }

  return { ok: confirmed > 0 };
}

