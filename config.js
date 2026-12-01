// ============ KONFIGURASI WEBSITE — edit di sini saja ============
window.CONFIG = {
  // Nama web: kata pertama = cream + stroke hitam, kata kedua = hitam
  siteName: { first: "Bayu", second: "Music" },
  tagline: "Dengar musik tanpa ribet",

  // Icon / logo. Kosongkan logoImage untuk memakai logo kubus 3D bawaan
  logoImage: "https://files.catbox.moe/zxnddo.jpg",            // contoh: "https://domain.com/logo.png"
  favicon: "https://files.catbox.moe/zxnddo.jpg",              // contoh: "https://domain.com/favicon.png"

  // Banner dashboard
  banner: {
    title: "Putar lagu favoritmu",
    text: "Cari lagu, pilih genre, dan nikmati musik tanpa iklan.",
    image: "https://files.catbox.moe/94kh8u.jpg"               // URL gambar banner (opsional)
  },

  // Strip berjalan di bawah logo (sidebar)
  marquee: ["NO ADS", "FUN", "RECOMMENDED"],

  // API musik (SoundCloud)
  apiUrl: "https://apixzz.my-website.eu.cc/api/v1/music/soundcloud",

  // Google Login: isi Client ID dari https://console.cloud.google.com (OAuth Web client).
  // Kosongkan untuk menyembunyikan tombol Google.
  googleClientId: "",

  // Genre: label tampil + kata kunci pencarian
  genres: [
    { label: "Sad", query: "lagu sad galau" },
    { label: "Pop", query: "pop indonesia" },
    { label: "Rock", query: "rock" },
    { label: "DJ", query: "dj remix" },
    { label: "Funkot", query: "funkot" },
    { label: "Dangdut", query: "dangdut" },
    { label: "Akustik", query: "akustik cover" },
    { label: "Lo-Fi", query: "lofi" },
    { label: "Hip-Hop", query: "hip hop" },
    { label: "Jazz", query: "jazz" },
    { label: "Reggae", query: "reggae" },
    { label: "Galau", query: "galau terbaru" }
  ],

  // Warna tema
  colors: { cream: "#f3e8cf", black: "#121212" },

  // Garam hash password (ubah sebelum dipakai)
  salt: "ganti-garam-ini-123"
};
