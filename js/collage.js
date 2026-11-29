/**
 * Generator Kolase Foto Atensi 1200x1200 berbasis HTML5 Canvas.
 * Mendukung template 2-frame, 4-frame, 6-frame umum
 * serta template 8-slot khusus Atensi Apel Pagi (./assets/template-apel-pagi.jpg).
 */
(function (global) {
  'use strict';

  const CANVAS_SIZE = 1200;
  const TEMPLATE_APEL_PAGI = './assets/template-apel-pagi.jpg';

  const GENERAL_TEMPLATES = {
    2: {
      src: './assets/template-2-frame.png',
      titleCenterY: 215,
      dateY: 355,
      fontSize: 44,
      maxLines: 3,
      boxes: [
        { x: 32, y: 426, w: 560, h: 398 },
        { x: 609, y: 426, w: 560, h: 398 }
      ]
    },
    4: {
      src: './assets/template-4-frame.png',
      titleCenterY: 212,
      dateY: 352,
      fontSize: 44,
      maxLines: 3,
      boxes: [
        { x: 121, y: 411, w: 475, h: 249 },
        { x: 625, y: 411, w: 475, h: 249 },
        { x: 121, y: 687, w: 475, h: 250 },
        { x: 625, y: 687, w: 475, h: 250 }
      ]
    },
    6: {
      src: './assets/template-6-frame.png',
      titleCenterY: 168,
      dateY: 266,
      fontSize: 36,
      maxLines: 2,
      boxes: [
        { x: 100, y: 305, w: 485, h: 216 },
        { x: 614, y: 305, w: 485, h: 216 },
        { x: 100, y: 529, w: 485, h: 216 },
        { x: 614, y: 529, w: 485, h: 216 },
        { x: 100, y: 754, w: 485, h: 216 },
        { x: 614, y: 754, w: 485, h: 216 }
      ]
    }
  };

  const APEL_PAGI_BOXES = {
    pembina: { x: 87, y: 285, w: 196, h: 265 },
    peserta: { x: 371, y: 289, w: 457, h: 262 },
    struktural: { x: 923, y: 287, w: 197, h: 265 },
    pemimpin: { x: 39, y: 649, w: 198, h: 265 },
    mc: { x: 271, y: 649, w: 198, h: 265 },
    dirigen: { x: 501, y: 649, w: 198, h: 265 },
    tridharma: { x: 723, y: 649, w: 198, h: 265 },
    doa: { x: 963, y: 649, w: 198, h: 265 }
  };

  const imageCache = new Map();

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src}`));
      img.src = src;
    });
  }

  function getCachedTemplate(src) {
    if (!imageCache.has(src)) {
      imageCache.set(src, loadImage(src));
    }
    return imageCache.get(src);
  }

  function resolveFrameCount(photoCount, preferredLayout) {
    if (preferredLayout === '2' || preferredLayout === '4' || preferredLayout === '6') {
      return Number(preferredLayout);
    }
    if (photoCount <= 2) return 2;
    if (photoCount <= 4) return 4;
    return 6;
  }

  function wrapTextLines(ctx, text, maxWidth) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = words[0];

    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  }

  function drawCoverImage(ctx, img, box, radius = 4) {
    const { x, y, w, h } = box;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;

    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;

    if (imgRatio > boxRatio) {
      sw = img.naturalHeight * boxRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / boxRatio;
      sy = (img.naturalHeight - sh) / 2;
    }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(234, 198, 59, 0.9)';
    ctx.stroke();
    ctx.restore();
  }

  function drawHeaderTexts(ctx, titleText, dateText, layoutCfg) {
    const headline = String(titleText || layoutCfg.fallbackTitle).toUpperCase();
    const maxWidth = 980;
    let fontSize = layoutCfg.fontSize;

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;

    ctx.font = `italic 800 ${fontSize}px Inter, Arial, sans-serif`;
    let lines = wrapTextLines(ctx, headline, maxWidth);
    if (lines.length > layoutCfg.maxLines) {
      fontSize = Math.max(28, fontSize - 7);
      ctx.font = `italic 800 ${fontSize}px Inter, Arial, sans-serif`;
      lines = wrapTextLines(ctx, headline, maxWidth).slice(0, layoutCfg.maxLines);
    }

    const lineHeight = fontSize * 1.24;
    const startY = layoutCfg.titleCenterY - ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_SIZE / 2, startY + idx * lineHeight);
    });

    ctx.font = `600 ${layoutCfg.dateFontSize || 27}px Inter, Arial, sans-serif`;
    ctx.fillText(dateText || '-', CANVAS_SIZE / 2, layoutCfg.dateY);
    ctx.restore();
  }

  async function renderCollage(canvas, options) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isApelPagi = options.typeId === 'apel-pagi';
    const photos = options.photos || [];
    const frameCount = resolveFrameCount(photos.length, options.frameLayout);
    const generalCfg = GENERAL_TEMPLATES[frameCount] || GENERAL_TEMPLATES[4];
    const templateSrc = isApelPagi ? TEMPLATE_APEL_PAGI : generalCfg.src;

    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;

    ctx.fillStyle = '#061c39';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    try {
      const bg = await getCachedTemplate(templateSrc);
      ctx.drawImage(bg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    } catch (err) {
      console.warn(err.message);
    }

    if (options.drawHeader) {
      const headerCfg = isApelPagi
        ? {
            fallbackTitle: 'APEL PAGI PETUGAS LAPAS KELAS IIB PURWAKARTA',
            titleCenterY: 152,
            dateY: 248,
            fontSize: 38,
            dateFontSize: 26,
            maxLines: 2
          }
        : {
            fallbackTitle: 'LAPORAN ATENSI PIMPINAN LAPAS PURWAKARTA',
            titleCenterY: generalCfg.titleCenterY,
            dateY: generalCfg.dateY,
            fontSize: generalCfg.fontSize,
            dateFontSize: frameCount === 6 ? 24 : 28,
            maxLines: generalCfg.maxLines
          };
      drawHeaderTexts(ctx, options.title, options.dateText, headerCfg);
    }

    if (isApelPagi) {
      const slotsMap = options.apelSlots || {};
      const entries = Object.entries(slotsMap).filter(([, photo]) => photo && photo.dataUrl);
      if (!entries.length) return;

      const loaded = await Promise.all(
        entries.map(async ([slotKey, photo]) => ({
          slotKey,
          img: await loadImage(photo.dataUrl).catch(() => null)
        }))
      );

      loaded.forEach(({ slotKey, img }) => {
        const box = APEL_PAGI_BOXES[slotKey];
        if (img && box) {
          drawCoverImage(ctx, img, box, 4);
        }
      });
      return;
    }

    const visiblePhotos = photos.slice(0, frameCount);
    if (!visiblePhotos.length) return;

    const loadedImgs = await Promise.all(
      visiblePhotos.map((p) => loadImage(p.dataUrl).catch(() => null))
    );

    loadedImgs.forEach((img, idx) => {
      const box = generalCfg.boxes[idx];
      if (img && box) {
        drawCoverImage(ctx, img, box, 4);
      }
    });
  }

  global.AliceCollage = {
    renderCollage,
    resolveFrameCount
  };
})(window);
