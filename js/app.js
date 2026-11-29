/**
 * Logika utama UI ALICE — Generator Atensi Lapas Kelas IIB Purwakarta.
 */
(function () {
  'use strict';

  const {
    ATENSI_TYPES,
    APEL_PAGI_SLOTS,
    SIDAK_DASAR_HUKUM,
    isSidakSubformat,
    formatIndonesianDate,
    formatDateShort,
    buildWhatsAppText,
    buildAiPrompt
  } = window.AliceTemplates;
  const storage = window.AliceStorage;
  const collage = window.AliceCollage;

  const MAX_STANDARD_PHOTOS = 6;

  const state = {
    activeType: 'polos',
    activeView: 'generator', // 'generator' | 'arsip'
    previewMode: 'text',     // 'text' | 'collage' | 'doc'
    frameLayout: 'auto',     // 'auto' | '2' | '4' | '6'
    formData: {},
    photos: [],              // mode umum: max 6 foto
    apelSlots: {},           // mode apel-pagi: { [slotKey]: photoObj }
    pendingApelSlotKey: null
  };

  const els = {
    navLinks: document.querySelectorAll('[data-nav]'),
    mobileNav: document.getElementById('mobile-nav'),
    mobileMenuBtn: document.getElementById('btn-mobile-menu'),
    categoryCards: document.querySelectorAll('.category-card'),
    generatorView: document.getElementById('generator-view'),
    arsipView: document.getElementById('arsip-view'),
    formTitle: document.getElementById('form-panel-title'),
    formBadge: document.getElementById('form-panel-badge'),
    formDesc: document.getElementById('form-panel-desc'),
    dynamicFields: document.getElementById('dynamic-fields'),
    previewText: document.getElementById('preview-text'),
    previewDoc: document.getElementById('preview-doc'),
    previewTextWrap: document.getElementById('preview-text-wrap'),
    previewCollageWrap: document.getElementById('preview-collage-wrap'),
    previewDocWrap: document.getElementById('preview-doc-wrap'),
    collageCanvas: document.getElementById('collage-canvas'),
    collageLayoutWrap: document.getElementById('collage-layout-wrap'),
    collageLayoutSelect: document.getElementById('collage-layout-select'),
    collageCustomTitle: document.getElementById('collage-custom-title'),
    collageDrawHeader: document.getElementById('collage-draw-header'),
    previewTabs: document.querySelectorAll('[data-preview-tab]'),
    photoSectionLabel: document.getElementById('photo-section-label'),
    standardPhotoSection: document.getElementById('standard-photo-section'),
    apelPhotoSection: document.getElementById('apel-photo-section'),
    apelSlotsGrid: document.getElementById('apel-slots-grid'),
    apelSlotInput: document.getElementById('apel-slot-input'),
    photoDropzone: document.getElementById('photo-dropzone'),
    photoInput: document.getElementById('photo-input'),
    photoGrid: document.getElementById('photo-grid'),
    photoStatusPill: document.getElementById('photo-status-pill'),
    portraitWarning: document.getElementById('portrait-warning'),
    archiveCount: document.getElementById('nav-archive-count'),
    archiveTbody: document.getElementById('archive-tbody'),
    archiveEmpty: document.getElementById('archive-empty'),
    backendBadge: document.getElementById('backend-status-badge'),
    settingsDialog: document.getElementById('settings-dialog'),
    gasUrlInput: document.getElementById('gas-url-input'),
    toastContainer: document.getElementById('toast-container'),
    iconSun: document.getElementById('icon-sun'),
    iconMoon: document.getElementById('icon-moon')
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
  }

  function showToast(title, message, variant = 'default') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    const dotColor = variant === 'error'
      ? 'hsl(var(--destructive))'
      : variant === 'warning'
        ? 'hsl(var(--warning))'
        : 'hsl(var(--success))';

    toast.innerHTML = `
      <span style="width:8px;height:8px;border-radius:999px;background:${dotColor};margin-top:6px;flex-shrink:0;"></span>
      <div>
        <div style="font-weight:600;">${escapeHtml(title)}</div>
        ${message ? `<div style="color:hsl(var(--muted-foreground));font-size:0.78rem;">${escapeHtml(message)}</div>` : ''}
      </div>
    `;
    els.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    els.iconSun.classList.toggle('hidden', !isDark);
    els.iconMoon.classList.toggle('hidden', isDark);
    localStorage.setItem(storage.STORAGE_KEYS.THEME, theme);
  }

  function initTheme() {
    const saved = localStorage.getItem(storage.STORAGE_KEYS.THEME) || 'light';
    applyTheme(saved);
  }

  function updateBackendBadge() {
    const hasUrl = Boolean(storage.getGasUrl());
    els.backendBadge.textContent = hasUrl ? 'Terhubung Apps Script' : 'Mode Lokal';
    els.backendBadge.className = hasUrl ? 'badge badge-success' : 'badge badge-outline';
  }

  function updateNavHighlight() {
    const activeTarget = state.activeView === 'arsip' ? 'arsip' : state.activeType;
    els.navLinks.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === activeTarget);
    });
    els.categoryCards.forEach((card) => {
      const isSelected = state.activeView === 'generator' && card.dataset.type === state.activeType;
      card.classList.toggle('active', isSelected);
      card.setAttribute('aria-selected', String(isSelected));
    });
  }

  function switchView(viewName) {
    state.activeView = viewName;
    els.generatorView.classList.toggle('hidden', viewName !== 'generator');
    els.arsipView.classList.toggle('hidden', viewName !== 'arsip');
    updateNavHighlight();
    if (viewName === 'arsip') {
      renderArchiveTable();
    }
  }

  function selectType(typeId, preserveCommon = true) {
    if (!ATENSI_TYPES[typeId]) return;
    const prev = state.formData;
    state.activeType = typeId;
    state.activeView = 'generator';

    const cfg = ATENSI_TYPES[typeId];
    const nextData = {};
    cfg.fields.forEach((field) => {
      if (preserveCommon && prev[field.id] !== undefined && prev[field.id] !== '') {
        nextData[field.id] = Array.isArray(prev[field.id])
          ? prev[field.id].map((x) => ({ ...x }))
          : prev[field.id];
      } else if (field.type === 'date') {
        nextData[field.id] = todayIso();
      } else if (field.defaultValue !== undefined) {
        nextData[field.id] = Array.isArray(field.defaultValue)
          ? field.defaultValue.map((x) => ({ ...x }))
          : field.defaultValue;
      } else if (field.type === 'select' && field.options?.length) {
        nextData[field.id] = field.options[0];
      } else {
        nextData[field.id] = '';
      }
    });

    state.formData = nextData;
    renderForm();
    renderPhotos();
    renderPreview();
    switchView('generator');
  }

  function closeAllSelects(exceptWrap = null) {
    document.querySelectorAll('.select-custom.open').forEach((wrap) => {
      if (wrap !== exceptWrap) {
        wrap.classList.remove('open');
        wrap.querySelector('.select-trigger')?.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function renderItemListControl(field, items) {
    const list = Array.isArray(items) ? items : [];
    const rowsHtml = list.length
      ? list.map((item, idx) => `
          <div class="item-list-row" data-item-row="${idx}">
            <input type="text" class="input" data-item-field="${field.id}" data-item-idx="${idx}" data-item-prop="nama" value="${escapeHtml(item.nama || '')}" placeholder="Nama barang temuan" />
            <input type="text" class="input" data-item-field="${field.id}" data-item-idx="${idx}" data-item-prop="jumlah" value="${escapeHtml(item.jumlah || '')}" placeholder="Jumlah (mis: 2 buah)" />
            <button type="button" class="btn btn-ghost btn-icon" data-remove-item="${field.id}:${idx}" title="Hapus baris" style="color:hsl(var(--destructive));">&times;</button>
          </div>
        `).join('')
      : '<div class="input-hint" style="padding:0.25rem 0;">Nihil (tidak ada barang temuan).</div>';

    return `
      <div class="item-list-wrap" id="field-${field.id}">
        <div class="item-list-rows">${rowsHtml}</div>
        <div class="item-list-actions">
          <button type="button" class="btn btn-outline btn-sm" data-add-item="${field.id}">+ Tambah Barang</button>
          <button type="button" class="btn btn-ghost btn-sm" data-clear-items="${field.id}">Set Nihil</button>
        </div>
      </div>
    `;
  }

  function bindCustomSelect(wrap, optionAttr, onPick) {
    if (!wrap) return;
    const trigger = wrap.querySelector('.select-trigger');
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !wrap.classList.contains('open');
      closeAllSelects(wrap);
      wrap.classList.toggle('open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });

    wrap.querySelectorAll(`[${optionAttr}]`).forEach((optBtn) => {
      optBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const chosen = optBtn.getAttribute(optionAttr);
        closeAllSelects();
        wrap.querySelector('.select-value').textContent = optBtn.textContent;
        wrap.querySelectorAll('.select-option').forEach((b) => {
          const sel = b === optBtn;
          b.classList.toggle('selected', sel);
          b.setAttribute('aria-selected', String(sel));
        });
        onPick(chosen);
      });
    });
  }

  function renderForm() {
    const cfg = ATENSI_TYPES[state.activeType];
    els.formTitle.textContent = cfg.title;
    els.formBadge.textContent = cfg.label;
    els.formDesc.textContent = cfg.description;

    const visibleFields = cfg.fields.filter((f) => !f.visibleWhen || f.visibleWhen(state.formData));

    els.dynamicFields.innerHTML = visibleFields.map((field) => {
      const val = state.formData[field.id] ?? '';
      const groupClass = field.full ? 'form-group form-grid-full' : 'form-group';
      const labelClass = field.required ? 'label label-required' : 'label';
      let control = '';

      if (field.type === 'textarea') {
        control = `<textarea id="field-${field.id}" data-field="${field.id}" class="textarea" placeholder="${escapeHtml(field.placeholder || '')}">${escapeHtml(val)}</textarea>`;
      } else if (field.type === 'select') {
        const currentVal = val || field.options?.[0] || '';
        const opts = (field.options || []).map((opt) => {
          const isSelected = opt === currentVal;
          return `<button type="button" role="option" aria-selected="${isSelected}" class="select-option ${isSelected ? 'selected' : ''}" data-select-option="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`;
        }).join('');
        control = `
          <div class="select-custom" data-select-id="${field.id}" data-rerender="${Boolean(field.rerenderOnChange)}">
            <button type="button" id="field-${field.id}" class="select-trigger" aria-haspopup="listbox" aria-expanded="false">
              <span class="select-value">${escapeHtml(currentVal)}</span>
              <svg class="select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6"/>
              </svg>
            </button>
            <div class="select-menu" role="listbox">${opts}</div>
          </div>
        `;
      } else if (field.type === 'item-list') {
        control = renderItemListControl(field, val);
      } else {
        control = `<input id="field-${field.id}" data-field="${field.id}" class="input" type="${escapeHtml(field.type)}" value="${escapeHtml(val)}" placeholder="${escapeHtml(field.placeholder || '')}" />`;
      }

      return `
        <div class="${groupClass}">
          <label class="${labelClass}" for="field-${field.id}">${escapeHtml(field.label)}</label>
          ${control}
        </div>
      `;
    }).join('');

    els.dynamicFields.querySelectorAll('[data-field]').forEach((input) => {
      input.addEventListener('input', (e) => {
        state.formData[e.target.dataset.field] = e.target.value;
        renderPreview();
      });
    });

    // Custom Shadcn-style Select Dropdown
    els.dynamicFields.querySelectorAll('.select-custom').forEach((wrap) => {
      const fieldId = wrap.dataset.selectId;
      const shouldRerender = wrap.dataset.rerender === 'true';
      bindCustomSelect(wrap, 'data-select-option', (chosen) => {
        state.formData[fieldId] = chosen;
        if (shouldRerender) renderForm();
        renderPreview();
      });
    });

    // Daftar Barang Temuan handlers
    els.dynamicFields.querySelectorAll('[data-item-field]').forEach((input) => {
      input.addEventListener('input', (e) => {
        const { itemField, itemIdx, itemProp } = e.target.dataset;
        const list = Array.isArray(state.formData[itemField]) ? state.formData[itemField] : [];
        const idx = Number(itemIdx);
        if (list[idx]) {
          list[idx][itemProp] = e.target.value;
          renderPreview();
        }
      });
    });

    els.dynamicFields.querySelectorAll('[data-add-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fieldId = btn.dataset.addItem;
        if (!Array.isArray(state.formData[fieldId])) state.formData[fieldId] = [];
        state.formData[fieldId].push({ nama: '', jumlah: '' });
        renderForm();
        renderPreview();
      });
    });

    els.dynamicFields.querySelectorAll('[data-remove-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [fieldId, idxStr] = btn.dataset.removeItem.split(':');
        const list = state.formData[fieldId];
        if (Array.isArray(list)) {
          list.splice(Number(idxStr), 1);
          renderForm();
          renderPreview();
        }
      });
    });

    els.dynamicFields.querySelectorAll('[data-clear-items]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.formData[btn.dataset.clearItems] = [];
        renderForm();
        renderPreview();
      });
    });
  }

  function getActivePhotosArray() {
    if (state.activeType === 'apel-pagi') {
      return APEL_PAGI_SLOTS
        .map((slot) => state.apelSlots[slot.key])
        .filter(Boolean);
    }
    return state.photos;
  }

  function renderApelSlots() {
    const filledCount = getActivePhotosArray().length;
    els.photoStatusPill.textContent = `${filledCount} / ${APEL_PAGI_SLOTS.length} slot`;

    els.apelSlotsGrid.innerHTML = APEL_PAGI_SLOTS.map((slot) => {
      const photo = state.apelSlots[slot.key];
      const expectLandscape = slot.orientation === 'landscape';
      const orientTag = expectLandscape ? 'Landscape' : 'Portrait';
      const orientValid = photo ? (expectLandscape ? photo.isLandscape : !photo.isLandscape) : true;
      const previewClass = expectLandscape ? 'is-landscape' : 'is-portrait';

      return `
        <div class="apel-slot-card">
          <div class="apel-slot-header">
            <span>${escapeHtml(slot.label)}</span>
            <span class="badge ${expectLandscape ? 'badge-primary' : 'badge-secondary'}">${orientTag}</span>
          </div>
          <div class="apel-slot-preview ${previewClass}" data-pick-apel-slot="${slot.key}" title="Klik untuk unggah foto ${escapeHtml(slot.label)}">
            ${photo
              ? `<img src="${photo.dataUrl}" alt="${escapeHtml(slot.label)}" />`
              : `<div class="apel-slot-placeholder">+ Unggah (${orientTag})</div>`}
          </div>
          <div class="apel-slot-actions">
            ${photo
              ? `<span class="badge ${orientValid ? 'badge-success' : 'badge-destructive'}">${photo.isLandscape ? 'Landscape' : 'Portrait'} (${photo.width}×${photo.height})</span>
                 <button type="button" class="btn btn-ghost btn-sm" data-clear-apel-slot="${slot.key}" style="padding:0 0.45rem;height:1.6rem;color:hsl(var(--destructive));">&times;</button>`
              : `<button type="button" class="btn btn-outline btn-sm" data-pick-apel-slot="${slot.key}" style="width:100%;height:1.75rem;font-size:0.74rem;">Pilih Foto</button>`}
          </div>
        </div>
      `;
    }).join('');

    els.apelSlotsGrid.querySelectorAll('[data-pick-apel-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        state.pendingApelSlotKey = el.dataset.pickApelSlot;
        els.apelSlotInput.click();
      });
    });

    els.apelSlotsGrid.querySelectorAll('[data-clear-apel-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        delete state.apelSlots[btn.dataset.clearApelSlot];
        renderPhotos();
        renderPreview();
      });
    });
  }

  function renderPhotos() {
    const isApel = state.activeType === 'apel-pagi';
    els.standardPhotoSection.classList.toggle('hidden', isApel);
    els.apelPhotoSection.classList.toggle('hidden', !isApel);
    els.photoSectionLabel.textContent = isApel
      ? '2. Dokumentasi Foto Apel Pagi (8 Slot Kolase)'
      : `2. Dokumentasi Foto Kegiatan (Maks. ${MAX_STANDARD_PHOTOS} Foto)`;

    if (els.collageLayoutWrap) {
      els.collageLayoutWrap.classList.toggle('hidden', isApel);
    }

    if (isApel) {
      renderApelSlots();
      return;
    }

    const hasPortrait = state.photos.some((p) => !p.isLandscape);
    els.portraitWarning.classList.toggle('hidden', !hasPortrait);
    els.photoStatusPill.textContent = `${state.photos.length} / ${MAX_STANDARD_PHOTOS} foto`;

    els.photoGrid.innerHTML = state.photos.map((photo, index) => {
      const badgeClass = photo.isLandscape ? 'badge-success' : 'badge-destructive';
      const badgeText = photo.isLandscape
        ? `Landscape (${photo.width}×${photo.height})`
        : `Portrait (${photo.width}×${photo.height})`;

      return `
        <div class="photo-item">
          <div class="photo-thumb-wrap">
            <img src="${photo.dataUrl}" alt="${escapeHtml(photo.name)}" />
            <button type="button" class="photo-remove-btn" data-remove-photo="${photo.id}" title="Hapus foto">&times;</button>
          </div>
          <div class="photo-meta">
            <span class="badge ${badgeClass}" style="width:fit-content;">${badgeText}</span>
            <input type="text" class="photo-caption-input" data-photo-caption="${photo.id}" value="${escapeHtml(photo.caption)}" placeholder="Keterangan foto ${index + 1}" />
          </div>
        </div>
      `;
    }).join('');

    els.photoGrid.querySelectorAll('[data-remove-photo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.photos = state.photos.filter((p) => p.id !== btn.dataset.removePhoto);
        renderPhotos();
        renderPreview();
      });
    });

    els.photoGrid.querySelectorAll('[data-photo-caption]').forEach((input) => {
      input.addEventListener('input', (e) => {
        const target = state.photos.find((p) => p.id === e.target.dataset.photoCaption);
        if (target) {
          target.caption = e.target.value;
          renderPreview();
        }
      });
    });
  }

  function compressPhoto(img, maxDim = 1280, quality = 0.82) {
    const { naturalWidth: w, naturalHeight: h } = img;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const targetW = Math.round(w * scale);
    const targetH = Math.round(h * scale);
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function readAndCompressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = (ev) => {
        const rawDataUrl = ev.target.result;
        const img = new Image();
        img.onerror = () => reject(new Error('File bukan gambar valid.'));
        img.onload = () => {
          resolve({
            name: file.name,
            dataUrl: compressPhoto(img) || rawDataUrl,
            width: img.naturalWidth,
            height: img.naturalHeight,
            isLandscape: img.naturalWidth >= img.naturalHeight
          });
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function processFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;

    const remainingSlots = MAX_STANDARD_PHOTOS - state.photos.length;
    if (remainingSlots <= 0) {
      showToast('Batas foto tercapai', `Maksimal ${MAX_STANDARD_PHOTOS} foto per laporan.`, 'warning');
      return;
    }

    for (const file of files.slice(0, remainingSlots)) {
      const parsed = await readAndCompressImage(file).catch(() => null);
      if (!parsed) continue;
      state.photos.push({
        id: 'PH-' + Math.random().toString(36).slice(2, 9),
        ...parsed,
        caption: `Dokumentasi ${state.photos.length + 1}`
      });
      if (!parsed.isLandscape) {
        showToast('Foto berorientasi Portrait', `${file.name} disarankan diambil dalam posisi landscape.`, 'warning');
      }
    }
    renderPhotos();
    renderPreview();
  }

  async function handleApelSlotUpload(file) {
    const slotKey = state.pendingApelSlotKey;
    state.pendingApelSlotKey = null;
    const slot = APEL_PAGI_SLOTS.find((s) => s.key === slotKey);
    if (!slot || !file || !file.type.startsWith('image/')) return;

    const parsed = await readAndCompressImage(file).catch(() => null);
    if (!parsed) return;

    const expectLandscape = slot.orientation === 'landscape';
    if (expectLandscape && !parsed.isLandscape) {
      showToast('Orientasi kurang sesuai', `Slot ${slot.label} sebaiknya menggunakan foto Landscape.`, 'warning');
    } else if (!expectLandscape && parsed.isLandscape) {
      showToast('Orientasi kurang sesuai', `Slot ${slot.label} sebaiknya menggunakan foto Portrait (tegak).`, 'warning');
    }

    state.apelSlots[slotKey] = {
      id: 'AP-' + slotKey,
      slotKey,
      ...parsed,
      caption: slot.label
    };
    renderPhotos();
    renderPreview();
  }

  function formatDocFieldValue(field, val) {
    if (field.type === 'date') return formatIndonesianDate(val);
    if (field.type === 'item-list') {
      const list = Array.isArray(val) ? val.filter((x) => x && x.nama && x.nama.trim()) : [];
      return list.length
        ? list.map((x) => `${x.nama.trim()} (${(x.jumlah || '1 buah').trim()})`).join(', ')
        : 'Nihil';
    }
    return val || '-';
  }

  function renderDocPreview() {
    const cfg = ATENSI_TYPES[state.activeType];
    const d = state.formData;
    const rows = cfg.fields
      .filter((f) => (!f.visibleWhen || f.visibleWhen(d)) && f.id !== 'narasi')
      .map((f) => `
        <tr>
          <td style="width:36%;font-weight:600;padding:4px 6px;border-bottom:1px solid #e5e7eb;">${escapeHtml(f.label)}</td>
          <td style="padding:4px 6px;border-bottom:1px solid #e5e7eb;">${escapeHtml(formatDocFieldValue(f, d[f.id]))}</td>
        </tr>
      `).join('');

    const dasarHtml = state.activeType === 'kegiatan' && isSidakSubformat(d)
      ? `
        <div style="margin-bottom:0.75rem;">
          <strong style="font-size:0.8rem;">Dasar Hukum:</strong>
          <div style="margin-top:0.2rem;font-size:0.76rem;white-space:pre-line;">${escapeHtml(SIDAK_DASAR_HUKUM.join('\n'))}</div>
        </div>
      `
      : '';

    const activePhotos = getActivePhotosArray();
    const photosHtml = activePhotos.length
      ? `
        <div style="margin-top:0.85rem;">
          <strong style="font-size:0.8rem;">2. Dokumentasi Foto Kegiatan</strong>
          <div class="doc-photos">
            ${activePhotos.map((p) => `
              <figure class="doc-photo-card">
                <img src="${p.dataUrl}" alt="${escapeHtml(p.caption)}" />
                <figcaption>${escapeHtml(p.caption || p.name)}</figcaption>
              </figure>
            `).join('')}
          </div>
        </div>
      `
      : '';

    els.previewDoc.innerHTML = `
      <div class="doc-kop">
        <img class="doc-kop-logo" src="./assets/kemenimipas.png" alt="Logo Kemenimipas" />
        <div class="doc-kop-text">
          <p>KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA</p>
          <p>DIREKTORAT JENDERAL PEMASYARAKATAN</p>
          <p>KANTOR WILAYAH JAWA BARAT</p>
          <h3>Lembaga Pemasyarakatan Kelas IIB Purwakarta</h3>
          <div class="doc-kop-addr">Jalan Mr. Dr. Kusuma Atmaja No. 14 Purwakarta</div>
          <div class="doc-kop-contact">Laman: lapaspurwakarta.kemenkumham.go.id &nbsp; Pos-el: lp.purwakarta@kemenkumham.go.id</div>
        </div>
        <img class="doc-kop-logo" src="./assets/pemasyarakatan.png" alt="Logo Pemasyarakatan" />
      </div>
      ${dasarHtml}
      <table style="width:100%;border-collapse:collapse;margin-bottom:0.75rem;">
        <tbody>${rows}</tbody>
      </table>
      <div style="margin-top:0.5rem;">
        <strong style="font-size:0.8rem;">Uraian Laporan:</strong>
        <p style="margin-top:0.25rem;white-space:pre-wrap;">${escapeHtml(d.narasi || '-')}</p>
      </div>
      ${photosHtml}
      <div style="margin-top:1rem;text-align:right;font-size:0.74rem;color:#4b5563;">
        Purwakarta, ${escapeHtml(formatIndonesianDate(d.tanggal))}<br/>
        <strong>Kepala Lapas Kelas IIB Purwakarta</strong>
      </div>
    `;
  }

  function renderCollagePreview() {
    if (!collage || !els.collageCanvas) return Promise.resolve();
    const customTitle = els.collageCustomTitle ? els.collageCustomTitle.value.trim() : '';
    const drawHeader = els.collageDrawHeader ? els.collageDrawHeader.checked : true;
    const isApel = state.activeType === 'apel-pagi';
    return collage.renderCollage(els.collageCanvas, {
      typeId: state.activeType,
      frameLayout: state.frameLayout,
      title: customTitle || state.formData.perihal || ATENSI_TYPES[state.activeType]?.title,
      dateText: isApel ? formatDateShort(state.formData.tanggal) : formatIndonesianDate(state.formData.tanggal),
      drawHeader,
      photos: state.photos,
      apelSlots: state.apelSlots
    });
  }

  function renderPreview() {
    els.previewText.textContent = buildWhatsAppText(state.activeType, state.formData);
    renderDocPreview();
    renderCollagePreview();
  }

  function renderArchiveTable() {
    const items = storage.getArchive();
    els.archiveCount.textContent = String(items.length);
    els.archiveEmpty.classList.toggle('hidden', items.length > 0);

    els.archiveTbody.innerHTML = items.map((item) => {
      const typeLabel = ATENSI_TYPES[item.type]?.label || item.type;
      const statusBadge = item.synced
        ? '<span class="badge badge-success">Tersinkron</span>'
        : '<span class="badge badge-secondary">Lokal</span>';

      const photoCount = item.photoCount || 0;
      const driveLinks = Array.isArray(item.photoLinks) && item.photoLinks.length
        ? item.photoLinks
            .map((link, idx) => `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" class="badge badge-outline" style="text-decoration:underline;">Drive ${idx + 1}</a>`)
            .join(' ')
        : '';
      const photoCell = photoCount > 0
        ? `<div><span class="badge badge-secondary">${photoCount} foto</span>${driveLinks ? `<div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap;">${driveLinks}</div>` : ''}</div>`
        : '<span class="input-hint">0</span>';

      return `
        <tr>
          <td>${escapeHtml(formatIndonesianDate(item.data?.tanggal))} <div class="input-hint">${escapeHtml(item.data?.jamMulai || '')} WIB</div></td>
          <td><span class="badge badge-outline">${escapeHtml(typeLabel)}</span></td>
          <td><strong>${escapeHtml(item.data?.perihal || '-')}</strong></td>
          <td>${escapeHtml(item.data?.pelaksana || '-')}</td>
          <td>${photoCell}</td>
          <td>${statusBadge}</td>
          <td style="text-align:right;white-space:nowrap;">
            <button type="button" class="btn btn-outline btn-sm" data-load-archive="${item.id}">Muat</button>
            <button type="button" class="btn btn-ghost btn-sm" data-delete-archive="${item.id}" style="color:hsl(var(--destructive));">Hapus</button>
          </td>
        </tr>
      `;
    }).join('');

    els.archiveTbody.querySelectorAll('[data-load-archive]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const found = storage.getArchive().find((x) => x.id === btn.dataset.loadArchive);
        if (!found) return;
        state.activeType = ATENSI_TYPES[found.type] ? found.type : 'polos';
        state.formData = { ...found.data };
        const loadedPhotos = await storage.getReportPhotos(found.id);
        state.photos = [];
        state.apelSlots = {};
        if (state.activeType === 'apel-pagi') {
          loadedPhotos.forEach((p) => {
            if (p.slotKey) state.apelSlots[p.slotKey] = p;
          });
        } else {
          state.photos = loadedPhotos;
        }
        renderForm();
        renderPhotos();
        renderPreview();
        switchView('generator');
        if (!loadedPhotos.length && found.photoLinks?.length) {
          showToast('Arsip dimuat', 'Teks dimuat. Foto cloud tersedia lewat tautan Drive di tabel Arsip.');
        } else {
          showToast('Arsip dimuat', `Data laporan (${loadedPhotos.length} foto lokal) dimuat ke formulir.`);
        }
      });
    });

    els.archiveTbody.querySelectorAll('[data-delete-archive]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await storage.deleteReport(btn.dataset.deleteArchive);
        renderArchiveTable();
        showToast('Arsip dihapus', 'Laporan dan foto lokal dihapus dari penyimpanan.');
      });
    });
  }

  function bindEvents() {
    els.navLinks.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.nav;
        els.mobileNav.classList.remove('open');
        if (target === 'arsip') {
          switchView('arsip');
        } else if (target === 'home') {
          switchView('generator');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (ATENSI_TYPES[target]) {
          selectType(target);
          document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    els.categoryCards.forEach((card) => {
      card.addEventListener('click', () => selectType(card.dataset.type));
    });

    els.mobileMenuBtn.addEventListener('click', () => {
      els.mobileNav.classList.toggle('open');
    });

    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
    });

    function setPreviewTab(tabName) {
      state.previewMode = tabName;
      els.previewTabs.forEach((t) => t.classList.toggle('active', t.dataset.previewTab === tabName));
      els.previewTextWrap.classList.toggle('hidden', tabName !== 'text');
      els.previewCollageWrap.classList.toggle('hidden', tabName !== 'collage');
      els.previewDocWrap.classList.toggle('hidden', tabName !== 'doc');
      if (tabName === 'collage') {
        renderCollagePreview();
      }
    }

    els.previewTabs.forEach((tab) => {
      tab.addEventListener('click', () => setPreviewTab(tab.dataset.previewTab));
    });

    document.addEventListener('click', () => closeAllSelects());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllSelects();
    });

    bindCustomSelect(els.collageLayoutSelect, 'data-layout-opt', (chosen) => {
      state.frameLayout = chosen;
      renderCollagePreview();
    });

    if (els.collageCustomTitle) {
      els.collageCustomTitle.addEventListener('input', renderCollagePreview);
    }
    if (els.collageDrawHeader) {
      els.collageDrawHeader.addEventListener('change', renderCollagePreview);
    }

    // Dropzone
    els.photoDropzone.addEventListener('click', () => els.photoInput.click());
    els.photoDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.photoInput.click();
      }
    });
    els.photoInput.addEventListener('change', (e) => {
      processFiles(e.target.files);
      e.target.value = '';
    });
    els.photoDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      els.photoDropzone.classList.add('dragover');
    });
    els.photoDropzone.addEventListener('dragleave', () => {
      els.photoDropzone.classList.remove('dragover');
    });
    els.photoDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      els.photoDropzone.classList.remove('dragover');
      processFiles(e.dataTransfer.files);
    });
    els.apelSlotInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      handleApelSlotUpload(file);
    });

    // Copy & Print
    document.getElementById('btn-copy-text').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(els.previewText.textContent);
        showToast('Teks disalin', 'Laporan atensi siap ditempel ke WhatsApp/Telegram.');
      } catch {
        showToast('Gagal menyalin', 'Silakan salin teks secara manual.', 'error');
      }
    });

    document.getElementById('btn-copy-ai-prompt').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildAiPrompt(state.activeType, state.formData));
        showToast('Prompt AI disalin', 'Tempelkan ke Claude, ChatGPT, Gemini, atau Grok di bawah.');
      } catch {
        showToast('Gagal menyalin prompt', '', 'error');
      }
    });

    document.getElementById('btn-download-collage').addEventListener('click', async () => {
      await renderCollagePreview();
      const link = document.createElement('a');
      link.download = `kolase-atensi-${state.formData.tanggal || todayIso()}.png`;
      link.href = els.collageCanvas.toDataURL('image/png');
      link.click();
      showToast('Kolase diunduh', 'File PNG 1200×1200 berhasil dibuat.');
    });

    document.getElementById('btn-print-doc').addEventListener('click', () => {
      setPreviewTab('doc');
      window.print();
    });

    document.getElementById('btn-reset-form').addEventListener('click', () => {
      state.photos = [];
      state.apelSlots = {};
      selectType(state.activeType, false);
      renderPhotos();
      showToast('Formulir direset', 'Seluruh kolom dikembalikan ke nilai awal.');
    });

    const saveBtn = document.getElementById('btn-save-archive');
    saveBtn.addEventListener('click', async () => {
      if ((state.activeType === 'polos' || state.activeType === 'kegiatan') && (!state.formData.perihal || !state.formData.narasi)) {
        showToast('Data belum lengkap', 'Isi minimal kolom Judul Kegiatan dan Uraian Kegiatan.', 'warning');
        return;
      }
      saveBtn.disabled = true;
      const originalHtml = saveBtn.innerHTML;
      saveBtn.textContent = 'Menyimpan...';
      try {
        const saved = await storage.saveReport(
          {
            type: state.activeType,
            data: { ...state.formData }
          },
          getActivePhotosArray()
        );
        renderArchiveTable();
        showToast(
          saved.synced ? 'Tersimpan ke Cloud & Lokal' : 'Tersimpan ke Arsip Lokal',
          `${saved.data.perihal || ATENSI_TYPES[state.activeType].label} (${saved.photoCount} foto)`
        );
      } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalHtml;
      }
    });

    document.getElementById('btn-back-to-generator').addEventListener('click', () => switchView('generator'));

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const dataStr = JSON.stringify(storage.getArchive(), null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `arsip-atensi-${todayIso()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('btn-sync-backend').addEventListener('click', async () => {
      try {
        await storage.fetchFromBackend();
        renderArchiveTable();
        showToast('Sinkronisasi berhasil', 'Data arsip dari Google Apps Script diperbarui.');
      } catch (err) {
        showToast('Sinkronisasi gagal', err.message, 'error');
      }
    });

    // Settings Dialog
    document.getElementById('btn-open-settings').addEventListener('click', () => {
      els.gasUrlInput.value = storage.getGasUrl();
      els.settingsDialog.classList.add('open');
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      els.settingsDialog.classList.remove('open');
    });
    document.getElementById('btn-save-gas').addEventListener('click', () => {
      storage.setGasUrl(els.gasUrlInput.value);
      updateBackendBadge();
      els.settingsDialog.classList.remove('open');
      showToast('Pengaturan disimpan', storage.getGasUrl() ? 'Backend Apps Script aktif.' : 'Mode lokal aktif.');
    });
    document.getElementById('btn-clear-gas').addEventListener('click', () => {
      els.gasUrlInput.value = '';
      storage.setGasUrl('');
      updateBackendBadge();
      els.settingsDialog.classList.remove('open');
      showToast('Koneksi diputuskan', 'Aplikasi berjalan dalam mode penyimpanan lokal.');
    });
  }

  function init() {
    initTheme();
    updateBackendBadge();
    bindEvents();
    selectType('polos', false);
    renderPhotos();
    renderArchiveTable();
    if (storage.getGasUrl()) {
      storage.fetchFromBackend().then(() => renderArchiveTable()).catch(() => {});
    }
  }

  init();
})();
