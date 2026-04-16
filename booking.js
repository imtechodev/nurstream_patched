// ============================================
//  NURSTREAM — BOOKING SYSTEM v2
//  Multi-step: Movie → Session → Seats → Pay
// ============================================

const BK_API_BASE  = (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const BK_IMG       = 'https://image.tmdb.org/t/p/';

async function bkFetchJson(path) {
  const url = BK_API_BASE + path;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.json();
}

// Prices in Kyrgyz Som
const TICKET_PRICES = { standard: 500, vip: 1000, child: 300 };

const HALL_ROWS   = 10;
const HALL_COLS   = 14;
const VIP_ROWS    = [8, 9, 10];
const CHILD_ROWS  = [1, 2];

const SESSION_TIMES = ['10:00','12:30','14:45','17:00','19:30','21:45'];
const HALLS = [
  { id:'main',  name:'Главный зал',  icon:'🎭', extra:0,    seats:140 },
  { id:'vip',   name:'VIP зал',      icon:'👑', extra:300,  seats:60  },
  { id:'imax',  name:'IMAX',         icon:'🔭', extra:500,  seats:120 },
];

// ---- State ----
let selectedMovie     = null;
let selectedDate      = null;
let selectedTime      = null;
let selectedHall      = null;
let selectedSeats     = new Map();
let seatsData         = {};
let currentTicketType = 'standard';
let countdownTimer    = null;
let tmdbMovies        = [];
let currentPrices     = { standard: 500, vip: 1000, child: 300 };
let heldUntil         = null;
// BUG FIX: sessionId сбрасывается при каждом новом бронировании
let bookingSessionId  = null;

function getBookingSessionId() {
  if (!bookingSessionId) {
    bookingSessionId = 'sess_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  return bookingSessionId;
}

// BUG FIX: сброс sessionId при старте нового бронирования
function resetBookingSession() {
  bookingSessionId = null;
}

// ---- Boot ----
document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();
  setupNavbarScroll();
  loadBookingMovies();
  const params = new URLSearchParams(window.location.search);
  const mid = params.get('movieId');
  if (mid) autoSelectMovie(parseInt(mid));
});

// ============ STEP NAVIGATION ============
async function goStep(n) {
  // BUG FIX: требуем авторизацию начиная с выбора мест (шаг 3)
  if (n >= 3) {
    const token = localStorage.getItem('token');
    if (!token) {
      showToast('⚠️ Войдите, чтобы забронировать места');
      showModal('login');
      return;
    }
  }
  if (n === 3 && !selectedTime) { showToast('Выберите время сеанса'); return; }
  if (n === 4 && selectedSeats.size === 0) { showToast('Выберите хотя бы одно место'); return; }
  if (n === 4) {
    const holdOk = await holdSelectedSeats();
    if (!holdOk) return;
  }
  document.querySelectorAll('.booking-page').forEach(p => p.classList.add('hidden'));
  const target = n === 99 ? 'stepSuccess' : 'step' + n;
  const el = document.getElementById(target);
  if (el) { el.classList.remove('hidden'); window.scrollTo({top: 0, behavior:'smooth'}); }
  updateStepsBar(n);
  if (n === 2) buildStep2();
  if (n === 3) await buildStep3();
  if (n === 4) buildStep4();
}

function updateStepsBar(n) {
  for (var i = 1; i <= 4; i++) {
    var sb = document.getElementById('sb' + i);
    if (!sb) continue;
    sb.classList.toggle('active', i === n);
    sb.classList.toggle('done', i < n);
  }
}

// ============ STEP 1: MOVIES ============
async function loadBookingMovies() {
  try {
    const d = await bkFetchJson('/api/movies/popular?page=1');
    tmdbMovies = (d.results || []).slice(0, 24);
    renderBookingMovies();
  } catch(e) {
    const msg = 'Ошибка загрузки фильмов. Проверьте настройки TMDB_API_KEY в Vercel.';
    document.getElementById('moviesLoading').innerHTML =
      '<p style="color:var(--text-muted)">' + msg + '</p>';
  }
}

