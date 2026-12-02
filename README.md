# Fingerprint Site (3D cream-hitam)

Jalankan:
    npm install
    npm start        # http://localhost:3000

Deploy (wajib HTTPS):
    RP_ID=domainmu.com ORIGIN=https://domainmu.com npm start

Struktur:
    server.js            entry Express + guard /dashboard
    server/auth.js       endpoint daftar/login (WebAuthn)
    server/db.js         penyimpanan JSON (data/db.json) -> ganti ke DB sungguhan untuk produksi
    server/session.js    sesi cookie
    public/              halaman login, daftar, CSS, JS
    views/dashboard.html halaman terlindungi
