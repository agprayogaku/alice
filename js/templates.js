/**
 * Konfigurasi templat 5 jenis Laporan Atensi Lapas Kelas IIB Purwakarta
 * disesuaikan dengan format resmi di folder Redaksi.
 */
(function (global) {
  'use strict';

  const DEFAULT_KALAPAS = 'MIZAN MUHAMI';

  const APEL_PAGI_SLOTS = [
    { key: 'pembina', label: 'Pembina Apel', orientation: 'portrait' },
    { key: 'peserta', label: 'Peserta Apel', orientation: 'landscape' },
    { key: 'struktural', label: 'Pejabat Struktural', orientation: 'portrait' },
    { key: 'pemimpin', label: 'Pemimpin Apel', orientation: 'portrait' },
    { key: 'mc', label: 'Pembawa Acara', orientation: 'portrait' },
    { key: 'dirigen', label: 'Dirigen', orientation: 'portrait' },
    { key: 'tridharma', label: 'Pembaca Tri Dharma', orientation: 'portrait' },
    { key: 'doa', label: 'Pembaca Doa', orientation: 'portrait' }
  ];

  // Dasar hukum baku sesuai Redaksi_Sidak.txt, Redaksi_Sidak_1.txt, dan Redaksi_Sidak_Urine.txt
  const SIDAK_DASAR_HUKUM = [
    '1. UU RI Nomor 22 Tahun 2022 Tentang Pemasyarakatan;',
    '2. Permenkum HAM No. 8 Tahun 2024 tentang Penyelenggaraan Keamanan dan Ketertiban pada Satker Pemasyarakatan;',
    '3. Keputusan Direktur Jenderal Pemasyarakatan Kemenkumham RI nomor PAS-38.OT.02.02 tahun 2021 tentang Program Pelaksanaan Prinsip Dasar Pemasyarakatan (BACK TO BASICS);',
    '4. Intruksi Kepala Kantor Wilayah Direktorat Jenderal Pemasyarakatan Jawa Barat Nomor: WP.11-216.PK.09.01 Tahun 2025 Tentang Program Pemberantasan Narkoba dan Penipuan Dengan Berbagai Modus.'
  ];

  const DEFAULT_BARANG_TEMUAN = [
    { nama: 'Sendok stainless', jumlah: '5 buah' },
    { nama: 'Potongan besi', jumlah: '2 buah' }
  ];

  const DEFAULT_ASTEKPAM_INVENTARIS = [
    '1) Pepper gun : 2 pucuk',
    '2) Amunisi : 3 buah',
    '3) APAR : 13 buah',
    '4) Garet : 1 buah',
    '5) Loker Hp : 1 buah',
    '6) Tongkat : 3 buah',
    '7) Gembok : 93 buah',
    '8) Handy Talky : 7 buah',
    '9) Borgol : 2 buah',
    '10) Lonceng : 5 buah',
    '11) Senter : 8 buah',
    '12) Lampu Emergency : 6 buah',
    '13) Panik Button : 1 buah',
    '14) Papan Tugas : 2 buah',
    '15) Papan Penghuni : 2 buah',
    '16) Kotak Kunci : 1 buah',
    '17) Lemari : 2 buah',
    '18) Meja : 7 buah',
    '19) Kursi : 10 buah',
    '20) Monitor CCTV : 8 buah',
    '21) Kotak P3K : 1 buah',
    '22) Payung : 4 buah',
    '23) Jam Dinding : 3 buah',
    '24) Camera CCTV : 36 buah',
    '25) Senpi P3A : 1 Pucuk',
    '26) Amunisi P3A : 5 Buah',
    '27) Senpi Shotgun : 2 Pucuk',
    '28) Amunisi Shotgun : 10 buah'
  ].join('\n');

  function isSidakSubformat(data) {
    return data?.subFormat === 'Sidak Blok Hunian' || data?.subFormat === 'Sidak & Tes Urine';
  }

  function parseDateParts(dateStr) {
    if (!dateStr) {
      return { hari: '-', tanggal: '-', bulan: '-', tahun: '-', full: '-' };
    }
    const date = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(date.getTime())) {
      return { hari: '-', tanggal: dateStr, bulan: '', tahun: '', full: dateStr };
    }
    const hari = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
    const tanggal = String(date.getDate());
    const bulan = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(date);
    const tahun = String(date.getFullYear());
    return { hari, tanggal, bulan, tahun, full: `${hari}, ${tanggal} ${bulan} ${tahun}` };
  }

  function formatIndonesianDate(dateStr) {
    return parseDateParts(dateStr).full;
  }

  function formatDateShort(dateStr) {
    const p = parseDateParts(dateStr);
    if (p.full === '-') return '-';
    return `${p.tanggal} ${p.bulan} ${p.tahun}`;
  }

  function commonExecutionFields(defaults = {}) {
    return [
      { id: 'tanggal', label: 'Tanggal Pelaksanaan', type: 'date', required: true },
      { id: 'jamMulai', label: 'Jam Mulai (WIB)', type: 'time', required: true, defaultValue: defaults.jamMulai || '08:00' },
      { id: 'jamSelesai', label: 'Jam Selesai (WIB)', type: 'text', placeholder: 'selesai / 09:00', defaultValue: defaults.jamSelesai || 'selesai' },
      { id: 'lokasi', label: 'Tempat', type: 'text', placeholder: 'Lapas Kelas IIB Purwakarta', defaultValue: defaults.lokasi || 'Lembaga Pemasyarakatan Kelas IIB Purwakarta' },
      { id: 'kalapas', label: 'Nama Kalapas (Penandatangan)', type: 'text', defaultValue: DEFAULT_KALAPAS },
      { id: 'pelaksana', label: 'Pelaksana / Penanggung Jawab (Internal)', type: 'text', placeholder: 'Contoh: Tim Humas / Regu Pengamanan', defaultValue: defaults.pelaksana || 'Tim Divisi Humas' },
      { id: 'perihal', label: 'Judul Kegiatan (*I. KEGIATAN*)', type: 'text', full: true, required: true, placeholder: defaults.perihalPlaceholder || 'Judul laporan kegiatan', defaultValue: defaults.perihal || '' }
    ];
  }

  const ATENSI_TYPES = {
    polos: {
      id: 'polos',
      label: 'Polos',
      title: 'Formulir Atensi Polos',
      description: 'Mengikuti Template_Redaksi_Atensi.txt untuk laporan atensi umum kepada pimpinan.',
      fields: [
        ...commonExecutionFields({ perihalPlaceholder: 'Contoh: Pelaksanaan Sosialisasi / Rapat Koordinasi' }),
        { id: 'narasi', label: 'Uraian Kegiatan (*III. URAIAN KEGIATAN*)', type: 'textarea', full: true, required: true, placeholder: 'Tuliskan rangkaian kegiatan (tiap baris menjadi poin bernomor secara otomatis)...' },
        { id: 'tambahanSaran', label: 'Tambahan Saran Tindak Lanjut (Opsional)', type: 'text', full: true, placeholder: 'Tambahan poin di bawah "Mendokumentasikan dan melaporkan kegiatan kepada pimpinan."' }
      ]
    },
    kunjungan: {
      id: 'kunjungan',
      label: 'Kunjungan',
      title: 'Formulir Atensi Kunjungan',
      description: 'Mengikuti Redaksi_Kunjungan.txt lengkap dengan susunan petugas & rekap pengunjung SDP.',
      fields: [
        ...commonExecutionFields({
          jamMulai: '08:30',
          jamSelesai: '14:30',
          lokasi: 'Ruang Pelayanan Kunjungan Lapas Kelas IIB Purwakarta',
          perihalPlaceholder: 'Kosongkan untuk otomatis: Pelaksanaan Pelayanan Kunjungan <Hari, Tanggal>',
          pelaksana: 'Tim Layanan Kunjungan'
        }),
        { id: 'jenisLayanan', label: 'Layanan Kunjungan', type: 'select', options: ['Tahanan/Narapidana', 'Narapidana', 'Tahanan'] },
        { id: 'pengawasLayanan', label: 'Pengawas Layanan', type: 'text', placeholder: 'Nama petugas' },
        { id: 'koordinator', label: 'Koordinator', type: 'text', placeholder: 'Nama petugas' },
        { id: 'dutaLayanan', label: 'Duta Layanan', type: 'text', placeholder: 'Nama petugas' },
        { id: 'pendaftaranSdp', label: 'Pendaftaran SDP / PTSP', type: 'text', placeholder: 'Nama petugas' },
        { id: 'penggeledahanBarang', label: 'Penggeledahan Barang', type: 'text', placeholder: 'Nama petugas' },
        { id: 'penggeledahanPria', label: 'Penggeledahan Pengunjung Pria', type: 'text', placeholder: 'Nama petugas' },
        { id: 'penggeledahanWanita', label: 'Penggeledahan Pengunjung Wanita', type: 'text', placeholder: 'Nama petugas' },
        { id: 'pengawasRuang', label: 'Pengawas R. Kunjungan', type: 'text', placeholder: 'Nama petugas' },
        { id: 'pendaftarLaki', label: 'Pendaftar Laki-laki', type: 'number', defaultValue: '0' },
        { id: 'pendaftarPerempuan', label: 'Pendaftar Perempuan', type: 'number', defaultValue: '0' },
        { id: 'pengikutLaki', label: 'Pengikut Laki-laki', type: 'number', defaultValue: '0' },
        { id: 'pengikutPerempuan', label: 'Pengikut Perempuan', type: 'number', defaultValue: '0' },
        { id: 'pengikutAnak', label: 'Pengikut Anak-anak', type: 'number', defaultValue: '0' },
        { id: 'narasi', label: 'Catatan Tambahan Layanan (Opsional)', type: 'textarea', full: true, placeholder: 'Catatan kendala teknis atau situasi khusus jika ada (default: tidak terdapat kendala teknis).' }
      ]
    },
    kegiatan: {
      id: 'kegiatan',
      label: 'Kegiatan',
      title: 'Formulir Atensi Kegiatan',
      description: 'Mengikuti format Redaksi Kegiatan (Umum, Senam WBP, Asimilasi/SAE, Sidak, & Sidak Tes Urine).',
      fields: [
        { id: 'subFormat', label: 'Jenis Redaksi Kegiatan', type: 'select', full: true, rerenderOnChange: true, options: ['Kegiatan Umum', 'Senam Kebugaran WBP', 'Asimilasi / SAE', 'Sidak Blok Hunian', 'Sidak & Tes Urine'] },
        ...commonExecutionFields({ perihalPlaceholder: 'Contoh: Pelaksanaan Senam Kebugaran Jasmani Warga Binaan' }),
        {
          id: 'kamarBlok',
          label: 'Kamar / Blok Hunian yang Digeledah',
          type: 'text',
          placeholder: 'Contoh: Blok C.02 / Blok A.08 & A.09',
          defaultValue: 'Blok C.02',
          visibleWhen: isSidakSubformat
        },
        {
          id: 'hasilUrineWbp',
          label: 'Hasil Tes Urine WBP',
          type: 'text',
          placeholder: 'Contoh: 4 Orang negatif',
          defaultValue: '4 orang negatif',
          visibleWhen: (d) => d?.subFormat === 'Sidak & Tes Urine'
        },
        {
          id: 'hasilUrinePetugas',
          label: 'Hasil Tes Urine Petugas',
          type: 'text',
          placeholder: 'Contoh: 2 Orang negatif',
          defaultValue: '2 orang negatif',
          visibleWhen: (d) => d?.subFormat === 'Sidak & Tes Urine'
        },
        {
          id: 'barangTemuan',
          label: 'Daftar Barang Temuan Hasil Sidak / Penggeledahan',
          type: 'item-list',
          full: true,
          defaultValue: DEFAULT_BARANG_TEMUAN,
          visibleWhen: isSidakSubformat
        },
        { id: 'narasi', label: 'Uraian Kegiatan Tambahan', type: 'textarea', full: true, required: true, placeholder: 'Tuliskan kronologi poin per baris (untuk Sidak, poin pembuka, barang temuan, & himbauan sudah tersusun otomatis)...' },
        { id: 'tambahanSaran', label: 'Saran & Tindak Lanjut Tambahan (Opsional)', type: 'text', full: true, placeholder: 'Contoh: Menginventarisir barang hasil razia untuk pemusnahan' }
      ]
    },
    'apel-pagi': {
      id: 'apel-pagi',
      label: 'Apel Pagi',
      title: 'Formulir Atensi Apel Pagi',
      description: 'Mengikuti format Redaksi Atensi Pimpinan & tata letak kolase 8 slot Apel Pagi.',
      fields: [
        ...commonExecutionFields({
          jamMulai: '07:30',
          jamSelesai: '08:00',
          lokasi: 'Halaman Lapas Kelas IIB Purwakarta',
          perihal: 'Pelaksanaan Apel Pagi Petugas Lembaga Pemasyarakatan Kelas IIB Purwakarta',
          pelaksana: 'Petugas Apel Pagi'
        }),
        { id: 'pembinaApel', label: 'Pembina Apel', type: 'text', required: true, placeholder: 'Nama & Jabatan Pembina Apel' },
        { id: 'pemimpinApel', label: 'Pemimpin Apel', type: 'text', placeholder: 'Nama Pemimpin Apel' },
        { id: 'pembawaAcara', label: 'Pembawa Acara', type: 'text', placeholder: 'Nama Pembawa Acara' },
        { id: 'dirigen', label: 'Dirigen', type: 'text', placeholder: 'Nama Dirigen' },
        { id: 'pembacaTriDharma', label: 'Pembaca Tri Dharma', type: 'text', placeholder: 'Nama Pembaca Tri Dharma' },
        { id: 'pembacaDoa', label: 'Pembaca Doa', type: 'text', placeholder: 'Nama Pembaca Doa' },
        { id: 'totalPegawai', label: 'Jumlah Pegawai Seharusnya', type: 'number', defaultValue: '0' },
        { id: 'hadir', label: 'Jumlah Pegawai Hadir', type: 'number', defaultValue: '0' },
        { id: 'tidakHadir', label: 'Keterangan Tidak Hadir', type: 'text', full: true, placeholder: 'Contoh: Cuti 2, Dinas Luar 1, Lepas Piket 6' },
        { id: 'narasi', label: 'Pokok-Pokok Amanat Pembina Apel', type: 'textarea', full: true, required: true, placeholder: 'Tuliskan amanat/arahan pembina apel (tiap baris menjadi poin bernomor)...' }
      ]
    },
    astekpam: {
      id: 'astekpam',
      label: 'Astekpam',
      title: 'Formulir Atensi Astekpam',
      description: 'Mengikuti Redaksi_Astekpam.txt (Aplusan regu pengamanan, isi Lapas, & 28 item inventaris).',
      fields: [
        { id: 'tanggal', label: 'Tanggal Pelaksanaan', type: 'date', required: true },
        { id: 'shiftLabel', label: 'Waktu Astekpam', type: 'select', options: ['Pagi', 'Siang', 'Malam'] },
        { id: 'jamMulai', label: 'Jam Mulai (WIB)', type: 'time', required: true, defaultValue: '07:00' },
        { id: 'jamSelesai', label: 'Jam Selesai (WIB)', type: 'text', defaultValue: '07:10' },
        { id: 'lokasi', label: 'Tempat', type: 'text', defaultValue: 'Steril area Lapas Kelas IIB Purwakarta' },
        { id: 'kalapas', label: 'Nama Kalapas (Penandatangan)', type: 'text', defaultValue: 'Mizan Muhami' },
        { id: 'pelaksana', label: 'Pelaksana (Karupam / Piket)', type: 'text', defaultValue: 'Regu Pengamanan' },
        { id: 'perihal', label: 'Judul Khusus (Opsional)', type: 'text', placeholder: 'Kosongkan untuk format otomatis Dari Regu Lama kepada Regu Baru' },

        { id: 'reguLamaNama', label: 'Regu Lama (Menyerahkan)', type: 'text', required: true, placeholder: 'Contoh: Rupam III (Dinas Malam)', defaultValue: 'Rupam III (Dinas Malam)' },
        { id: 'reguLamaKarupam', label: 'Karupam Lama', type: 'text', placeholder: 'Nama Karupam' },
        { id: 'reguLamaPersonil', label: 'Personil Regu Lama (Orang)', type: 'number', defaultValue: '4' },
        { id: 'reguLamaP2u', label: 'P2U Regu Lama (Orang)', type: 'number', defaultValue: '2' },
        { id: 'reguLamaWanita', label: 'Blok Wanita Regu Lama', type: 'text', defaultValue: '-' },
        { id: 'reguLamaTidakHadir', label: 'Tidak Hadir & Keterangan (Regu Lama)', type: 'text', defaultValue: '-' },

        { id: 'reguBaruNama', label: 'Regu Baru (Menerima)', type: 'text', required: true, placeholder: 'Contoh: Rupam II (Dinas Pagi)', defaultValue: 'Rupam II (Dinas Pagi)' },
        { id: 'reguBaruKarupam', label: 'Karupam Baru', type: 'text', placeholder: 'Nama Karupam' },
        { id: 'reguBaruPersonil', label: 'Personil Regu Baru (Orang)', type: 'number', defaultValue: '4' },
        { id: 'reguBaruP2u', label: 'P2U Regu Baru (Orang)', type: 'number', defaultValue: '2' },
        { id: 'reguBaruWanita', label: 'Blok Wanita Regu Baru', type: 'text', defaultValue: '1' },
        { id: 'reguBaruTidakHadir', label: 'Tidak Hadir & Keterangan (Regu Baru)', type: 'text', defaultValue: '-' },

        { id: 'perwiraLibur', label: 'Perwira Piket Hari Libur', type: 'text', defaultValue: '-' },
        { id: 'bantuanLibur', label: 'Perbantuan Jaga Hari Libur', type: 'text', defaultValue: '-' },
        { id: 'perwiraKontrol', label: 'Perwira Piket Kontrol', type: 'text', defaultValue: '-' },
        { id: 'bantuanMalam', label: 'Perbantuan Jaga Malam', type: 'text', defaultValue: '-' },
        { id: 'piketDapur', label: 'Piket Dapur', type: 'text', defaultValue: '-' },

        { id: 'kapasitasLapas', label: 'Kapasitas Lapas (Orang)', type: 'number', defaultValue: '250' },
        { id: 'narapidana', label: 'Jumlah Narapidana (Orang)', type: 'number', defaultValue: '0' },
        { id: 'tahanan', label: 'Jumlah Tahanan (Orang)', type: 'number', defaultValue: '0' },
        { id: 'diLuarLapas', label: 'WBP Di Luar Lapas', type: 'text', defaultValue: '-' },
        { id: 'narasi', label: 'Keterangan Isi Lapas / Kejadian Menonjol', type: 'textarea', full: true, defaultValue: 'Situasi Lapas dalam keadaan aman, tertib, kondusif dan terkendali.' },
        { id: 'inventaris', label: '5. Inventaris Pengamanan', type: 'textarea', full: true, defaultValue: DEFAULT_ASTEKPAM_INVENTARIS }
      ]
    }
  };

  function toNumberedLines(rawText, startIndex = 1) {
    const lines = String(rawText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return [];
    return lines.map((line, i) => {
      if (/^\d+[\.\)]\s/.test(line)) return line;
      return `${startIndex + i}. ${line};`;
    });
  }

  function buildStandardClosing(dateStr, kalapas, closingSentence) {
    const d = parseDateParts(dateStr);
    const tglTeks = d.full === '-' ? '-' : `${d.tanggal} ${d.bulan} ${d.tahun}`;
    return [
      `*V. PENUTUP*`,
      closingSentence || 'Demikian laporan ini disampaikan. Selanjutnya mohon arahan dan petunjuk dari Ibu Kepala Kantor Wilayah Direktorat Jenderal Pemasyarakatan Jawa Barat.',
      ``,
      `Purwakarta, ${tglTeks}`,
      `Hormat kami,`,
      `Kepala Lembaga Pemasyarakatan Kelas IIB Purwakarta`,
      ``,
      `*${(kalapas || DEFAULT_KALAPAS).toUpperCase()}*`
    ];
  }

  function buildSidakText(data) {
    const d = parseDateParts(data.tanggal);
    const isUrine = data.subFormat === 'Sidak & Tes Urine';
    const kamar = data.kamarBlok || 'Blok Hunian';
    const items = Array.isArray(data.barangTemuan)
      ? data.barangTemuan.filter((item) => item && item.nama && item.nama.trim())
      : [];

    const barangLines = items.length
      ? items.map((item) => `- ${item.nama.trim()} : ${(item.jumlah || '1 buah').trim()}`)
      : ['- Nihil (tidak ditemukan barang terlarang)'];

    const defaultTitle = isUrine
      ? 'Cegah Gangguan Keamanan dan Ketertiban, Lapas Purwakarta Gelar Sidak Blok Hunian dan Tes Urine'
      : 'Cegah Gangguan Keamanan dan Ketertiban, Lapas Purwakarta Gelar Sidak Blok Hunian';

    const uraian = [
      `1. Pada hari ${d.full} telah dilaksanakan kegiatan Penggeledahan Kamar Hunian ${kamar} oleh Tim Penggeledahan Lapas Kelas IIB Purwakarta;`,
      `2. Kegiatan tersebut dipimpin dan dilaksanakan langsung oleh jajaran pengamanan yang bertugas;`,
      `3. Hasil razia ditemukan barang-barang sebagai berikut:`,
      ...barangLines,
      ``
    ];

    let stepNum = 4;
    if (isUrine) {
      uraian.push(
        `${stepNum}. Kegiatan penggeledahan dilanjutkan dengan tes urin terhadap Warga Binaan dan petugas dengan hasil sebagai berikut:`,
        `- WBP: ${data.hasilUrineWbp || '4 orang negatif'}`,
        `- Petugas: ${data.hasilUrinePetugas || '2 orang negatif'}`,
        ``
      );
      stepNum += 1;
    }

    uraian.push(
      `${stepNum}. Setelah melaksanakan penggeledahan kamar hunian, petugas pelaksana penggeledahan memberikan sosialisasi serta himbauan kepada Warga Binaan untuk mematuhi tata tertib dan aturan yang telah ditetapkan serta menjaga kondusifitas keamanan dan ketertiban Lapas Kelas IIB Purwakarta;`
    );

    if (data.narasi && data.narasi.trim()) {
      uraian.push(...toNumberedLines(data.narasi, stepNum + 1));
    }

    return [
      `*LAPORAN ATENSI PIMPINAN*`,
      ``,
      `Kepada Yth :`,
      `1. Kepala Kantor Wilayah Direktorat Jenderal Pemasyarakatan Jawa Barat`,
      `2. Pembina Wilayah I`,
      ``,
      `Dari :`,
      `Kepala Lembaga Pemasyarakatan Kelas IIB Purwakarta`,
      ``,
      `*I. DASAR*`,
      ...SIDAK_DASAR_HUKUM,
      ``,
      `*II. KEGIATAN*`,
      data.perihal || defaultTitle,
      ``,
      `*III. PELAKSANAAN KEGIATAN*`,
      `Hari/Tanggal  : ${d.full}`,
      `Pukul         : ${data.jamMulai || '15:00'} WIB s.d. ${data.jamSelesai || 'selesai'}`,
      `Tempat        : ${data.lokasi || 'Blok Hunian Lapas Purwakarta'}`,
      ``,
      `*IV. URAIAN KEGIATAN*`,
      ...uraian,
      ``,
      `*V. SARAN DAN TINDAK LANJUT*`,
      `1. Melaporkan hasil kegiatan kepada pimpinan;`,
      `2. Membuat laporan pelaksanaan kegiatan;`,
      `3. Menginventarisir barang hasil razia untuk selanjutnya dilakukan pemusnahan;`,
      ...(data.tambahanSaran ? [`4. ${data.tambahanSaran};`] : []),
      ``,
      `*VI. PENUTUP*`,
      `Demikian laporan yang dapat kami sampaikan, selanjutnya mohon petunjuk dan arahan Kakanwil Ditjenpas Jawa Barat.`,
      ``,
      `Purwakarta, ${formatDateShort(data.tanggal)}`,
      `Hormat kami,`,
      `Kepala Lapas Kelas IIB Purwakarta`,
      ``,
      `*${(data.kalapas || DEFAULT_KALAPAS).toUpperCase()}*`
    ].join('\n');
  }

  function buildPolosOrKegiatanText(typeId, data) {
    if (typeId === 'kegiatan' && isSidakSubformat(data)) {
      return buildSidakText(data);
    }

    const d = parseDateParts(data.tanggal);
    const tglKoma = d.full === '-' ? '-' : `${d.tanggal}, ${d.bulan} ${d.tahun}`;
    const waktu = `${data.jamMulai || '08:00'} s.d ${data.jamSelesai || 'selesai'}`;
    const uraianLines = toNumberedLines(data.narasi, 1);
    const nextNum = uraianLines.length + 1;

    const apelExtra = typeId === 'apel-pagi'
      ? [
          `Susunan Petugas Apel:`,
          `- Pembina Apel : ${data.pembinaApel || '-'}`,
          `- Pemimpin Apel : ${data.pemimpinApel || '-'}`,
          `- Pembawa Acara : ${data.pembawaAcara || '-'}`,
          `- Dirigen : ${data.dirigen || '-'}`,
          `- Pembaca Tri Dharma : ${data.pembacaTriDharma || '-'}`,
          `- Pembaca Doa : ${data.pembacaDoa || '-'}`,
          `Kekuatan Pegawai : ${data.hadir || 0} / ${data.totalPegawai || 0} Hadir${data.tidakHadir ? ` (${data.tidakHadir})` : ''}`,
          ``
        ]
      : [];

    return [
      `*LAPORAN ATENSI PIMPINAN*`,
      ``,
      `Kepada Yth,`,
      `1. Kepala Kantor Wilayah Direktorat Jenderal Pemasyarakatan Jawa Barat;`,
      `2. Pembina Wilayah I.`,
      ``,
      `Dari,`,
      `Kepala Lembaga Pemasyarakatan Kelas IIB Purwakarta`,
      ``,
      `*I. KEGIATAN*`,
      data.perihal || '-',
      ``,
      `*II. PELAKSANAAN KEGIATAN*`,
      ``,
      `Hari : ${d.hari}`,
      `Tanggal : ${tglKoma}`,
      `Waktu    : ${waktu}`,
      `Tempat  : ${data.lokasi || '-'}`,
      ``,
      `*III. URAIAN KEGIATAN*`,
      ...apelExtra,
      ...(uraianLines.length ? uraianLines : ['1. -;']),
      `${nextNum}. Kegiatan berjalan aman dengan lancar;`,
      ``,
      `*IV. SARAN TINDAK LANJUT*`,
      `- Mendokumentasikan dan melaporkan kegiatan kepada pimpinan.`,
      ...(data.tambahanSaran ? [`- ${data.tambahanSaran}`] : []),
      ``,
      ...buildStandardClosing(data.tanggal, data.kalapas)
    ].join('\n');
  }

  function buildKunjunganText(data) {
    const d = parseDateParts(data.tanggal);
    const tglPendek = formatDateShort(data.tanggal);
    const tglKoma = d.full === '-' ? '-' : `${d.tanggal}, ${d.bulan} ${d.tahun}`;
    const pL = Number(data.pendaftarLaki) || 0;
    const pP = Number(data.pendaftarPerempuan) || 0;
    const totalPendaftar = pL + pP;

    const iL = Number(data.pengikutLaki) || 0;
    const iP = Number(data.pengikutPerempuan) || 0;
    const iA = Number(data.pengikutAnak) || 0;
    const totalPengikut = iL + iP + iA;
    const totalKeseluruhan = totalPendaftar + totalPengikut;

    const judul = data.perihal || `Pelaksanaan Pelayanan Kunjungan ${d.full} di Lapas Kelas IIB Purwakarta`;

    return [
      `*LAPORAN ATENSI PIMPINAN*`,
      ``,
      `Kepada Yth,`,
      `1. Kepala Kantor Wilayah Direktorat Jenderal Pemasyarakatan Jawa Barat;`,
      `2. Pembina Wilayah I.`,
      ``,
      `Dari,`,
      `Kepala Lembaga Pemasyarakatan Kelas IIB Purwakarta`,
      ``,
      `*I. KEGIATAN*`,
      judul,
      ``,
      `*II. PELAKSANAAN KEGIATAN*`,
      `Hari : ${d.hari}`,
      `Tanggal : ${tglKoma}`,
      `Waktu    : ${data.jamMulai || '08:30'} s.d selesai`,
      `Tempat  : ${data.lokasi || 'Lapas Kelas IIB Purwakarta'}`,
      ``,
      `*III. URAIAN KEGIATAN*`,
      `1. Pada hari ${d.full} telah dilaksanakan Pelayanan Kunjungan ${data.jenisLayanan || 'Tahanan/Narapidana'} dengan susunan petugas sebagai berikut:`,
      ``,
      `KUNJUNGAN SESI 1 (08.30-11.30 WIB) & SESI 2 (13.00-14.30 WIB)`,
      `* Pengawas Layanan : ${data.pengawasLayanan || '-'};`,
      `* Koordinator : ${data.koordinator || '-'};`,
      `* Duta Layanan : ${data.dutaLayanan || '-'};`,
      `* Pendaftaran SDP / PTSP : ${data.pendaftaranSdp || '-'};`,
      `* Penggeledahan Barang : ${data.penggeledahanBarang || '-'};`,
      `* Penggeledahan Pengunjung Pria : ${data.penggeledahanPria || '-'};`,
      `* Penggeledahan Pengunjung Wanita : ${data.penggeledahanWanita || '-'};`,
      `* Pengawas R. Kunjungan : ${data.pengawasRuang || '-'};`,
      ``,
      `Kegiatan Pelayanan Kunjungan Mulai pukul :`,
      `- Sesi 1 : 08.30 s/d 11.30 WIB`,
      `- Sesi 2 : 13.00 s/d 14.30 WIB`,
      ``,
      `2. Mohon izin melaporkan Kunjungan Hari ${d.hari}, ${tglPendek}:`,
      ``,
      `- Jumlah pendaftar : ${totalPendaftar} Orang`,
      `- Laki-laki : ${pL} Orang`,
      `- Perempuan : ${pP} Orang`,
      `- Jumlah pengikut : ${totalPengikut} Orang`,
      `- Laki-laki : ${iL} Orang`,
      `- Perempuan : ${iP} Orang`,
      `- Anak-anak : ${iA} Orang`,
      ``,
      `- Sumber SDP Pendaftaran Kunjungan`,
      `- Total Pengunjung Keseluruhan = ${totalKeseluruhan} Orang`,
      ...(data.narasi ? ['', `Catatan: ${data.narasi}`] : []),
      ``,
      `*IV. SARAN TINDAK LANJUT*`,
      `- Mendokumentasikan dan melaporkan kegiatan kepada pimpinan.`,
      `- Melaporkan situasi terkait pelayanan kunjungan tidak terdapat kendala teknis;`,
      ``,
      ...buildStandardClosing(data.tanggal, data.kalapas)
    ].join('\n');
  }

  function buildAstekpamText(data) {
    const d = parseDateParts(data.tanggal);
    const tglPendek = formatDateShort(data.tanggal);
    const hadirLama = (Number(data.reguLamaPersonil) || 0) + (Number(data.reguLamaP2u) || 0) + (Number(data.reguLamaWanita) || 0);
    const hadirBaru = (Number(data.reguBaruPersonil) || 0) + (Number(data.reguBaruP2u) || 0) + (Number(data.reguBaruWanita) || 0);
    const napi = Number(data.narapidana) || 0;
    const tahanan = Number(data.tahanan) || 0;
    const totalWbp = napi + tahanan;

    const judul = data.perihal ||
      `Pelaksanaan Astekpam ${data.shiftLabel || 'Pagi'} Lapas Kelas IIB Purwakarta Dari ${data.reguLamaNama || '-'} kepada ${data.reguBaruNama || '-'}`;

    return [
      `*LAPORAN KEGIATAN*`,
      `Kepada Yth :`,
      `1. Kepala Kantor Wilayah Direktorat Jenderal Pemasyarakatan Jawa Barat`,
      `2. Pembina Wilayah I`,
      ``,
      `*I. KEGIATAN*`,
      judul,
      ``,
      `*II.URAIAN/ PERISTIWA/ KEJADIAN*`,
      `1. Pada hari ${d.full} telah dilaksanakan apel serah terima regu pengamanan dimulai pukul ${data.jamMulai || '07:00'} s/d pukul ${data.jamSelesai || '07:10'} WIB.`,
      `2. Kegiatan dilaksanakan di ${data.lokasi || 'Steril area'} diikuti regu pengamanan.`,
      `3. Petugas melakukan apel serah terima regu pengamanan. Dengan perincian sbb:`,
      ``,
      `*${data.reguLamaNama || 'Regu Lama'}*`,
      `- Karupam : ${data.reguLamaKarupam || '-'}`,
      `- Personil : ${data.reguLamaPersonil || 0} Orang`,
      `- P2U : ${data.reguLamaP2u || 0} Orang`,
      `- Blok Wanita : ${data.reguLamaWanita || '-'}`,
      `- Hadir : ${hadirLama} Orang`,
      `- Tidak Hadir / Keterangan : ${data.reguLamaTidakHadir || '-'}`,
      ``,
      `*${data.reguBaruNama || 'Regu Baru'}*`,
      `- Karupam : ${data.reguBaruKarupam || '-'}`,
      `- Personil : ${data.reguBaruPersonil || 0} Orang`,
      `- P2U : ${data.reguBaruP2u || 0} Orang`,
      `- Blok Wanita : ${data.reguBaruWanita || '-'}`,
      `- Hadir : ${hadirBaru} Orang`,
      `- Tidak Hadir / Keterangan : ${data.reguBaruTidakHadir || '-'}`,
      ``,
      `Perwira Piket Hari Libur : ${data.perwiraLibur || '-'}`,
      `Perbantuan Jaga Hari Libur : ${data.bantuanLibur || '-'}`,
      `Perwira Piket Kontrol : ${data.perwiraKontrol || '-'}`,
      `Perbantuan Jaga Malam : ${data.bantuanMalam || '-'}`,
      `Piket Dapur : ${data.piketDapur || '-'}`,
      ``,
      `4. Isi Lapas:`,
      `- Kapasitas Lapas : ${data.kapasitasLapas || 250} Orang`,
      `- Isi hari ini : ${totalWbp} Orang`,
      `- Narapidana : ${napi} Orang`,
      `- Tahanan : ${tahanan} Orang`,
      `- Di dalam Lapas : ${totalWbp} Orang`,
      `- Di luar lapas : ${data.diLuarLapas || '-'}`,
      `- Keterangan : ${data.narasi || '-'}`,
      ``,
      `5. Inventaris:`,
      data.inventaris || DEFAULT_ASTEKPAM_INVENTARIS,
      ``,
      `Kondisi dalam keadaan baik.`,
      ``,
      `*III.SARAN TINDAK LANJUT*`,
      `1. Menjalankan tugas sesuai dengan Standar Operasional Prosedur (SOP).`,
      `2. Melakukan kontrol keliling pada jam - jam rawan.`,
      `3. Deteksi dini terhadap adanya gangguan kamtib dengan menjalin komunikasi dengan Warga Binaan (WBP).`,
      `4. Membuat laporan kegiatan.`,
      ``,
      `*IV.PENUTUP*`,
      `Situasi Lapas dalam keadaan aman, tertib, kondusif dan terkendali.`,
      `Demikian laporan kami, terima kasih.`,
      ``,
      `Purwakarta, ${tglPendek}`,
      `Kalapas Kelas IIB Purwakarta`,
      ``,
      `*${data.kalapas || 'Mizan Muhami'}*`
    ].join('\n');
  }

  function buildWhatsAppText(typeId, data) {
    if (typeId === 'kunjungan') return buildKunjunganText(data);
    if (typeId === 'astekpam') return buildAstekpamText(data);
    return buildPolosOrKegiatanText(typeId, data);
  }

  function buildAiPrompt(typeId, data) {
    const cfg = ATENSI_TYPES[typeId] || ATENSI_TYPES.polos;
    return [
      `Tolong bantu rapikan uraian/narasi Laporan Atensi Pimpinan untuk Lapas Kelas IIB Purwakarta sesuai gaya bahasa redaksi resmi.`,
      `Jenis Atensi: ${cfg.label}`,
      `Judul Kegiatan: ${data.perihal || '(belum diisi)'}`,
      `Draf poin/uraian:`,
      `${data.narasi || '(belum ada draf — buatkan 3-4 poin uraian kegiatan singkat dalam kalimat formal)'}`
    ].join('\n');
  }

  global.AliceTemplates = {
    ATENSI_TYPES,
    APEL_PAGI_SLOTS,
    SIDAK_DASAR_HUKUM,
    isSidakSubformat,
    formatIndonesianDate,
    formatDateShort,
    buildWhatsAppText,
    buildAiPrompt
  };
})(window);
