/* display.js — Layar proyektor. Hanya MENAMPILKAN nomor yang dikirim dashboard.
 * (Di mode demo jemaat, nomor diundi dengan Undian.undi() dari shared/undian.js.) */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var gul = $('gulungan'), pesan = $('pesan'), daftar = $('daftar');
  var Suara = Efek.Suara;
  var timers = [];
  var digitAktif = 3;

  Efek.salju($('salju'));

  function buatDigit(n, isi) {
    gul.innerHTML = '';
    for (var i = 0; i < n; i++) {
      var d = document.createElement('div');
      d.className = 'digit';
      d.textContent = isi ? isi[i] : '?';
      gul.appendChild(d);
    }
  }

  function setPesan(teks, kelas) {
    pesan.textContent = teks || '';
    pesan.className = 'pesan' + (kelas ? ' ' + kelas : '');
  }

  function setDaftar(nomor, baru) {
    daftar.innerHTML = '';
    (nomor || []).forEach(function (n) {
      var c = document.createElement('span');
      c.className = 'chip' + (n === baru ? ' baru' : '');
      c.textContent = n;
      daftar.appendChild(c);
    });
  }

  function hentikanPutaran() { timers.forEach(clearTimeout); timers = []; }

  /** Animasi gulungan. Angka acak selama berputar hanya hiasan visual;
   *  nomor akhir sudah ditentukan oleh Undian.undi() sebelum animasi mulai. */
  function putar(nomor, durasi, selesai) {
    hentikanPutaran();
    var n = nomor.length;
    buatDigit(n);
    gul.classList.remove('menang');
    setPesan('Mengundi…');
    var t0 = performance.now(), jumlahBerhenti = 0;
    var waktuHenti = function (i) { return durasi * (n === 1 ? 1 : 0.5 + 0.5 * i / (n - 1)); };
    Array.prototype.forEach.call(gul.children, function (d, i) {
      d.classList.add('berputar');
      (function tick() {
        var sisa = waktuHenti(i) - (performance.now() - t0);
        if (sisa <= 0) {
          d.textContent = nomor[i];
          d.classList.remove('berputar');
          d.classList.add('berhenti');
          Suara.stop();
          if (++jumlahBerhenti === n) timers.push(setTimeout(selesai, 250));
          return;
        }
        d.textContent = String(Math.floor(Math.random() * 10));
        if (i === n - 1) Suara.tik();
        timers.push(setTimeout(tick, sisa < 1500 ? 55 + (1500 - sisa) / 5 : 55));
      })();
    });
  }

  function rayakan() {
    gul.classList.add('menang');
    setPesan('🎉 SELAMAT! 🎉', 'selamat');
    Efek.confetti($('confetti'));
    Suara.fanfare();
  }

  function terapkanSync(m) {
    if (m.judul != null) $('judul').textContent = m.judul;
    if (m.subjudul != null) $('subjudul').textContent = m.subjudul;
    if (m.ucapan != null) $('ucapan').textContent = m.ucapan;
    $('hadiah').textContent = m.hadiah || '—';
    digitAktif = m.digit || digitAktif;
    hentikanPutaran();
    gul.classList.remove('menang');
    buatDigit(m.nomor ? m.nomor.length : digitAktif, m.nomor);
    if (m.status === 'menunggu') { gul.classList.add('menang'); setPesan('🎉 SELAMAT! 🎉', 'selamat'); }
    else if (m.status === 'sah') setPesan('✔ Pemenang sah', 'sah');
    else setPesan(m.pesan || 'Siap mengundi');
    setDaftar(m.pemenang, m.status === 'sah' ? m.nomor : null);
    if (m.suara != null) Suara.aktif = m.suara;
  }

  Bus.on(function (m) {
    if (!m || !m.type) return;
    if (m.type === 'sync') terapkanSync(m);
    else if (m.type === 'spin') {
      $('hadiah').textContent = m.hadiah || '—';
      putar(m.nomor, m.durasi || 6000, function () {
        rayakan();
        Bus.send({ type: 'spin-done', nomor: m.nomor });
      });
    } else if (m.type === 'skip') {
      // Panitia menekan "Lewati animasi"
      hentikanPutaran();
      buatDigit(m.nomor.length, m.nomor);
      rayakan();
      Bus.send({ type: 'spin-done', nomor: m.nomor });
    }
  });

  // ---------- Mode demo jemaat (display.html?demo=1) ----------
  var demo = /[?&]demo=1/.test(location.search);
  if (demo) {
    document.body.classList.add('demo');
    $('panelDemo').hidden = false;
    $('judul').textContent = 'Demo Door Prize Natal 8 Desember 2026';
    $('ucapan').textContent = 'Coba sendiri — kode undiannya sama dengan saat acara';
    $('hadiah').textContent = 'Hadiah Demo';
    var menang = [];
    var info = function (kumpulan) {
      $('dInfo').textContent = menang.length
        ? menang.length + ' nomor sudah keluar · ' + kumpulan + ' nomor tersisa'
        : 'Setiap nomor punya peluang yang sama.';
    };
    var reset = function () {
      hentikanPutaran(); menang = []; setDaftar([]);
      buatDigit(String($('dAkhir').value).length); gul.classList.remove('menang');
      setPesan('Siap mengundi'); info(0);
    };
    $('dReset').onclick = reset;
    $('dUndi').onclick = function () {
      Suara.bangunkan();
      var a = parseInt($('dMulai').value, 10), b = parseInt($('dAkhir').value, 10);
      var kumpulan = Undian.buatKumpulan(a, b, menang);
      if (!kumpulan.length) { setPesan('Semua nomor sudah keluar', 'batal'); return; }
      var hasil = Undian.undi(kumpulan);
      var teks = Undian.format(hasil.nomor, String(b).length);
      $('dUndi').disabled = true;
      putar(teks, 4000, function () {
        rayakan();
        menang.push(hasil.nomor);
        setDaftar(menang.map(function (n) { return Undian.format(n, String(b).length); }).slice(-12), teks);
        info(kumpulan.length - 1);
        $('dUndi').disabled = false;
      });
    };
    reset();
  } else {
    buatDigit(digitAktif);
    Bus.send({ type: 'display-ready' });
  }
})();