function renderBookingMovies() {
  document.getElementById('moviesLoading').style.display = 'none';
  const grid = document.getElementById('bkMoviesGrid');
  if (!tmdbMovies.length) { grid.innerHTML = '<p style="color:var(--text-muted);text-align:center">Нет фильмов</p>'; return; }
  grid.innerHTML = tmdbMovies.map(m => {
    const year = (m.release_date||'').slice(0,4);
    const rating = m.vote_average ? m.vote_average.toFixed(1) : '?';
    const img = m.poster_path ? BK_IMG + 'w342' + m.poster_path : '';
    return '<div class="bk-movie-card" onclick="pickMovie(' + m.id + ')" id="bkm_' + m.id + '">'
      + '<div class="bk-movie-poster">'
      + (img ? '<img src="' + img + '" alt="' + escHtml(m.title) + '" loading="lazy"/>' : '<div class="bk-no-poster">🎬</div>')
      + '<div class="bk-movie-overlay"><button class="bk-pick-btn">Выбрать →</button></div>'
      + '</div>'
      + '<div class="bk-movie-info">'
      + '<div class="bk-movie-title">' + escHtml(m.title||'') + '</div>'
      + '<div class="bk-movie-meta"><span class="bk-rating">⭐ ' + rating + '</span><span>' + year + '</span></div>'
      + '</div></div>';
  }).join('');
}

function escHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function pickMovie(id) {
  selectedMovie = tmdbMovies.find(m => m.id === id);
  if (!selectedMovie) return;
  // BUG FIX: сбрасываем sessionId при выборе нового фильма
  resetBookingSession();
  selectedDate = null;
  selectedTime = null;
  selectedSeats.clear();
  document.querySelectorAll('.bk-movie-card').forEach(c => c.classList.remove('selected'));
  var el = document.getElementById('bkm_' + id);
  if (el) el.classList.add('selected');
  setTimeout(() => goStep(2), 200);
}

async function autoSelectMovie(id) {
  const found = tmdbMovies.find(m => m.id === id);
  if (found) { selectedMovie = found; goStep(2); return; }
  try {
    selectedMovie = await bkFetchJson('/api/movies/details/' + id);
    var w = setInterval(() => {
      if (document.getElementById('bkMoviesGrid').children.length) { clearInterval(w); goStep(2); }
    }, 300);
  } catch(e) {}
}

// ============ STEP 2: SESSION ============
function buildStep2() {
  if (!selectedMovie) return;
  renderSelectedMovieCard();
  renderDates();
  renderSessions();
  renderHalls();
  checkStep2Complete();
}

function renderSelectedMovieCard() {
  const m = selectedMovie;
  const img = m.poster_path ? BK_IMG + 'w185' + m.poster_path : '';
  const year = (m.release_date||'').slice(0,4);
  document.getElementById('selectedMovieCard').innerHTML =
    '<div class="bk-sel-card">'
    + (img ? '<img src="' + img + '" alt="' + escHtml(m.title) + '"/>' : '<div class="bk-no-poster sm">🎬</div>')
    + '<div class="bk-sel-info">'
    + '<h2>' + escHtml(m.title||'Фильм') + '</h2>'
    + '<div class="bk-sel-meta">'
    + '<span>⭐ ' + (m.vote_average?.toFixed(1)||'?') + '</span>'
    + '<span>' + year + '</span>'
    + (m.runtime ? '<span>' + m.runtime + ' мин</span>' : '')
    + '</div>'
    + '<p>' + escHtml((m.overview||'').slice(0,130)) + (m.overview?.length>130?'...':'') + '</p>'
    + '</div></div>';
}

