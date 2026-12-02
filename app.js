(() => {
'use strict';
const C = window.CONFIG;
const K = C.storagePrefix || 'bm_';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const store = {
  get(k, d) { try { const v = localStorage.getItem(K + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); return true; } catch (e) { toast('Penyimpanan penuh, pakai gambar lebih kecil'); return false; } },
  del(k) { localStorage.removeItem(K + k); }
};

let site = Object.assign(clone(C.site), store.get('site', {}));
let session = store.get('session', null);
const state = { view: 'dashboard', results: [], idx: -1, q: '', status: 'idle', msg: '', timer: null, draft: null };
const root = $('#app');
const audio = new Audio();
audio.preload = 'none';

/* ---------- Ikon ---------- */
const I = {
  home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  play: '<svg viewBox="0 0 24 24" class="fill"><path d="M7 4l13 8-13 8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" class="fill"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
  next: '<svg viewBox="0 0 24 24" class="fill"><path d="M5 4l10 8-10 8zM17 4h3v16h-3z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" class="fill"><path d="M19 4L9 12l10 8zM4 4h3v16H4z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>',
  cube: '<svg class="cube" viewBox="0 0 24 24"><path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 12l9-5M12 12L3 7M12 12v10"/></svg>'
};

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- Pengguna ---------- */
async function sha(s) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) { return 'p:' + btoa(unescape(encodeURIComponent(s))); }
}
const users = () => store.get('users', []);
const saveUsers = u => store.set('users', u);
const currentUser = () => session ? users().find(u => u.username === session) || null : null;

async function seedOwner() {
  const u = users();
  if (!u.some(x => x.role === 'owner')) {
    u.push({ username: C.owner.username.toLowerCase(), name: C.owner.name || C.owner.username, pass: await sha(C.owner.password), role: 'owner', avatar: '', provider: 'manual' });
    saveUsers(u);
  }
}
function login(username) { session = username; store.set('session', username); render(); }
function logout() { session = null; store.del('session'); audio.pause(); state.idx = -1; render(); }

async function updateUser(patch) {
  const us = users();
  const i = us.findIndex(u => u.username === session);
  if (i < 0) return;
  if (patch.username && patch.username !== session && us.some(u => u.username === patch.username)) { toast('Username sudah dipakai'); return false; }
  Object.assign(us[i], patch);
  saveUsers(us);
  if (patch.username) { session = patch.username; store.set('session', session); }
  return true;
}

