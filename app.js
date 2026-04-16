// ============================================
//  NURSTREAM — Main Application JS
//  Все запросы к TMDB идут через /api/* (backend).
//  TMDB ключ хранится только в backend/.env
// ============================================

// Публичный TMDB ключ удалён — используем собственный прокси-бэкенд.
// На Vercel /api/* → serverless functions (api/movies/popular.js и т.д.)
// Локально /api/* → http://localhost:5000/api/*
const API_BASE = '';        // относительные URL — работают и на Vercel, и локально
const IMG_BASE = 'https://image.tmdb.org/t/p/';

// ---- State ----
let currentUser = JSON.parse(localStorage.getItem('ns_user')) || null;
let favorites   = JSON.parse(localStorage.getItem('ns_favs')) || [];
let history_arr = JSON.parse(localStorage.getItem('ns_history')) || [];
let currentLang = localStorage.getItem('ns_lang') || 'ru';
let heroMovies  = [];
let currentHeroIdx = 0;
let currentHeroMovie = null;
let sliderTimer = null;
let currentPage = 1;
let catalogParams = {};

// ---- BACKEND API FETCH (прокси к TMDB, ключ только на сервере) ----
async function tmdb(path, params = {}) {
  // Маппинг TMDB-путей на наши backend-эндпоинты
  const routeMap = {
    '/movie/popular':    '/api/movies/popular',
    '/movie/top_rated':  '/api/movies/top-rated',
    '/movie/upcoming':   '/api/movies/upcoming',
    '/movie/now_playing':'/api/movies/popular', // используем popular как замену
    '/search/movie':     '/api/movies/search',
    '/discover/movie':   '/api/movies/filter',
    '/genre/movie/list': '/api/movies/genres',
  };

  // Детали конкретного фильма: /movie/12345
  const detailMatch = path.match(/^\/movie\/(\d+)$/);
  const videosMatch = path.match(/^\/movie\/(\d+)\/videos$/);

  let url;
  if (detailMatch) {
    url = new URL(`${API_BASE}/api/movies/details/${detailMatch[1]}`, window.location.origin);
  } else if (videosMatch) {
    // Видео уже включены через append_to_response в backend /details/:id
    // Возвращаем пустой объект — обработчик безопасен к отсутствию videos
    return { results: [] };
  } else {
    const backendPath = routeMap[path];
    if (!backendPath) {
      console.warn('tmdb(): неизвестный путь', path);
      return { results: [] };
    }
    url = new URL(`${API_BASE}${backendPath}`, window.location.origin);
  }

  // Переименовываем параметры поиска: q= для search
  if (params.query) { params.q = params.query; delete params.query; }
  Object.entries(params).forEach(([k,v]) => url.searchParams.set(k, v));

  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch(e) {
    console.error('API error:', e);
    return { results: [] };
  }
}

function poster(path, size='w342') {
  if (!path) return null;
  return `${IMG_BASE}${size}${path}`;
}
function backdrop(path, size='w1280') {
  if (!path) return null;
  return `${IMG_BASE}${size}${path}`;
}

// ---- GENRE MAP ----
const GENRES = {
  28:'Боевик', 12:'Приключения', 16:'Анимация', 35:'Комедия',
  80:'Криминал', 99:'Документальный', 18:'Драма', 10751:'Семейный',
  14:'Фэнтези', 36:'Исторический', 27:'Ужасы', 10402:'Музыкальный',
  9648:'Детектив', 10749:'Мелодрама', 878:'Фантастика', 10770:'ТВ-фильм',
  53:'Триллер', 10752:'Военный', 37:'Вестерн'
};

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();
  const page = window.location.pathname;
  if (page.includes('catalog.html')) return; // handled by inline script
  initHomePage();
  setupNavbarScroll();
});

function setupNavbarScroll() {
  window.addEventListener('scroll', () => {
    const nb = document.getElementById('navbar');
    if (!nb) return;
    if (window.scrollY > 80) {
      nb.style.background = 'rgba(10,10,15,0.98)';
    } else {
      nb.style.background = '';
    }
  });
}