function renderDates() {
  const today = new Date();
  const days  = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
  const months= ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
  var html = '';
  for (var i = 0; i < 7; i++) {
    const d = new Date(today); d.setDate(today.getDate() + i);
    const key = d.toISOString().slice(0,10);
    const lbl = i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : days[d.getDay()];
    // BUG FIX: передаём key аргументом, не через глобальный event
    html += '<div class="bk-date-btn' + (selectedDate===key?' active':'') + '" onclick="pickDate(\'' + key + '\', this)">'
      + '<span class="bk-date-day">' + lbl + '</span>'
      + '<span class="bk-date-num">' + d.getDate() + ' ' + months[d.getMonth()] + '</span>'
      + '</div>';
  }
  document.getElementById('dateList').innerHTML = html;
}

function pickDate(key, el) {
  // BUG FIX: сбрасываем sessionId при смене даты (старый hold уже не актуален)
  if (selectedDate !== key) {
    resetBookingSession();
    selectedSeats.clear();
  }
  selectedDate = key;
  selectedTime = null;
  document.querySelectorAll('.bk-date-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  renderSessions();
  document.getElementById('continueToSeats').disabled = true;
}

function renderSessions() {
  // BUG FIX: убран Math.random() для имитации занятости — места менялись
  // при каждом ре-рендере. Теперь все сеансы доступны, реальная занятость
  // загружается с сервера на шаге 3 (generateSeats).
  document.getElementById('sessionList').innerHTML = SESSION_TIMES.map(t => {
    return '<div class="bk-session-btn' + (selectedTime===t?' active':'') + '" '
      + 'onclick="pickTime(\'' + t + '\', this)">'
      + '<span class="bk-session-time">' + t + '</span>'
      + '</div>';
  }).join('');
}

function pickTime(t, el) {
  // BUG FIX: сбрасываем sessionId при смене времени
  if (selectedTime !== t) {
    resetBookingSession();
    selectedSeats.clear();
  }
  selectedTime = t;
  // BUG FIX: передаём el аргументом вместо глобального event.currentTarget
  document.querySelectorAll('.bk-session-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  checkStep2Complete();
}

function renderHalls() {
  document.getElementById('hallList').innerHTML = HALLS.map(h =>
    '<div class="bk-hall-btn' + (selectedHall && selectedHall.id===h.id?' active':'') + '" onclick="pickHall(\'' + h.id + '\', this)">'
    + '<span class="bk-hall-icon">' + h.icon + '</span>'
    + '<div class="bk-hall-info">'
    + '<strong>' + h.name + '</strong>'
    + '<span>' + (h.extra ? '+' + h.extra + ' сом к цене' : 'Базовая цена') + '</span>'
    + '<small>' + h.seats + ' мест</small>'
    + '</div></div>'
  ).join('');
  if (!selectedHall) {
    selectedHall = HALLS[0];
    document.querySelector('.bk-hall-btn').classList.add('active');
  }
}

function pickHall(id, el) {
  var newHall = HALLS.find(h => h.id === id);
  // BUG FIX: сбрасываем sessionId при смене зала
  if (!selectedHall || selectedHall.id !== id) {
    resetBookingSession();
    selectedSeats.clear();
  }
  selectedHall = newHall;
  // BUG FIX: передаём el аргументом вместо глобального event.currentTarget
  document.querySelectorAll('.bk-hall-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  checkStep2Complete();
}

function checkStep2Complete() {
  document.getElementById('continueToSeats').disabled = !(selectedDate && selectedTime && selectedHall);
}

// ============ STEP 3: SEATS ============
async function buildStep3() {
  // Apply hall surcharge to prices
  var extra = selectedHall ? selectedHall.extra : 0;
  currentPrices = {
    standard: TICKET_PRICES.standard + extra,
    vip:      TICKET_PRICES.vip + extra,
    child:    TICKET_PRICES.child + extra
  };
  var fmt = function(n) { return n.toLocaleString('ru-RU'); };
  document.getElementById('tpStandard').textContent = fmt(currentPrices.standard) + ' сом';
  document.getElementById('tpVip').textContent       = fmt(currentPrices.vip)      + ' сом';
  document.getElementById('tpChild').textContent     = fmt(currentPrices.child)    + ' сом';

  renderHallMovieBar();
  renderSummarySessionInfo();
  await generateSeats();
  renderSeatsGrid();
  selectedSeats.clear();
  updateSummary();
}

function renderHallMovieBar() {
  var m = selectedMovie;
  var bgStyle = m && m.backdrop_path ? 'background-image:url(\'' + BK_IMG + 'w780' + m.backdrop_path + '\')' : '';
  document.getElementById('hallMovieBar').innerHTML =
    '<div class="hall-bar-inner" style="' + bgStyle + '">'
    + '<div class="hall-bar-overlay"></div>'
    + '<div class="hall-bar-text">'
    + '<strong>' + escHtml(m ? m.title : '') + '</strong>'
    + '<span>' + (selectedHall?selectedHall.icon+' '+selectedHall.name:'') + ' · '
    + (selectedDate ? new Date(selectedDate).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}) : '')
    + ' · ' + (selectedTime||'') + '</span>'
    + '</div></div>';
}

function renderSummarySessionInfo() {
  var m = selectedMovie;
  var img = m && m.poster_path ? '<img src="' + BK_IMG + 'w92' + m.poster_path + '" alt=""/>' : '';
  document.getElementById('summarySessionInfo').innerHTML =
    '<div class="sum-sess">' + img
    + '<div><strong>' + escHtml(m?m.title:'') + '</strong>'
    + '<span>' + (selectedHall?selectedHall.icon+' '+selectedHall.name:'') + '</span>'
    + '<span>📅 ' + (selectedDate ? new Date(selectedDate).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}) : '') + ' · ' + (selectedTime||'') + '</span>'
    + '</div></div>';
}

