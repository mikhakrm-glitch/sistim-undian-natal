/* control.js — Dashboard panitia. Menyimpan data, memanggil Undian.undi(),
 * lalu mengirim nomor hasil undian ke layar proyektor. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var BAWAAN = {
    versi: 1,
    pengaturan: {
      judul: 'Door Prize Natal 8 Desember 2026',
      subjudul: 'GPT. KRISTUS RAJA TEWAH',
      ucapan: 'Selamat Hari Natal — Tuhan Yesus memberkati',
      mulai: 1, akhir: 300, dikecualikan: '', durasi: 6, suara: true, batalKeluar: true
    },
    hadiah: [{ id: 'h1', nama: 'Hadiah Utama', jumlah: 1 }],
    hadiahAktif: 'h1',
    riwayat: [],
    menunggu: null
  };

  var S = null;          // state
  var berputar = false;  // animasi sedang berjalan di proyektor
  var cadangan = null;   // timer cadangan bila layar proyektor tidak membalas

  // ---------- util ----------
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function idBaru() { return 'h' + Date.now().toString(36) + Math.floor(Math.random() * 1e4); }
  function digit() { return String(S.pengaturan.akhir).length; }
  function fmt(n) { return Undian.format(n, digit()); }
  function hadiahById(id) { return S.hadiah.find(function (h) { return h.id === id; }); }
  function hadiahAktif() { return hadiahById(S.hadiahAktif) || S.hadiah[0] || null; }
  function jumlahSah(id) { return S.riwayat.filter(function (r) { return r.hadiahId === id && r.status === 'sah'; }).length; }
  function jam(iso) { return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
  function simpan() { return Store.save(S); }

  /** Semua nomor yang TIDAK boleh ikut undian berikutnya. */
  function nomorKeluar() {
    var keluar = Undian.bacaDaftar(S.pengaturan.dikecualikan);
    S.riwayat.forEach(function (r) {
      if (r.status === 'sah' || S.pengaturan.batalKeluar) keluar.add(r.nomor);
    });
    if (S.menunggu) keluar.add(S.menunggu.nomor);
    return keluar;
  }
  function kumpulan() { return Undian.buatKumpulan(S.pengaturan.mulai, S.pengaturan.akhir, nomorKeluar()); }

  // ---------- kirim ke layar proyektor ----------
  function kirimSync(ekstra) {
    var h = hadiahAktif();
    var m = {
      type: 'sync',
      judul: S.pengaturan.judul, subjudul: S.pengaturan.subjudul, ucapan: S.pengaturan.ucapan,
      hadiah: h ? h.nama : '—', digit: digit(), suara: S.pengaturan.suara,
      pemenang: h ? S.riwayat.filter(function (r) { return r.hadiahId === h.id && r.status === 'sah'; }).map(function (r) { return fmt(r.nomor); }) : [],
      status: S.menunggu ? 'menunggu' : 'idle',
      nomor: S.menunggu ? fmt(S.menunggu.nomor) : null
    };
    Object.keys(ekstra || {}).forEach(function (k) { m[k] = ekstra[k]; });
    Bus.send(m);
  }

  // ---------- render ----------
  function renderPengaturan() {
    var p = S.pengaturan;
    ['judul', 'subjudul', 'ucapan', 'mulai', 'akhir', 'dikecualikan', 'durasi'].forEach(function (k) { $(k).value = p[k]; });
    $('suara').checked = !!p.suara;
    $('batalKeluar').checked = !!p.batalKeluar;
  }

  function renderHadiah() {
    var wadah = $('daftarHadiah');
    wadah.innerHTML = '';
    S.hadiah.forEach(function (h) {
      var sah = jumlahSah(h.id);
      var baris = document.createElement('div');
      baris.className = 'hadiah-baris' + (h.id === S.hadiahAktif ? ' aktif' : '') + (sah >= h.jumlah ? ' habis' : '');
      baris.innerHTML =
        '<input class="nama" title="Nama hadiah">' +
        '<input class="jumlah" type="number" min="1" title="Jumlah pemenang">' +
        '<span class="progres"></span>' +
        '<button class="hapus" title="Hapus hadiah">✕</button>';
      var nama = baris.querySelector('.nama'), jml = baris.querySelector('.jumlah');
      nama.value = h.nama; jml.value = h.jumlah;
      baris.querySelector('.progres').textContent = sah + '/' + h.jumlah;
      baris.onclick = function (e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;
        pilihHadiah(h.id);
      };
      nama.onfocus = jml.onfocus = function () { if (S.hadiahAktif !== h.id && !berputar && !S.menunggu) pilihHadiah(h.id, true); };
      nama.onchange = function () { h.nama = nama.value.trim() || 'Hadiah'; simpan(); renderSemua(); kirimSync(); };
      jml.onchange = function () { h.jumlah = Math.max(1, parseInt(jml.value, 10) || 1); simpan(); renderSemua(); };
      baris.querySelector('.hapus').onclick = function () {
        if (S.riwayat.some(function (r) { return r.hadiahId === h.id; })) { alert('Hadiah ini sudah punya riwayat undian, tidak bisa dihapus.'); return; }
        if (S.hadiah.length === 1) { alert('Minimal harus ada satu hadiah.'); return; }
        S.hadiah = S.hadiah.filter(function (x) { return x !== h; });
        if (S.hadiahAktif === h.id) S.hadiahAktif = S.hadiah[0].id;
        simpan(); renderSemua(); kirimSync();
      };
      wadah.appendChild(baris);
    });
  }

  function renderRiwayat() {
    var tb = $('riwayat');
    tb.innerHTML = '';
    S.riwayat.slice().reverse().forEach(function (r, i) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + (S.riwayat.length - i) + '</td><td class="nomor"></td><td class="hd"></td>' +
        '<td><span class="tag ' + (r.status === 'sah' ? 'sah' : 'tidak') + '">' + r.status + '</span></td>' +
        '<td>' + jam(r.waktu) + '</td><td><button class="hapus" title="Hapus baris ini (koreksi salah input)">✕</button></td>';
      tr.querySelector('.nomor').textContent = fmt(r.nomor);
      tr.querySelector('.hd').textContent = r.hadiahNama;
      tr.querySelector('.hapus').onclick = function () {
        if (!confirm('Hapus nomor ' + fmt(r.nomor) + ' (' + r.status + ') dari riwayat?\nNomor ini akan bisa diundi lagi.')) return;
        S.riwayat = S.riwayat.filter(function (x) { return x !== r; });
        simpan(); renderSemua(); kirimSync();
      };
      tb.appendChild(tr);
    });
  }

  function renderUtama() {
    var h = hadiahAktif();
    $('hadiahSekarang').textContent = h ? h.nama : '—';
    var sah = h ? jumlahSah(h.id) : 0;
    $('kuota').textContent = h ? ('Pemenang sah: ' + sah + ' dari ' + h.jumlah) : '';
    var pr = $('pratinjau');
    pr.textContent = S.menunggu ? fmt(S.menunggu.nomor) : new Array(digit() + 1).join('-');
    pr.className = 'pratinjau' + (S.menunggu ? ' menunggu' : '');
    var sisa = kumpulan().length;
    $('sisa').textContent = 'Nomor yang masih bisa diundi: ' + sisa + ' (rentang ' + fmt(S.pengaturan.mulai) + '–' + fmt(S.pengaturan.akhir) + ')';

    var penuh = h && sah >= h.jumlah;
    $('btnUndi').disabled = berputar || !!S.menunggu || !h || penuh || sisa === 0;
    $('btnSah').disabled = berputar || !S.menunggu;
    $('btnTidakHadir').disabled = berputar || !S.menunggu;
    $('btnLewati').hidden = !berputar;
    ['mulai', 'akhir', 'dikecualikan'].forEach(function (k) { $(k).disabled = berputar || !!S.menunggu; });

    var st = $('statusUndi');
    if (berputar) st.textContent = '⏳ Animasi berjalan di proyektor…';
    else if (S.menunggu) st.textContent = 'Nomor ' + fmt(S.menunggu.nomor) + ' keluar. Apakah pemiliknya hadir?';
    else if (penuh) st.textContent = '✔ Kuota hadiah ini sudah terpenuhi. Pilih hadiah berikutnya.';
    else if (sisa === 0) st.textContent = 'Tidak ada nomor tersisa.';
    else st.textContent = 'Siap mengundi';
  }

  function renderSemua() { renderHadiah(); renderRiwayat(); renderUtama(); }

  // ---------- aksi ----------
  function pilihHadiah(id, tanpaRenderUlang) {
    if (berputar || S.menunggu) return;
    S.hadiahAktif = id;
    simpan();
    if (tanpaRenderUlang) { renderUtama(); document.querySelectorAll('.hadiah-baris').forEach(function (el, i) { el.classList.toggle('aktif', S.hadiah[i].id === id); }); }
    else renderSemua();
    kirimSync();
  }

  function undi() {
    if ($('btnUndi').disabled) return;
    var h = hadiahAktif();
    var hasil;
    try { hasil = Undian.undi(kumpulan()); } catch (e) { alert(e.message); return; }
    S.menunggu = { nomor: hasil.nomor, hadiahId: h.id, waktu: new Date().toISOString(), ukuranKumpulan: hasil.ukuranKumpulan };
    simpan();
    berputar = true;
    renderUtama();
    $('pratinjau').textContent = '…';
    var durasi = Math.max(1, Number(S.pengaturan.durasi) || 6) * 1000;
    Bus.send({ type: 'spin', nomor: fmt(hasil.nomor), hadiah: h.nama, durasi: durasi });
    clearTimeout(cadangan);
    cadangan = setTimeout(selesaiPutar, durasi + 4000); // bila layar proyektor tertutup
  }

  function selesaiPutar() {
    clearTimeout(cadangan);
    if (!berputar) return;
    berputar = false;
    renderUtama();
  }

  function putuskan(status) {
    if (!S.menunggu || berputar) return;
    var m = S.menunggu, h = hadiahById(m.hadiahId) || hadiahAktif();
    S.riwayat.push({ nomor: m.nomor, hadiahId: h.id, hadiahNama: h.nama, waktu: m.waktu, status: status, ukuranKumpulan: m.ukuranKumpulan });
    S.menunggu = null;
    var nomorTeks = fmt(m.nomor);
    if (status === 'sah') {
      kirimSync({ status: 'sah', nomor: nomorTeks });
      if (jumlahSah(h.id) >= h.jumlah) {
        var berikut = S.hadiah.find(function (x) { return jumlahSah(x.id) < x.jumlah; });
        if (berikut) S.hadiahAktif = berikut.id;
      }
    } else {
      kirimSync({ pesan: 'Nomor ' + nomorTeks + ' tidak hadir — diundi ulang' });
    }
    simpan();
    renderSemua();
  }

  function eksporCsv() {
    var baris = [['No', 'Nomor', 'Hadiah', 'Status', 'Waktu', 'Jumlah nomor saat diundi']];
    S.riwayat.forEach(function (r, i) {
      baris.push([i + 1, fmt(r.nomor), r.hadiahNama, r.status, new Date(r.waktu).toLocaleString('id-ID'), r.ukuranKumpulan || '']);
    });
    var csv = '﻿' + baris.map(function (b) {
      return b.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';');
    }).join('\r\n');
    if (window.electronApp) { window.electronApp.eksporCsv(csv); return; }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'hasil-undian-natal.csv';
    a.click();
  }

  // ---------- event ----------
  function ikatPengaturan() {
    ['judul', 'subjudul', 'ucapan', 'dikecualikan'].forEach(function (k) {
      $(k).onchange = function () { S.pengaturan[k] = $(k).value.trim(); simpan(); renderSemua(); kirimSync(); };
    });
    ['mulai', 'akhir', 'durasi'].forEach(function (k) {
      $(k).onchange = function () {
        var v = parseInt($(k).value, 10);
        if (!Number.isInteger(v) || v < 0) { $(k).value = S.pengaturan[k]; return; }
        S.pengaturan[k] = v;
        if (S.pengaturan.akhir < S.pengaturan.mulai) { alert('Nomor akhir harus ≥ nomor awal'); S.pengaturan.akhir = S.pengaturan.mulai; $('akhir').value = S.pengaturan.akhir; }
        simpan(); renderSemua(); kirimSync();
      };
    });
    ['suara', 'batalKeluar'].forEach(function (k) {
      $(k).onchange = function () { S.pengaturan[k] = $(k).checked; simpan(); renderSemua(); kirimSync(); };
    });
  }

  $('btnUndi').onclick = undi;
  $('btnSah').onclick = function () { putuskan('sah'); };
  $('btnTidakHadir').onclick = function () { putuskan('tidak hadir'); };
  $('btnLewati').onclick = function () { if (S.menunggu) Bus.send({ type: 'skip', nomor: fmt(S.menunggu.nomor) }); };
  $('btnTambahHadiah').onclick = function () {
    var h = { id: idBaru(), nama: 'Hadiah ' + (S.hadiah.length + 1), jumlah: 1 };
    S.hadiah.push(h); simpan(); renderSemua();
  };
  $('btnEkspor').onclick = eksporCsv;
  $('btnReset').onclick = function () {
    if (!confirm('Hapus SEMUA riwayat dan pengaturan, kembali ke awal?')) return;
    if (!confirm('Yakin? Tindakan ini tidak bisa dibatalkan.\n(Saran: Ekspor CSV dulu.)')) return;
    S = salin(BAWAAN); simpan(); renderPengaturan(); renderSemua(); kirimSync();
  };

  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.code === 'Space') { e.preventDefault(); undi(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!$('btnSah').disabled) putuskan('sah'); }
  });

  Bus.on(function (m) {
    if (!m) return;
    if (m.type === 'display-ready') kirimSync();
    else if (m.type === 'spin-done') selesaiPutar();
  });

  // ---------- status layar (Electron) / tombol buka tab (web) ----------
  if (window.electronApp) {
    ['btnPindahLayar', 'btnFullscreen', 'btnMuatUlang'].forEach(function (id) { $(id).hidden = false; });
    $('btnPindahLayar').onclick = function () { window.electronApp.pindahLayar(); };
    $('btnFullscreen').onclick = function () { window.electronApp.toggleFullscreen(); };
    $('btnMuatUlang').onclick = function () { window.electronApp.muatUlangLayar(); };
    window.electronApp.onStatusLayar(function (s) {
      var el = $('statusLayar');
      el.textContent = s.teks;
      el.className = 'status-layar ' + (s.eksternal ? 'ok' : 'peringatan');
    });
    window.electronApp.lokasiData().then(function (p) { $('lokasiData').textContent = 'Data tersimpan otomatis di: ' + p; });
  } else {
    $('btnBukaLayar').hidden = false;
    $('bannerWeb').hidden = false;
    $('statusLayar').textContent = 'Mode web — layar proyektor dibuka di jendela terpisah';
    $('btnBukaLayar').onclick = function () { window.open('display.html', 'layarUndian', 'width=1280,height=720'); };
    $('lokasiData').textContent = 'Data tersimpan di browser ini (localStorage).';
  }

  // ---------- mulai ----------
  Store.load().then(function (data) {
    S = data && data.versi === 1 ? data : salin(BAWAAN);
    if (S.pengaturan.ucapan == null) S.pengaturan.ucapan = BAWAAN.pengaturan.ucapan;
    // Jika aplikasi tertutup saat nomor menunggu keputusan, nomor itu tetap ditampilkan.
    renderPengaturan();
    ikatPengaturan();
    renderSemua();
    kirimSync();
  });
})();
