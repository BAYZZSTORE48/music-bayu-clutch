const $ = (id) => document.getElementById(id);
const fmt = (d) => (d ? new Date(d).toLocaleString('id-ID') : 'Pertama kali');

const r = await fetch('/api/me');
if (!r.ok) location.href = '/';
else {
  const me = await r.json();
  $('hello').textContent = `Halo, ${me.name}`;
  $('uid').textContent = me.id.slice(0, 10) + '…';
  $('devices').textContent = me.devices;
  $('since').textContent = fmt(me.createdAt);
  $('last').textContent = fmt(me.lastLogin);
}
$('logout').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  location.href = '/';
});