async function generateSeats() {
  seatsData = {};
  var seatStatuses = {};
  try {
    const query = '?movieId=' + encodeURIComponent(selectedMovie.id)
      + '&date=' + encodeURIComponent(selectedDate)
      + '&time=' + encodeURIComponent(selectedTime)
      + '&hall=' + encodeURIComponent(selectedHall.id);
    const data = await bkFetchJson('/api/bookings/seats' + query);
    (data.seats || []).forEach(function(item) {
      seatStatuses[item.seatId] = item.status;
    });
  } catch (e) {
    showToast('Не удалось загрузить актуальные места');
  }
  for (var row = 1; row <= HALL_ROWS; row++) {
    for (var col = 1; col <= HALL_COLS; col++) {
      var id = row + '-' + col;
      var zone = VIP_ROWS.indexOf(row) >= 0 ? 'vip' : CHILD_ROWS.indexOf(row) >= 0 ? 'child' : 'standard';
      var status = seatStatuses[id] === 'sold' || seatStatuses[id] === 'held' ? 'sold' : 'available';
      seatsData[id] = { row:row, col:col, zone:zone, status: status };
    }
  }
}

function renderSeatsGrid() {
  var grid = document.getElementById('seatsGrid');
  grid.innerHTML = '';

  // Column numbers header
  var hdr = document.createElement('div');
  hdr.className = 'seats-col-header';
  hdr.innerHTML = '<span></span>' + Array.from({length:HALL_COLS},(_,i)=>'<span class="col-label-top">'+(i+1)+'</span>').join('');
  grid.appendChild(hdr);

  for (var row = 1; row <= HALL_ROWS; row++) {
    // Zone separator before VIP zone
    if (row === VIP_ROWS[0]) {
      var sep = document.createElement('div');
      sep.className = 'zone-separator vip';
      sep.innerHTML = '<span>── 👑 VIP зона ──</span>';
      grid.appendChild(sep);
    }
    if (row === CHILD_ROWS[CHILD_ROWS.length-1] + 1) {
      var sep2 = document.createElement('div');
      sep2.className = 'zone-separator';
      sep2.innerHTML = '<span>── Стандарт ──</span>';
      grid.appendChild(sep2);
    }

    var rowEl = document.createElement('div');
    rowEl.className = 'seats-row';

    // Row number left
    var lbl = document.createElement('span');
    lbl.className = 'row-num';
    lbl.textContent = row;
    rowEl.appendChild(lbl);

    for (var col = 1; col <= HALL_COLS; col++) {
      var sid = row + '-' + col;
      var s = seatsData[sid];
      var btn = document.createElement('button');
      btn.className = 'seat ' + s.status + ' seat-' + s.zone;
      btn.id = sid;
      if (selectedSeats.has(sid)) btn.classList.add('selected');
      btn.title = 'Ряд ' + row + ' · Место ' + col + ' · ' + zoneLabel(s.zone);
      btn.setAttribute('data-sid', sid);
      btn.onclick = (function(id){ return function(){ toggleSeat(id); }; })(sid);
      rowEl.appendChild(btn);
    }

    // Row number right
    var lblR = document.createElement('span');
    lblR.className = 'row-num';
    lblR.textContent = row;
    rowEl.appendChild(lblR);

    grid.appendChild(rowEl);
  }
}