// ============ HOME PAGE ============
async function initHomePage() {
  showSkeletons('newGrid', 6);
  showSkeletons('popularGrid', 6);
  showSkeletons('topGrid', 6);

  const [newMovies, popular, topRated, upcoming] = await Promise.all([
    tmdb('/movie/now_playing', { page: 1 }),
    tmdb('/movie/popular', { page: 1 }),
    tmdb('/movie/top_rated', { page: 1 }),
    tmdb('/movie/upcoming', { page: 1 }),
  ]);

  // Hero slider
  heroMovies = (popular.results || []).filter(m => m.backdrop_path).slice(0, 8);
  buildHeroSlider();

  // Grids
  renderGrid('newGrid', (newMovies.results || []).slice(0, 10), 'NEW');
  renderGrid('popularGrid', (popular.results || []).slice(0, 10), '🔥');
  renderGrid('topGrid', (topRated.results || []).slice(0, 10), '⭐');
}

// ============ HERO SLIDER ============
function buildHeroSlider() {
  const slidesEl = document.getElementById('heroSlides');
  const dotsEl = document.getElementById('heroDots');
  if (!slidesEl) return;
  slidesEl.innerHTML = '';
  dotsEl.innerHTML = '';
  heroMovies.forEach((m, i) => {
    const slide = document.createElement('div');
    slide.className = `hero-slide${i===0?' active':''}`;
    slide.style.backgroundImage = `url('${backdrop(m.backdrop_path)}')`;
    slidesEl.appendChild(slide);
    const dot = document.createElement('div');
    dot.className = `hero-dot${i===0?' active':''}`;
    dot.onclick = () => goToSlide(i);
    dotsEl.appendChild(dot);
  });
  showHeroInfo(0);
  startSliderTimer();
}

function showHeroInfo(idx) {
  const m = heroMovies[idx];
  if (!m) return;
  currentHeroMovie = m;
  const year = (m.release_date||'').slice(0,4);
  const rating = m.vote_average ? m.vote_average.toFixed(1) : 'N/A';
  const genreNames = (m.genre_ids||[]).slice(0,2).map(id=>GENRES[id]||'').filter(Boolean);
  document.getElementById('heroTitle').textContent = m.title || m.name || '';
  document.getElementById('heroDesc').textContent = m.overview || '';
  document.getElementById('heroMeta').innerHTML = `
    <span class="rating">⭐ ${rating}</span>
    <span class="year">${year}</span>
    ${genreNames.map(g=>`<span class="genre">${g}</span>`).join('')}
  `;
  document.getElementById('heroWatchBtn').onclick = () => openPlayerWithMovie(m);
  document.getElementById('heroTrailerBtn').onclick = () => openPlayerWithMovie(m);
}

function goToSlide(idx) {
  document.querySelectorAll('.hero-slide').forEach((s,i)=>{
    s.classList.toggle('active', i===idx);
  });
  document.querySelectorAll('.hero-dot').forEach((d,i)=>{
    d.classList.toggle('active', i===idx);
  });
  currentHeroIdx = idx;
  showHeroInfo(idx);
}

function nextSlide() {
  const next = (currentHeroIdx + 1) % heroMovies.length;
  goToSlide(next);
  resetSliderTimer();
}

function prevSlide() {
  const prev = (currentHeroIdx - 1 + heroMovies.length) % heroMovies.length;
  goToSlide(prev);
  resetSliderTimer();
}

function startSliderTimer() {
  sliderTimer = setInterval(nextSlide, 6000);
}

function resetSliderTimer() {
  clearInterval(sliderTimer);
  startSliderTimer();
}

// ============ MOVIE GRID ============
function showSkeletons(gridId, count) {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  grid.innerHTML = Array(count).fill(`
    <div class="movie-card">
      <div class="skeleton skeleton-card"></div>
      <div class="movie-card-info">
        <div class="skeleton" style="height:14px;width:80%;border-radius:4px;margin-bottom:6px;"></div>
        <div class="skeleton" style="height:11px;width:50%;border-radius:4px;"></div>
      </div>
    </div>
  `).join('');
}

function renderGrid(gridId, movies, badge='') {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  if (!movies.length) { grid.innerHTML = '<p style="color:var(--text-muted)">Ничего не найдено</p>'; return; }
  grid.innerHTML = movies.map(m => movieCard(m, badge)).join('');
}

