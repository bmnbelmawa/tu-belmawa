/* Jembatan GitHub Pages ↔ Apps Script untuk Kuesioner 360°.
 * Meniru google.script.run sehingga Index.html berjalan tanpa diubah: setiap panggilan dikirim
 * sebagai POST JSON ke /exec (doPost di Code.gs). Alamat /exec diambil dari config.js. */
(function () {
  var API = String(window.KUESIONER_API || '').trim();
  var BOLEH_ULANG = /^apiInfo$/; // hanya panggilan baca yang dicoba ulang bila jaringan putus

  function kirim(fn, args) {
    if (!API) return Promise.reject(new Error('Alamat server kuesioner belum diatur. Isi KUESIONER_API di kuesioner-360/config.js.'));
    var ctl = window.AbortController ? new AbortController() : null;
    var batas = ctl ? setTimeout(function () { ctl.abort(); }, 60000) : null;
    return fetch(API, { method: 'POST', body: JSON.stringify({ fn: fn, args: args }), redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error('Server kuesioner tidak merespons (' + r.status + '). Coba lagi sebentar.');
        return r.text();
      }, function (e) {
        throw new Error(e && e.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi sebentar.'
          : 'Tidak dapat terhubung ke server kuesioner. Periksa koneksi internet lalu coba lagi.');
      })
      .then(function (teks) {
        var j;
        try { j = JSON.parse(teks); } catch (e) {
          throw new Error('Respons server tidak valid. Pastikan deployment Apps Script diatur "Siapa saja" dan memakai versi terbaru.');
        }
        if (!j || !j.ok) throw new Error((j && j.error) || 'Terjadi kesalahan.');
        return j.data;
      })
      .finally(function () { if (batas) clearTimeout(batas); });
  }
  function panggil(fn, args) {
    var p = kirim(fn, args);
    return BOLEH_ULANG.test(fn) ? p.catch(function (e) {
      if (!/terhubung|merespons|lama/.test(e.message)) throw e;
      return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () { return kirim(fn, args); });
    }) : p;
  }
  function runner(ok, gagal) {
    return new Proxy({}, {
      get: function (_, nama) {
        if (nama === 'withSuccessHandler') return function (f) { return runner(f, gagal); };
        if (nama === 'withFailureHandler') return function (f) { return runner(ok, f); };
        if (nama === 'withUserObject') return function () { return runner(ok, gagal); };
        return function () {
          panggil(String(nama), Array.prototype.slice.call(arguments)).then(
            function (d) { if (ok) ok(d); },
            function (e) { if (gagal) gagal(e); else if (window.console) console.error(e); });
        };
      },
    });
  }
  window.google = window.google || {};
  window.google.script = { run: runner(null, null) };
})();