/* ---------- Util ---------- */
function brandHTML() {
  const logo = site.logo ? `<img class="logo" src="${esc(site.logo)}" alt="">` : I.cube;
  return `${logo}<h1><span class="a">${esc(site.nameA)}</span><span class="b">${esc(site.nameB)}</span></h1>`;
}
function pwField(id, ph) {
  return `<div class="pw"><input type="password" id="${id}" placeholder="${ph}" autocomplete="off"><button type="button" class="eye" data-eye aria-label="Lihat password">${I.eye}</button></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-eye]');
  if (!b) return;
  const inp = b.previousElementSibling;
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  b.innerHTML = show ? I.eyeoff : I.eye;
});
function fileToDataURL(file, max) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = rej;
    r.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
function getPath(o, path) { return path.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, path, val) {
  const p = path.split('.'); let t = o;
  for (let i = 0; i < p.length - 1; i++) t = t[p[i]];
  t[p[p.length - 1]] = val;
}

/* ---------- Auth ---------- */
function renderAuth() {
  document.title = site.nameA + ' ' + site.nameB;
  let mode = 'login';
  root.innerHTML = `<div class="authwrap"><div class="card auth">
    <div class="brand center">${brandHTML()}</div>
    <div class="tabs"><button class="tab on" data-m="login">Masuk</button><button class="tab" data-m="register">Daftar</button></div>
    <form id="af" autocomplete="off">
      <label>Username</label><input id="un" autocapitalize="none" placeholder="username">
      <div class="reg" hidden><label>Nama tampilan</label><input id="nm" placeholder="nama kamu"></div>
      <label>Password</label>${pwField('pw', 'password')}
      <div class="reg" hidden><label>Ulangi password</label>${pwField('pw2', 'ulangi password')}</div>
      <p class="err" id="err"></p>
      <button class="btn dark wide" id="sub" type="submit">Masuk</button>
    </form>
    <div class="or">atau</div>
    <div id="gbtn"></div>
  </div></div>`;
  root.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    mode = t.dataset.m;
    root.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t));
    root.querySelectorAll('.reg').forEach(r => r.hidden = mode !== 'register');
    $('#sub').textContent = mode === 'login' ? 'Masuk' : 'Buat akun';
    $('#err').textContent = '';
  });
  $('#af').onsubmit = async e => {
    e.preventDefault();
    const err = $('#err'); err.textContent = '';
    const un = $('#un').value.trim().toLowerCase();
    const pw = $('#pw').value;
    if (!un || !pw) { err.textContent = 'Isi username dan password'; return; }
    const us = users();
    if (mode === 'login') {
      const u = us.find(x => x.username === un);
      if (!u || !u.pass || u.pass !== await sha(pw)) { err.textContent = 'Username atau password salah'; return; }
      login(u.username);
    } else {
      if (!/^[a-z0-9_.]{3,20}$/.test(un)) { err.textContent = 'Username 3-20 karakter: huruf, angka, _ atau .'; return; }
      if (pw.length < (C.minPassword || 4)) { err.textContent = `Password minimal ${C.minPassword || 4} karakter`; return; }
      if (pw !== $('#pw2').value) { err.textContent = 'Password tidak sama'; return; }
      if (us.some(x => x.username === un)) { err.textContent = 'Username sudah dipakai'; return; }
      us.push({ username: un, name: $('#nm').value.trim() || un, pass: await sha(pw), role: 'user', avatar: '', provider: 'manual' });
      saveUsers(us);
      login(un);
    }
  };
  initGoogle(0);
}
function initGoogle(n) {
  const box = $('#gbtn');
  if (!box) return;
  if (!C.google.clientId) {
    box.innerHTML = '<button type="button" class="btn wide" style="margin:0" id="gfake">Lanjut dengan Google</button>';
    $('#gfake').onclick = () => toast('Isi google.clientId di config.js dulu');
    return;
  }
  if (!(window.google && google.accounts && google.accounts.id)) { if (n < 20) setTimeout(() => initGoogle(n + 1), 400); return; }
  google.accounts.id.initialize({ client_id: C.google.clientId, callback: onGoogle });
  google.accounts.id.renderButton(box, { theme: 'filled_black', size: 'large', text: 'continue_with', width: Math.min(box.clientWidth || 300, 400) });
}
async function onGoogle(resp) {
  try {
    const b64 = resp.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const p = JSON.parse(decodeURIComponent(escape(atob(b64))));
    const us = users();
    let u = us.find(x => x.googleId === p.sub);
    if (!u) {
      let base = (p.email || 'user').split('@')[0].toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 16) || 'user';
      let name = base, i = 1;
      while (us.some(x => x.username === name)) name = base + (i++);
      u = { username: name, name: p.name || name, pass: '', role: 'user', avatar: p.picture || '', provider: 'google', googleId: p.sub, email: p.email };
      us.push(u); saveUsers(us);
    }
    login(u.username);
  } catch (e) { toast('Login Google gagal'); }
}

/* ---------- Kerangka aplikasi ---------- */
function render() {
  clearInterval(state.timer);
  document.title = site.nameA + ' ' + site.nameB;
  if (!currentUser()) { session = null; renderAuth(); return; }
  root.innerHTML = `<div class="shell"><main id="view"></main><div id="player" class="player" hidden></div>
    <nav class="nav">
      <button class="nbtn" data-v="dashboard">${I.home}Dashboard</button>
      <button class="nbtn" data-v="search">${I.search}Search</button>
      <button class="nbtn" data-v="account">${I.user}Account</button>
    </nav></div>`;
  root.querySelectorAll('.nbtn').forEach(b => b.onclick = () => go(b.dataset.v));
  drawView(); drawPlayer();
}
function go(v) { state.view = v; if (v !== 'admin') state.draft = null; drawView(); window.scrollTo(0, 0); }
function drawView() {
  clearInterval(state.timer);
  const v = $('#view'); if (!v) return;
  ({ dashboard: viewDash, search: viewSearch, account: viewAccount, admin: viewAdmin }[state.view] || viewDash)(v);
  const tab = state.view === 'admin' ? 'account' : state.view;
  root.querySelectorAll('.nbtn').forEach(b => b.classList.toggle('on', b.dataset.v === tab));
}

/* ---------- Dashboard ---------- */
function viewDash(v) {
  const t = esc(site.ticker);
  const group = `<div>${Array(4).fill(`<span>${t}</span>`).join('')}</div>`;
  v.innerHTML = `
    <div class="ticker"><div class="track">${group}${group}</div></div>
    <header class="brand">${brandHTML()}</header>
    <section class="banners" id="bns">${site.banners.map(b => `
      <div class="bslide"><div class="bn"${b.img ? ` style="background-image:url('${esc(b.img)}')"` : ''}>
        <span class="c tl"></span><span class="c tr"></span><span class="c bl"></span><span class="c br"></span>
        <div class="shade"></div><div class="txt"><b>${esc(b.title)}</b><small>${esc(b.sub)}</small></div>
      </div></div>`).join('')}</section>
    <div class="dots" id="dots">${site.banners.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <div class="pad"><h2 class="sec">Kategori musik</h2>
      <div class="genres">${site.genres.map(g => `<button class="gcard" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
    </div>`;
  v.querySelectorAll('.gcard').forEach(b => b.onclick = () => { state.q = b.dataset.g; go('search'); doSearch(b.dataset.g); });

  const bns = $('#bns'), dots = [...v.querySelectorAll('#dots i')];
  let cur = 0;
  bns.addEventListener('scroll', () => {
    cur = Math.round(bns.scrollLeft / bns.clientWidth);
    dots.forEach((d, i) => d.classList.toggle('on', i === cur));
  }, { passive: true });
  if (site.banners.length > 1) {
    state.timer = setInterval(() => {
      cur = (cur + 1) % site.banners.length;
      bns.scrollTo({ left: cur * bns.clientWidth, behavior: 'smooth' });
    }, 4200);
  }
}

/* ---------- Search ---------- */
const hist = () => store.get('hist', []);
function viewSearch(v) {
  v.innerHTML = `<div class="pad"><h2 class="sec">Cari musik</h2>
    <div class="searchbar"><input id="q" type="search" placeholder="Cari lagu atau artis" autocomplete="off" value="${esc(state.q)}">
    <button class="btn dark sbtn" id="go" aria-label="Cari">${I.search}</button></div>
    <div id="sug" class="sug" hidden></div><div id="res" style="margin-top:22px"></div></div>`;
  const q = $('#q');
  q.addEventListener('focus', drawSug);
  q.addEventListener('input', drawSug);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { q.blur(); doSearch(q.value); } });
  $('#go').onclick = () => doSearch(q.value);
  drawRes();
  if (state.status === 'idle') drawSug();
}
function drawSug() {
  const box = $('#sug'), q = $('#q'); if (!box || !q) return;
  const val = q.value.trim().toLowerCase();
  const items = hist().filter(h => !val || h.toLowerCase().includes(val)).slice(0, 6).map(t => ({ t, h: true }));
  [...site.suggestions, ...site.genres]
    .filter(s => (!val || s.toLowerCase().includes(val)) && !items.some(i => i.t.toLowerCase() === s.toLowerCase()))
    .slice(0, val ? 4 : 5).forEach(t => items.push({ t, h: false }));
  box.innerHTML = items.map((it, i) => `<div class="srow" data-i="${i}"><span>${it.h ? I.clock : I.search}</span>
    <span class="st">${esc(it.t)}</span>${it.h ? `<button class="sx" data-del="${i}" aria-label="Hapus riwayat">${I.x}</button>` : ''}</div>`).join('');
  box.hidden = !items.length;
  box.querySelectorAll('.srow').forEach(r => r.onclick = e => {
    const it = items[+r.dataset.i];
    if (e.target.closest('[data-del]')) {
      store.set('hist', hist().filter(h => h !== it.t));
      drawSug(); return;
    }
    q.value = it.t; doSearch(it.t);
  });
}

/* ---------- Pencarian & pembacaan API ---------- */
function pick(o, keys) {
  for (const k of keys) {
    let v = getPath(o, k);
    if (Array.isArray(v)) v = v.map(x => (x && typeof x === 'object' ? (x.name || x.title || '') : x)).filter(Boolean).join(', ');
    if (v != null && v !== '' && typeof v !== 'object') return String(v);
  }
  return '';
}
function findArray(o, depth = 0) {
  if (Array.isArray(o)) return o.length && typeof o[0] === 'object' ? o : [];
  if (o && typeof o === 'object' && depth < 4) {
    for (const k of ['results', 'result', 'items', 'tracks', 'songs', 'data', 'list']) {
      if (o[k] != null) { const r = findArray(o[k], depth + 1); if (r.length) return r; }
    }
    for (const k of Object.keys(o)) { const r = findArray(o[k], depth + 1); if (r.length) return r; }
  }
  return [];
}
function deepAudio(o) {
  if (!o) return '';
  if (typeof o === 'string') return /^https?:\/\//.test(o) && /\.(mp3|m4a|aac|opus|webm|ogg|wav)(\?|$)|googlevideo|audio/i.test(o) ? o : '';
  if (typeof o === 'object') {
    for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string' && /audio|stream|mp3|download|play/i.test(k) && /^https?:\/\//.test(v)) return v; }
    for (const k of Object.keys(o)) { const r = deepAudio(o[k]); if (r) return r; }
  }
  return '';
}
function apiURL(params) {
  const full = C.api.base + '?' + new URLSearchParams(params).toString();
  return C.api.proxy ? C.api.proxy + encodeURIComponent(full) : full;
}
async function apiGet(params) {
  const r = await fetch(apiURL(params));
  if (!r.ok) throw new Error('Server membalas ' + r.status);
  const j = await r.json();
  const d = j && j.data;
  if (d && d.status === false && d.message) throw new Error(d.message);
  return j;
}
function toTrack(it) {
  const f = C.api.fields;
  return { title: pick(it, f.title) || 'Tanpa judul', artist: pick(it, f.artist), cover: pick(it, f.cover),
    audio: pick(it, f.audio), link: pick(it, f.link), id: pick(it, f.id) };
}
async function doSearch(query) {
  query = (query || '').trim();
  if (!query) { toast('Ketik judul lagu dulu'); return; }
  state.q = query;
  store.set('hist', [query, ...hist().filter(h => h.toLowerCase() !== query.toLowerCase())].slice(0, 15));
  state.status = 'loading';
  const q = $('#q'); if (q) q.value = query;
  const sug = $('#sug'); if (sug) sug.hidden = true;
  drawRes();
  try {
    const j = await apiGet({ [C.api.queryParam]: query });
    if (state.q !== query) return;
    state.results = findArray(j).map(toTrack);
    state.status = state.results.length ? 'done' : 'empty';
  } catch (e) {
    state.status = 'error'; state.msg = e.message || 'Gagal terhubung ke API';
  }
  drawRes();
}
function drawRes() {
  const box = $('#res'); if (!box) return;
  if (state.status === 'loading') { box.innerHTML = '<div class="skel"></div>'.repeat(4); return; }
  if (state.status === 'error') { box.innerHTML = `<p class="empty">${esc(state.msg)}<br>Cek koneksi atau pengaturan api di config.js</p>`; return; }
  if (state.status === 'empty') { box.innerHTML = '<p class="empty">Lagu tidak ditemukan. Coba kata kunci lain.</p>'; return; }
  if (state.status !== 'done') { box.innerHTML = ''; return; }
  box.innerHTML = state.results.map((t, i) => `<div class="trk" data-i="${i}">
    ${t.cover ? `<img class="cv" src="${esc(t.cover)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<div class="cv"></div>'}
    <div class="tm"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>
    <button class="btn play" data-play="${i}" aria-label="Putar">${I.play}</button></div>`).join('');
  box.querySelectorAll('[data-play]').forEach(b => b.onclick = () => playTrack(+b.dataset.play));
  markNow();
}
function markNow() {
  document.querySelectorAll('.trk').forEach(r => {
    const on = +r.dataset.i === state.idx;
    r.classList.toggle('now', on);
    const b = r.querySelector('.play'); if (b) b.innerHTML = on && !audio.paused ? I.pause : I.play;
  });
}

/* ---------- Player ---------- */
async function playTrack(i) {
  const t = state.results[i]; if (!t) return;
  if (i === state.idx && audio.src) { audio.paused ? audio.play() : audio.pause(); return; }
  state.idx = i; drawPlayer(); markNow();
  $('#pt').textContent = t.title; $('#pa').textContent = 'Memuat audio...';
  try {
    if (!t.audio) {
      const ref = t.link || t.id;
      const qs = (t.title + ' ' + t.artist).trim();
      // API selalu butuh `query`, jadi setiap percobaan menyertakannya
      const tries = [];
      if (ref) tries.push({ [C.api.queryParam]: qs, [C.api.playParam]: ref });
      if (t.id) tries.push({ [C.api.queryParam]: qs, id: t.id }, { [C.api.queryParam]: qs, mode: 'audio', id: t.id });
      if (ref) tries.push({ [C.api.queryParam]: qs, mode: 'audio', [C.api.playParam]: ref });
      tries.push({ [C.api.queryParam]: qs });
      for (const p of tries) {
        try { t.audio = deepAudio(await apiGet(p)); } catch (e) { /* coba parameter berikutnya */ }
        if (t.audio) break;
      }
      if (!t.audio) throw new Error('Audio tidak ditemukan untuk lagu ini');
    }
    if (state.idx !== i) return;
    audio.src = t.audio;
    await audio.play();
    $('#pa').textContent = t.artist;
  } catch (e) {
    toast(e.message || 'Gagal memutar lagu');
    if (state.idx === i) $('#pa').textContent = 'Gagal memuat';
  }
}
function step(d) {
  const n = state.results.length; if (!n) return;
  state.idx = -1; audio.removeAttribute('src');
  playTrack((Math.max(state.idx, 0) + d + n) % n);
}
let lastIdx = -1;
function drawPlayer() {
  const p = $('#player'); if (!p) return;
  const t = state.results[state.idx];
  if (!t) { p.hidden = true; return; }
  p.hidden = false;
  p.innerHTML = `<div class="prow">
    ${t.cover ? `<img src="${esc(t.cover)}" alt="">` : '<div class="ph"></div>'}
    <div class="pi"><b id="pt">${esc(t.title)}</b><small id="pa">${esc(t.artist)}</small></div>
    <button class="pbtn" id="pv" aria-label="Sebelumnya">${I.prev}</button>
    <button class="pbtn main" id="pp" aria-label="Putar atau jeda">${audio.paused ? I.play : I.pause}</button>
    <button class="pbtn" id="pn" aria-label="Berikutnya">${I.next}</button></div>
    <div class="seek"><span id="tc">0:00</span><input type="range" id="sk" min="0" max="1000" value="0"><span id="td">0:00</span></div>`;
  $('#pp').onclick = () => audio.paused ? audio.play() : audio.pause();
  $('#pv').onclick = () => { const n = state.results.length; lastIdx = state.idx; state.idx = -1; audio.removeAttribute('src'); playTrack((lastIdx - 1 + n) % n); };
  $('#pn').onclick = () => { const n = state.results.length; lastIdx = state.idx; state.idx = -1; audio.removeAttribute('src'); playTrack((lastIdx + 1) % n); };
  $('#sk').oninput = e => { if (audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration; };
}
const fmt = s => (isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00');
audio.addEventListener('timeupdate', () => {
  const sk = $('#sk'); if (!sk || !audio.duration) return;
  sk.value = audio.currentTime / audio.duration * 1000;
  $('#tc').textContent = fmt(audio.currentTime); $('#td').textContent = fmt(audio.duration);
});
['play', 'pause'].forEach(ev => audio.addEventListener(ev, () => {
  const pp = $('#pp'); if (pp) pp.innerHTML = audio.paused ? I.play : I.pause;
  markNow();
}));
audio.addEventListener('ended', () => { const n = state.results.length; if (!n) return; const k = state.idx; state.idx = -1; audio.removeAttribute('src'); playTrack((k + 1) % n); });
audio.addEventListener('error', () => { if (audio.src) toast('Audio gagal dimuat'); });

/* ---------- Account ---------- */
function avatarHTML(u) {
  return u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : esc((u.name || u.username)[0].toUpperCase());
}
function viewAccount(v) {
  const me = currentUser();
  v.innerHTML = `<div class="pad"><h2 class="sec">Account</h2>
    <div class="card prof">
      <label class="avatar" for="avf" style="margin:0">${avatarHTML(me)}<span class="edit">Ganti foto</span></label>
      <input type="file" id="avf" accept="image/*" hidden>
      <div><b>${esc(me.name)}</b><small>@${esc(me.username)} • ${me.role === 'owner' ? 'Owner' : 'User'}</small></div>
    </div>
    <div class="card"><h3>Profil</h3>
      <label>Username</label><input id="nu" value="${esc(me.username)}" autocapitalize="none">
      <label>Nama tampilan</label><input id="nn" value="${esc(me.name)}">
      <button class="btn wide" id="sp">Simpan profil</button></div>
    ${me.provider === 'google' ? '' : `<div class="card"><h3>Ganti password</h3>
      <label>Password lama</label>${pwField('po', 'password lama')}
      <label>Password baru</label>${pwField('pn1', 'password baru')}
      <p class="err" id="perr"></p>
      <button class="btn wide" id="sw" style="margin-top:6px">Ganti password</button></div>`}
    ${me.role === 'owner' ? `<button class="btn dark wide" id="adm">Admin Panel</button>` : ''}
    <button class="btn wide" id="out">Keluar</button></div>`;
  $('#avf').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { await updateUser({ avatar: await fileToDataURL(f, 200) }); viewAccount(v); toast('Foto profil diganti'); } catch (er) { toast('Gambar tidak bisa dibaca'); }
  };
  $('#sp').onclick = async () => {
    const un = $('#nu').value.trim().toLowerCase(), nm = $('#nn').value.trim();
    if (!/^[a-z0-9_.]{3,20}$/.test(un)) { toast('Username 3-20 karakter: huruf, angka, _ atau .'); return; }
    if (await updateUser({ username: un, name: nm || un })) { viewAccount(v); toast('Profil disimpan'); }
  };
  if ($('#sw')) $('#sw').onclick = async () => {
    const err = $('#perr'); err.textContent = '';
    const o = $('#po').value, n = $('#pn1').value;
    if (me.pass !== await sha(o)) { err.textContent = 'Password lama salah'; return; }
    if (n.length < (C.minPassword || 4)) { err.textContent = `Password baru minimal ${C.minPassword || 4} karakter`; return; }
    await updateUser({ pass: await sha(n) });
    $('#po').value = ''; $('#pn1').value = ''; toast('Password diganti');
  };
  if ($('#adm')) $('#adm').onclick = () => go('admin');
  $('#out').onclick = logout;
}

/* ---------- Admin panel ---------- */
function viewAdmin(v) {
  const me = currentUser();
  if (!me || me.role !== 'owner') { go('account'); return; }
  const d = state.draft || (state.draft = clone(site));
  const show = s => (s && s.startsWith('data:') ? '(gambar diunggah)' : s || '');
  const imgField = (path, label) => `<label>${label}</label>
    <input data-k="${path}" value="${esc(show(getPath(d, path)))}" placeholder="URL gambar (atau unggah di bawah)">
    <input type="file" data-file="${path}" accept="image/*" style="border-width:2px;margin-top:6px">`;
  v.innerHTML = `<div class="pad"><h2 class="sec">Admin panel</h2>
    <div class="card"><h3>Identitas web</h3>
      <div class="row2"><div><label>Nama depan</label><input data-k="nameA" value="${esc(d.nameA)}"></div>
      <div><label>Nama belakang</label><input data-k="nameB" value="${esc(d.nameB)}"></div></div>
      ${imgField('logo', 'Logo web')}</div>
    <div class="card"><h3>Strip berjalan</h3><textarea data-k="ticker">${esc(d.ticker)}</textarea></div>
    <div class="card"><h3>Banner</h3>
      ${d.banners.map((b, i) => `<div class="bedit"><b>Banner ${i + 1}</b>
        <label>Judul</label><input data-k="banners.${i}.title" value="${esc(b.title)}">
        <label>Teks kecil</label><input data-k="banners.${i}.sub" value="${esc(b.sub)}">
        ${imgField(`banners.${i}.img`, 'Gambar')}
        <button class="btn rm" data-rm="${i}">Hapus banner</button></div>`).join('')}
      <button class="btn" id="addb">Tambah banner</button></div>
    <div class="card"><h3>Kategori musik</h3><label>Pisahkan dengan koma</label>
      <textarea data-k="genres" data-list>${esc(d.genres.join(', '))}</textarea>
      <h3 style="margin-top:16px">Saran pencarian</h3><label>Pisahkan dengan koma</label>
      <textarea data-k="suggestions" data-list>${esc(d.suggestions.join(', '))}</textarea></div>
    <button class="btn dark wide" id="asave">Simpan perubahan</button>
    <button class="btn wide" id="acopy">Salin config.js</button>
    <button class="btn wide" id="areset">Kembalikan ke config.js</button>
    <button class="btn wide" id="aback">Kembali</button></div>`;

  v.oninput = e => {
    const k = e.target.dataset && e.target.dataset.k; if (!k) return;
    if (e.target.value === '(gambar diunggah)') return;
    setPath(d, k, e.target.hasAttribute('data-list') ? e.target.value.split(',').map(s => s.trim()).filter(Boolean) : e.target.value);
  };
  v.onchange = async e => {
    const path = e.target.dataset && e.target.dataset.file; if (!path || !e.target.files[0]) return;
    try {
      setPath(d, path, await fileToDataURL(e.target.files[0], path === 'logo' ? 200 : 900));
      const y = window.scrollY; viewAdmin(v); window.scrollTo(0, y);
    } catch (er) { toast('Gambar tidak bisa dibaca'); }
  };
  v.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { d.banners.splice(+b.dataset.rm, 1); viewAdmin(v); });
  $('#addb').onclick = () => { d.banners.push({ title: 'Banner baru', sub: '', img: '' }); viewAdmin(v); };
  $('#asave').onclick = () => {
    if (!d.nameA.trim() && !d.nameB.trim()) { toast('Nama web tidak boleh kosong'); return; }
    if (store.set('site', d)) { site = clone(d); toast('Perubahan disimpan'); }
  };
  $('#areset').onclick = () => { store.del('site'); site = clone(C.site); state.draft = null; viewAdmin(v); toast('Dikembalikan ke config.js'); };
  $('#acopy').onclick = async () => {
    try { await navigator.clipboard.writeText('site: ' + JSON.stringify(d, null, 2)); toast('Disalin, tempel ke config.js'); }
    catch (er) { toast('Browser tidak mengizinkan menyalin'); }
  };
  $('#aback').onclick = () => go('account');
}

/* ---------- Mulai ---------- */
seedOwner().then(render);
})();
