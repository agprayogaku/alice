/**
 * Penyimpanan arsip lokal (localStorage + IndexedDB untuk foto)
 * & sinkronisasi opsional ke Google Apps Script (Google Sheets + Google Drive).
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    ARCHIVE: 'alice_lapas_purwakarta_archive_v1',
    GAS_URL: 'alice_lapas_purwakarta_gas_url_v1',
    THEME: 'alice_lapas_purwakarta_theme_v1'
  };

  const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbzx827QwFFOb-uWIcZRQpT4Zz00DO48GHAhfxHwOEVELy6K8x-2LxzIFa_Ds0Cny9gb/exec';

  const IDB_NAME = 'alice_lapas_purwakarta_db';
  const IDB_VERSION = 1;
  const PHOTO_STORE = 'photos';

  function openPhotoDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in global)) {
        reject(new Error('IndexedDB tidak tersedia di browser ini.'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PHOTO_STORE)) {
          db.createObjectStore(PHOTO_STORE, { keyPath: 'reportId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
    });
  }

  async function runPhotoTx(mode, executor) {
    try {
      const db = await openPhotoDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(PHOTO_STORE, mode);
        const store = tx.objectStore(PHOTO_STORE);
        const req = executor(store);
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('IndexedDB foto dilewati:', err);
      return null;
    }
  }

  async function saveReportPhotos(reportId, photos) {
    if (!photos || !photos.length) return;
    await runPhotoTx('readwrite', (store) => store.put({ reportId, photos }));
  }

  async function getReportPhotos(reportId) {
    const record = await runPhotoTx('readonly', (store) => store.get(reportId));
    return record && Array.isArray(record.photos) ? record.photos : [];
  }

  async function deleteReportPhotos(reportId) {
    await runPhotoTx('readwrite', (store) => store.delete(reportId));
  }

  function getArchive() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ARCHIVE);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function setArchive(items) {
    localStorage.setItem(STORAGE_KEYS.ARCHIVE, JSON.stringify(items));
  }

  function getGasUrl() {
    const saved = localStorage.getItem(STORAGE_KEYS.GAS_URL);
    if (saved === null) return DEFAULT_GAS_URL;
    return saved.trim();
  }

  function setGasUrl(url) {
    localStorage.setItem(STORAGE_KEYS.GAS_URL, (url || '').trim());
  }

  async function saveReport(record, photos = []) {
    const items = getArchive();
    const entry = {
      id: 'ATN-' + Date.now(),
      createdAt: new Date().toISOString(),
      synced: false,
      photoLinks: [],
      ...record,
      photoCount: photos.length
    };

    // Simpan foto ke IndexedDB lokal agar tetap tersedia saat offline
    if (photos.length > 0) {
      await saveReportPhotos(entry.id, photos);
    }

    const gasUrl = getGasUrl();
    if (gasUrl) {
      try {
        const res = await fetch(gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'saveReport',
            report: entry,
            photos: photos.map((p) => ({
              name: p.name,
              caption: p.caption,
              dataUrl: p.dataUrl
            }))
          })
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.ok) {
            entry.synced = true;
            if (Array.isArray(json.photoLinks)) {
              entry.photoLinks = json.photoLinks;
            }
          }
        }
      } catch (err) {
        console.warn('Sinkronisasi Apps Script gagal, tersimpan lokal:', err);
      }
    }

    items.unshift(entry);
    setArchive(items);
    return entry;
  }

  async function fetchFromBackend() {
    const gasUrl = getGasUrl();
    if (!gasUrl) {
      throw new Error('URL Google Apps Script belum diatur.');
    }
    const res = await fetch(`${gasUrl}?action=listReports`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    if (!json || !Array.isArray(json.reports)) {
      throw new Error('Respons server tidak valid.');
    }

    const local = getArchive();
    const localMap = new Map(local.map((item) => [item.id, item]));

    json.reports.forEach((remoteItem) => {
      if (!remoteItem.id) return;
      const existing = localMap.get(remoteItem.id);
      if (existing) {
        existing.synced = true;
        if (Array.isArray(remoteItem.photoLinks) && remoteItem.photoLinks.length) {
          existing.photoLinks = remoteItem.photoLinks;
        }
      } else {
        local.push({ ...remoteItem, synced: true });
      }
    });

    local.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    setArchive(local);
    return local;
  }

  async function deleteReport(id) {
    const next = getArchive().filter((item) => item.id !== id);
    setArchive(next);
    await deleteReportPhotos(id);
    return next;
  }

  global.AliceStorage = {
    STORAGE_KEYS,
    getArchive,
    getGasUrl,
    setGasUrl,
    saveReport,
    getReportPhotos,
    fetchFromBackend,
    deleteReport
  };
})(window);