function zoneLabel(z) { return z==='vip'?'VIP':z==='child'?'Детский':'Стандарт'; }

function toggleSeat(id) {
  var seat = seatsData[id];
  if (!seat || seat.status === 'sold') { showToast('Место уже занято'); shake(document.getElementById(id)); return; }
  var el = document.getElementById(id);
  if (selectedSeats.has(id)) {
    selectedSeats.delete(id);
    el.classList.remove('selected');
  } else {
    selectedSeats.set(id, currentTicketType);
    el.classList.add('selected', 'seat-pop');
    setTimeout(() => el.classList.remove('seat-pop'), 300);
  }
  updateSummary();
}

function shake(el) {
  if (!el) return;
  el.classList.add('seat-shake');
  setTimeout(() => el.classList.remove('seat-shake'), 400);
}

function selectTicketType(btn, type) {
  document.querySelectorAll('.ticket-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentTicketType = type;
  if (selectedSeats.size > 0) {
    selectedSeats.forEach((v,k) => selectedSeats.set(k, type));
    updateSummary();
    showToast('Тип изменён: ' + zoneLabel(type));
  }
}

function updateSummary() {
  var counts = { standard:0, vip:0, child:0 };
  selectedSeats.forEach(t => counts[t]++);
  var fmt = function(n){ return n.toLocaleString('ru-RU'); };
  document.getElementById('priceStandard').textContent = counts.standard + ' × ' + fmt(currentPrices.standard) + ' = ' + fmt(counts.standard * currentPrices.standard) + ' сом';
  document.getElementById('priceVip').textContent      = counts.vip      + ' × ' + fmt(currentPrices.vip)      + ' = ' + fmt(counts.vip * currentPrices.vip)           + ' сом';
  document.getElementById('priceChild').textContent    = counts.child    + ' × ' + fmt(currentPrices.child)    + ' = ' + fmt(counts.child * currentPrices.child)       + ' сом';
  var total = counts.standard*currentPrices.standard + counts.vip*currentPrices.vip + counts.child*currentPrices.child;
  document.getElementById('totalAmount').textContent = fmt(total) + ' сом';
  renderSeatsList();
  document.getElementById('bookBtn').disabled = selectedSeats.size === 0;
}

async function holdSelectedSeats() {
  try {
    const seats = Array.from(selectedSeats.entries()).map(function(entry) {
      return { seatId: entry[0], type: entry[1] };
    });
    // BUG FIX: передаём JWT-токен для авторизации на backend
    const token = localStorage.getItem('token') || '';
    const response = await fetch(BK_API_BASE + '/api/bookings/hold', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({
        movieId: selectedMovie.id,
        date: selectedDate,
        time: selectedTime,
        hall: selectedHall.id,
        sessionId: getBookingSessionId(),
        seats: seats
      })
    });
    const data = await response.json();
    if (response.status === 401 || response.status === 403) {
      showToast('⚠️ Войдите, чтобы забронировать места');
      showModal('login');
      return false;
    }
    if (!response.ok) {
      if (response.status === 409 && Array.isArray(data.takenSeatIds)) {
        data.takenSeatIds.forEach(function(seatId) {
          selectedSeats.delete(seatId);
          if (seatsData[seatId]) seatsData[seatId].status = 'sold';
        });
        renderSeatsGrid();
        updateSummary();
        showToast('Часть мест уже занята. Выберите другие.');
        return false;
      }
      showToast(data.error || 'Не удалось зафиксировать места');
      return false;
    }
    heldUntil = data.expiresAt || null;
    return true;
  } catch (e) {
    showToast('Ошибка связи при фиксации мест');
    return false;
  }
}

