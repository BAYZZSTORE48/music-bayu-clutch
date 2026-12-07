// Ikon robot, tombol Manga, dan statistik waktu pemakaian
(() => {
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
I.chat = svg('<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M2 13v3M22 13v3M9 17h6"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/>');
const book = svg('<path d="M12 6C10 4 6 4 3 5v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14"/>');
document.head.insertAdjacentHTML('beforeend', `<style>.hi{grid-template-columns:88px 1fr 88px}.hbw{display:flex;gap:6px;justify-content:flex-end}
#mg{position:fixed;inset:0;z-index:45;background:#fff;color:#000;overflow:auto}.mgg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.mgc{cursor:pointer;font-size:.75rem;font-weight:bold;overflow-wrap:anywhere}.mgc img{width:100%;aspect-ratio:3/4;object-fit:cover;border:2px solid #000;border-radius:12px}.mgp{display:block;width:100%}</style>`);

const oh = hdr;
hdr = function () {
  oh(); const h = $('#hd .hi'); if (!h) return;
  const w = document.createElement('div'); w.className = 'hbw';
  w.innerHTML = `<button class="hb" id="mgb" aria-label="Manga">${book}</button>`;
  const last = h.lastElementChild; if (last.id === 'cb') w.append(last); else last.remove();
  h.append(w); $('#mgb').onclick = () => home(1);
};

// ===== Manga =====
const BASE = 'https://komik.vyntex.my.id';
const abs = u => { try { return new URL(u, BASE).href } catch (_) { return '' } };
const slug = o => String(o.slug || o.url || o.link || o.endpoint || o.id || '').split('?')[0].split('/').filter(Boolean).pop() || '';
const name = o => o.title || o.name || o.judul || o.chapter || slug(o);
const pic = o => abs(o.cover || o.thumbnail || o.thumb || o.image || o.img || o.poster || '');
const arrays = (v, key = '', out = []) => { if (v && typeof v === 'object') { if (Array.isArray(v)) out.push([key, v]); for (const [k, x] of Object.entries(v)) arrays(x, Array.isArray(v) ? key : k, out) } return out };
const comics = d => { const m = new Map(); for (const [k, a] of arrays(d)) if (!/chapter|genre/i.test(k)) for (const o of a) if (o && (o.title || o.name || o.judul) && pic(o) && slug(o)) m.set(slug(o), o); return [...m.values()] };
const chapters = d => (arrays(d).find(([k, a]) => /^(chapters|chapter_?list|list_?chapter)$/i.test(k) && a.length) || [0, []])[1];
const pages = d => arrays(d).map(([, a]) => a.map(x => typeof x === 'string' ? x : x && (x.url || x.src || x.image || x.img)).filter(x => typeof x === 'string' && /^(https?:|\/)/.test(x) && /\.(jpe?g|png|webp|gif|avif)|image|img|cdn|proxy/i.test(x))).sort((a, b) => b.length - a.length)[0] || [];
const img = (src, cls = '') => `<img class="${cls}" src="${E(src)}" loading="lazy" referrerpolicy="no-referrer" alt="">`;

let seq = 0;
const close = () => { seq++; $('#mg')?.remove(); document.body.style.overflow = '' };
async function view(url, back, draw) {
  const my = ++seq;
  let el = $('#mg'); if (!el) { el = document.createElement('div'); el.id = 'mg'; document.body.append(el) }
  document.body.style.overflow = 'hidden';
  el.innerHTML = `<div class="pad"><button class="btn sm" id="mgk">${back ? 'Kembali' : 'Tutup'}</button><h3>Manga ${E(S.cfg.name)}</h3><div id="mgx"><small>Memuat...</small></div></div>`;
  el.scrollTop = 0; $('#mgk').onclick = back || close;
  try { const d = await api(url); if (my === seq) draw(d, $('#mgx')) }
  catch (e) { if (my === seq) $('#mgx').innerHTML = `<p>${E(e.message)}</p>` }
}
function grid(x, list, back) {
  x.insertAdjacentHTML('beforeend', list.length ? `<div class="mgg">${list.map((o, i) => `<div class="mgc" data-i="${i}">${img(pic(o))}${E(name(o))}</div>`).join('')}</div>` : '<p>Tidak ada hasil</p>');
  x.querySelectorAll('.mgc').forEach(e => e.onclick = () => detail(list[e.dataset.i], back));
}
function home(p, q) {
  const again = () => home(p, q);
  view(q ? '/api/manga/search?q=' + encodeURIComponent(q) : '/api/manga/home?page=' + p, null, (d, x) => {
    x.innerHTML = `<input id="mgq" placeholder="Cari manga, lalu Enter" enterkeyhint="search" value="${E(q || '')}">`;
    $('#mgq').onkeydown = e => { if (e.key === 'Enter') home(1, e.target.value.trim()) };
    grid(x, comics(d), again);
    if (!q) { x.insertAdjacentHTML('beforeend', `<div class="row">${p > 1 ? '<button class="btn" id="mgs">Sebelumnya</button>' : ''}<button class="btn" id="mgn">Berikutnya</button></div>`); $('#mgn').onclick = () => home(p + 1); if (p > 1) $('#mgs').onclick = () => home(p - 1) }
  });
}
function detail(o, back) {
  view('/api/manga/detail/' + encodeURIComponent(slug(o)), back, (d, x) => {
    const c = chapters(d);
    x.innerHTML = `<h2>${E(name(o))}</h2>` + (c.length ? c.map((h, i) => `<button class="btn wh" data-c="${i}">${E(typeof h === 'string' ? h : name(h))}</button>`).join('') : '<p>Chapter belum tersedia</p>');
    x.querySelectorAll('[data-c]').forEach(e => e.onclick = () => read(c, +e.dataset.c, () => detail(o, back)));
  });
}
function read(c, i, back) {
  const h = c[i], s = typeof h === 'string' ? h.split('/').filter(Boolean).pop() : slug(h);
  view('/api/manga/chapter/' + encodeURIComponent(s), back, (d, x) => {
    const p = pages(d);
    // arah daftar chapter bisa terbaru dulu atau terlama dulu, jadi dibaca dari nomornya
    const num = v => parseFloat((String(typeof v === 'string' ? v : name(v)).match(/\d+(\.\d+)?/) || [0])[0]);
    const step = num(c[0]) > num(c[c.length - 1]) ? -1 : 1;
    x.innerHTML = (p.length ? p.map(u => img(abs(u), 'mgp')).join('') : '<p>Gambar tidak ditemukan</p>') + `<div class="row">${c[i - step] ? '<button class="btn" id="mgs">Sebelumnya</button>' : ''}${c[i + step] ? '<button class="btn" id="mgn">Berikutnya</button>' : ''}</div>`;
    if ($('#mgs')) $('#mgs').onclick = () => read(c, i - step, back);
    if ($('#mgn')) $('#mgn').onclick = () => read(c, i + step, back);
  });
}

// ===== Statistik waktu pemakaian =====
let days = [], range = 7, owner = '';
const dur = s => s < 60 ? s + 'd' : s < 3600 ? Math.floor(s / 60) + 'm' : Math.floor(s / 3600) + 'j ' + Math.floor(s % 3600 / 60) + 'm';
function draw() {
  const b = $('#usb'); if (!b || !days.length || owner !== S.me?.username) return;
  const D = days.slice(-range), n = D.length, max = Math.max(60, ...D.map(x => x.s));
  const X = i => 10 + i * 300 / (n - 1), Y = v => 20 + 110 * (1 - v / max);
  const line = D.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.s).toFixed(1)).join(' ');
  const tgl = d => d.slice(8) + '/' + d.slice(5, 7);
  b.innerHTML = `<div class="kp"><div class="box"><small>Hari ini</small><b>${dur(D[n - 1].s)}</b></div><div class="box"><small>Kemarin</small><b>${dur(D[n - 2].s)}</b></div><div class="box"><small>Total ${n} hari</small><b>${dur(D.reduce((a, x) => a + x.s, 0))}</b></div></div>
  <svg class="chs" viewBox="0 0 320 155"><path d="${line} L310 130 L10 130Z" fill="#000" fill-opacity=".12"/><path d="${line}" fill="none" stroke="#000" stroke-width="2.4"/>${D.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.s)}" r="${n > 14 ? 2 : 3.5}" fill="#fff" stroke="#000" stroke-width="2"><title>${tgl(x.d)}: ${dur(x.s)}</title></circle>`).join('')}<text x="10" y="148" font-size="9">${tgl(D[0].d)}</text><text x="310" y="148" font-size="9" text-anchor="end">${tgl(D[n - 1].d)}</text></svg>`;
}
const ping = () => {
  if (!S.me || (document.hidden && au.paused)) return;
  const who = S.me.username;
  api('/api/usage', 'POST', {}).then(r => { days = r.days; owner = who; draw() }).catch(e => { const b = $('#usb'); if (b && !days.length) b.textContent = e.message });
};
const op = prof;
prof = function (d) {
  op(d); if (!d.self) return;
  $('#pt').parentElement.insertAdjacentHTML('beforebegin', `<div class="pad"><h3>Statistik Waktu Pemakaian</h3><div class="box p"><div class="tabs" id="ust">${[7, 14, 30].map(n => `<button data-n="${n}" class="${n === range ? 'on' : ''}">${n} hari</button>`).join('')}</div><div id="usb" style="margin-top:12px"><small>Memuat...</small></div></div></div>`);
  $$('#ust button').forEach(b => b.onclick = () => { range = +b.dataset.n; $$('#ust button').forEach(x => x.classList.toggle('on', x === b)); draw() });
  draw(); ping();
};
setInterval(ping, 60000);
setTimeout(ping, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) ping() });
})();
