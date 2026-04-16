// ============================================
//  NURSTREAM — Admin Panel JS
//  Все запросы к TMDB идут через /api/* (backend).
// ============================================

// TMDB ключ удалён из фронтенда — используем backend-прокси
async function tmdbAdmin(path, params = {}) {
  const routeMap = {
    '/movie/popular': '/api/movies/popular',
    '/movie/top_rated': '/api/movies/top-rated',
  };
  const backendPath = routeMap[path] || '/api/movies/popular';
  const url = new URL(backendPath, window.location.origin);
  Object.entries(params).forEach(([k,v]) => url.searchParams.set(k, v));
  const r = await fetch(url);
  return r.json();
}

document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
});

function showAdminTab(tab) {
  document.querySelectorAll('.admin-tab').forEach(t => {
    t.classList.remove('active');
    t.style.display = 'none';
  });
  document.querySelectorAll('.admin-nav-item').forEach(a => a.classList.remove('active'));
  const target = document.getElementById(`tab-${tab}`);
  if (target) { target.classList.add('active'); target.style.display = 'block'; }
  const navItem = document.querySelector(`[onclick="showAdminTab('${tab}')"]`);
  if (navItem) navItem.classList.add('active');

  if (tab === 'movies') loadAdminMovies();
  if (tab === 'users') loadAdminUsers();
  if (tab === 'stats') loadStats();
}

async function initDashboard() {
  // Set initial tab display
  document.querySelector('.admin-tab.active').style.display = 'block';

  const users = JSON.parse(localStorage.getItem('ns_users') || '[]');
  const premium = users.filter(u => u.plan === 'Premium').length;

  document.getElementById('totalUsers').textContent = users.length || '0';
  document.getElementById('totalPremium').textContent = premium || '0';
  document.getElementById('totalViews').textContent = Math.floor(Math.random() * 900 + 100);

  const data = await tmdbAdmin('/movie/popular');
  const movies = data.results || [];
  document.getElementById('totalMovies').textContent = (data.total_results || 0).toLocaleString();

  const list = document.getElementById('recentMovies');
  if (list) {
    list.innerHTML = movies.slice(0, 6).map(m => `
      <div class="admin-movie-row">
        <img src="https://image.tmdb.org/t/p/w92${m.poster_path}" alt="${m.title}" onerror="this.style.display='none'"/>
        <div class="admin-movie-row-info">
          <strong>${m.title}</strong>
          <span>⭐ ${m.vote_average?.toFixed(1)} • ${(m.release_date||'').slice(0,4)}</span>
        </div>
        <div class="admin-movie-row-actions">
          <button class="btn-edit">✏️</button>
          <button class="btn-delete">🗑️</button>
        </div>
      </div>
    `).join('');
  }
}

async function loadAdminMovies() {
  const table = document.getElementById('moviesTable');
  if (!table) return;
  table.innerHTML = '<div style="padding:20px;color:var(--text-muted)">Загрузка...</div>';

  const data = await tmdbAdmin('/movie/popular', { page: 1 });
  const movies = data.results || [];

  table.innerHTML = `
    <div class="table-header">
      <span>#</span>
      <span>Название</span>
      <span>Год</span>
      <span>Рейтинг</span>
      <span>Действия</span>
    </div>
    ${movies.map((m, i) => `
      <div class="table-row">
        <span>${i+1}</span>
        <span>${m.title}</span>
        <span>${(m.release_date||'').slice(0,4)}</span>
        <span>⭐ ${m.vote_average?.toFixed(1)}</span>
        <span style="display:flex;gap:6px;">
          <button class="btn-edit" onclick="editMovie(${m.id})">✏️</button>
          <button class="btn-delete" onclick="deleteMovie(${m.id})">🗑️</button>
        </span>
      </div>
    `).join('')}
  `;
}

function loadAdminUsers() {
  const table = document.getElementById('usersTable');
  if (!table) return;
  const users = JSON.parse(localStorage.getItem('ns_users') || '[]');

  if (!users.length) {
    table.innerHTML = '<div style="padding:20px;color:var(--text-muted)">Нет зарегистрированных пользователей</div>';
    return;
  }

  table.innerHTML = `
    <div class="table-header" style="grid-template-columns:50px 1fr 1fr 100px 100px;">
      <span>#</span>
      <span>Имя</span>
      <span>Email</span>
      <span>Тариф</span>
      <span>Действие</span>
    </div>
    ${users.map((u, i) => `
      <div class="table-row" style="grid-template-columns:50px 1fr 1fr 100px 100px;">
        <span>${i+1}</span>
        <span>${u.name}</span>
        <span>${u.email}</span>
        <span style="color:${u.plan==='Premium'?'var(--gold)':'var(--text-muted)'}">${u.plan}</span>
        <span><button class="btn-delete" onclick="deleteUser('${u.email}')">🗑️</button></span>
      </div>
    `).join('')}
  `;
}

function loadStats() {
  const barChart = document.getElementById('genreChart');
  if (!barChart) return;

  const genres = ['Боевик','Комедия','Драма','Ужасы','Фантастика','Аниме'];
  const vals = genres.map(() => Math.floor(Math.random()*80)+20);
  const max = Math.max(...vals);

  barChart.innerHTML = `
    <div class="bar">
      ${genres.map((g,i) => `
        <div class="bar-item">
          <div class="bar-fill" style="height:${(vals[i]/max)*160}px"></div>
          <span class="bar-label">${g}</span>
        </div>
      `).join('')}
    </div>
  `;

  const lineChart = document.getElementById('activityChart');
  if (!lineChart) {
    const days = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
    const actVals = days.map(() => Math.floor(Math.random()*500)+100);
    const actMax = Math.max(...actVals);
    lineChart.innerHTML = `
      <div class="bar">
        ${days.map((d,i) => `
          <div class="bar-item">
            <div class="bar-fill" style="height:${(actVals[i]/actMax)*160}px;background:linear-gradient(to top,var(--orange),var(--gold))"></div>
            <span class="bar-label">${d}</span>
          </div>
        `).join('')}
      </div>
    `;
  }
}

function showAddMovie() {
  document.getElementById('addMovieForm').classList.toggle('hidden');
}

function hideAddMovie() {
  document.getElementById('addMovieForm').classList.add('hidden');
}

function saveMovie() {
  const title = document.getElementById('movieTitle')?.value.trim();
  if (!title) { showToast('⚠️ Введите название'); return; }
  showToast(`✅ Фильм "${title}" сохранён!`);
  hideAddMovie();
}

function editMovie(id) { showToast(`✏️ Редактирование фильма #${id}`); }
function deleteMovie(id) {
  if (confirm('Удалить этот фильм?')) showToast(`🗑️ Фильм #${id} удалён`);
}
function deleteUser(email) {
  if (!confirm(`Удалить пользователя ${email}?`)) return;
  let users = JSON.parse(localStorage.getItem('ns_users') || '[]');
  users = users.filter(u => u.email !== email);
  localStorage.setItem('ns_users', JSON.stringify(users));
  showToast('Пользователь удалён');
  loadAdminUsers();
}
function saveSettings() { showToast('✅ Настройки сохранены!'); }