function renderSeatsList() {
  var list = document.getElementById('selectedSeatsList');
  if (selectedSeats.size === 0) { list.innerHTML = '<p class="empty-state">Выберите места на схеме</p>'; return; }
  var sorted = Array.from(selectedSeats.entries()).sort(function(a,b){
    var ar=parseInt(a[0]),br=parseInt(b[0]),ac=parseInt(a[0].split('-')[1]),bc=parseInt(b[0].split('-')[1]);
    return ar!==br?ar-br:ac-bc;
  });
  list.innerHTML = '<div class="seats-list">' + sorted.map(function(e){
    var id=e[0], type=e[1], parts=id.split('-'), r=parts[0], c=parts[1];
    return '<div class="seat-item"><span class="seat-no">Ряд '+r+' · '+c+'</span>'
      +'<span class="seat-type type-'+type+'">'+zoneLabel(type)+'</span>'
      +'<span class="seat-price">'+currentPrices[type].toLocaleString('ru-RU')+' сом</span>'
      +'<button class="seat-remove" onclick="removeSeat(\''+id+'\')">✕</button></div>';
  }).join('') + '</div>';
}

function removeSeat(id) {
  selectedSeats.delete(id);
  var el = document.getElementById(id);
  if (el) el.classList.remove('selected');
  updateSummary();
}

function resetBooking(silent) {
  selectedSeats.clear();
  document.querySelectorAll('.seat.selected').forEach(s => s.classList.remove('selected'));
  updateSummary();
  if (!silent) showToast('Выбор очищен');
}

// ============ STEP 4: PAYMENT ============
function buildStep4() {
  var m = selectedMovie;
  var img = m && m.poster_path ? '<img src="' + BK_IMG + 'w185' + m.poster_path + '" alt=""/>' : '';
  var total = 0;
  selectedSeats.forEach(t => { total += currentPrices[t]; });
  var fmt = function(n){ return n.toLocaleString('ru-RU'); };
  document.getElementById('paymentMovieCard').innerHTML =
    '<div class="pay-movie-row">' + img
    + '<div><strong>' + escHtml(m?m.title:'') + '</strong>'
    + '<span>' + (selectedHall?selectedHall.icon+' '+selectedHall.name:'') + ' · ' + (selectedTime||'') + '</span>'
    + '<span>📅 ' + (selectedDate ? new Date(selectedDate).toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}) : '') + '</span>'
    + '</div></div>';
  var sorted = Array.from(selectedSeats.entries()).sort(function(a,b){var ar=parseInt(a[0]),br=parseInt(b[0]),ac=parseInt(a[0].split('-')[1]),bc=parseInt(b[0].split('-')[1]);return ar!==br?ar-br:ac-bc;});
  document.getElementById('paymentReceipt').innerHTML =
    '<div class="pay-receipt-inner"><h4>Места:</h4><div class="pay-seats-list">'
    + sorted.map(function(e){
        var id=e[0],type=e[1],parts=id.split('-'),r=parts[0],c=parts[1];
        return '<div class="pay-seat-row"><span>Ряд '+r+', место '+c+'</span>'
          +'<span class="seat-type type-'+type+'">'+zoneLabel(type)+'</span>'
          +'<span>'+fmt(currentPrices[type])+' сом</span></div>';
      }).join('')
    + '</div><div class="pay-total-final"><span>Итого:</span><strong>'+fmt(total)+' сом</strong></div></div>';
  document.getElementById('payTotal').textContent = fmt(total) + ' сом';
  if (heldUntil) {
    var holdInfo = document.getElementById('holdInfo');
    if (!holdInfo) {
      var p = document.createElement('p');
      p.id = 'holdInfo';
      p.style.color = '#aaa';
      p.style.marginTop = '8px';
      document.querySelector('.pay-total-row').after(p);
      holdInfo = p;
    }
    holdInfo.textContent = 'Места удерживаются 15 минут.';
  }
}