function movieCard(m, badge='') {
  const year = (m.release_date||'').slice(0,4);
  const rating = m.vote_average ? m.vote_average.toFixed(1) : '?';
  const isFav = favorites.some(f=>f.id===m.id);
  const posterURL = poster(m.poster_path, 'w342');
  const imgTag = posterURL
    ? `<img class="movie-card-poster" src="${posterURL}" alt="${m.title}" loading="lazy"/>`
    : `<div class="movie-card-no-img">🎬</div>`;
  return `
    <div class="movie-card" onclick="openMovieModal(${m.id})">
      ${imgTag}
      ${badge ? `<div class="movie-card-badge">${badge}</div>` : ''}
      <button class="movie-card-fav ${isFav?'active':''}" onclick="event.stopPropagation();toggleFav(${m.id},'${(m.title||'').replace(/'/g,"\\'")}','${m.poster_path||''}')">
        ${isFav ? '❤️' : '♡'}
      </button>
      <div class="movie-card-play">▶</div>
      <div class="movie-card-overlay"></div>
      <div class="movie-card-info">
        <div class="movie-card-title">${m.title || m.name || 'Без названия'}</div>
        <div class="movie-card-meta">
          <span class="movie-card-rating">⭐ ${rating}</span>
          <span>${year}</span>
        </div>
      </div>
    </div>
  `;
}

// ============ MOVIE MODAL ============
async function openMovieModal(id) {
  const overlay = document.getElementById('movieModal');
  const inner = document.getElementById('movieModalInner');
  overlay.classList.remove('hidden');
  inner.innerHTML = '<div style="padding:80px;text-align:center;color:var(--text-muted)">Загрузка...</div>';

  const [details, videos] = await Promise.all([
    tmdb(`/movie/${id}`, { append_to_response: 'credits,reviews' }),
    tmdb(`/movie/${id}/videos`)
  ]);

  const year = (details.release_date||'').slice(0,4);
  const rating = details.vote_average ? details.vote_average.toFixed(1) : 'N/A';
  const genres = (details.genres||[]).map(g=>g.name).join(', ');
  const posterImg = poster(details.poster_path, 'w342');
  const backdropImg = backdrop(details.backdrop_path, 'w1280');

  // Find trailer
  const trailer = (videos.results||[]).find(v=>v.type==='Trailer'&&v.site==='YouTube');
  const trailerURL = trailer ? `https://www.youtube.com/embed/${trailer.key}?autoplay=1` : null;

  // Reviews
  const storedReviews = JSON.parse(localStorage.getItem(`ns_reviews_${id}`) || '[]');
  const isFav = favorites.some(f=>f.id===id);

  inner.innerHTML = `
    <div class="movie-modal-hero" style="background:linear-gradient(to right, var(--bg2) 30%, transparent 100%), url('${backdropImg||''}') center/cover no-repeat">
      ${backdropImg ? '' : '<div style="height:280px;background:var(--bg3)"></div>'}
      ${posterImg ? `<img class="movie-modal-poster" src="${posterImg}" alt="${details.title}"/>` : ''}
    </div>
    <div class="movie-modal-body">
      <div class="movie-modal-title">${details.title || 'Без названия'}</div>
      <div class="movie-modal-meta">
        <span class="rating">⭐ ${rating}</span>
        <span>${year}</span>
        <span>${details.runtime ? details.runtime + ' мин' : ''}</span>
        <span>${genres}</span>
      </div>
      <p class="movie-modal-desc">${details.overview || 'Описание отсутствует'}</p>
      <div class="movie-modal-btns">
        <button class="btn-watch" onclick="openPlayerWithMovie({id:${id},title:'${(details.title||'').replace(/'/g,"\\'")}',poster_path:'${details.poster_path||''}'})">▶ Смотреть</button>
        ${trailerURL ? `<button class="btn-trailer" onclick="openTrailer('${trailerURL}')">🎬 Трейлер</button>` : ''}
        <button class="btn-fav ${isFav?'active':''}" id="modalFavBtn_${id}" onclick="toggleFav(${id},'${(details.title||'').replace(/'/g,"\\'")}','${details.poster_path||''}')">
          ${isFav ? '❤️ В избранном' : '♡ В избранное'}
        </button>
      </div>
      <div class="like-btns" id="likeBtns_${id}">
        <button class="like-btn" onclick="voteLike(${id},'like')">👍 Нравится</button>
        <button class="like-btn" onclick="voteLike(${id},'dislike')">👎 Не нравится</button>
      </div>
    </div>
    <div class="reviews-section">
      <h3>💬 Отзывы</h3>
      ${currentUser ? `
        <div class="review-input-area">
          <input type="text" id="reviewInput_${id}" placeholder="Напишите отзыв..." />
          <button class="btn-watch" onclick="submitReview(${id})">Отправить</button>
        </div>
      ` : `<p style="color:var(--text-muted);margin-bottom:16px;font-size:0.85rem">Войдите, чтобы оставить отзыв</p>`}
      <div id="reviewsList_${id}">
        ${storedReviews.map(r => `
          <div class="review-item">
            <div class="review-author">${r.author}</div>
            <div class="review-text">${r.text}</div>
          </div>
        `).join('')}
        ${(details.reviews?.results||[]).slice(0,2).map(r=>`
          <div class="review-item">
            <div class="review-author">${r.author}</div>
            <div class="review-text">${(r.content||'').slice(0,200)}...</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Add to history
  addToHistory({ id, title: details.title, poster_path: details.poster_path });
  document.body.style.overflow = 'hidden';
}

