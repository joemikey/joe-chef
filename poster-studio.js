'use strict';

/* G23 — Song Porcelain Poster Studio
   Pure client-side Canvas renderer for 3:4 (Xiaohongshu) & 9:16 (Short-video/Moments)
   posters: Today's 3-Dish Balanced Menu, Single Porcelain Card, and Cooking Journal Entry. */
(() => {
  const SIG_KEY = 'kitchen-road-poster-signature';
  const QR_KEY = 'kitchen-road-poster-qr';
  const DEFAULT_SIG = '厨房之路 · 料理卡集';
  const PUBLIC_DEMO_URL = 'https://joemikey.github.io/joe-chef/';
  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const CATEGORY_TITLES = new Map(window.KITCHEN_JOURNAL.dishCategories.map(c => [c.id, c.title]));
  const GLAZE_COLORS = new Map(window.KITCHEN_JOURNAL.enamels.map(e => [e.id, e.color]));

  /* Compact ISO-18004 Byte-mode QR Matrix Generator (single-block versions 2-M, 3-M, 4-L, 5-L) */
  const QR_GF_EXP = new Uint8Array(512);
  const QR_GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      QR_GF_EXP[i] = x;
      QR_GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  })();

  function qrRsCompute(data, ecCount) {
    let gen = [1];
    for (let i = 0; i < ecCount; i++) {
      const next = new Array(gen.length + 1).fill(0);
      const factor = QR_GF_EXP[i];
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        if (gen[j]) next[j + 1] ^= QR_GF_EXP[QR_GF_LOG[gen[j]] + QR_GF_LOG[factor]];
      }
      gen = next;
    }
    const rem = new Uint8Array(ecCount);
    for (const b of data) {
      const lead = b ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecCount - 1] = 0;
      if (lead) {
        const logLead = QR_GF_LOG[lead];
        for (let i = 0; i < ecCount; i++) {
          if (gen[i + 1]) rem[i] ^= QR_GF_EXP[logLead + QR_GF_LOG[gen[i + 1]]];
        }
      }
    }
    return rem;
  }

  function qrFormatBits(ecLevelBits, mask) {
    const data = (ecLevelBits << 3) | mask;
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function makeQrMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    // Single-block ISO-18004 specs: [ver, size, dataBytes, ecBytes, ecBits(L=1,M=0), alignPos]
    const specs = [
      [2, 25, 28, 16, 0, 18],
      [3, 29, 44, 26, 0, 22],
      [4, 33, 80, 20, 1, 26],
      [5, 37, 108, 26, 1, 30]
    ];
    const spec = specs.find(s => bytes.length <= s[2] - 2) || specs[specs.length - 1];
    const [, size, dataCap, ecCount, ecBits, alignPos] = spec;
    const clipped = bytes.slice(0, dataCap - 2);

    const bits = [];
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(clipped.length, 8);
    for (const b of clipped) pushBits(b, 8);
    pushBits(0, Math.min(4, dataCap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }
    const pads = [0xec, 0x11];
    for (let p = 0; codewords.length < dataCap; p++) codewords.push(pads[p & 1]);
    const ec = qrRsCompute(codewords, ecCount);
    const allBytes = [...codewords, ...ec];

    const grid = Array.from({ length: size }, () => new Int8Array(size)); // 0 empty, 1 light, 2 dark
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const setFunc = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      grid[r][c] = dark ? 2 : 1;
      isFunc[r][c] = 1;
    };
    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inBox && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r0 + dr, c0 + dc, dark);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        setFunc(alignPos + dr, alignPos + dc, dark);
      }
    }
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }
    setFunc(size - 8, 8, true);
    // Reserve format areas
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = size - 8; i < size; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }

    // Zig-zag bit placement
    let bitIdx = 0;
    const totalBits = allBytes.length * 8;
    const mask = 0; // (r + c) % 2 === 0
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      const upward = (((size - 1 - col) >> 1) & 1) === 0;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (isFunc[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (allBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          if (((r + c) & 1) === 0) bit ^= 1;
          grid[r][c] = bit ? 2 : 1;
        }
      }
    }

    // Write format info
    const fmt = qrFormatBits(ecBits, mask);
    const fmtDark = i => Boolean((fmt >> i) & 1);
    const cCoords = [0, 1, 2, 3, 4, 5, 7, 8];
    for (let i = 0; i < 8; i++) setFunc(8, cCoords[i], fmtDark(14 - i));
    const rCoords = [7, 5, 4, 3, 2, 1, 0];
    for (let i = 0; i < 7; i++) setFunc(rCoords[i], 8, fmtDark(6 - i));
    for (let i = 0; i < 7; i++) setFunc(size - 1 - i, 8, fmtDark(14 - i));
    for (let i = 0; i < 8; i++) setFunc(8, size - 8 + i, fmtDark(7 - i));

    return { size, grid };
  }

  function resolveShareUrl() {
    if (location.protocol === 'https:' && !/^(localhost|127\.0\.0\.1)$/i.test(location.hostname)) {
      return location.origin + location.pathname;
    }
    return PUBLIC_DEMO_URL;
  }

  function drawQrBadge(c, rightX, bottomY, theme) {
    const url = resolveShareUrl();
    const { size, grid } = makeQrMatrix(url);
    const quiet = 3;
    const total = size + quiet * 2;
    const cell = 2;
    const boxSize = total * cell;
    const x = Math.round(rightX - boxSize - 3);
    const y = Math.round(bottomY - boxSize - 3);

    c.save();
    roundedRectPath(c, x - 3, y - 3, boxSize + 6, boxSize + 6, 4);
    c.fillStyle = theme === 'dark' ? '#f5ebd6' : '#fffaf0';
    c.fill();
    c.strokeStyle = theme === 'dark' ? 'rgba(223, 194, 135, 0.55)' : 'rgba(145, 61, 46, 0.42)';
    c.lineWidth = 1.4;
    c.stroke();

    c.fillStyle = '#221710';
    for (let r = 0; r < size; r++) {
      for (let col = 0; col < size; col++) {
        if (grid[r][col] === 2) {
          c.fillRect(x + (col + quiet) * cell, y + (r + quiet) * cell, cell, cell);
        }
      }
    }
    c.restore();
    return { x: x - 3, w: boxSize + 6 };
  }

  const dialog = byId('poster-studio');
  if (!dialog) return;
  const canvas = byId('poster-canvas');
  const ctx = canvas.getContext('2d');
  const stageMeta = byId('poster-meta');
  const sigInput = byId('poster-signature');
  const qrCheck = byId('poster-qr-toggle');
  const attemptGroup = byId('poster-attempt-group');
  const attemptSelect = byId('poster-attempt-select');
  const noticeEl = byId('poster-notice');
  const downloadBtn = byId('poster-download');
  const shareBtn = byId('poster-share');

  let state = {
    mode: 'menu',       // 'menu' | 'card' | 'journal'
    theme: 'dark',      // 'dark' | 'xuan'
    ratio: '3:4',       // '3:4' (1200x1600) | '9:16' (1080x1920)
    attemptIndex: 0,
    signature: DEFAULT_SIG,
    showQr: false
  };
  try {
    const savedSig = localStorage.getItem(SIG_KEY);
    if (savedSig !== null) state.signature = savedSig;
    state.showQr = localStorage.getItem(QR_KEY) === 'on';
  } catch {}
  sigInput.value = state.signature;
  if (qrCheck) qrCheck.checked = state.showQr;

  const imgCache = new Map();
  let renderTicket = 0;

  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (!src.startsWith('blob:') && imgCache.has(src)) return imgCache.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      if (!src.startsWith('blob:') && !src.startsWith('data:')) {
        try {
          if (new URL(src, location.href).origin !== location.origin) img.crossOrigin = 'anonymous';
        } catch {}
      }
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    if (!src.startsWith('blob:')) imgCache.set(src, p);
    return p;
  }

  function formatDateParts(dateStr) {
    let d;
    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, day] = dateStr.split('-').map(Number);
      d = new Date(y, m - 1, day);
    } else {
      d = new Date();
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return {
      dotted: `${y} · ${m} · ${day}`,
      iso: `${y}-${m}-${day}`,
      weekday: WEEKDAYS[d.getDay()]
    };
  }

  function currentRackTriple() {
    if (!dishes.length) return [];
    const center = dishes[current];
    if (dishes.length === 1) return [{ slot: '主槽', dish: center }];
    if (dishes.length === 2) {
      const other = dishes[rackOrder[1] ?? (current === 0 ? 1 : 0)];
      return [{ slot: '主槽', dish: center }, { slot: '佐槽', dish: other }];
    }
    const leftIdx = rackOrder.length === dishes.length ? rackOrder.at(-1) : (current - 1 + dishes.length) % dishes.length;
    const rightIdx = rackOrder.length === dishes.length ? rackOrder[1] : (current + 1) % dishes.length;
    return [
      { slot: '左槽', dish: dishes[leftIdx] },
      { slot: '主槽', dish: center },
      { slot: '右槽', dish: dishes[rightIdx] }
    ];
  }

  function roundedRectPath(c, x, y, w, h, rx, ry = rx) {
    const rX = Math.min(rx, w / 2);
    const rY = Math.min(ry, h / 2);
    c.beginPath();
    c.moveTo(x + rX, y);
    c.lineTo(x + w - rX, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rY);
    c.lineTo(x + w, y + h - rY);
    c.quadraticCurveTo(x + w, y + h, x + w - rX, y + h);
    c.lineTo(x + rX, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rY);
    c.lineTo(x, y + rY);
    c.quadraticCurveTo(x, y, x + rX, y);
    c.closePath();
  }

  function wrapLines(c, text, maxWidth, maxLines = 4) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const lines = [];
    let line = '';
    for (const ch of Array.from(clean)) {
      const test = line + ch;
      if (line && c.measureText(test).width > maxWidth) {
        lines.push(line);
        line = ch;
        if (lines.length >= maxLines) break;
      } else {
        line = test;
      }
    }
    if (lines.length < maxLines && line) lines.push(line);
    else if (lines.length === maxLines && line) {
      let last = lines[maxLines - 1];
      while (last.length > 1 && c.measureText(last + '…').width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }

  function fitText(c, text, maxWidth) {
    let s = String(text || '').trim();
    if (!s || c.measureText(s).width <= maxWidth) return s;
    while (s.length > 1 && c.measureText(s + '…').width > maxWidth) s = s.slice(0, -1);
    return s + '…';
  }

  function drawCinnabarSeal(c, x, y, size, char, hollow = false) {
    c.save();
    if (hollow) {
      roundedRectPath(c, x, y, size, size, size * 0.12);
      c.strokeStyle = '#9c3627';
      c.lineWidth = Math.max(2, size * 0.06);
      c.stroke();
      c.fillStyle = '#9c3627';
    } else {
      roundedRectPath(c, x, y, size, size, size * 0.14);
      const grad = c.createLinearGradient(x, y, x + size, y + size);
      grad.addColorStop(0, '#ab3c2b');
      grad.addColorStop(1, '#842b1e');
      c.fillStyle = grad;
      c.fill();
      roundedRectPath(c, x + size * 0.08, y + size * 0.08, size * 0.84, size * 0.84, size * 0.08);
      c.strokeStyle = 'rgba(249, 237, 211, 0.36)';
      c.lineWidth = Math.max(1, size * 0.03);
      c.stroke();
      c.fillStyle = '#f8ecd4';
    }
    c.font = `600 ${Math.round(size * 0.60)}px "Noto Serif SC", "Source Han Serif SC", serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(char, x + size / 2, y + size * 0.53);
    c.restore();
  }

  function drawPotEmblem(c, x, y, size, color) {
    c.save();
    c.translate(x, y);
    c.scale(size / 48, size / 48);
    c.strokeStyle = color;
    c.lineWidth = 2.0;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(new Path2D('M24 2 31 9 39 9 39 17 46 24 39 31 39 39 31 39 24 46 17 39 9 39 9 31 2 24 9 17 9 9 17 9Z'));
    c.stroke(new Path2D('M12 28h24M15 25a9 9 0 0 1 18 0M23 15h2M17 33h14'));
    c.restore();
  }

  function drawImageCover(c, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function drawImageContain(c, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.min(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function drawPorcelainCard(c, dish, frameImg, artImg, cx, cy, cw, ch, tiltDeg = 0, theme = 'dark') {
    c.save();
    c.translate(cx, cy);
    if (tiltDeg) c.rotate((tiltDeg * Math.PI) / 180);
    const x = -cw / 2;
    const y = -ch / 2;
    const rx = cw * 0.038;
    const ry = ch * 0.0272;

    // Grounded soft shadow
    c.save();
    roundedRectPath(c, x, y, cw, ch, rx, ry);
    c.shadowColor = theme === 'dark' ? 'rgba(6, 3, 2, 0.72)' : 'rgba(61, 41, 21, 0.34)';
    c.shadowBlur = cw * 0.09;
    c.shadowOffsetY = cw * 0.045;
    c.fillStyle = '#20150f';
    c.fill();
    c.restore();

    // Clip card silhouette
    c.save();
    roundedRectPath(c, x, y, cw, ch, rx, ry);
    c.clip();

    if (frameImg) {
      c.drawImage(frameImg, x, y, cw, ch);
    } else {
      c.fillStyle = GLAZE_COLORS.get(dish.category) || '#4a3525';
      c.fillRect(x, y, cw, ch);
    }

    // Dish watercolor art registered identically to fillFoilFace
    if (artImg) {
      const box = (!dish.imageURL && typeof dishArtBoxes !== 'undefined' && dishArtBoxes[dish.id]) ||
        (typeof uploadArtBox !== 'undefined' ? uploadArtBox : [13.067, 21.524, 73.867, 38.857]);
      const bx = x + (box[0] / 100) * cw;
      const by = y + (box[1] / 100) * ch;
      const bw = (box[2] / 100) * cw;
      const bh = (box[3] / 100) * ch;
      c.save();
      c.shadowColor = 'rgba(26, 12, 9, 0.40)';
      c.shadowBlur = cw * 0.012;
      c.shadowOffsetY = cw * 0.010;
      drawImageContain(c, artImg, bx, by, bw, bh);
      c.restore();
    }

    // Glaze label at 69.72%
    const labelY = y + ch * 0.6972;
    const labelSize = cw * 0.034;
    c.save();
    c.font = `400 ${labelSize}px "Noto Serif SC", "Source Han Serif SC", serif`;
    c.fillStyle = '#f6dcaa';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(60, 29, 16, 0.85)';
    c.shadowBlur = cw * 0.004;
    c.shadowOffsetY = cw * 0.002;
    const labelText = dish.enamelLabel || '';
    c.fillText(labelText, 0, labelY);
    const labelW = c.measureText(labelText).width;
    const lineGap = cw * 0.022;
    const lineLen = cw * 0.040;
    c.strokeStyle = 'rgba(208, 176, 126, 0.82)';
    c.lineWidth = Math.max(1, cw * 0.0022);
    c.beginPath();
    c.moveTo(-labelW / 2 - lineGap - lineLen, labelY);
    c.lineTo(-labelW / 2 - lineGap, labelY);
    c.moveTo(labelW / 2 + lineGap, labelY);
    c.lineTo(labelW / 2 + lineGap + lineLen, labelY);
    c.stroke();
    c.restore();

    // Dish Title at 76.95% with warm gold metallic gradient
    const titleY = y + ch * 0.7695;
    const chars = Array.from(dish.name || '').length;
    const titleSize = (chars <= 4 ? 0.0987 : chars <= 6 ? 0.088 : Math.max(0.044, 0.67 / chars)) * cw;
    c.save();
    c.font = `700 ${titleSize}px "Noto Serif SC", "Source Han Serif SC", serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(53, 25, 11, 0.92)';
    c.shadowBlur = cw * 0.004;
    c.shadowOffsetX = cw * 0.0018;
    c.shadowOffsetY = cw * 0.003;
    const titleGrad = c.createLinearGradient(0, titleY - titleSize * 0.55, 0, titleY + titleSize * 0.55);
    titleGrad.addColorStop(0.15, '#fff9db');
    titleGrad.addColorStop(0.55, '#f8e3b1');
    titleGrad.addColorStop(0.88, '#eac888');
    c.fillStyle = titleGrad;
    c.fillText(fitText(c, dish.name, cw * 0.78), 0, titleY);
    c.restore();

    // Subtitle at 83.05%
    const subY = y + ch * 0.8305;
    const subText = dish.enamelSub || dish.faceTitle || '';
    if (subText) {
      c.save();
      c.font = `italic ${cw * 0.0345}px Georgia, "Noto Serif SC", serif`;
      c.fillStyle = '#ffedc9';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = 'rgba(42, 19, 12, 0.88)';
      c.shadowBlur = cw * 0.004;
      c.shadowOffsetY = cw * 0.0025;
      c.fillText(fitText(c, subText, cw * 0.76), 0, subY);
      c.restore();
    }

    // Top-layer Song porcelain glass-glaze optics
    const glaze = c.createRadialGradient(x + cw * 0.76, y + ch * 0.14, 0, x + cw * 0.74, y + ch * 0.16, cw * 0.56);
    glaze.addColorStop(0, 'rgba(255, 241, 213, 0.34)');
    glaze.addColorStop(0.45, 'rgba(255, 242, 216, 0.12)');
    glaze.addColorStop(1, 'rgba(255, 242, 216, 0)');
    c.fillStyle = glaze;
    c.fillRect(x, y, cw, ch);

    const bloom = c.createRadialGradient(x + cw * 0.18, y + ch * 0.22, 0, x + cw * 0.18, y + ch * 0.22, cw * 0.42);
    bloom.addColorStop(0, 'rgba(182, 219, 209, 0.09)');
    bloom.addColorStop(1, 'rgba(182, 219, 209, 0)');
    c.fillStyle = bloom;
    c.fillRect(x, y, cw, ch);

    c.restore(); // end card clip

    // Crisp porcelain bevel rim
    c.save();
    roundedRectPath(c, x + 0.8, y + 0.8, cw - 1.6, ch - 1.6, rx, ry);
    const rimGrad = c.createLinearGradient(x, y, x + cw, y + ch);
    rimGrad.addColorStop(0, 'rgba(255, 242, 207, 0.66)');
    rimGrad.addColorStop(0.42, 'rgba(251, 225, 172, 0.24)');
    rimGrad.addColorStop(1, 'rgba(53, 29, 18, 0.68)');
    c.strokeStyle = rimGrad;
    c.lineWidth = Math.max(1.2, cw * 0.0055);
    c.stroke();
    c.restore();

    c.restore();
  }

  function drawBackdrop(c, W, H, theme, backdropImg, grainImg) {
    if (theme === 'dark') {
      const bg = c.createRadialGradient(W * 0.5, H * 0.30, W * 0.06, W * 0.5, H * 0.46, H * 0.78);
      bg.addColorStop(0, '#322218');
      bg.addColorStop(0.54, '#1e1510');
      bg.addColorStop(1, '#110b08');
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);

      if (backdropImg) {
        c.save();
        c.globalAlpha = 0.22;
        drawImageCover(c, backdropImg, 0, 0, W, H);
        c.restore();
        const vig = c.createRadialGradient(W * 0.5, H * 0.44, W * 0.18, W * 0.5, H * 0.5, H * 0.72);
        vig.addColorStop(0, 'rgba(24, 16, 11, 0.22)');
        vig.addColorStop(0.7, 'rgba(18, 12, 8, 0.64)');
        vig.addColorStop(1, 'rgba(12, 8, 5, 0.90)');
        c.fillStyle = vig;
        c.fillRect(0, 0, W, H);
      }

      if (grainImg) {
        c.save();
        c.globalAlpha = 0.06;
        c.fillStyle = c.createPattern(grainImg, 'repeat');
        c.fillRect(0, 0, W, H);
        c.restore();
      }
    } else {
      const bg = c.createLinearGradient(0, 0, W * 0.45, H);
      bg.addColorStop(0, '#f4ead4');
      bg.addColorStop(0.52, '#ede0c6');
      bg.addColorStop(1, '#e5d4b2');
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);

      if (grainImg) {
        c.save();
        c.globalAlpha = 0.34;
        c.fillStyle = c.createPattern(grainImg, 'repeat');
        c.fillRect(0, 0, W, H);
        c.restore();
      }

      const wash = c.createRadialGradient(W * 0.5, H * 0.22, 0, W * 0.5, H * 0.28, H * 0.65);
      wash.addColorStop(0, 'rgba(255, 250, 238, 0.45)');
      wash.addColorStop(1, 'rgba(176, 141, 95, 0.14)');
      c.fillStyle = wash;
      c.fillRect(0, 0, W, H);
    }

    // Song-dynasty double outer frame + corner brackets
    const pad = 42;
    const inner = 54;
    const outerColor = theme === 'dark' ? 'rgba(223, 194, 135, 0.36)' : 'rgba(145, 61, 46, 0.38)';
    const innerColor = theme === 'dark' ? 'rgba(223, 194, 135, 0.15)' : 'rgba(156, 81, 71, 0.20)';
    const cornerColor = theme === 'dark' ? 'rgba(232, 204, 146, 0.62)' : 'rgba(145, 61, 46, 0.62)';

    c.strokeStyle = outerColor;
    c.lineWidth = 1.6;
    c.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    c.strokeStyle = innerColor;
    c.lineWidth = 1;
    c.strokeRect(inner, inner, W - inner * 2, H - inner * 2);

    const b = 22;
    c.strokeStyle = cornerColor;
    c.lineWidth = 2.4;
    const corners = [
      [pad, pad, 1, 1],
      [W - pad, pad, -1, 1],
      [pad, H - pad, 1, -1],
      [W - pad, H - pad, -1, -1]
    ];
    for (const [cx, cy, dx, dy] of corners) {
      c.beginPath();
      c.moveTo(cx, cy + dy * b);
      c.lineTo(cx, cy);
      c.lineTo(cx + dx * b, cy);
      c.stroke();
    }
  }

  function drawHeader(c, W, theme, { sealChar, eyebrow, title, dateObj, topY }) {
    const padX = 92;
    const ink = theme === 'dark' ? '#f5ebd6' : '#33281d';
    const gold = theme === 'dark' ? '#dfc287' : '#913d2e';
    const muted = theme === 'dark' ? '#cbbca0' : '#745f4a';
    const rule = theme === 'dark' ? 'rgba(223, 194, 135, 0.26)' : 'rgba(156, 81, 71, 0.28)';

    drawCinnabarSeal(c, padX, topY, 64, sealChar, false);

    c.save();
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillStyle = gold;
    c.font = '500 20px "Noto Serif SC", "Source Han Serif SC", serif';
    c.fillText(eyebrow, padX + 84, topY + 2);

    c.fillStyle = ink;
    c.font = '700 42px "Noto Serif SC", "Source Han Serif SC", serif';
    c.fillText(fitText(c, title, W - padX * 2 - 310), padX + 84, topY + 28);

    c.textAlign = 'right';
    c.fillStyle = gold;
    c.font = '500 22px "Noto Serif SC", Georgia, serif';
    c.fillText(dateObj.dotted, W - padX, topY + 8);
    c.fillStyle = muted;
    c.font = '400 19px "LXGW WenKai", "Noto Serif SC", serif';
    c.fillText(dateObj.weekday, W - padX, topY + 40);
    c.restore();

    const lineY = topY + 92;
    c.strokeStyle = rule;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(padX, lineY);
    c.lineTo(W - padX, lineY);
    c.stroke();
    c.beginPath();
    c.moveTo(padX, lineY + 5);
    c.lineTo(W - padX, lineY + 5);
    c.strokeStyle = theme === 'dark' ? 'rgba(223, 194, 135, 0.12)' : 'rgba(156, 81, 71, 0.14)';
    c.stroke();

    return lineY + 6;
  }

  function drawFooter(c, W, H, theme, rightTag) {
    const padX = 92;
    const footY = H - 118;
    const ink = theme === 'dark' ? '#e7d9bc' : '#3d2f22';
    const muted = theme === 'dark' ? '#b8a88d' : '#7c6752';
    const emblemColor = theme === 'dark' ? '#dfc287' : '#913d2e';
    const rule = theme === 'dark' ? 'rgba(223, 194, 135, 0.24)' : 'rgba(156, 81, 71, 0.25)';

    c.strokeStyle = rule;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(padX, footY);
    c.lineTo(state.showQr ? W - padX - 92 : W - padX, footY);
    c.stroke();

    const midY = footY + 38;
    drawPotEmblem(c, padX, midY - 17, 34, emblemColor);

    const sig = state.signature.trim();
    if (sig) {
      c.save();
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = ink;
      c.font = '500 22px "Noto Serif SC", "Source Han Serif SC", serif';
      c.fillText(fitText(c, sig, W * 0.46), padX + 46, midY + 1);
      c.restore();
    }

    if (state.showQr) {
      const qr = drawQrBadge(c, W - padX, H - 60, theme);
      c.save();
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      c.fillStyle = muted;
      c.font = '400 18px "LXGW WenKai", "Noto Serif SC", serif';
      c.fillText('扫码体验同款', qr.x - 16, midY - 12);
      if (rightTag) {
        c.fillStyle = theme === 'dark' ? '#9e8f77' : '#8d7862';
        c.font = '400 15px "LXGW WenKai", "Noto Serif SC", serif';
        c.fillText(fitText(c, rightTag, W * 0.34), qr.x - 16, midY + 14);
      }
      c.restore();
    } else {
      drawCinnabarSeal(c, W - padX - 32, midY - 16, 32, '味', theme === 'xuan');
      if (rightTag) {
        c.save();
        c.textAlign = 'right';
        c.textBaseline = 'middle';
        c.fillStyle = muted;
        c.font = '400 19px "LXGW WenKai", "Noto Serif SC", serif';
        c.fillText(fitText(c, rightTag, W * 0.40), W - padX - 46, midY + 1);
        c.restore();
      }
    }
  }

  function dishSummaryLine(dish) {
    if (dish.faceTitle) return dish.faceTitle;
    if (dish.ingredients?.length) {
      return dish.ingredients.slice(0, 4).map(([n]) => n).join(' · ');
    }
    return dish.enamelLabel || '';
  }

  async function renderPoster() {
    const ticket = ++renderTicket;
    const isTall = state.ratio === '9:16';
    const W = isTall ? 1080 : 1200;
    const H = isTall ? 1920 : 1600;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const activeDish = dishes[current];
    if (!activeDish) return;

    await document.fonts.ready.catch(() => {});
    if (ticket !== renderTicket) return;

    const triple = currentRackTriple();
    const attempts = activeDish.attempts || [];
    const safeAttemptIdx = Math.max(0, Math.min(state.attemptIndex, attempts.length - 1));
    const activeAttempt = attempts[safeAttemptIdx] || null;

    // Preload all required images in parallel
    const toLoad = [
      loadImage('images/g17-stage/s3-backdrop.webp'),
      loadImage('paper-grain.png')
    ];
    const dishSet = state.mode === 'menu' ? triple.map(t => t.dish) : [activeDish];
    const framePromises = dishSet.map(d => loadImage(d.enamelFrame));
    const artPromises = dishSet.map(d => loadImage(coverArt(d)));
    const attemptPhotoPromise = (state.mode === 'journal' && activeAttempt?.photo)
      ? loadImage(window.galleryAssets?.[activeAttempt.photo] || activeAttempt.photo)
      : Promise.resolve(null);

    const [[backdropImg, grainImg], frames, arts, attemptPhotoImg] = await Promise.all([
      Promise.all(toLoad),
      Promise.all(framePromises),
      Promise.all(artPromises),
      attemptPhotoPromise
    ]);
    if (ticket !== renderTicket) return;

    const theme = state.theme;
    const ink = theme === 'dark' ? '#f5ebd6' : '#33281d';
    const subInk = theme === 'dark' ? '#d4c6ac' : '#5e4c3a';
    const gold = theme === 'dark' ? '#dfc287' : '#913d2e';
    const rule = theme === 'dark' ? 'rgba(223, 194, 135, 0.22)' : 'rgba(156, 81, 71, 0.24)';

    drawBackdrop(ctx, W, H, theme, backdropImg, grainImg);

    const topY = isTall ? 106 : 92;

    if (state.mode === 'menu') {
      const dateObj = formatDateParts();
      const headBottom = drawHeader(ctx, W, theme, {
        sealChar: '膳',
        eyebrow: '今日案头 · 均衡三味',
        title: '今日三菜餐单',
        dateObj,
        topY
      });

      // Sculpted walnut plinth shadow behind the 3-card fan
      const centerY = isTall ? headBottom + 462 : headBottom + 382;
      const plinthY = centerY + (isTall ? 302 : 272);
      const plinth = ctx.createRadialGradient(W / 2, plinthY, 20, W / 2, plinthY, W * 0.45);
      plinth.addColorStop(0, theme === 'dark' ? 'rgba(8, 4, 2, 0.74)' : 'rgba(78, 52, 26, 0.22)');
      plinth.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = plinth;
      ctx.beginPath();
      ctx.ellipse(W / 2, plinthY, W * 0.44, 46, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle wooden rack rail behind the cards
      const railY = plinthY - 12;
      const railGrad = ctx.createLinearGradient(110, railY, W - 110, railY);
      railGrad.addColorStop(0, 'rgba(223, 194, 135, 0)');
      railGrad.addColorStop(0.18, theme === 'dark' ? 'rgba(223, 194, 135, 0.34)' : 'rgba(145, 61, 46, 0.26)');
      railGrad.addColorStop(0.5, theme === 'dark' ? 'rgba(255, 232, 180, 0.56)' : 'rgba(145, 61, 46, 0.42)');
      railGrad.addColorStop(0.82, theme === 'dark' ? 'rgba(223, 194, 135, 0.34)' : 'rgba(145, 61, 46, 0.26)');
      railGrad.addColorStop(1, 'rgba(223, 194, 135, 0)');
      ctx.strokeStyle = railGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(110, railY);
      ctx.lineTo(W - 110, railY);
      ctx.stroke();

      const mainW = isTall ? 392 : 426;
      const mainH = mainW * 1.4;
      const sideW = mainW * 0.80;
      const sideH = sideW * 1.4;
      const sideDx = isTall ? 290 : 336;
      const sideDy = 26;

      if (triple.length === 3) {
        drawPorcelainCard(ctx, triple[0].dish, frames[0], arts[0], W / 2 - sideDx, centerY + sideDy, sideW, sideH, -3.2, theme);
        drawPorcelainCard(ctx, triple[2].dish, frames[2], arts[2], W / 2 + sideDx, centerY + sideDy, sideW, sideH, 3.2, theme);
        drawPorcelainCard(ctx, triple[1].dish, frames[1], arts[1], W / 2, centerY - 12, mainW, mainH, 0, theme);
      } else if (triple.length === 2) {
        drawPorcelainCard(ctx, triple[0].dish, frames[0], arts[0], W / 2 - 205, centerY, mainW * 0.9, mainH * 0.9, -2, theme);
        drawPorcelainCard(ctx, triple[1].dish, frames[1], arts[1], W / 2 + 205, centerY, mainW * 0.9, mainH * 0.9, 2, theme);
      } else if (triple.length === 1) {
        drawPorcelainCard(ctx, triple[0].dish, frames[0], arts[0], W / 2, centerY, mainW * 1.05, mainH * 1.05, 0, theme);
      }

      // Three-column menu ledger plaque
      const plaqueX = 92;
      const plaqueW = W - 184;
      const plaqueY = isTall ? centerY + 382 : centerY + 332;
      const plaqueH = isTall ? 286 : 262;
      roundedRectPath(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 6);
      ctx.fillStyle = theme === 'dark' ? 'rgba(255, 245, 224, 0.048)' : 'rgba(255, 250, 238, 0.58)';
      ctx.fill();
      ctx.strokeStyle = rule;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const cols = triple.length;
      const colW = plaqueW / cols;
      triple.forEach(({ slot, dish }, idx) => {
        const cx = plaqueX + colW * (idx + 0.5);
        if (idx > 0) {
          ctx.strokeStyle = rule;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(plaqueX + colW * idx, plaqueY + 30);
          ctx.lineTo(plaqueX + colW * idx, plaqueY + plaqueH - 30);
          ctx.stroke();
        }
        const catTitle = CATEGORY_TITLES.get(dish.category) || '料理';
        const dotColor = GLAZE_COLORS.get(dish.category) || '#dfc287';

        ctx.save();
        ctx.font = '500 20px "Noto Serif SC", serif';
        const roleText = `${slot} · ${catTitle}`;
        const tw = ctx.measureText(roleText).width;
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(cx - tw / 2 - 11, plaqueY + 48, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = gold;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(roleText, cx + 6, plaqueY + 48);

        ctx.fillStyle = ink;
        ctx.font = '700 34px "Noto Serif SC", serif';
        ctx.fillText(fitText(ctx, dish.name, colW - 36), cx, plaqueY + 114);

        ctx.fillStyle = subInk;
        ctx.font = '400 21px "LXGW WenKai", "Noto Serif SC", serif';
        const lines = wrapLines(ctx, dishSummaryLine(dish), colW - 44, 2);
        lines.forEach((ln, li) => {
          ctx.fillText(ln, cx, plaqueY + 172 + li * 34);
        });
        ctx.restore();
      });

      // Poetic pantry / mood band beneath the ledger (fills lower cadence on both 3:4 and 9:16)
      const allIngs = [];
      for (const { dish } of triple) {
        for (const [name] of (dish.ingredients || [])) {
          if (name && !allIngs.includes(name)) allIngs.push(name);
        }
      }
      const bandTop = plaqueY + plaqueH;
      const bandBot = H - 124;
      const bandMid = bandTop + (bandBot - bandTop) / 2;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = gold;
      ctx.font = '500 20px "Noto Serif SC", serif';
      if (allIngs.length) {
        ctx.fillText('—  今日案头主料参考  —', W / 2, bandMid - (isTall ? 32 : 22));
        ctx.fillStyle = subInk;
        ctx.font = '400 22px "LXGW WenKai", "Noto Serif SC", serif';
        const ingLines = wrapLines(ctx, allIngs.slice(0, 12).join('  ·  '), W - 220, isTall ? 2 : 1);
        ingLines.forEach((ln, i) => ctx.fillText(ln, W / 2, bandMid + (isTall ? 14 : 20) + i * 36));
      } else {
        ctx.fillText('—  一荤一素一佐膳  —', W / 2, bandMid - 20);
        ctx.fillStyle = subInk;
        ctx.font = '400 23px "LXGW WenKai", "Noto Serif SC", serif';
        ctx.fillText('摇签定三味，慢火煮人间烟火气。', W / 2, bandMid + 22);
      }
      ctx.restore();

      drawFooter(ctx, W, H, theme, '左素 · 中荤海鲜 · 右其他');
    } else if (state.mode === 'card') {
      const catTitle = CATEGORY_TITLES.get(activeDish.category) || '料理';
      const dateObj = formatDateParts();
      const headBottom = drawHeader(ctx, W, theme, {
        sealChar: '瓷',
        eyebrow: `宋瓷图鉴 · ${catTitle}`,
        title: activeDish.name,
        dateObj,
        topY
      });

      // Hero centered K3 porcelain card (generous gallery scale)
      const cardW = isTall ? 572 : 550;
      const cardH = cardW * 1.4;
      const cardCY = isTall ? headBottom + 462 : headBottom + 422;

      const halo = ctx.createRadialGradient(W / 2, cardCY, cardW * 0.12, W / 2, cardCY, cardW * 0.92);
      halo.addColorStop(0, theme === 'dark' ? 'rgba(223, 194, 135, 0.17)' : 'rgba(145, 61, 46, 0.08)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, headBottom, W, cardH + 140);

      drawPorcelainCard(ctx, activeDish, frames[0], arts[0], W / 2, cardCY, cardW, cardH, 0, theme);

      // Editorial plaque below card with optically centered vertical stack
      const boxX = 104;
      const boxW = W - 208;
      const boxY = cardCY + cardH / 2 + (isTall ? 58 : 38);
      const boxH = H - 150 - boxY;

      roundedRectPath(ctx, boxX, boxY, boxW, boxH, 6);
      ctx.fillStyle = theme === 'dark' ? 'rgba(255, 245, 224, 0.048)' : 'rgba(255, 250, 238, 0.58)';
      ctx.fill();
      ctx.strokeStyle = rule;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const mottoTitle = activeDish.faceTitle || activeDish.enamelSub || '家常风味 · 瓷牌珍藏';
      const rawBody = activeDish.faceText
        || activeDish.tips?.[0]
        || activeDish.steps?.[0]
        || '配方留白待记，静候下一次起锅落火时的火候与调味。';
      const ingStr = activeDish.ingredients?.length
        ? '主料：' + activeDish.ingredients.slice(0, 7).map(([n]) => n).join(' · ')
        : '';
      const tipStr = (activeDish.tips?.[0] && activeDish.tips[0] !== rawBody)
        ? '要诀：' + activeDish.tips[0]
        : '';

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = '400 23px "LXGW WenKai", "Noto Serif SC", serif';
      const bodyLines = wrapLines(ctx, rawBody, boxW - 110, isTall ? 3 : 2);
      const tipLines = tipStr ? wrapLines(ctx, tipStr, boxW - 110, isTall ? 2 : 1) : [];

      const totalContentH =
        34 + // glaze ribbon
        16 +
        42 + // motto title
        16 +
        bodyLines.length * 36 +
        (ingStr ? 22 + 30 : 0) +
        (tipLines.length ? 18 + tipLines.length * 32 : 0);
      let cursorY = boxY + Math.max(24, Math.round((boxH - totalContentH) / 2));

      ctx.fillStyle = gold;
      ctx.font = '500 21px "Noto Serif SC", serif';
      ctx.fillText(`—  ${activeDish.enamelLabel} · ${catTitle}  —`, W / 2, cursorY);
      cursorY += 48;

      ctx.fillStyle = ink;
      ctx.font = '700 34px "Noto Serif SC", serif';
      ctx.fillText(fitText(ctx, mottoTitle, boxW - 72), W / 2, cursorY);
      cursorY += 54;

      ctx.fillStyle = subInk;
      ctx.font = '400 23px "LXGW WenKai", "Noto Serif SC", serif';
      bodyLines.forEach((ln, i) => ctx.fillText(ln, W / 2, cursorY + i * 36));
      cursorY += bodyLines.length * 36;

      if (ingStr) {
        cursorY += 20;
        ctx.fillStyle = gold;
        ctx.font = '400 20px "LXGW WenKai", "Noto Serif SC", serif';
        ctx.fillText(fitText(ctx, ingStr, boxW - 96), W / 2, cursorY);
        cursorY += 30;
      }

      if (tipLines.length && cursorY + 34 < boxY + boxH - 14) {
        cursorY += 16;
        ctx.strokeStyle = rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 120, cursorY - 6);
        ctx.lineTo(W / 2 + 120, cursorY - 6);
        ctx.stroke();
        ctx.fillStyle = subInk;
        ctx.font = '400 19px "LXGW WenKai", "Noto Serif SC", serif';
        tipLines.forEach((ln, i) => ctx.fillText(ln, W / 2, cursorY + 6 + i * 30));
      }
      ctx.restore();

      drawFooter(ctx, W, H, theme, `${activeDish.enamelLabel} · ${catTitle}`);
    } else {
      // 'journal' mode — 实做手记卡
      const catTitle = CATEGORY_TITLES.get(activeDish.category) || '料理';
      const dateObj = formatDateParts(activeAttempt?.date);
      const headBottom = drawHeader(ctx, W, theme, {
        sealChar: '记',
        eyebrow: activeAttempt ? `实做手记 · 第 ${safeAttemptIdx + 1} 次下厨` : `实做手记 · ${catTitle}`,
        title: activeDish.name,
        dateObj,
        topY
      });

      const matX = 92;
      const matW = W - 184;
      const matY = headBottom + (isTall ? 56 : 38);
      const matH = isTall ? 740 : 620;

      // Outer photo mount frame
      ctx.save();
      roundedRectPath(ctx, matX, matY, matW, matH, 6);
      ctx.shadowColor = theme === 'dark' ? 'rgba(5, 3, 2, 0.65)' : 'rgba(68, 46, 24, 0.25)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = theme === 'dark' ? '#241a13' : '#fbf4e4';
      ctx.fill();
      ctx.restore();

      roundedRectPath(ctx, matX, matY, matW, matH, 6);
      ctx.strokeStyle = theme === 'dark' ? 'rgba(223, 194, 135, 0.34)' : 'rgba(145, 61, 46, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const photoPad = 18;
      const px = matX + photoPad;
      const py = matY + photoPad;
      const pw = matW - photoPad * 2;
      const ph = matH - photoPad * 2;

      ctx.save();
      roundedRectPath(ctx, px, py, pw, ph, 3);
      ctx.clip();
      if (attemptPhotoImg) {
        drawImageCover(ctx, attemptPhotoImg, px, py, pw, ph);
        const fv = ctx.createRadialGradient(px + pw / 2, py + ph / 2, pw * 0.28, px + pw / 2, py + ph / 2, pw * 0.72);
        fv.addColorStop(0, 'rgba(0,0,0,0)');
        fv.addColorStop(1, 'rgba(18,11,6,0.28)');
        ctx.fillStyle = fv;
        ctx.fillRect(px, py, pw, ph);
      } else {
        const matBg = ctx.createRadialGradient(px + pw * 0.42, py + ph * 0.44, 20, px + pw * 0.5, py + ph * 0.5, pw * 0.7);
        matBg.addColorStop(0, theme === 'dark' ? '#36261b' : '#f7eed9');
        matBg.addColorStop(1, theme === 'dark' ? '#1c130d' : '#e6d6b7');
        ctx.fillStyle = matBg;
        ctx.fillRect(px, py, pw, ph);
        if (arts[0]) {
          ctx.save();
          ctx.shadowColor = 'rgba(24, 12, 6, 0.38)';
          ctx.shadowBlur = 22;
          ctx.shadowOffsetY = 12;
          drawImageContain(ctx, arts[0], px + 60, py + 36, pw - 260, ph - 72);
          ctx.restore();
        }
      }
      ctx.restore();

      // Mini porcelain card stamped cleanly in lower-right corner of the photo mount
      const miniW = isTall ? 236 : 224;
      const miniH = miniW * 1.4;
      drawPorcelainCard(
        ctx,
        activeDish,
        frames[0],
        arts[0],
        matX + matW - miniW * 0.54,
        matY + matH - miniH * 0.35,
        miniW,
        miniH,
        3.2,
        theme
      );

      // Lined Xuan-paper Journal Notes section below
      const notesX = 92;
      const notesW = W - 184;
      const notesY = matY + matH + (isTall ? 92 : 74);
      const notesH = H - 150 - notesY;

      roundedRectPath(ctx, notesX, notesY, notesW, notesH, 6);
      ctx.fillStyle = theme === 'dark' ? 'rgba(255, 245, 224, 0.048)' : 'rgba(255, 250, 238, 0.62)';
      ctx.fill();
      ctx.strokeStyle = rule;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Subtle ruled ledger lines
      ctx.save();
      ctx.strokeStyle = theme === 'dark' ? 'rgba(223, 194, 135, 0.09)' : 'rgba(156, 81, 71, 0.12)';
      ctx.lineWidth = 1;
      for (let ly = notesY + 76; ly < notesY + notesH - 22; ly += 48) {
        ctx.beginPath();
        ctx.moveTo(notesX + 34, ly);
        ctx.lineTo(notesX + notesW - 34, ly);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      let ny = notesY + 32;
      const textX = notesX + 42;
      const textMaxW = notesW - 84;

      if (activeAttempt) {
        if (activeAttempt.result) {
          ctx.fillStyle = gold;
          ctx.font = '600 22px "Noto Serif SC", serif';
          ctx.fillText('【 这次的结果 】', textX, ny);
          ny += 38;
          ctx.fillStyle = ink;
          ctx.font = '400 25px "LXGW WenKai", "Noto Serif SC", serif';
          const rLines = wrapLines(ctx, activeAttempt.result, textMaxW, isTall ? 4 : 3);
          rLines.forEach((ln, i) => ctx.fillText(ln, textX, ny + i * 44));
          ny += rLines.length * 44 + 26;
        }
        if (activeAttempt.next && ny + 50 < notesY + notesH - 36) {
          ctx.fillStyle = gold;
          ctx.font = '600 22px "Noto Serif SC", serif';
          ctx.fillText('【 下次想改进 】', textX, ny);
          ny += 38;
          ctx.fillStyle = subInk;
          ctx.font = '400 24px "LXGW WenKai", "Noto Serif SC", serif';
          const nLines = wrapLines(ctx, activeAttempt.next, textMaxW, isTall ? 4 : 3);
          nLines.forEach((ln, i) => ctx.fillText(ln, textX, ny + i * 44));
        }
        if (!activeAttempt.result && !activeAttempt.next) {
          ctx.fillStyle = ink;
          ctx.font = '400 26px "LXGW WenKai", "Noto Serif SC", serif';
          ctx.fillText('烟火留影，这一顿恰到好处。', textX, ny + 18);
        }
      } else {
        ctx.fillStyle = gold;
        ctx.font = '600 22px "Noto Serif SC", serif';
        ctx.fillText('【 尚待首烹留记 】', textX, ny);
        ny += 42;
        ctx.fillStyle = ink;
        ctx.font = '400 25px "LXGW WenKai", "Noto Serif SC", serif';
        const fallback = activeDish.faceText || activeDish.tips?.[0] || '在《菜谱笺 · 实做手记》中上传你的第一张成品实拍并写下火候心得，这里即可一键印出专属手记海报。';
        const fLines = wrapLines(ctx, fallback, textMaxW, 4);
        fLines.forEach((ln, i) => ctx.fillText(ln, textX, ny + i * 46));
      }

      // Finishing calligraphic colophon note in bottom-right of ruled Xuan sheet
      const motto = activeDish.faceTitle ? `「 ${activeDish.faceTitle} 」` : `「 ${activeDish.enamelLabel} · ${catTitle} 」`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = gold;
      ctx.font = '400 20px "Noto Serif SC", serif';
      ctx.fillText(motto, notesX + notesW - 40, notesY + notesH - 22);
      ctx.restore();

      drawFooter(
        ctx,
        W,
        H,
        theme,
        activeAttempt ? `第 ${safeAttemptIdx + 1} 次实做 · ${activeDish.enamelLabel}` : `${activeDish.enamelLabel} · 待记实做`
      );
    }

    const modeNames = { menu: '今日三菜餐单', card: '宋瓷单卡', journal: '实做手记' };
    stageMeta.textContent = `${modeNames[state.mode]} · ${W} × ${H} 高清 PNG`;
  }

  function syncControls() {
    dialog.querySelectorAll('[data-poster-mode]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.posterMode === state.mode));
    });
    dialog.querySelectorAll('[data-poster-theme]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.posterTheme === state.theme));
    });
    dialog.querySelectorAll('[data-poster-ratio]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.posterRatio === state.ratio));
    });

    const dish = dishes[current];
    const attempts = dish?.attempts || [];
    const showJournalControls = state.mode === 'journal';
    attemptGroup.hidden = !showJournalControls || attempts.length <= 1;
    if (showJournalControls && attempts.length > 1) {
      attemptSelect.replaceChildren();
      attempts.forEach((entry, i) => {
        attemptSelect.add(new Option(`${entry.date || '日期待补'} · 第 ${i + 1} 次`, String(i)));
      });
      state.attemptIndex = Math.max(0, Math.min(state.attemptIndex, attempts.length - 1));
      attemptSelect.value = String(state.attemptIndex);
    }

    if (showJournalControls && !attempts.length) {
      noticeEl.textContent = '当前菜品尚无实做记录，已自动以水彩画框排印；在「实做手记」上传成品图后即可印制实拍手记海报。';
      noticeEl.hidden = false;
    } else {
      noticeEl.hidden = true;
    }

    const canNativeShare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
    shareBtn.hidden = !canNativeShare;
  }

  function openPosterStudio(initialMode = 'menu') {
    if (!dishes.length) return;
    state.mode = initialMode;
    state.attemptIndex = Math.max(0, Math.min(record, (dishes[current]?.attempts?.length || 1) - 1));
    syncControls();
    if (!dialog.open) dialog.showModal();
    window.teaSound?.playFlip();
    renderPoster();
    byId('poster-download').focus({ preventScroll: true });
  }

  function exportFilename() {
    const d = formatDateParts().iso;
    const dishName = (dishes[current]?.name || '料理卡集').replace(/[\\/:*?"<>|]/g, '');
    if (state.mode === 'menu') return `厨房之路-今日三菜-${d}.png`;
    if (state.mode === 'journal') return `厨房之路-${dishName}-实做手记-${d}.png`;
    return `厨房之路-${dishName}-宋瓷单卡-${d}.png`;
  }

  function canvasToBlob() {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('海报生成失败'))), 'image/png');
    });
  }

  async function downloadPoster() {
    downloadBtn.disabled = true;
    try {
      await renderPoster();
      const blob = await canvasToBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exportFilename();
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      window.teaSound?.playSeal();
      if (typeof message === 'function') {
        message('library-status', '高清宋瓷海报已保存。', { autoHideMs: 2600 });
      }
    } catch {
      if (typeof message === 'function') {
        message('library-status', '海报导出失败，请稍后重试。', { autoHideMs: 2800 });
      }
    } finally {
      downloadBtn.disabled = false;
    }
  }

  async function sharePoster() {
    shareBtn.disabled = true;
    try {
      await renderPoster();
      const blob = await canvasToBlob();
      const file = new File([blob], exportFilename(), { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        window.teaSound?.playSeal();
        await navigator.share({
          title: '厨房之路 · 料理卡集',
          text: state.mode === 'menu' ? '今日案头三菜餐单' : `${dishes[current]?.name || ''} · 料理卡集`,
          files: [file]
        });
      } else {
        await downloadPoster();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') await downloadPoster();
    } finally {
      shareBtn.disabled = false;
    }
  }

  dialog.querySelectorAll('[data-poster-mode]').forEach(btn => {
    btn.onclick = () => {
      state.mode = btn.dataset.posterMode;
      syncControls();
      renderPoster();
    };
  });
  dialog.querySelectorAll('[data-poster-theme]').forEach(btn => {
    btn.onclick = () => {
      state.theme = btn.dataset.posterTheme;
      syncControls();
      renderPoster();
    };
  });
  dialog.querySelectorAll('[data-poster-ratio]').forEach(btn => {
    btn.onclick = () => {
      state.ratio = btn.dataset.posterRatio;
      syncControls();
      renderPoster();
    };
  });
  attemptSelect.onchange = () => {
    state.attemptIndex = Number(attemptSelect.value) || 0;
    renderPoster();
  };
  let sigTimer = 0;
  sigInput.oninput = () => {
    state.signature = sigInput.value;
    try { localStorage.setItem(SIG_KEY, state.signature); } catch {}
    clearTimeout(sigTimer);
    sigTimer = setTimeout(renderPoster, 120);
  };
  qrCheck?.addEventListener('change', () => {
    state.showQr = qrCheck.checked;
    try { localStorage.setItem(QR_KEY, state.showQr ? 'on' : 'off'); } catch {}
    renderPoster();
  });

  downloadBtn.onclick = downloadPoster;
  shareBtn.onclick = sharePoster;
  byId('poster-close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  // Entry triggers: main stage dock & inside #inspect modal (desktop + mobile)
  byId('poster-open')?.addEventListener('click', () => openPosterStudio('menu'));
  function openFromInspect() {
    const dish = dishes[current];
    const historyActive = !byId('inspect-history')?.hidden || !byId('back-history')?.hidden;
    const mode = historyActive && dish?.attempts?.length ? 'journal' : 'card';
    openPosterStudio(mode);
  }
  byId('inspect-poster')?.addEventListener('click', openFromInspect);
  byId('mobile-poster')?.addEventListener('click', openFromInspect);

  window.openPosterStudio = openPosterStudio;
  window.renderPosterForQA = async opts => {
    Object.assign(state, opts || {});
    syncControls();
    await renderPoster();
    return canvas.toDataURL('image/png');
  };
})();