function selectPayMethod(el, method) {
  document.querySelectorAll('.pay-method').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('cardForm').style.display = method === 'card' ? 'block' : 'none';
  if (method === 'cash') showToast('Оплатите в кассе перед сеансом');
  if (method === 'elsom') showToast('QR-код для оплаты будет показан после бронирования');
}

function fmtCard(inp) {
  var v = inp.value.replace(/\D/g,'').slice(0,16);
  inp.value = v.replace(/(.{4})/g,'$1 ').trim();
  document.getElementById('cvCardNumber').textContent = v.length >= 4 ? '•••• •••• •••• ' + v.slice(-4) : '•••• •••• •••• ••••';
}
function fmtExp(inp) {
  var v = inp.value.replace(/\D/g,'');
  if (v.length >= 2) v = v.slice(0,2) + '/' + v.slice(2,4);
  inp.value = v;
  document.getElementById('cvCardExp').textContent = inp.value || 'MM/YY';
}

// ============ COMPLETE ============
async function completeBooking() {
  if (selectedSeats.size === 0) { showToast('Нет выбранных мест'); return; }
  // BUG FIX: передаём JWT-токен
  const token = localStorage.getItem('token') || '';
  try {
    const response = await fetch(BK_API_BASE + '/api/bookings/confirm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({
        movieId: selectedMovie.id,
        date: selectedDate,
        time: selectedTime,
        hall: selectedHall.id,
        sessionId: getBookingSessionId()
      })
    });
    const data = await response.json();
    if (response.status === 401 || response.status === 403) {
      showToast('⚠️ Войдите, чтобы завершить бронирование');
      showModal('login');
      return;
    }
    if (!response.ok) {
      showToast(data.error || 'Не удалось подтвердить бронь');
      return;
    }
  } catch (e) {
    showToast('Ошибка подтверждения брони');
    return;
  }

  selectedSeats.forEach(function(type, id) {
    seatsData[id].status = 'sold';
    var el = document.getElementById(id);
    if (el) { el.classList.remove('selected'); el.classList.add('sold'); }
  });
  buildTicketCard();
  saveBookingHistory();
  // BUG FIX: сбрасываем sessionId — он использован, новое бронирование должно получить новый
  resetBookingSession();
  goStep(99);
  startCountdown();
}

