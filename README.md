# ALICE — Generator Atensi Pimpinan Otomatis (Lapas Kelas IIB Purwakarta)

Aplikasi web statis berbasis **HTML, CSS, dan JavaScript native** dengan sistem desain **Shadcn UI** untuk menyusun laporan atensi pimpinan secara cepat, rapi, dan konsisten. Dirancang agar siap di-hosting gratis di **GitHub Pages** serta dapat dihubungkan ke **Google Apps Script** sebagai backend arsip (opsional).

## Fitur Utama
- **5 Templat Laporan Terstruktur**:
  - **Atensi Polos** (laporan umum/insidentil)
  - **Atensi Kunjungan** (rekap pengunjung, WBP, sesi, & barang titipan)
  - **Atensi Kegiatan** (pembinaan, sosialisasi, rapat dinas)
  - **Atensi Apel Pagi** (kekuatan pegawai, pembina/komandan apel, pokok amanat)
  - **Atensi Astekpam** (serah terima regu pengamanan, data penghuni, situasi kamtib)
- **Validasi Foto Landscape Otomatis**: Mendeteksi orientasi gambar saat diunggah dan memberi peringatan jika foto berposisi *portrait*.
- **Pratinjau Real-Time (Teks WA & Dokumen PDF)**: Siap salin ke WhatsApp/Telegram atau dicetak langsung ke PDF dengan format kop instansi.
- **Bantuan AI Terintegrasi**: Tombol **Salin Prompt AI** otomatis menyusun konteks laporan untuk ditempel ke Claude, ChatGPT, Gemini, atau Grok.
- **Arsip Lokal + Sinkronisasi Google Apps Script**: Data teks dan foto dokumentasi (dikompresi otomatis) tersimpan secara lokal di browser (`localStorage` + `IndexedDB`), serta dapat disinkronkan ke **Google Sheets** & **Google Drive** melalui `gas-backend/Code.gs`.
- **Mode Terang & Gelap (Dark Mode)** serta tata letak responsif untuk HP maupun desktop.

## Struktur Proyek
```text
alice-lapas-purwakarta/
├── index.html
├── assets/
│   ├── kemenimipas.png        # Logo Kemenimipas (kop surat kiri & header)
│   ├── pemasyarakatan.png     # Logo Pemasyarakatan (kop surat kanan & header)
│   ├── template-2-frame.png   # Template kolase polos 2 frame (1201x1200)
│   ├── template-4-frame.png   # Template kolase polos 4 frame (1200x1200)
│   ├── template-6-frame.png   # Template kolase polos 6 frame (1201x1200)
│   └── template-apel-pagi.jpg # Template kolase 8-slot khusus Atensi Apel Pagi
├── css/
│   ├── shadcn-tokens.css   # Token warna, radius, dan tipografi ala Shadcn UI
│   └── styles.css          # Komponen UI native & stylesheet cetak PDF
├── js/
│   ├── templates.js        # Konfigurasi 5 jenis atensi & formatter teks
│   ├── storage.js          # Penyimpanan localStorage & fetch Apps Script
│   └── app.js              # Logika form dinamis, upload foto, & pratinjau
├── gas-backend/
│   └── Code.gs             # Backend opsional Google Apps Script (Google Sheets)
└── README.md
```

## Cara Deploy ke GitHub Pages
1. Buat repositori baru di GitHub (misalnya `alice-lapas-purwakarta`).
2. Unggah seluruh isi folder ini (kecuali jika ingin memisahkan `gas-backend`) ke cabang `main`.
3. Buka **Settings → Pages** di repositori GitHub.
4. Pada **Source**, pilih **Deploy from a branch**, pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
5. Situs akan aktif di `https://<username>.github.io/alice-lapas-purwakarta/`.

## Cara Menghubungkan Backend Google Apps Script (Opsional)
1. Buat **Google Sheets** baru di Google Drive.
2. Buka menu **Extensions → Apps Script**.
3. Salin isi file `gas-backend/Code.gs` ke editor Apps Script, lalu simpan.
4. Klik **Deploy → New deployment → Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - Setujui izin akses **Google Sheets** dan **Google Drive** saat muncul dialog otorisasi. Foto akan otomatis disimpan di folder Drive **`ALICE - Arsip Foto Atensi`**.
5. Salin URL Web App (`https://script.google.com/macros/s/.../exec`).
6. Di halaman web ALICE, URL Web App default sudah terpasang otomatis. Anda juga dapat mengganti atau memutuskannya kapan saja melalui tombol **Backend** di kanan atas.
