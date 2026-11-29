/**
 * Google Apps Script Backend untuk ALICE — Lapas Kelas IIB Purwakarta.
 * Menyimpan metadata laporan ke Google Sheets dan foto dokumentasi ke Google Drive.
 *
 * Cara pasang:
 * 1. Buka Google Sheets baru -> Extensions -> Apps Script.
 * 2. Tempelkan kode ini ke Code.gs, simpan, lalu Deploy -> New deployment -> Web app.
 * 3. Execute as: Me | Who has access: Anyone (atau sesuai kebijakan domain instansi).
 * 4. Saat pertama kali deploy/otorisasi, setujui izin akses Google Sheets & Google Drive.
 * 5. Salin Web App URL (/exec) dan masukkan ke tombol "Backend" di halaman web GitHub Pages.
 */

const SHEET_NAME = 'ArsipAtensi';
const DRIVE_FOLDER_NAME = 'ALICE - Arsip Foto Atensi';
// Ubah ke false jika foto di Google Drive hanya boleh diakses oleh akun internal/pemilik Drive.
const SHARE_PHOTO_WITH_LINK = true;

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'ID',
      'CreatedAt',
      'Jenis',
      'Tanggal',
      'JamMulai',
      'Perihal',
      'Pelaksana',
      'JumlahFoto',
      'LinkFotoDrive',
      'PayloadJSON'
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateDriveFolder(name, parentFolder) {
  const root = parentFolder || DriveApp.getRootFolder();
  const existing = root.getFoldersByName(name);
  if (existing.hasNext()) {
    return existing.next();
  }
  return root.createFolder(name);
}

function savePhotosToDrive(reportId, perihal, photos) {
  if (!Array.isArray(photos) || !photos.length) return [];

  const mainFolder = getOrCreateDriveFolder(DRIVE_FOLDER_NAME);
  const safeTitle = String(perihal || 'Laporan').replace(/[\\/:*?"<>|]/g, '-').slice(0, 50);
  const reportFolder = getOrCreateDriveFolder(`${reportId} - ${safeTitle}`, mainFolder);

  const links = [];
  photos.forEach((photo, idx) => {
    if (!photo || !photo.dataUrl) return;
    const match = String(photo.dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) return;

    const mimeType = match[1];
    const base64Data = match[2];
    const ext = mimeType.split('/')[1] === 'png' ? 'png' : 'jpg';
    const fileName = `${reportId}_foto-${idx + 1}.${ext}`;

    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
    const file = reportFolder.createFile(blob);
    if (photo.caption) {
      file.setDescription(String(photo.caption));
    }
    if (SHARE_PHOTO_WITH_LINK) {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }

    links.push({
      id: file.getId(),
      name: file.getName(),
      caption: photo.caption || '',
      url: file.getUrl()
    });
  });

  return links;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'listReports';
  if (action !== 'listReports') {
    return jsonResponse({ ok: false, error: 'Action tidak dikenal' });
  }

  const sheet = getOrCreateSheet();
  const rows = sheet.getDataRange().getValues();
  const reports = [];

  for (let i = 1; i < rows.length; i++) {
    // Mendukung format lama (9 kolom) dan baru (10 kolom dengan LinkFotoDrive)
    const rawJson = rows[i][9] || rows[i][8];
    if (!rawJson || String(rawJson).trim().charAt(0) !== '{') continue;
    try {
      reports.push(JSON.parse(rawJson));
    } catch (_) {
      // Lewati baris yang tidak valid
    }
  }

  return jsonResponse({ ok: true, reports: reports.reverse() });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.action !== 'saveReport' || !body.report) {
      return jsonResponse({ ok: false, error: 'Payload tidak valid' });
    }

    const report = body.report;
    const data = report.data || {};
    const reportId = report.id || 'ATN-' + Date.now();
    const photoLinks = savePhotosToDrive(reportId, data.perihal, body.photos || []);

    report.id = reportId;
    report.photoLinks = photoLinks;

    const sheet = getOrCreateSheet();
    sheet.appendRow([
      reportId,
      report.createdAt || new Date().toISOString(),
      report.type || 'polos',
      data.tanggal || '',
      data.jamMulai || '',
      data.perihal || '',
      data.pelaksana || '',
      report.photoCount || photoLinks.length,
      photoLinks.map((l) => l.url).join('\n'),
      JSON.stringify(report)
    ]);

    return jsonResponse({ ok: true, id: reportId, photoLinks });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