function buildTicketCard() {
  var m = selectedMovie;
  var total = 0; selectedSeats.forEach(t=>total+=currentPrices[t]);
  var fmt = function(n){return n.toLocaleString('ru-RU');};
  var sorted = Array.from(selectedSeats.entries()).sort(function(a,b){var ar=parseInt(a[0]),br=parseInt(b[0]),ac=parseInt(a[0].split('-')[1]),bc=parseInt(b[0].split('-')[1]);return ar!==br?ar-br:ac-bc;});
  var seatStr = sorted.map(function(e){var p=e[0].split('-');return p[0]+'-'+p[1];}).join(', ');
  var bookingId = 'NS' + Date.now().toString(36).toUpperCase();
  document.getElementById('ticketCard').innerHTML =
    '<div class="ticket-inner">'
    +'<div class="ticket-left">'
    +'<div class="ticket-logo">NUR<span>STREAM</span></div>'
    +'<div class="ticket-movie">' + escHtml(m?m.title:'') + '</div>'
    +'<div class="ticket-details">'
    +'<div><label>Зал</label><strong>' + (selectedHall?selectedHall.icon+' '+selectedHall.name:'') + '</strong></div>'
    +'<div><label>Дата</label><strong>' + (selectedDate?new Date(selectedDate).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):'') + '</strong></div>'
    +'<div><label>Время</label><strong>' + (selectedTime||'') + '</strong></div>'
    +'<div><label>Места</label><strong>' + seatStr + '</strong></div>'
    +'<div><label>Сумма</label><strong style="color:var(--red)">' + fmt(total) + ' сом</strong></div>'
    +'</div></div>'
    +'<div class="ticket-right">'
    +'<div class="ticket-qr-svg">' + buildQRSVG(bookingId) + '</div>'
    +'<div class="ticket-id">' + bookingId + '</div>'
    +'<small>Покажите код на входе</small>'
    +'</div></div>'
    +'<div class="ticket-tear"></div>';
}

function buildQRSVG(seed) {
  var hash = 0;
  for (var i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  var cells = '';
  for (var r = 0; r < 9; r++) {
    for (var c = 0; c < 9; c++) {
      var corner = (r<3&&c<3)||(r<3&&c>5)||(r>5&&c<3);
      var bit = corner ? 1 : ((hash >> ((r*9+c)%32)) & 1);
      if (bit) cells += '<rect x="' + c + '" y="' + r + '" width="1" height="1" fill="white"/>';
    }
  }
  return '<svg width="80" height="80" viewBox="0 0 9 9" style="image-rendering:pixelated;background:#111;border-radius:4px;padding:4px">' + cells + '</svg>';
}

function saveBookingHistory() {
  var total = 0; selectedSeats.forEach(t=>total+=currentPrices[t]);
  var bookings = JSON.parse(localStorage.getItem('ns_bookings')||'[]');
  bookings.unshift({
    id: 'NS'+Date.now().toString(36).toUpperCase(),
    movie: selectedMovie?selectedMovie.title:'',
    date: selectedDate, time: selectedTime,
    hall: selectedHall?selectedHall.name:'',
    seats: Array.from(selectedSeats.keys()),
    total: total, bookedAt: new Date().toISOString()
  });
  localStorage.setItem('ns_bookings', JSON.stringify(bookings.slice(0,20)));
}

function startCountdown() {
  var secs = 15 * 60;
  clearInterval(countdownTimer);
  countdownTimer = setInterval(function() {
    secs--;
    var el = document.getElementById('timerDisplay');
    if (el) {
      el.textContent = String(Math.floor(secs/60)).padStart(2,'0') + ':' + String(secs%60).padStart(2,'0');
      if (secs <= 60) el.style.color = 'var(--red)';
    }
    if (secs <= 0) clearInterval(countdownTimer);
  }, 1000);
}

function bookAgain() {
  selectedMovie=null; selectedDate=null; selectedTime=null; selectedHall=null;
  selectedSeats.clear(); seatsData={}; heldUntil=null; clearInterval(countdownTimer);
  // BUG FIX: сбрасываем sessionId для нового бронирования
  resetBookingSession();
  goStep(1);
}

function setupNavbarScroll() {
  window.addEventListener('scroll', function() {
    var nb = document.getElementById('navbar');
    if (nb) nb.style.background = window.scrollY > 80 ? 'rgba(10,10,15,0.98)' : '';
  });
}
function toggleMenu() { var m=document.getElementById('mobileMenu'); if(m) m.classList.toggle('hidden'); }
function toggleProfile() { var d=document.getElementById('profileDropdown'); if(d) d.classList.toggle('hidden'); }
function handleSearch(v) { if(v.trim()) window.location.href='catalog.html?q='+encodeURIComponent(v); }
