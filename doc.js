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

  let CAM = 0, CAMT = 0; const VWD = 812; // khung phóng to: bề ngang 812 (cột 1-7 + thành); CAM = độ lệch sang phải
  function camTick() { // khung phóng to tự trượt tới ô bàn tay hướng dẫn chỉ (ví dụ hàng rào ở cột 9); không trượt lúc đang kéo / đã chọn thẻ
    if (!S || S.drag || S.selCard >= 0) return; let goal = 0; const hd = UI.hand;
    const now = performance.now();
    if (hd && hd[2] > L.x0 && hd[3] > L.y0) { const tx = hd[2]; goal = tx < CAM + 130 || tx > CAM + VWD - 130 ? clamp(tx - VWD * 0.55, 0, W - VWD) : CAM; CAMT = now; }
    else goal = now - CAMT < 3000 ? CAM : 0; // bàn tay tắt: giữ chỗ 3 giây rồi mới trượt về phía thành
    CAM += (goal - CAM) * 0.12; if (Math.abs(goal - CAM) < 1) CAM = goal;
  }
  function playRows() {
    camTick(); const cam = Math.round(CAM);
    return [
      { p: [[0, 0, 70, 50], [296, 0, 498, 50], [1116, 0, 164, 50]], k: 1, g: 6 }, // sách | vàng, tim, đợt | tạm dừng, âm thanh
      { p: [[792, 0, 178, 52]], k: 1 }, // quái đợt sau + nút Start now
      { p: [[0, 46, 1280, 570]], rad: 10, frame: [cam, 46, VWD, 570] }, // TOÀN SÂN thu nhỏ (khung vàng mảnh = phần đang phóng to bên dưới)
      { p: [[cam, 46, VWD, 570]], rad: 10 }, // PHÓNG TO phía thành (cột 1-7): ô to gần gấp đôi, kéo thả dễ; cột xa thả trên toàn sân phía trên
      { p: [[0, 608, 694, 112]], k: 1.05 }, // vòng bài + 3 thẻ
      { p: [[690, 608, 590, 112]], k: 1.05 }, // mua, bỏ, nâng cấp, tốc độ
    ];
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
      const base = stack(playRows(), { w: [0.3, 0, 1, 0.6, 1, 0, 0.3] });
      if (S.pause) return popup(base, [380, 118, 520, 466], 1.1);
      if (typeof NM !== 'undefined' && NM) return popup(base, [262, 146, 756, 344], 0.95);
      if (S.cards) return popup(base, [300, 130, 680, 480], 0.95); // 3 thẻ + Reroll, không cắt đôi
      return base;
    }
    return stack([{ p: [[200, 140, 880, 400]], k: 0.8 }]); // màn nạp
  }

  // ---------- VẼ ----------
  function rrPath(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function blit() {
    const g = ctx, cw = cv.width, ch = cv.height; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0;
    g.fillStyle = '#120c1c'; g.fillRect(0, 0, cw, ch);
    { const kb = Math.max(cw / OFF.width, ch / OFF.height) * 1.04; g.globalAlpha = 0.09; g.drawImage(OFF, (cw - OFF.width * kb) / 2, (ch - OFF.height * kb) / 2, OFF.width * kb, OFF.height * kb); g.globalAlpha = 1;
      const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(18,12,28,.6)'); gr.addColorStop(0.5, 'rgba(18,12,28,.35)'); gr.addColorStop(1, 'rgba(18,12,28,.65)'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch); } // nền: chính khung ngang phóng to, mờ tối (không còn dải đen)
    try { REG = layout(); } catch (e) { REG = stack([{ p: [[0, 0, 1280, 720]] }]); }
    for (const r of REG) {
      if (r.dim) { g.fillStyle = 'rgba(6,4,12,.74)'; g.fillRect(0, 0, cw, ch); continue; }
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
  const inner = window.draw;
  window.draw = function () {
    if (!ON) return inner();
    MAIN = ctx; ctx = OC;
    try { inner(); } finally { ctx = MAIN; }
    blit(); try { handRing(); } catch (e) { }
  };

  // ---------- CHẠM ----------
  function toLand(px, py) { // điểm trên màn dọc (đơn vị dọc) -> toạ độ khung ngang
    let best = null, bd = 1e9;
    for (let i = REG.length - 1; i >= 0; i--) { const r = REG[i]; if (r.dim) { if (!best) bd = -1; break; } const d = r.d; if (px >= d[0] && px <= d[0] + d[2] && py >= d[1] && py <= d[1] + d[3]) { best = r; bd = 0; break; } const dd = Math.max(d[0] - px, 0, px - d[0] - d[2]) + Math.max(d[1] - py, 0, py - d[1] - d[3]); if (dd < bd) { bd = dd; best = r; } }
    if (!best) { const top = REG[REG.length - 1]; if (top && !top.dim) best = top; } // chạm ra ngoài bảng nổi: tính theo bảng nổi (ra ngoài bảng = như chạm ngoài bảng ở khung ngang)
    if (!best) return { x: -9999, y: -9999 };
    const s = best.s, d = best.d; return { x: s[0] + (px - d[0]) * s[2] / d[2], y: s[1] + (py - d[1]) * s[3] / d[3] };
  }
  const tl0 = window.toLogic;
  window.toLogic = function (ev) {
    if (!ON) return tl0(ev);
    const b = cv.getBoundingClientRect(), dd = cv.width / Math.max(1, b.width);
    return toLand((ev.clientX - b.left) * dd / PS, (ev.clientY - b.top) * dd / PS);
  };
  function toPort(x, y) { // khung ngang -> màn dọc (đơn vị dọc); dùng cho bộ thử
    for (let i = REG.length - 1; i >= 0; i--) { const r = REG[i]; if (r.dim) continue; const s = r.s; if (x >= s[0] && x <= s[0] + s[2] && y >= s[1] && y <= s[1] + s[3]) return [r.d[0] + (x - s[0]) * r.d[2] / s[2], r.d[1] + (y - s[1]) * r.d[3] / s[3]]; }
    return null;
  }
  window.PORTMAP = { toLand, toPort, get REG() { return REG; }, get PH() { return PH; } };
  if (window.__g && __g.toClient) { const tc0 = __g.toClient; __g.toClient = (x, y) => { if (!ON) return tc0(x, y); const p = toPort(x, y); if (!p) return tc0(x, y); const b = cv.getBoundingClientRect(), dd = cv.width / Math.max(1, b.width); return [b.left + p[0] * PS / dd, b.top + p[1] * PS / dd]; }; }
  resize();
})();
