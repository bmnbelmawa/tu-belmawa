/* Jembatan GitHub Pages ↔ Apps Script.
 * Meniru google.script.run sehingga Script.html berjalan tanpa diubah: setiap panggilan dikirim sebagai POST JSON
 * ke /exec (doPost di Code.gs). Bootstrap disimpan sebentar di perangkat agar halaman langsung tampil. */
(function () {
  var API = window.TU_API;
  var KUNCI_BOOT = 'tuBoot', UMUR_BOOT = 15 * 60 * 1000;
  var BOLEH_ULANG = /^(get|cek)/; // hanya baca-saja yang dicoba ulang bila jaringan putus

  function kirim(fn, args) {
    return fetch(API, { method: 'POST', body: JSON.stringify({ fn: fn, args: args }), redirect: 'follow' })
      .then(function (r) {
        if (!r.ok) throw new Error('Server portal tidak merespons (' + r.status + '). Coba lagi sebentar.');
        return r.json();
      }, function () {
        throw new Error('Tidak dapat terhubung ke server portal. Periksa koneksi internet lalu coba lagi.');
      })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || 'Terjadi kesalahan.');
        return j.data;
      });
  }
  function panggil(fn, args) {
    var p = kirim(fn, args);
    return BOLEH_ULANG.test(fn) ? p.catch(function (e) {
      if (!/terhubung|merespons/.test(e.message)) throw e;
      return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () { return kirim(fn, args); });
    }) : p;
  }

  function hariIni() {
    var d = new Date(Date.now() + 7 * 3600 * 1000); // tanggal WIB, sama dengan todayStr_() di server
    return d.toISOString().slice(0, 10);
  }
  function bacaBoot() {
    try { var c = JSON.parse(localStorage.getItem(KUNCI_BOOT) || 'null'); } catch (e) { return null; }
    return c && c.d && Date.now() - c.t < UMUR_BOOT && c.d.today === hariIni() ? c.d : null;
  }
  function simpanBoot(d) {
    try {
      localStorage.setItem(KUNCI_BOOT, JSON.stringify({ t: Date.now(), d: d }));
      if (d && d.setting && d.setting.tema) localStorage.setItem('tuTema', JSON.stringify(d.setting.tema));
    } catch (e) { /* penyimpanan penuh/dimatikan: abaikan */ }
  }

  // Bootstrap publik (tanpa token admin) diambil sejak skrip ini dimuat, sebelum Script.html siap.
  var bootJalan = null;
  function bootPublik() {
    if (!bootJalan) bootJalan = panggil('getBootstrap', ['']).then(function (d) { simpanBoot(d); return d; });
    return bootJalan;
  }
  var tokenAdmin = '';
  try { tokenAdmin = sessionStorage.getItem('tuAdmin') || ''; } catch (e) { /* abaikan */ }
  if (!tokenAdmin) bootPublik().catch(function () { /* ditangani saat dipanggil */ });

  function jalankan(fn, args) {
    if (fn === 'getBootstrap' && !args[0]) {
      var simpan = bacaBoot();
      var segar = bootPublik();
      bootJalan = null; // panggilan berikutnya mengambil data baru
      if (simpan) { segar.catch(function () {}); return Promise.resolve(simpan); }
      return segar;
    }
    if (fn === 'login' || fn === 'keluar') { try { localStorage.removeItem(KUNCI_BOOT); } catch (e) { /* abaikan */ } }
    return panggil(fn, args);
  }

  function runner(ok, gagal) {
    return new Proxy({}, {
      get: function (_, nama) {
        if (nama === 'withSuccessHandler') return function (f) { return runner(f, gagal); };
        if (nama === 'withFailureHandler') return function (f) { return runner(ok, f); };
        if (nama === 'withUserObject') return function () { return runner(ok, gagal); };
        return function () {
          jalankan(String(nama), Array.prototype.slice.call(arguments)).then(
            function (d) { if (ok) ok(d); },
            function (e) { if (gagal) gagal(e); else if (window.console) console.error(e); });
        };
      },
    });
  }
  window.google = window.google || {};
  window.google.script = { run: runner(null, null) };
})();
