// Rute Manga (memakai scraper komik-vyntex.js; header creator jangan dihapus)
const K = require('./komik-vyntex');
const BAD = /\b(hentai|ecchi|smut|adult|mature|nsfw|18\+|21\+|dewasa)/i;
const dewasa = o => !!o && typeof o === 'object' && BAD.test(JSON.stringify([o.title, o.genre, o.genres, o.type, o.rating]));
const bersih = v => Array.isArray(v) ? v.filter(x => !dewasa(x)).map(bersih)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bersih(x)])) : v;
module.exports = (app, auth, A, save) => {
  const run = fn => A(async (q, s) => {
    const r = await fn(q);
    if (!r.status) return s.status(502).json({ error: 'Sumber manga bermasalah: ' + r.error });
    const d = r.data;
    if (dewasa(d) || dewasa(d && d.data) || dewasa(d && d.comic)) return s.status(403).json({ error: 'Konten dewasa diblokir' });
    s.json(bersih(d));
  });
  app.get('/api/manga/home', auth, run(q => K.home(q.query.page)));
  app.get('/api/manga/search', auth, run(q => K.search(q.query.q)));
  app.get('/api/manga/detail/:slug', auth, run(q => K.detail(q.params.slug)));
  app.get('/api/manga/chapter/:slug', auth, run(q => K.chapter(q.params.slug)));

  // waktu pemakaian: dihitung dari jam server, jadi banyak tab tidak dobel
  const hari = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
  app.post('/api/usage', auth, A(async (q, s, n) => {
    const u = q.user, now = Date.now(), gap = Math.round((now - (u.ping || 0)) / 1000);
    u.usage = u.usage || {};
    if (gap > 0 && gap <= 90) u.usage[hari(now)] = (u.usage[hari(now)] || 0) + gap;
    for (const d of Object.keys(u.usage).sort().slice(0, -30)) delete u.usage[d];
    u.ping = now;
    await save(u);
    s.json({ days: Array.from({ length: 30 }, (_, i) => { const d = hari(now - (29 - i) * 864e5); return { d, s: u.usage[d] || 0 }; }) });
  }));
};
