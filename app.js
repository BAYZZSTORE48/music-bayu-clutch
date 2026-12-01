const C = window.CONFIG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ls = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || "null") : localStorage.setItem(k, JSON.stringify(v));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let mode = "login", me = null;

/* ---------- terapkan config ---------- */
document.documentElement.style.setProperty("--c", C.colors.cream);
document.documentElement.style.setProperty("--k", C.colors.black);
document.title = C.siteName.first + " " + C.siteName.second;
if (C.favicon) { const l = document.createElement("link"); l.rel = "icon"; l.href = C.favicon; document.head.appendChild(l); }
$$(".brand").forEach(b => b.innerHTML = `<span class="a">${esc(C.siteName.first)}</span> <span class="b">${esc(C.siteName.second)}</span>`);
$$(".logo-slot").forEach(s => s.innerHTML = C.logoImage ? `<img class="logo-img" src="${esc(C.logoImage)}">` : `<div class="scene"><div class="cube"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>`);
$("#tag").textContent = C.tagline;
const mq = C.marquee.join(" • ") + " • ";
$("#marq").textContent = mq.repeat(4);
const bn = $("#banner"); bn.querySelector("h2").textContent = C.banner.title; bn.querySelector("p").textContent = C.banner.text;
if (C.banner.image) { bn.style.backgroundImage = `url("${C.banner.image}")`; bn.classList.add("img"); }
$("#genres").innerHTML = C.genres.map((g, i) => `<button class="genre" data-i="${i}">${esc(g.label)}</button>`).join("");

/* ---------- auth ---------- */
async function hash(p) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(C.salt + p));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
const users = () => ls("bm_users") || {};
function saveUser(u) { const all = users(); all[u.email] = u; ls("bm_users", all); }
function startSession(u) { ls("bm_session", { email: u.email }); me = u; showApp(); }  // sesi permanen = auto-login

$$(".tabs .btn").forEach(b => b.onclick = () => {
  mode = b.dataset.m; $$(".tabs .btn").forEach(x => x.classList.toggle("on", x === b));
  $("#name").classList.toggle("hidden", mode !== "register");
  $("#go").textContent = mode === "login" ? "Masuk" : "Daftar"; $("#err").textContent = "";
});
$("#go").onclick = async () => {
  const email = $("#email").value.trim().toLowerCase(), pass = $("#pass").value, name = $("#name").value.trim();
  const err = m => $("#err").textContent = m;
  if (!/^\S+@\S+\.\S+$/.test(email)) return err("Email tidak valid");
  if (pass.length < 6) return err("Password minimal 6 karakter");
  const h = await hash(pass), existing = users()[email];
  if (mode === "register") {
    if (!name) return err("Nama wajib diisi");
    if (existing) return err("Email sudah terdaftar, silakan masuk");
    const u = { email, name, pass: h, img: "", provider: "manual" }; saveUser(u); startSession(u);
  } else {
    if (!existing || existing.pass !== h) return err("Email atau password salah");
    startSession(existing);
  }
};
function onGoogle(res) {
  try {
    const p = JSON.parse(decodeURIComponent(escape(atob(res.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))));
    const email = p.email.toLowerCase(), old = users()[email];
    const u = old ? { ...old, provider: old.provider } : { email, name: p.name, img: p.picture, provider: "google" };
    saveUser(u); startSession(u);
  } catch (e) { $("#err").textContent = "Login Google gagal"; }
}
function initGoogle() {
  if (!C.googleClientId) { $("#orLine").classList.add("hidden"); return; }
  if (!window.google?.accounts) return setTimeout(initGoogle, 300);
  google.accounts.id.initialize({ client_id: C.googleClientId, callback: onGoogle });
  google.accounts.id.renderButton($("#gbtn"), { theme: "outline", size: "large", text: "continue_with" });
}
function logout() { localStorage.removeItem("bm_session"); me = null; $("#modal").classList.add("hidden"); $("#player").classList.add("hidden"); $("#frame").src = ""; $("#app").classList.add("hidden"); $("#auth").classList.remove("hidden"); }

/* ---------- app ---------- */
function renderAcc() {
  const av = me.img ? `<img src="${esc(me.img)}">` : `<span class="avatar">${esc(me.name[0] || "?").toUpperCase()}</span>`;
  $("#accBtn").innerHTML = `${av}<span>${esc(me.name)}</span>`;
}
function showApp() { $("#auth").classList.add("hidden"); $("#app").classList.remove("hidden"); renderAcc(); goHome(); }
function goHome() { $("#home").classList.remove("hidden"); $("#results").classList.add("hidden"); $("#q").value = ""; }
$("#navHome").onclick = goHome;
$("#genres").onclick = e => { const g = e.target.closest(".genre"); if (g) { const x = C.genres[g.dataset.i]; $("#q").value = x.query; search(x.query, x.label); } };
$("#sf").onsubmit = e => { e.preventDefault(); const q = $("#q").value.trim(); if (q) search(q); };

let tracks = [];
async function search(q, label) {
  $("#home").classList.add("hidden"); $("#results").classList.remove("hidden");
  $("#rt").textContent = "Mencari: " + (label || q) + " ..."; $("#list").innerHTML = "";
  try {
    const r = await fetch(`${C.apiUrl}?query=${encodeURIComponent(q)}`);
    const j = await r.json();
    tracks = (j.data?.results || []).filter(t => t.streamable !== false);
    $("#rt").textContent = tracks.length ? `Hasil: ${label || q}` : "Lagu tidak ditemukan";
    $("#list").innerHTML = tracks.map((t, i) => `<div class="box track" data-i="${i}">
      <img src="${esc(t.artwork || t.user?.avatar || "")}" alt="">
      <div><div class="t">${esc(t.title)}</div><small>${esc(t.user?.username)} • ${fmt(t.duration)}</small></div>
      <button class="btn">▶</button></div>`).join("");
  } catch (e) { $("#rt").textContent = "Gagal mengambil data. Coba lagi."; }
}
const fmt = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
$("#list").onclick = e => {
  const el = e.target.closest(".track"); if (!el) return;
  const t = tracks[el.dataset.i];
  $("#player").classList.remove("hidden"); $("#np").textContent = "▶ " + t.title;
  // Pemutar resmi SoundCloud (API hanya memberi link track, bukan file audio langsung)
  $("#frame").src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(t.url)}&auto_play=true&color=%23121212&show_artwork=true`;
};

/* ---------- profil ---------- */
$("#accBtn").onclick = () => { $("#pName").value = me.name; $("#pImg").value = me.img?.startsWith("data:") ? "" : (me.img || ""); $("#pErr").textContent = ""; $("#modal").classList.remove("hidden"); };
$("#pClose").onclick = () => $("#modal").classList.add("hidden");
$("#pOut").onclick = logout;
$("#pFile").onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 500000) return $("#pErr").textContent = "Maks. 500 KB";
  const r = new FileReader(); r.onload = () => $("#pImg").value = "", me._tmp = r.result; r.readAsDataURL(f);
};
$("#pSave").onclick = () => {
  const n = $("#pName").value.trim(); if (!n) return $("#pErr").textContent = "Nama wajib diisi";
  me.name = n; me.img = me._tmp || $("#pImg").value.trim() || ""; delete me._tmp;
  saveUser(me); renderAcc(); $("#modal").classList.add("hidden");
};

/* ---------- mulai: auto-login bila sesi tersimpan ---------- */
(function boot() {
  const s = ls("bm_session"), u = s && users()[s.email];
  if (u) { me = u; showApp(); } else { $("#auth").classList.remove("hidden"); initGoogle(); }
})();