function closeMovieModal() {
  document.getElementById('movieModal').classList.add('hidden');
  document.body.style.overflow = '';
}

// ============ PLAYER ============
function openPlayer() {
  if (currentHeroMovie) openPlayerWithMovie(currentHeroMovie);
}

function openPlayerWithMovie(m) {
  const modal = document.getElementById('playerModal');
  const title = document.getElementById('playerTitle');
  if (!modal) return;
  if (!currentUser) { showToast('⚠️ Войдите, чтобы смотреть фильмы'); showModal('login'); return; }
  title.textContent = m.title || m.name || 'Фильм';
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  closeMovieModal();
}

function openTrailer(url) {
  closeMovieModal();
  const modal = document.getElementById('playerModal');
  const wrap = modal.querySelector('.player-wrap');
  wrap.innerHTML = `
    <iframe width="100%" style="aspect-ratio:16/9;display:block;" src="${url}" frameborder="0" allowfullscreen allow="autoplay"></iframe>
  `;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closePlayer() {
  const modal = document.getElementById('playerModal');
  modal.classList.add('hidden');
  const video = document.getElementById('mainPlayer');
  if (video) video.pause();
  document.body.style.overflow = '';
}

// ============ SEARCH ============
let searchTimeout = null;
function handleSearch(val) {
  clearTimeout(searchTimeout);
  const query = val.trim();
  if (!query) {
    document.getElementById('searchResults')?.classList.add('hidden');
    return;
  }
  searchTimeout = setTimeout(() => doSearch(query), 400);
}

async function doSearch(query) {
  const resultsEl = document.getElementById('searchResults');
  const gridEl = document.getElementById('searchGrid');
  const queryEl = document.getElementById('searchQuery');
  if (!resultsEl) return;

  resultsEl.classList.remove('hidden');
  if (queryEl) queryEl.textContent = `"${query}"`;
  showSkeletons('searchGrid', 6);

  const data = await tmdb('/search/movie', { query, page: 1 });
  renderGrid('searchGrid', (data.results||[]).slice(0,12));

  // Scroll to results
  resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showSection(type) {
  showToast(`Раздел "${type}" скоро будет доступен!`);
}

// ============ GENRE FILTER ============
async function filterGenre(genreId) {
  showToast(`Загружаем: ${GENRES[genreId]||'жанр'}...`);
  const data = await tmdb('/discover/movie', { with_genres: genreId, sort_by: 'popularity.desc', page: 1 });
  const section = document.getElementById('searchResults');
  if (section) {
    section.classList.remove('hidden');
    document.getElementById('searchQuery').textContent = GENRES[genreId] || 'жанр';
    renderGrid('searchGrid', (data.results||[]).slice(0,12));
    section.scrollIntoView({ behavior: 'smooth' });
  }
}

// ============ CATALOG PAGE ============
async function loadCatalog() {
  const grid = document.getElementById('catalogGrid');
  if (!grid) return;
  showSkeletons('catalogGrid', 12);

  const genre = document.getElementById('filterGenre')?.value || '';
  const year = document.getElementById('filterYear')?.value || '';
  const rating = document.getElementById('filterRating')?.value || '';
  const sort = document.getElementById('filterSort')?.value || 'popularity.desc';

  const params = { page: currentPage, sort_by: sort };
  if (genre) params.with_genres = genre;
  if (year) params.primary_release_year = year;
  if (rating) params['vote_average.gte'] = rating;

  const data = await tmdb('/discover/movie', params);
  const movies = data.results || [];
  const count = document.getElementById('movieCount');
  if (count) count.textContent = `Найдено: ${data.total_results?.toLocaleString() || 0} фильмов`;

  renderGrid('catalogGrid', movies);
  updatePagination(data.page, data.total_pages);
}

function applyFilters() { currentPage = 1; loadCatalog(); }
function resetFilters() {
  document.getElementById('filterGenre').value = '';
  document.getElementById('filterYear').value = '';
  document.getElementById('filterRating').value = '';
  document.getElementById('filterSort').value = 'popularity.desc';
  currentPage = 1;
  loadCatalog();
}
function prevPage() { if (currentPage > 1) { currentPage--; loadCatalog(); window.scrollTo(0,0); } }
function nextPage() { currentPage++; loadCatalog(); window.scrollTo(0,0); }
function updatePagination(page, total) {
  const info = document.getElementById('pageInfo');
  const prev = document.getElementById('prevBtn');
  const next = document.getElementById('nextBtn');
  if (info) info.textContent = `Стр. ${page} из ${Math.min(total, 500)}`;
  if (prev) prev.disabled = page <= 1;
  if (next) next.disabled = page >= Math.min(total, 500);
}

// ============ FAVORITES ============
function toggleFav(id, title, posterPath) {
  if (!currentUser) { showToast('⚠️ Войдите, чтобы добавить в избранное'); return; }
  const exists = favorites.findIndex(f=>f.id===id);
  if (exists > -1) {
    favorites.splice(exists, 1);
    showToast('Удалено из избранного');
  } else {
    favorites.push({ id, title, poster_path: posterPath });
    showToast('❤️ Добавлено в избранное!');
  }
  localStorage.setItem('ns_favs', JSON.stringify(favorites));
}

function addToFav(m) {
  if (!m) return;
  toggleFav(m.id, m.title, m.poster_path);
}

function showFavorites() {
  toggleProfile();
  showToast(`У вас ${favorites.length} избранных фильмов`);
}

// ============ HISTORY ============
function addToHistory(m) {
  if (!currentUser) return;
  history_arr = history_arr.filter(h=>h.id!==m.id);
  history_arr.unshift({ ...m, watchedAt: Date.now() });
  history_arr = history_arr.slice(0, 50);
  localStorage.setItem('ns_history', JSON.stringify(history_arr));
}

function showHistory() {
  toggleProfile();
  showToast(`История: ${history_arr.length} просмотренных фильмов`);
}

// ============ REVIEWS ============
function submitReview(movieId) {
  const input = document.getElementById(`reviewInput_${movieId}`);
  const text = input?.value.trim();
  if (!text) return;
  const reviews = JSON.parse(localStorage.getItem(`ns_reviews_${movieId}`) || '[]');
  const review = { author: currentUser.name, text, date: new Date().toLocaleDateString('ru-RU') };
  reviews.unshift(review);
  localStorage.setItem(`ns_reviews_${movieId}`, JSON.stringify(reviews));
  const list = document.getElementById(`reviewsList_${movieId}`);
  list.insertAdjacentHTML('afterbegin', `
    <div class="review-item">
      <div class="review-author">${review.author}</div>
      <div class="review-text">${review.text}</div>
    </div>
  `);
  input.value = '';
  showToast('✅ Отзыв добавлен!');
}

function voteLike(id, type) {
  showToast(type === 'like' ? '👍 Вам понравился фильм!' : '👎 Понятно');
}

// ============ AUTH ============
function showModal(tab) {
  const modal = document.getElementById('authModal');
  modal.classList.remove('hidden');
  switchTab(tab);
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
  document.body.style.overflow = '';
}

function switchTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');
  if (tab === 'login') {
    loginForm?.classList.remove('hidden');
    registerForm?.classList.add('hidden');
    tabLogin?.classList.add('active');
    tabReg?.classList.remove('active');
  } else {
    loginForm?.classList.add('hidden');
    registerForm?.classList.remove('hidden');
    tabLogin?.classList.remove('active');
    tabReg?.classList.add('active');
  }
}

function doLogin() {
  const email = document.getElementById('loginEmail')?.value.trim();
  const pass = document.getElementById('loginPassword')?.value;
  if (!email || !pass) { showToast('⚠️ Заполните все поля'); return; }

  // Check stored users
  const users = JSON.parse(localStorage.getItem('ns_users') || '[]');
  const user = users.find(u => u.email === email && u.password === pass);
  if (!user) { showToast('❌ Неверный email или пароль'); return; }

  currentUser = user;
  localStorage.setItem('ns_user', JSON.stringify(user));
  closeModal('authModal');
  updateAuthUI();
  showToast(`👋 Добро пожаловать, ${user.name}!`);
}

function doRegister() {
  const name = document.getElementById('regName')?.value.trim();
  const email = document.getElementById('regEmail')?.value.trim();
  const pass = document.getElementById('regPassword')?.value;
  if (!name || !email || !pass) { showToast('⚠️ Заполните все поля'); return; }
  if (pass.length < 6) { showToast('⚠️ Пароль минимум 6 символов'); return; }

  const users = JSON.parse(localStorage.getItem('ns_users') || '[]');
  if (users.find(u=>u.email===email)) { showToast('⚠️ Email уже используется'); return; }

  const selectedPlan = document.getElementById('plan-premium')?.classList.contains('active') ? 'Premium' : 'Free';
  const user = { id: Date.now(), name, email, password: pass, plan: selectedPlan, joined: new Date().toLocaleDateString('ru-RU') };
  users.push(user);
  localStorage.setItem('ns_users', JSON.stringify(users));

  currentUser = user;
  localStorage.setItem('ns_user', JSON.stringify(user));
  closeModal('authModal');
  updateAuthUI();
  showToast(`🎉 Аккаунт создан! Добро пожаловать, ${name}!`);
}

function doLogout() {
  currentUser = null;
  localStorage.removeItem('ns_user');
  updateAuthUI();
  document.getElementById('profileDropdown')?.classList.add('hidden');
  showToast('Вы вышли из аккаунта');
}

function updateAuthUI() {
  const loginBtn = document.querySelector('.btn-login');
  const signupBtn = document.querySelector('.btn-signup');
  const avatar = document.getElementById('userAvatar');
  const profileName = document.getElementById('profileName');
  const profilePlan = document.getElementById('profilePlan');
  const adminLink = document.getElementById('adminLink');

  if (currentUser) {
    if (loginBtn) loginBtn.classList.add('hidden');
    if (signupBtn) signupBtn.classList.add('hidden');
    if (avatar) {
      avatar.classList.remove('hidden');
      avatar.querySelector('img').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name || currentUser.username)}&background=e63946&color=fff`;
    }
    if (profileName) profileName.textContent = currentUser.name || currentUser.username;
    if (profilePlan) profilePlan.textContent = currentUser.plan || 'Free';
    // Ссылка на админку — только для роли admin
    if (adminLink) {
      if (currentUser.role === 'admin') adminLink.classList.remove('hidden');
      else adminLink.classList.add('hidden');
    }
  } else {
    if (loginBtn) loginBtn.classList.remove('hidden');
    if (signupBtn) signupBtn.classList.remove('hidden');
    if (avatar) avatar.classList.add('hidden');
    if (adminLink) adminLink.classList.add('hidden');
  }
}

function selectPlan(plan) {
  document.getElementById('plan-free')?.classList.toggle('active', plan==='free');
  document.getElementById('plan-premium')?.classList.toggle('active', plan==='premium');
}

function toggleProfile() {
  const dropdown = document.getElementById('profileDropdown');
  dropdown?.classList.toggle('hidden');
}

// Close profile dropdown on outside click
document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('profileDropdown');
  const avatar = document.getElementById('userAvatar');
  if (dropdown && !dropdown.classList.contains('hidden')) {
    if (!dropdown.contains(e.target) && !avatar?.contains(e.target)) {
      dropdown.classList.add('hidden');
    }
  }
});

// Close modals on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.add('hidden');
    document.body.style.overflow = '';
  }
});

// ============ LANGUAGE ============
function toggleLang() {
  currentLang = currentLang === 'ru' ? 'kg' : 'ru';
  localStorage.setItem('ns_lang', currentLang);
  showToast(currentLang === 'ru' ? '🇷🇺 Язык: Русский' : '🇰🇬 Тил: Кыргызча');
  // Reload data in new language
  initHomePage?.();
  loadCatalog?.();
}

// ============ NAVBAR BURGER ============
function toggleMenu() {
  const menu = document.getElementById('mobileMenu');
  menu?.classList.toggle('hidden');
}

// ============ TOAST ============
function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// Close on ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m=>m.classList.add('hidden'));
    document.body.style.overflow = '';
  }
});
