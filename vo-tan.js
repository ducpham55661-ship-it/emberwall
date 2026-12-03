'use strict';
// VÒNG 17 (bộ phận nội dung và hệ thống): CHẾ ĐỘ ENDLESS (kế hoạch vòng 17, mục D2).
// Mở sau khi thắng màn 10 (hết Zone 1). Nút ENDLESS ở cột trái menu. Bầy lấy từ màn 9 của vùng người chơi đang tới (quái, luật, nền đúng vùng đó),
// 99 đợt, từ đợt thứ (số đợt gốc + 1) mỗi đợt đông thêm 6% (tối đa x2,2), máu tăng theo đợt. Hết tim là hết lượt. Không sao, không mở màn.
// Thưởng: mỗi 5 đợt vượt qua +10 kim cương, phá kỷ lục (từ 5 đợt) thêm +20. Kỷ lục lưu máy (khoá 'endless'). Hồi sinh bằng quảng cáo (giu-chan.js) chơi tiếp được, kim cương không tính trùng.
// Nạp SAU giu-chan.js. Máy tự chơi (?bot) bỏ qua cả tệp. Không đổi luật trận thường.
(function () {
  if (typeof BOT_MODE !== 'undefined' && BOT_MODE) return;
  const E = window.VT = { cfg: null, t: -1, z: 0, ui: {}, ate: false, gS: null };
  const KEY = 'endless', N = 99, STEP = 5, GEM = 10, BEST = 20;
  const inR3 = (r, x, y) => r && x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
  const st = () => { const v = load(KEY, { best: 0, runs: 0 }); return v && typeof v === 'object' && typeof v.best === 'number' ? v : { best: 0, runs: 0 }; };
  const unlocked = () => { try { if (typeof DEV !== 'undefined' && DEV && QS.has('all')) return true; return !!(window.LV50 && LV50.P && LV50.P.s && LV50.P.s[9] > 0); } catch (e) { return false; } };
  const toast = s => { try { if (window.GC) { GC.toast = s; GC.toastT = 2.6; } } catch (e) { } };
  E.st = st; E.unlocked = unlocked;

  function build() {
    const fr = Math.max(9, LV50.frontier()), z = Math.max(0, Math.min(LV50.NZ - 1, Math.floor(fr / 10))), t = LV50.enter(z * 10 + 8), C = LEVELS[t];
    const b = C.waves, n0 = b.length, W = [];
    for (let i = 0; i < N; i++) W.push(Math.max(3, Math.round(b[Math.min(i, n0 - 1)] * (i < n0 ? 1 : Math.min(2.2, 1 + 0.06 * (i - n0 + 1))))));
    const ext = a => Array.isArray(a) ? W.map((_, i) => a[Math.min(i, a.length - 1)]) : a;
    E.cfg = Object.assign({}, C, { name: 'Endless', title: 'Endless', waves: W, raids: ext(C.raids), boss: null, intro: {}, rule: null, ruins: 0, wHp: Math.max(C.wHp || 0.2, 0.18), endless: 1 });
    LEVELS[t] = E.cfg; E.t = t; E.z = z; return t;
  }
  function go() { if (!unlocked()) { toast('Beat Zone 1 to unlock Endless!'); beep(300, 0.1); return; } try { const t = build(); beep(620, 0.08); openTeam(t); } catch (e) { toast('Endless is not ready'); } }
  E.go = go;
  const isE = () => !!(E.cfg && S && LEVELS[S.li] === E.cfg && !S.day);

  // vào trận: gắn cờ endless (HUD bỏ "/ 99")
  const _sl = window.startLevel;
  window.startLevel = function (li, opt) { _sl(li, opt); try { if (S && scene === 'play') { S.endless = !!(E.cfg && LEVELS[li] === E.cfg && !(opt && opt.daily)); if (S.endless) { S.vtMs = 0; S.vtBest0 = st().best; } } } catch (e) { } };

  // hết lượt: kỷ lục + kim cương theo mốc (hồi sinh rồi thua lại chỉ trả mốc mới)
  const _end = window.endLevel;
  window.endLevel = function (win) {
    const en = !!(S && S.endless); _end(win); if (!en) return;
    try {
      const cl = win ? S.waves.length : Math.max(0, S.wave - 1), v = st(), ms = Math.floor(cl / STEP), nb = cl > (S.vtBest0 || 0) && cl >= STEP;
      let g = Math.max(0, ms - (S.vtMs || 0)) * GEM; if (nb && !S.vtNb) { g += BEST; S.vtNb = 1; } S.vtMs = Math.max(S.vtMs || 0, ms);
      v.best = Math.max(v.best || 0, cl); v.runs = (v.runs || 0) + (S.vtRun ? 0 : 1); S.vtRun = 1; save(KEY, v);
      if (g > 0) gemsAdd(g); S.vt = { cl, best: v.best, nb, gems: (S.vt ? S.vt.gems : 0) + g, t: 0 };
    } catch (e) { }
  };

  // vẽ: nút ở menu, bảng kết quả ở màn kết thúc
  function inf(x, y, s, c) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, d = 1 + Math.sin(a) * Math.sin(a); const px = 15 * Math.cos(a) / d, py = 15 * Math.sin(a) * Math.cos(a) / d; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a0a3a'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); }
  function lock(x, y) { ctx.fillStyle = '#ffd86a'; ctx.strokeStyle = '#3a2008'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - 6, 7, Math.PI, 0); ctx.stroke(); rrp(ctx, x - 10, y - 6, 20, 15, 4); ctx.fill(); ctx.stroke(); }
  function drawBtn() {
    const x = 78, y = 152, w = 206, h = 58, on = unlocked(), v = st();
    if (on) solid3(x, y, w, h, 22, '#b06aff', '#5a2aa8'); else solid3(x, y, w, h, 22, '#7a7090', '#3a3448');
    inf(x + 36, y + h / 2, 1, on ? '#ffe46a' : '#c8c0d8');
    txt3('ENDLESS', x + 126, y + (on && v.best ? 22 : h / 2), 23, on ? '#fff' : '#d8d0e8', 'center', 140);
    if (on && v.best) txt3('Best: wave ' + v.best, x + 126, y + 44, 16, '#ffe8a0', 'center', 140);
    if (!on) lock(x + w - 18, y + 12);
    E.ui.btn = [x - 4, y - 4, w + 8, h + 8];
  }
  function drawRes() {
    const R = S.vt; if (!R) return; R.t += 1 / 60; const a = Math.min(1, R.t * 3), x = W / 2 - 260, y = 8, w = 520, h = 62, dbl = R.gems > 0 && !R.dbl && window.GC && GC.ad && GC.adsOk && GC.adsOk(), mw = w - (dbl ? 196 : 80);
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(30,10,50,.92)'; rrp(ctx, x, y, w, h, 18); ctx.fill(); ctx.strokeStyle = R.nb ? '#ffd86a' : '#b06aff'; ctx.lineWidth = 3; ctx.stroke();
    inf(x + 34, y + h / 2, 0.9, '#ffe46a');
    txt3((R.nb ? 'NEW RECORD! ' : '') + 'Wave ' + R.cl + '   Best ' + R.best, x + 64, y + 22, 21, R.nb ? '#ffe46a' : '#fff', 'left', mw);
    // VÒNG 17: quảng cáo thưởng tự nguyện x2 kim cương Endless (ngoài CrazyGames tự ẩn)
    txt3(R.gems > 0 ? '+' + R.gems + ' gems' + (R.dbl ? ' x2!' : '  (every ' + STEP + ' waves: +' + GEM + ')') : 'Clear ' + STEP + ' waves for +' + GEM + ' gems', x + 64, y + 45, 16, '#cfe8ff', 'left', mw);
    if (dbl) { const bx = x + w - 124, by = y + 11; solid3(bx, by, 112, 40, 16, '#7dea6a', '#2f9a3a'); txt3('x2 gems', bx + 42, by + 21, 18, '#fff', 'center', 66); try { GC.adTag(bx + 92, by + 6); } catch (e) { } E.ui.dbl = [bx - 4, by - 4, 116, 48]; } else E.ui.dbl = null;
    ctx.globalAlpha = 1;
  }
  const _draw = window.draw;
  window.draw = function () {
    _draw();
    try {
      if (portrait()) return;
      if (scene === 'menu' && E.cfg && LEVELS[E.t] === E.cfg) { LV50.restore(); } // về menu: trả 5 màn mẫu (thử thách ngày dùng LEVELS[1])
      const top = !codex && !HEROV && !SHOPV && !UNLV && !(window.GC && GC.open);
      ctx.setTransform(sc, 0, 0, sc, ox, oy);
      if (top && scene === 'menu') drawBtn(); else E.ui.btn = null;
      if (scene === 'end' && S && S.endless && !codex) drawRes();
    } catch (e) { }
  };
  function tap(ev) {
    if (ev.target === cv && !portrait() && scene === 'end' && S && S.vt && E.ui.dbl && !(window.GC && GC.adOn)) { const { x, y } = toLogic(ev); if (inR3(E.ui.dbl, x, y)) { ev.stopImmediatePropagation(); ev.preventDefault(); E.ate = true; const R = S.vt; GC.ad('rewarded', ok => { if (ok && !R.dbl) { R.dbl = 1; gemsAdd(R.gems); R.gems *= 2; beep(880, 0.08); beep(1175, 0.12, 0.08); } else if (!ok) toast('Ad not available right now'); }); return; } }
    if (ev.target !== cv || portrait() || scene !== 'menu' || !E.ui.btn || (window.GC && (GC.adOn || GC.open))) return;
    const { x, y } = toLogic(ev); if (!inR3(E.ui.btn, x, y)) return;
    ev.stopImmediatePropagation(); ev.preventDefault(); E.ate = true; try { audioOn(); } catch (e) { } go();
  }
  window.addEventListener('pointerdown', tap, true);
  window.addEventListener('pointerup', ev => { if (E.ate && ev.target === cv) { E.ate = false; ev.stopImmediatePropagation(); } }, true);
})();
