const TMDB_BASE = 'https://api.themoviedb.org/3';

export function getTmdbKey() {
  return process.env.TMDB_API_KEY || process.env.TMDB_KEY || '';
}

export async function tmdbFetch(path, params = {}) {
  const key = getTmdbKey();
  if (!key) {
    return {
      ok: false,
      status: 500,
      data: { error: 'TMDB_API_KEY is not configured on Vercel' }
    };
  }

  const url = new URL(TMDB_BASE + path);
  url.searchParams.set('api_key', key);
  url.searchParams.set('language', params.language || 'ru-RU');

  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (k === 'language') return;
    url.searchParams.set(k, String(v));
  });

  const r = await fetch(url.toString());
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

