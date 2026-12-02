/* =====================================================
   CONFIG.JS — semua pengaturan website ada di sini.
   Edit file ini sebelum di-hosting. Admin panel (akun
   owner) juga bisa mengubah sebagian pengaturan, tapi
   hasilnya hanya tersimpan di browser yang dipakai.
   Setelah selesai edit di admin panel, tekan "Salin
   config.js" lalu tempel ke bagian `site` di bawah agar
   permanen untuk semua pengunjung.
   ===================================================== */
window.CONFIG = {
  // Awalan nama penyimpanan browser (ganti kalau pakai di banyak web)
  storagePrefix: 'bm_',

  // ---------- API MUSIK ----------
  api: {
    base: 'https://apixzz.my-website.eu.cc/api/v1/music/youtubemusic',
    queryParam: 'query',   // parameter untuk mencari lagu -> ?query=sad
    playParam: 'url',      // parameter untuk mengambil audio kalau hasil pencarian belum memuat link audio
    proxy: '',             // isi kalau API kena blokir CORS, contoh: 'https://proxy-kamu.com/?u='
    // Daftar nama field yang dicoba (berurutan) untuk membaca respons API.
    // Kalau bentuk respons API berbeda, tambahkan nama field-nya di sini.
    fields: {
      title:  ['title', 'name', 'judul', 'song'],
      artist: ['artist', 'artists', 'author', 'channel', 'uploader', 'singer'],
      cover:  ['thumbnail', 'thumbnails.0.url', 'cover', 'image', 'thumb', 'img'],
      audio:  ['audio', 'audio_url', 'audioUrl', 'stream', 'stream_url', 'mp3', 'download', 'download_url'],
      link:   ['url', 'link', 'webpage_url', 'video_url'],
      id:     ['id', 'videoId', 'video_id']
    }
  },

  // ---------- LOGIN GOOGLE ----------
  // Isi dengan OAuth Client ID (Google Cloud Console > Credentials > Web application).
  // Tambahkan domain websitemu di "Authorized JavaScript origins".
  google: {
    clientId: ''
  },

  // ---------- AKUN OWNER ----------
  owner: {
    username: 'bayu',
    password: 'bayu123',
    name: 'Bayu'
  },

  minPassword: 4, // minimal panjang password untuk pendaftaran baru

  // ---------- TAMPILAN & ISI (bisa diubah juga lewat Admin Panel) ----------
  site: {
    nameA: 'Bayu',
    nameB: 'Music',
    logo: '', // URL gambar logo. Kosong = logo kubus bawaan

    // Teks strip hitam yang berjalan dari kiri ke kanan
    ticker: 'NO ADS • FUN • RECOMMENDED • DENGARKAN LAGU FAVORITMU',

    // Banner (bebas ditambah/dikurangi). img = URL gambar, boleh kosong.
    banners: [
      { title: 'Putar Musik Favoritmu', sub: 'Cari lagu lalu tekan play', img: '' },
      { title: 'Lagu Sad Hari Ini', sub: 'Temani malam yang sepi', img: '' },
      { title: 'Pop Terbaru', sub: 'Yang lagi ramai didengar', img: '' },
      { title: 'Santai dengan Lofi', sub: 'Fokus belajar dan kerja', img: '' },
      { title: 'Tanpa Iklan', sub: 'Gratis dan simpel', img: '' }
    ],

    // Kotak kategori di dashboard (kalau ditekan langsung mencari lagu)
    genres: ['sad', 'pop', 'rock', 'lofi', 'jazz', 'hip hop', 'dangdut', 'edm', 'galau', 'indie', 'rnb', 'acoustic'],

    // Saran pencarian saat kolom search dibuka
    suggestions: ['lagu galau', 'lagu viral', 'lagu barat terbaru', 'lagu indonesia', 'lagu santai', 'lagu semangat']
  }
};
