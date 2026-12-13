// 13/12/2026 BỐ CỤC DỌC (điện thoại cầm dọc). Game vẫn vẽ khung ngang 1280x720 như cũ, nhưng vào một khung vẽ PHỤ;
// sau đó từng MẢNG (thanh trên, sân, khay thẻ, nút, bảng...) được cắt ra và XẾP LẠI theo chiều dọc, to hơn khung ngang thu nhỏ.
// Chạm: điểm chạm trên màn dọc đổi ngược về toạ độ khung ngang theo mảng chứa nó, nên mọi luật, nút, kéo thả giữ nguyên.
// Không bao giờ bắt xoay máy; xoay giữa chừng không mất gì (chỉ đổi cách xếp mảng).
(() => {
  if (typeof BOT_MODE !== 'undefined' && BOT_MODE) return;
  const PW = 640; // bề ngang màn dọc tính bằng đơn vị dọc
  let ON = false, PS = 1, PH = 1386, R = 1, REG = [], MAIN = null, LAST = '';
  const OFF = document.createElement('canvas'), OC = OFF.getContext('2d');
  const isPort = () => innerHeight > innerWidth * 1.1;
  window.PORT = () => ON;

  window.portFix = function () { // gọi trong resize() của index.html, trước relayout
    ON = isPort(); if (!ON) return;
    PS = cv.width / PW; PH = cv.height / PS;
    R = Math.min(2.4, Math.max(0.9, PS * 1.12)); // độ nét khung phụ: đủ cho mảng phóng to nhất (~1,1 lần)
    const w = Math.ceil(W * R), h = Math.ceil(H * R); if (OFF.width !== w || OFF.height !== h) { OFF.width = w; OFF.height = h; }
    sc = R; ox = 0; oy = 0; SMALL = true; MINZ = Math.min(32, Math.ceil(16 / Math.max(0.3, innerWidth / PW))); // chữ nhỏ nhất ~16 px thật ở mảng cỡ 1
  };

  // ---------- XẾP MẢNG ----------
  // rows: [{ p: [[x, y, w, h], ...] (toạ độ khung ngang), k: phóng tối đa, g: khe giữa các mảnh }]; o.w: trọng số khoảng trống trên/giữa/dưới
  function stack(rows, o) {
    o = o || {}; rows = rows.filter(r => r && r.p && r.p.length);
    const M = 12, G = o.gap != null ? o.gap : 14, AV = PW - 2 * M;
    const ms = rows.map(r => { const g = r.g != null ? r.g : 10, sw = r.p.reduce((a, s) => a + s[2], 0), gp = g * (r.p.length - 1), k = Math.min(r.k != null ? r.k : 1.1, (AV - gp) / sw); return { r, g, sw, gp, k, h: Math.max(...r.p.map(s => s[3])) * k }; });
    const top = o.top != null ? o.top : 10, bot = o.bot != null ? o.bot : 10, avH = PH - top - bot, tot = ms.reduce((a, m) => a + m.h, 0) + G * Math.max(0, ms.length - 1);
    const f = tot > avH ? avH / tot : 1, extra = Math.max(0, avH - tot * f);
    const wt = o.w || []; // mặc định: khoảng trống chia đều trên, giữa các hàng, dưới
    const ws = []; for (let i = 0; i <= ms.length; i++) ws.push(wt[i] != null ? wt[i] : 1); const wsum = ws.reduce((a, b) => a + b, 0) || 1;
    const out = []; let y = top + extra * ws[0] / wsum;
    ms.forEach((m, i) => {
      const k = m.k * f, rw = m.sw * k + m.gp * f; let x = (PW - rw) / 2;
      for (const s of m.r.p) { const dh = s[3] * k; out.push({ s, d: [x, y + (m.h * f - dh) / 2, s[2] * k, dh], k, pop: m.r.pop, rad: m.r.rad, frame: m.r.frame }); x += s[2] * k + m.g * f; }
      y += m.h * f + (i < ms.length - 1 ? G * f : 0) + extra * ws[i + 1] / wsum;
    });
    return out;
  }
  function popup(base, s, kmax) { // bảng nổi giữa màn phủ lên bố cục nền (tạm dừng, quái mới, chọn thưởng...)
    if (s[2] > 900) { const h2 = s[2] / 2, k = Math.min(kmax || 1.05, (PW - 24) / h2, (PH - 60) / (2 * s[3])), w = h2 * k, h = s[3] * k, y0 = (PH - 2 * h - 12) / 2; // bảng quá rộng (bảng màn trên bản đồ): cắt đôi, xếp hai nửa chồng lên nhau
      return base.concat([{ dim: 1 }, { s: [s[0], s[1], h2, s[3]], d: [(PW - w) / 2, y0, w, h], k, pop: 1 }, { s: [s[0] + h2, s[1], h2, s[3]], d: [(PW - w) / 2, y0 + h + 12, w, h], k, pop: 1 }]); }
    const k = Math.min(kmax || 1.05, (PW - 24) / s[2], (PH - 40) / s[3]), w = s[2] * k, h = s[3] * k;
    return base.concat([{ dim: 1 }, { s, d: [(PW - w) / 2, (PH - h) / 2, w, h], k, pop: 1 }]);
  }
  const gc = () => window.GC || {};
  const rr = r => r ? [r[0] - 4, r[1] - 4, r[2] + 8, r[3] + 8] : null;

  // ---------- SÂN DỌC THẬT (14/12): sân XOAY 90 độ: 8 hàng thành 8 làn dọc, quái đi từ TRÊN xuống, thành ở ĐÁY ----------
  // Luật vẫn chạy trên toạ độ ngang. Lúc vẽ: mặt đất (ô, vùng chiêu, vệt đạn dài) xoay theo sân; nhân vật, chữ, hình nhỏ luôn ĐỨNG THẲNG,
  // đặt đúng chỗ chân của nó trên làn dọc. Chạm trên sân đổi ngược về ô ngang.
  const PF = { on: false, anch: 0, h: 20, a: 1.27, b: 0.87, so: 0.88, FX0: 10, FY0: 180, top: 100, bot: 1100, tray: 1150 };
  window.PFIELD = PF;
  PF.pick = (px, py) => pfPick(px, py);
  PF.selClient = (X, Y) => { const o = S && S.sel; if (!o) return null; const lat = o.k === 'tower' ? o.y - 44 : o.k === 'mortar' ? o.y - L.ch + 8 : null, x = o.x + (o.ox || 0), yF = o.y + (o.dy || 0), AX = lx(lat != null ? lat : yF - L.foot), AY = ly(x) + L.foot * PF.so, qx = AX + (X - x) * PF.so, qy = AY + (Y - yF) * PF.so, bb = cv.getBoundingClientRect(), dd = cv.width / Math.max(1, bb.width); return [bb.left + qx * PS / dd, bb.top + qy * PS / dd]; }; // cho bộ thử
  function pfGeom() { // tính hình sân dọc theo cỡ màn
    const hud = 8, hudH = 44, nxH = 44, tr1 = Math.min(1.05, (PW - 24) / 694) * 112, tr2 = Math.min(1.05, (PW - 24) / 590) * 112;
    PF.hudY = hud; PF.nxY = hud + hudH + 4; PF.top = PF.nxY + nxH + 2;
    PF.tr2Y = PH - 10 - tr2; PF.tr1Y = PF.tr2Y - 6 - tr1; PF.tray = PF.tr1Y - 4; PF.tr1H = tr1; PF.tr2H = tr2;
    const wallH = 52, spawn = 78; PF.bot = PF.tray - wallH; PF.FY0 = PF.top + spawn;
    let a = (PW - 20) / 488, b = (PF.bot - PF.FY0) / 1056; if (b < 0.55 * a) a = b / 0.55;
    PF.a = a; PF.b = b; PF.FX0 = (PW - 488 * a) / 2; PF.so = Math.min(0.69 * a, 1.15 * b);
  }
  const lx = y => PF.FX0 + PF.a * (y - L.y0), ly = x => PF.FY0 + PF.b * (L.x1 - x); // mặt đất: điểm ngang -> điểm dọc
  function pfFree() { const D = PS, a = PF.a, b = PF.b, h = PF.h - L.foot; MAIN.setTransform(0, -b * D, a * D, 0, D * (PF.FX0 + a * (h - L.y0)), D * (PF.FY0 + b * L.x1 - h * PF.so)); }
  function pfAnchor(x, yF, lat) { const D = PS, k = PF.so * D, AX = lx(lat != null ? lat : yF - L.foot), AY = ly(x) + L.foot * PF.so; MAIN.setTransform(k, 0, 0, k, D * AX - k * x, D * AY - k * yF); }
  function upright(m, px, py) { // giữ hình đứng thẳng: bỏ phần xoay của sân, giữ phần xoay/lật riêng của hình
    const a = PF.a, b = PF.b, so = PF.so, A = -so * m.b / b, B = so * m.a / a, C = -so * m.d / b, Dd = so * m.c / a, cy = m.b * px + m.d * py + m.f; let cx = m.a * px + m.c * py + m.e;
    if (CLAMP) { const mg = CLAMP * PS; cx = Math.max(mg, Math.min(cv.width - mg, cx)); }
    MAIN.setTransform(A, B, C, Dd, cx - (A * px + C * py), cy - (B * px + Dd * py));
  }
  const free = () => PF.on && !PF.anch && ctx === MAIN; let CLAMP = 0; // CLAMP: nửa bề ngang tối thiểu giữ trong màn (chữ, nhãn)
  function hook(g) {
    const di = g.drawImage, ft = g.fillText, st = g.strokeText, ar = g.arc, el = g.ellipse;
    g.drawImage = function (im, ...q) {
      if (!free()) return di.call(this, im, ...q);
      if (im === board) return;
      let x, y, w, h; if (q.length >= 8) { x = q[4]; y = q[5]; w = q[6]; h = q[7]; } else if (q.length >= 4) { x = q[0]; y = q[1]; w = q[2]; h = q[3]; } else { x = q[0]; y = q[1]; w = im.width || 0; h = im.height || 0; }
      const m = this.getTransform(); upright(m, x + w / 2, y + h / 2); try { di.call(this, im, ...q); } finally { this.setTransform(m); }
    };
    for (const [nm, f0] of [['fillText', ft], ['strokeText', st]]) g[nm] = function (t, x, y, mw) { if (!free()) return mw === undefined ? f0.call(this, t, x, y) : f0.call(this, t, x, y, mw); const m = this.getTransform(), al = this.textAlign; CLAMP = al === 'center' ? Math.min(150, this.measureText(t).width / PS * 0.5 * PF.so + 8) : 0; try { upright(m, x, y); } finally { CLAMP = 0; } try { mw === undefined ? f0.call(this, t, x, y) : f0.call(this, t, x, y, mw); } finally { this.setTransform(m); } };
    g.arc = function (x, y, ...q) { if (!free()) return ar.call(this, x, y, ...q); const m = this.getTransform(); upright(m, x, y); try { ar.call(this, x, y, ...q); } finally { this.setTransform(m); } };
    for (const nm of ['fillRect', 'strokeRect']) { const f0 = g[nm]; g[nm] = function (x, y, w, h) { // thanh máu, ô nhỏ ngoài mặt đất: đứng thẳng; mặt đất (độ cao 20) và tấm phủ lớn: xoay theo sân
      if (!free() || PF.h === 20 || Math.abs(w) > 220 || Math.abs(h) > 110) return f0.call(this, x, y, w, h); const m = this.getTransform(); upright(m, x + w / 2, y + h / 2); try { f0.call(this, x, y, w, h); } finally { this.setTransform(m); } }; }
    g.ellipse = function (x, y, ...q) { if (!free()) return el.call(this, x, y, ...q); const m = this.getTransform(); upright(m, x, y); try { el.call(this, x, y, ...q); } finally { this.setTransform(m); } };
  }
  function anchored(fn, at) { // vẽ cả một quân quanh điểm chân của nó, không xoay
    const f0 = window[fn]; if (typeof f0 !== 'function') return;
    window[fn] = function (...q) {
      if (!free()) return f0.apply(this, q);
      const p = at(q); if (!p || !isFinite(p[0]) || !isFinite(p[1])) return f0.apply(this, q);
      PF.anch++; MAIN.save(); pfAnchor(p[0], p[1], p[2]); try { return f0.apply(this, q); } finally { MAIN.restore(); PF.anch--; }
    };
  }
  function withH(fn, h, after) { // đặt độ cao giả định cho mọi thứ vẽ tự do trong hàm (mặt đất = 20, ngang thân = 46)
    const f0 = window[fn]; if (typeof f0 !== 'function') return;
    window[fn] = function (...q) {
      if (!free()) return f0.apply(this, q);
      if (after) { const r = f0.apply(this, q); PF.h = h; pfFree(); return r; }
      const h0 = PF.h; PF.h = h; MAIN.save(); pfFree(); try { return f0.apply(this, q); } finally { MAIN.restore(); PF.h = h0; }
    };
  }
  function toOC() { if (ctx !== OC) { PF.on = false; ctx = OC; OC.setTransform(R, 0, 0, R, 0, 0); OC.globalAlpha = 1; OC.globalCompositeOperation = 'source-over'; } }
  function toField() { if (ctx !== MAIN) { ctx = MAIN; PF.on = true; MAIN.globalAlpha = 1; MAIN.globalCompositeOperation = 'source-over'; PF.h = 46; pfFree(); } }
  function wrapSwitch(fn, before, afterFn) { const f0 = window[fn]; if (typeof f0 !== 'function') return; window[fn] = function (...q) { if (!PFP()) return f0.apply(this, q); before && before(); try { return f0.apply(this, q); } finally { afterFn && afterFn(); } }; }
  const PFP = () => ON && S && (scene === 'play' || scene === 'end') && MAIN;
  let PB = null, PBK = ''; // nền sân dọc đã nướng sẵn
  function pfBoard() {
    const key = [S.li, bakedN, cv.width, cv.height, PF.a.toFixed(3), PF.b.toFixed(3)].join(',');
    if (!board) return; if (PB && PBK === key && bakedLi === S.li) return; PBK = key;
    PB = PB || document.createElement('canvas'); PB.width = cv.width; PB.height = cv.height; const g = PB.getContext('2d'), D = PS;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#120c1c'; g.fillRect(0, 0, PB.width, PB.height);
    g.setTransform(0, -PF.b * D, PF.a * D, 0, D * (PF.FX0 - PF.a * L.y0), D * (PF.FY0 + PF.b * L.x1)); g.drawImage(board, 0, 0); // cả nền ngang xoay: phần tường vỡ phía phải thành lối quái vào ở trên
    g.setTransform(1, 0, 0, 1, 0, 0);
    { const y0 = PF.top * D, y1 = (PF.FY0 + 30) * D, gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(12,8,22,.85)'); gr.addColorStop(1, 'rgba(12,8,22,0)'); g.fillStyle = gr; g.fillRect(0, y0, PB.width, y1 - y0); }
    { const wy = PF.bot * D, wh = (PF.tray - PF.bot + 8) * D; g.save(); g.beginPath(); g.rect(0, wy, PB.width, PB.height - wy); g.clip(); // tường thành ở đáy: dải tường có lỗ châu mai của nền ngang
      const sh = 118, dw = PB.width, dh = Math.max(wh, dw * sh / W * 0.9); g.drawImage(board, 0, 0, W, sh, 0, wy - (dh - wh) * 0.2, dw, dh);
      g.fillStyle = 'rgba(255,196,110,.35)'; g.fillRect(0, wy, PB.width, 2 * D * 0.5); g.restore(); }
    { const y = PF.tray * D; g.fillStyle = '#120c1c'; g.fillRect(0, y, PB.width, PB.height - y); }
    g.fillStyle = 'rgba(0,0,0,.25)'; if (PF.FX0 > 4) { g.fillRect(0, 0, PF.FX0 * D - 2, PB.height); g.fillRect((PW - PF.FX0) * D + 2, 0, PB.width, PB.height); }
  }
  function playRows() {
    pfGeom(); const hk = Math.min(1, (PW - 24 - 12) / (70 + 498 + 164));
    const row = (parts, y, h, k, g) => { const sw = parts.reduce((a, p) => a + p[2], 0) * k + g * (parts.length - 1); let x = (PW - sw) / 2; return parts.map(p => { const r = { s: p, d: [x, y + (h - p[3] * k) / 2, p[2] * k, p[3] * k], k }; x += p[2] * k + g; return r; }); };
    const k2 = Math.min(1.05, (PW - 24) / 694), k3 = Math.min(1.05, (PW - 24) / 590);
    return [].concat(
      row([[0, 0, 70, 50], [296, 0, 498, 50], [1116, 0, 164, 50]], PF.hudY, 44, Math.min(hk, 44 / 50), 6),
      row([[792, 0, 178, 52]], PF.nxY, 44, 44 / 52, 0),
      [{ field: 1, d: [0, PF.top, PW, PF.tray - PF.top] }],
      row([[0, 608, 694, 112]], PF.tr1Y, PF.tr1H, k2, 0),
      row([[690, 608, 590, 112]], PF.tr2Y, PF.tr2H, k3, 0));
  }
  function layout() {
    const G0 = gc();
    if (G0.adOn) return stack([{ p: [[0, 0, 1280, 720]] }]);
    if (typeof UNLV !== 'undefined' && UNLV) return stack([{ p: [[200, 20, 880, 690]], k: 0.95 }]);
    if (typeof SHOPV !== 'undefined' && SHOPV) return stack([
      { p: [[106, 10, 566, 100]] }, { p: [[696, 10, 494, 100]] },
      { p: [[128, 112, 516, 370]] }, { p: [[640, 112, 516, 370]] },
      { p: [[486, 510, 668, 196]] }, { p: [[128, 510, 364, 196]] }]);
    if (typeof HEROV !== 'undefined' && HEROV) return stack([
      { p: [[100, 10, 560, 96], [1084, 10, 104, 96]] },
      { p: [[106, 106, 534, 188]] }, { p: [[640, 106, 534, 188]] },
      { p: [[106, 296, 534, 322]] }, { p: [[640, 296, 534, 322]] },
      { p: [[106, 612, 580, 92], [880, 612, 300, 92]] }]);
    if (typeof codex !== 'undefined' && codex) {
      const tabs = [{ p: [[66, 36, 530, 100]] }, { p: [[590, 36, 628, 100]] }];
      if (codex.tab === 4) return stack(tabs.concat([{ p: [[56, 176, 540, 472]] }, { p: [[598, 128, 612, 522]] }])); // Elements: vòng hệ | Team bonds
      if (codex.tab === 5) return stack(tabs.concat([{ p: [[80, 176, 532, 520]] }, { p: [[616, 128, 594, 562]] }])); // Fusion: vòng lai | dạng lai
      return stack(tabs.concat([{ p: [[66, 144, 504, 556]] }, { p: [[560, 144, 660, 544]] }]));
    }
    if (scene === 'menu') {
      if (G0.open) return G0.open.k === 'tro' ? stack([
        { p: [[96, 10, 568, 96], [1080, 10, 108, 96]] }, { p: [[560, 20, 520, 70]], k: 1 },
        { p: [[116, 106, 524, 306]] }, { p: [[640, 106, 524, 306]] }, { p: [[116, 414, 524, 300]] }, { p: [[640, 414, 524, 300]] }])
        : stack([
          { p: [[128, 14, 446, 90], [1036, 14, 118, 90]] },
          { p: [[156, 90, 552, 196]] }, { p: [[706, 90, 446, 196]] }, { p: [[490, 280, 300, 66]] },
          { p: [[156, 346, 968, 300]] }, { p: [[150, 640, 980, 66]] }]);
      return stack([
        { p: [[376, 20, 528, 140]], k: 1.08 }, // tên game
        { p: [[0, 0, 374, 220], [1016, 0, 264, 224]], g: 8 }, // quà ngày, vô tận | cửa hàng, tướng, cúp
        { p: [[196, 212, 706, 248]], k: 0.92 }, // tướng + vòng hệ
        { p: [[34, 460, 970, 138]] }, // thẻ vùng (cuộn ngang)
        { p: [[1000, 460, 246, 138]], k: 1 }, // thử thách ngày
        { p: [[38, 604, 618, 114]] }, { p: [[650, 604, 630, 114]] }]); // luật | nhiệm vụ
    }
    if (scene === 'map') {
      const L5 = window.LV50 || {}; let b = stack([
        { p: [[0, 0, 600, 80]] }, { p: [[588, 0, 692, 80]] }, { p: [[2, 76, 594, 98]] },
        { p: [[0, 168, 640, 470]], rad: 10 }, { p: [[640, 168, 640, 470]], rad: 10 }, { p: [[196, 626, 888, 84]], k: 0.8 }]);
      if (L5.CH) return stack([{ p: [[200, 40, 880, 640]], k: 0.9 }]);
      if (L5.sel >= 0 && UI.wmPanel) b = popup(b, rr(UI.wmPanel), 1.1);
      return b;
    }
    if (scene === 'team') return stack([
      { p: [[0, 0, 776, 74]] }, { p: [[6, 72, 578, 88]], k: 1 },
      { p: [[6, 154, 778, 294]] }, { p: [[6, 448, 776, 266]], k: 0.8 },
      { p: [[778, 0, 502, 406]], k: 1 }, { p: [[778, 402, 502, 144]], k: 1 }, { p: [[778, 546, 502, 166]], k: 0.95 }]);
    if (scene === 'end' && S) {
      const U = G0.rects ? G0.rects() : {}, ex = [U.share, U.dbl, U.rev, U.gold, UI.upnext && rr(UI.upnext)].filter(Boolean);
      const main = S.win ? [322, 50, 616, 662] : [250, 52, 780, 600];
      const eb = stack([{ p: [main], k: 1.05 }, { p: ex, k: 1 }]);
      return G0.dg ? popup(eb, [W / 2 - 350, 108, 700, 494], 0.95) : eb; // bảng quà ngày sau trận thắng
    }
    if (scene === 'play' && S) {
      const base = playRows();
      if (S.pause) return popup(base, [380, 118, 520, 466], 1.1);
      if (typeof NM !== 'undefined' && NM) return popup(base, [262, 146, 756, 344], 0.95);
      if (S.cards) return popup(base, [300, 130, 680, 480], 0.95); // 3 thẻ + Reroll, không cắt đôi
      return base;
    }
    return stack([{ p: [[200, 140, 880, 400]], k: 0.8 }]); // màn nạp
  }

  // ---------- VẼ ----------
  function rrPath(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function blit(pf) {
    const g = ctx, cw = cv.width, ch = cv.height; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0;
    if (pf) { // sân dọc đã vẽ thẳng lên màn: phủ lớp chữ / băng thông báo của khung ngang (vùng sân, nền trong suốt) vào giữa sân
      const k = PW / W, hh = 570 * k, y = ((PF.FY0 + PF.bot) / 2 - hh / 2) * PS; g.drawImage(OFF, 160 * R, 46 * R, (W - 160) * R, 514 * R, 160 * k * PS, y, (W - 160) * k * PS, 514 * k * PS); // bỏ mép thành (tim, băng hàng) và chú thích sát khay
      if (scene === 'end') { g.fillStyle = 'rgba(6,4,12,.62)'; g.fillRect(0, 0, cw, ch); }
    } else { g.fillStyle = '#120c1c'; g.fillRect(0, 0, cw, ch);
    { const kb = Math.max(cw / OFF.width, ch / OFF.height) * 1.04; g.globalAlpha = 0.09; g.drawImage(OFF, (cw - OFF.width * kb) / 2, (ch - OFF.height * kb) / 2, OFF.width * kb, OFF.height * kb); g.globalAlpha = 1;
      const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(18,12,28,.6)'); gr.addColorStop(0.5, 'rgba(18,12,28,.35)'); gr.addColorStop(1, 'rgba(18,12,28,.65)'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch); } } // nền: chính khung ngang phóng to, mờ tối (không còn dải đen)
    try { REG = layout(); } catch (e) { REG = stack([{ p: [[0, 0, 1280, 720]] }]); }
    for (const r of REG) {
      if (r.dim) { g.fillStyle = 'rgba(6,4,12,.74)'; g.fillRect(0, 0, cw, ch); continue; }
      if (r.field) continue;
      const s = r.s, d = r.d, x0 = Math.max(0, s[0]), y0 = Math.max(0, s[1]), x1 = Math.min(W, s[0] + s[2]), y1 = Math.min(H, s[1] + s[3]); if (x1 <= x0 || y1 <= y0) continue;
      const kx = d[2] / s[2], ky = d[3] / s[3], dx = (d[0] + (x0 - s[0]) * kx) * PS, dy = (d[1] + (y0 - s[1]) * ky) * PS, dw = (x1 - x0) * kx * PS, dh = (y1 - y0) * ky * PS, rad = (r.rad != null ? r.rad : 14) * PS * 0.5;
      g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = (r.pop ? 26 : 12) * PS * 0.5; g.fillStyle = '#120c1c'; rrPath(g, dx, dy, dw, dh, rad); g.fill(); g.restore();
      g.save(); rrPath(g, dx, dy, dw, dh, rad); g.clip(); g.drawImage(OFF, x0 * R, y0 * R, (x1 - x0) * R, (y1 - y0) * R, dx, dy, dw, dh); g.restore();
      if (r.frame) { const f = r.frame, fx = (d[0] + (f[0] - s[0]) * kx) * PS, fy = (d[1] + (f[1] - s[1]) * ky) * PS; g.save(); g.strokeStyle = 'rgba(255,216,106,.85)'; g.lineWidth = 2 * PS * 0.5; rrPath(g, fx + PS, fy + PS, f[2] * kx * PS - 2 * PS, f[3] * ky * PS - 2 * PS, rad); g.stroke(); g.restore(); }
    }
  }
  function handRing() { // bàn tay hướng dẫn chỉ vào NÚT ở thanh dưới (Power Up...): ở bố cục dọc nút nằm xa sân, vẽ thêm vòng sáng + mũi tên nhún ngay trên nút thật
    const hd = scene === 'play' && S && !S.pause && !S.cards && UI.hand; if (!hd || hd[3] < 600) return; const q = toPort(hd[2], hd[3] + 30); if (!q) return;
    const g = ctx, x = q[0] * PS, y = q[1] * PS, u = PS * 0.5, ph = (performance.now() % 1000) / 1000, bob = Math.sin(ph * 6.283) * 8 * u;
    g.save(); g.strokeStyle = 'rgba(255,230,120,' + (0.9 - ph * 0.7) + ')'; g.lineWidth = 5 * u; g.beginPath(); g.arc(x, y, (46 + ph * 30) * u, 0, 7); g.stroke();
    g.fillStyle = '#ffe46a'; g.strokeStyle = '#5a3200'; g.lineWidth = 3 * u; g.beginPath(); const ay = y - 70 * u + bob; g.moveTo(x, ay + 26 * u); g.lineTo(x - 20 * u, ay); g.lineTo(x - 8 * u, ay); g.lineTo(x - 8 * u, ay - 22 * u); g.lineTo(x + 8 * u, ay - 22 * u); g.lineTo(x + 8 * u, ay); g.lineTo(x + 20 * u, ay); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  function portHand() { // bàn tay hướng dẫn trên sân dọc: từ thẻ ở khay bay lên ô cần đặt
    const hd = scene === 'play' && S && !S.pause && !S.cards && UI.hand; if (!hd || hd[3] >= 600) return;
    const P = (x, y) => y >= 600 ? toPort(x, y) : [lx(y), ly(x)], a = P(hd[0], hd[1]), b = P(hd[2], hd[3]); if (!a || !b) return;
    const g = ctx, u = PS, t = (performance.now() % 1600) / 1600, e = t < 0.7 ? t / 0.7 : 1, x = (a[0] + (b[0] - a[0]) * e) * u, y = (a[1] + (b[1] - a[1]) * e) * u;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = 'rgba(255,230,120,.55)'; g.lineWidth = 4 * u * 0.5; g.setLineDash([10 * u * 0.5, 9 * u * 0.5]); g.beginPath(); g.moveTo(a[0] * u, a[1] * u); g.lineTo(b[0] * u, b[1] * u); g.stroke(); g.setLineDash([]);
    const pr = t > 0.7 ? (t - 0.7) / 0.3 : 0; g.strokeStyle = 'rgba(255,230,120,' + (0.95 - pr * 0.6) + ')'; g.lineWidth = 6 * u * 0.5; g.beginPath(); g.arc(b[0] * u, b[1] * u, (30 + pr * 26) * u * 0.6, 0, 7); g.stroke();
    g.fillStyle = '#fff6c8'; g.strokeStyle = '#5a3200'; g.lineWidth = 3 * u * 0.5; g.beginPath(); g.arc(x, y, 16 * u * 0.6, 0, 7); g.fill(); g.stroke();
    if (hd[4]) { const z = 30 * u; g.font = '700 ' + z + 'px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(hd[4]).width, ty = Math.max(PF.FY0 * u + z, b[1] * u - 64 * u), tx = Math.min(cv.width - 14 * u - tw / 2, Math.max(14 * u + tw / 2, b[0] * u));
      g.fillStyle = 'rgba(16,8,22,.82)'; rrPath(g, tx - tw / 2 - 14 * u, ty - z * 0.75, tw + 28 * u, z * 1.5, z * 0.75); g.fill(); g.strokeStyle = 'rgba(255,216,106,.7)'; g.lineWidth = 2 * u; g.stroke();
      g.fillStyle = '#ffe46a'; g.fillText(hd[4], tx, ty + 1); }
    g.restore();
  }
  const inner = window.draw, SCR = ctx; hook(SCR);
  window.draw = function () {
    if (!ON) return inner();
    MAIN = SCR; const pf = !!(S && (scene === 'play' || scene === 'end') && !(gc().adOn));
    if (pf) { pfGeom(); pfBoard(); MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1; MAIN.globalCompositeOperation = 'source-over'; if (PB) MAIN.drawImage(PB, 0, 0); else { MAIN.fillStyle = '#120c1c'; MAIN.fillRect(0, 0, cv.width, cv.height); } }
    PF.on = false; PF.anch = 0; ctx = OC;
    try { inner(); } finally { ctx = MAIN; PF.on = false; PF.anch = 0; MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1; MAIN.globalCompositeOperation = 'source-over'; }
    blit(pf); try { if (pf) portHand(); handRing(); } catch (e) { }
  };
  { // nối sân dọc vào các hàm vẽ của game
    const dg0 = window.drawGame;
    window.drawGame = function (...q) {
      if (!PFP() || ctx !== OC) return dg0.apply(this, q);
      ctx = MAIN; PF.on = true; PF.h = 20; MAIN.save(); MAIN.globalAlpha = 1; pfFree();
      try { return dg0.apply(this, q); } finally { if (ctx === MAIN) { MAIN.restore(); toOC(); } else { MAIN.restore(); } PF.on = false; PF.anch = 0; }
    };
    { const f0 = window.rrp; if (f0) window.rrp = function (g, x, y, w, h, r) { // khung bo tròn (nhãn, viên thuốc chữ): đứng thẳng như chữ, trừ ô mặt đất
      if (g !== MAIN || !free() || PF.h === 20 || Math.abs(w) > 260 || Math.abs(h) > 120) return f0.apply(this, arguments); const m = MAIN.getTransform(); CLAMP = Math.abs(w) * 0.5 * PF.so + 8; try { upright(m, x + w / 2, y + h / 2); } finally { CLAMP = 0; } try { return f0.apply(this, arguments); } finally { MAIN.setTransform(m); } }; }
    const uAt = u => [u.x, u.y, u.k === 'tower' ? u.y - 44 : u.k === 'mortar' ? u.y - L.ch + 8 : null];
    anchored('drawPanels', () => { const o = S && S.sel; if (!o) return null; return o.unit || o.k ? uAt(o) : [o.x + (o.ox || 0), o.y + (o.dy || 0) + (o.pet ? 0 : 0)]; }); // bảng nâng cấp / gỡ: gắn theo quân được chọn
    wrapSwitch('drawPanels', toField, toOC);
    anchored('drawHero', q => [q[1], q[2]]); anchored('drawEnemy', q => [q[0].x, q[0].y]); anchored('drawUnit', q => uAt(q[0])); // trụ 2x2, cối 2 ô: đặt giữa 2 làn
    { const f0 = window.drawUnit; window.drawUnit = function (u) { // rào chắn 2 hàng: trên sân dọc nằm NGANG chắn 2 làn (hình chữ X xoay theo sân, bề dày giữ nguyên)
      if (!free() || !u || u.k !== 'fence') return f0.apply(this, arguments);
      const y = u.y, x = u.x, s = (2 * L.ch + 18) / 170, r1 = Math.round((y - L.foot - L.y0) / L.ch - 0.5), T0 = lx(L.y0 + (r1 - 1) * L.ch), T1 = lx(L.y0 + (r1 + 1) * L.ch), S0 = y - 162 * s, S1 = y + 8 * s, kx = (T1 - T0) / (S1 - S0), D = PS, so = PF.so;
      PF.anch++; MAIN.save(); MAIN.setTransform(0, -so * D, kx * D, 0, D * (T0 - S0 * kx), D * (ly(x) + so * x - 26 * so)); try { return f0.apply(this, arguments); } finally { MAIN.restore(); PF.anch--; } }; } anchored('drawPet', q => [q[0].x, q[0].y + (q[0].dy || 0)]);
    anchored('drawWall', q => [q[0].x, q[0].y]); anchored('drawWard', q => [L.wardX, footY(q[0])]); anchored('drawHeroUI', q => [q[0].x + (q[0].ox || 0), q[0].y + (q[0].dy || 0)]);
    anchored('statusFx', q => [q[1], q[2]]); anchored('drawKen', q => [q[1], q[2]]); anchored('drawBatDie', q => [q[0].x, q[0].y]); anchored('drawPetImg', q => [q[1], q[2]]);
    anchored('drawCardArt', q => q[4] ? [q[1], q[2]] : null);
    for (const f of ['drawGridHint', 'drawTapAid', 'drawBackMarks', 'drawFxUnder', 'drawGround', 'drawRuins', 'drawZones', 'drawTwistUnder', 'drawUltAreas', 'drawFwUnder']) withH(f, 20);
    withH('drawPairs', 46, true);
    { const f0 = window.drawShots; if (f0) window.drawShots = function () { // đạn: bay DỌC theo làn, đầu đạn hướng lên
      if (!free() || !S || !S.shots) return f0.apply(this, arguments); const all = S.shots, D = PS, k = PF.so * D;
      try { for (const sh of all) { S.shots = [sh]; const AX = lx(footY(sh.row != null ? sh.row : 0) - L.foot), AY = ly(sh.x) - (46 - L.foot) * PF.so; PF.anch++; MAIN.save();
        MAIN.setTransform(0, -k, k, 0, D * AX - k * sh.y, D * AY + k * sh.x); try { f0.apply(this, arguments); } finally { MAIN.restore(); PF.anch--; } } } finally { S.shots = all; } }; }
    wrapSwitch('drawHUD', () => { OC.save(); OC.setTransform(R, 0, 0, R, 0, 0); OC.clearRect(-EX - 1, 46, W + 2 * EX + 2, 562); OC.restore(); toOC(); }); // từ thanh trên trở đi: vẽ vào khung ngang (cắt mảng)
    wrapSwitch('drawWaitTip', null, () => { if (S && S.drag && S.drag.moved) toField(); }); // thẻ / tướng đang kéo vẽ trên sân dọc
    wrapSwitch('drawNewMon', toOC);
    for (const f of ['drawRocks3', 'drawLuckTip', 'drawGuardRow', 'drawBatWarn']) wrapSwitch(f, toField, toOC);
    { const f0 = window.drawSides; if (f0) window.drawSides = function (...q) { if (PFP()) return; return f0.apply(this, q); }; }
    { const f0 = window.drawHand, NUL = document.createElement('canvas').getContext('2d'); if (f0) window.drawHand = function (...q) { // vẫn chạy để tính UI.hand (bước hướng dẫn), nhưng vẽ vào khung bỏ đi; bàn tay dọc vẽ ở portHand
      if (!PFP()) return f0.apply(this, q); const c0 = ctx; ctx = NUL; try { return f0.apply(this, q); } finally { ctx = c0; } }; }
  }

  // ---------- CHẠM ----------
  function toLand(px, py) { // điểm trên màn dọc (đơn vị dọc) -> toạ độ khung ngang
    let best = null, bd = 1e9;
    for (let i = REG.length - 1; i >= 0; i--) { const r = REG[i]; if (r.field) continue; if (r.dim) { if (!best) bd = -1; break; } const d = r.d; if (px >= d[0] && px <= d[0] + d[2] && py >= d[1] && py <= d[1] + d[3]) { best = r; bd = 0; break; } const dd = Math.max(d[0] - px, 0, px - d[0] - d[2]) + Math.max(d[1] - py, 0, py - d[1] - d[3]); if (dd < bd) { bd = dd; best = r; } }
    if (!best) { const top = REG[REG.length - 1]; if (top && !top.dim && !top.field) best = top; } // chạm ra ngoài bảng nổi: tính theo bảng nổi (ra ngoài bảng = như chạm ngoài bảng ở khung ngang)
    if (!best) return { x: -9999, y: -9999 };
    const s = best.s, d = best.d; return { x: s[0] + (px - d[0]) * s[2] / d[2], y: s[1] + (py - d[1]) * s[3] / d[3] };
  }
  const tl0 = window.toLogic;
  window.toLogic = function (ev) {
    if (!ON) return tl0(ev);
    const b = cv.getBoundingClientRect(), dd = cv.width / Math.max(1, b.width), px = (ev.clientX - b.left) * dd / PS, py = (ev.clientY - b.top) * dd / PS;
    if (fieldOn()) { const inF = py >= PF.top && py <= PF.tray, ty = ev.type || ''; if (/down|start/.test(ty)) DOWN = [px, py];
      const mv = DOWN && Math.hypot(px - DOWN[0], py - DOWN[1]) > 14; if (inF || (S.drag && mv && !/down|start/.test(ty))) return pfPick(px, py) || { x: L.x1 - (py - PF.FY0) / PF.b, y: (px - PF.FX0) / PF.a + L.y0 }; }
    return toLand(px, py);
  };
  let DOWN = null;
  function pfPick(px, py) { // chạm trúng thân quân (tướng, công trình, pet, quái, bảng chọn): đổi ngược theo khung đứng thẳng của chính quân đó, nên nút chiêu trên đầu tướng, bảng nâng cấp... bấm đúng như bản ngang
    if (!S) return null; const so = PF.so; let best = null, bs = 1e9;
    const loc = (x, yF, lat) => { const AX = lx(lat != null ? lat : yF - L.foot), AY = ly(x) + L.foot * so; return [x + (px - AX) / so, yF + (py - AY) / so]; };
    const test = (x, yF, lat, w, up, dn, pr) => { const q = loc(x, yF, lat); if (Math.abs(q[0] - x) > w || q[1] < yF - up || q[1] > yF + dn) return; const sc0 = pr * 1000 + Math.hypot(q[0] - x, (q[1] - yF + up * 0.4) * 0.6); if (sc0 < bs) { bs = sc0; best = { x: q[0], y: q[1] }; } };
    const o = S.sel; if (o && (UI.up || UI.rm)) { const a = o.unit || o.k ? [o.x, o.y, o.k === 'tower' ? o.y - 44 : o.k === 'mortar' ? o.y - L.ch + 8 : null] : [o.x + (o.ox || 0), o.y + (o.dy || 0)]; const q = loc(a[0], a[1], a[2]);
      for (const r of [UI.up, UI.rm]) if (r && q[0] >= r[0] - 8 && q[0] <= r[0] + r[2] + 8 && q[1] >= r[1] - 8 && q[1] <= r[1] + r[3] + 8) return { x: q[0], y: q[1] }; }
    const drag = S.drag && S.drag.moved;
    for (const h of S.heroes || []) if (!h.dead && h.r >= 0) test(h.x + (h.ox || 0), h.y + (h.dy || 0), null, 52, 170, 18, 0);
    if (!drag) { for (const u of S.units || []) if (!u.dead && u.k !== 'fence' && u.k !== 'trap') test(u.x, u.y, u.k === 'tower' ? u.y - 44 : u.k === 'mortar' ? u.y - L.ch + 8 : null, u.k === 'tower' ? 90 : 55, 150, 18, 1);
      for (const e of S.enemies || []) if (!e.dead) test(e.x, e.y, null, 46, Math.min(150, (e.h || 100)), 14, 2); }
    return best;
  }
  const fieldOn = () => ON && scene === 'play' && S && REG.some(r => r.field) && !REG.some(r => r.dim);
  function toPort(x, y) { // khung ngang -> màn dọc (đơn vị dọc); dùng cho bộ thử
    if (fieldOn() && y > 46 && y < 606) return [lx(y), ly(x)];
    for (let i = REG.length - 1; i >= 0; i--) { const r = REG[i]; if (r.dim || r.field) continue; const s = r.s; if (x >= s[0] && x <= s[0] + s[2] && y >= s[1] && y <= s[1] + s[3]) return [r.d[0] + (x - s[0]) * r.d[2] / s[2], r.d[1] + (y - s[1]) * r.d[3] / s[3]]; }
    return null;
  }
  window.PORTMAP = { toLand, toPort, get REG() { return REG; }, get PH() { return PH; } };
  if (window.__g && __g.toClient) { const tc0 = __g.toClient; __g.toClient = (x, y) => { if (!ON) return tc0(x, y); const p = toPort(x, y); if (!p) return tc0(x, y); const b = cv.getBoundingClientRect(), dd = cv.width / Math.max(1, b.width); return [b.left + p[0] * PS / dd, b.top + p[1] * PS / dd]; }; }
  resize();
})();
