# 🎄 Door Prize Natal 8 Desember 2026 — GPT. Kristus Raja Tewah

Aplikasi pengundian nomor kupon door prize untuk acara Natal GPT. Kristus Raja Tewah:

- **Dashboard panitia** tampil di layar laptop.
- **Layar undian** tampil **otomatis fullscreen di proyektor** (layar kedua/extended). Kalau proyektor dicolok atau dicabut saat aplikasi berjalan, layar undian pindah sendiri.
- Kode **terbuka untuk umum**, supaya jemaat bisa memeriksa bahwa undian adil.

🔗 **Demo untuk jemaat:** https://mikhaprive-flows.github.io/pengundian-natal-gpt-tewah-2026/

## Bagaimana keadilan undian dijamin?

Seluruh logika pengacakan ada di satu file kecil: [`app/shared/undian.js`](app/shared/undian.js).

1. Angka acak berasal dari `crypto.getRandomValues()`, generator acak kriptografis bawaan sistem operasi (bukan `Math.random()`).
2. *Rejection sampling* memastikan setiap nomor punya peluang **persis sama**.
3. Nomor yang sudah menang dikeluarkan dari kumpulan, jadi tidak bisa menang dua kali.
4. Tidak ada daftar pemenang yang disiapkan sebelumnya, dan tidak ada fitur untuk memilih pemenang.
5. Angka yang berputar di layar hanya animasi. Pemenang ditentukan tepat saat tombol **UNDI** ditekan.
6. Uji statistik (chi-kuadrat) dijalankan otomatis setiap kali kode berubah: [`test/undian.test.js`](test/undian.test.js).

Halaman demo memakai file `undian.js` yang **sama persis** dengan aplikasi di laptop saat acara.

## Struktur folder

```
app/                 Tampilan & logika (dipakai aplikasi desktop DAN demo web)
  shared/undian.js   ← logika pengacakan (satu-satunya penentu pemenang)
  shared/bridge.js   komunikasi dashboard ↔ layar proyektor
  shared/efek.js     salju, confetti, suara (offline)
  control.*          dashboard panitia
  display.*          layar proyektor
  index.html         halaman cara kerja untuk jemaat
electron/            aplikasi desktop: deteksi proyektor otomatis, penyimpanan data
test/                uji otomatis logika undian
setup.bat            instal dependency (sekali, butuh internet)
jalankan.bat         jalankan aplikasi
build.bat            buat versi portable untuk laptop gereja
PANDUAN-PANITIA.txt  panduan singkat untuk operator saat acara
```

## Untuk panitia

### A. Di laptop yang dipakai untuk menyiapkan (butuh internet sekali)
1. Pasang [Node.js LTS](https://nodejs.org).
2. Klik dua kali **`setup.bat`**.
3. Klik dua kali **`build.bat`** → terbentuk folder `dist\Pengundian-Natal-win32-x64`.

### B. Di laptop gereja (Windows 10/11 64-bit, tanpa instalasi, tanpa internet)
1. Salin folder `dist\Pengundian-Natal-win32-x64` lewat flashdisk.
2. Colok proyektor, tekan **Windows + P → Extend**.
3. Klik dua kali **`Pengundian-Natal.exe`**.

Panduan operasional lengkap ada di [`PANDUAN-PANITIA.txt`](PANDUAN-PANITIA.txt).

### Pintasan keyboard di dashboard
| Tombol | Fungsi |
|---|---|
| `Spasi` | Undi |
| `Enter` | Sah / Hadir |
| `F11` / `Esc` (di layar undian) | Masuk / keluar fullscreen |

## Untuk pengembang

```powershell
npm install      # pasang dependency
npm start        # jalankan aplikasi
npm test         # uji logika undian
npm run build    # buat versi portable di folder dist/
```

Demo web di GitHub Pages di-deploy otomatis oleh GitHub Actions (`.github/workflows/pages.yml`) dari folder `app/` setiap ada push ke `main`.

Lisensi: MIT
