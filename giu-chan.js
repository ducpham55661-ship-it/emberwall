'use strict';
// VÒNG 15, BỘ PHẬN NỘI DUNG VÀ HỆ THỐNG: SDK CrazyGames v3 (bọc an toàn) + GIỮ CHÂN lành mạnh + Share.
// Nạp SAU script chính (dùng chung biến toàn cục: S, scene, muted, AC, ctx, txt, btn, gemsAdd...). Không đổi luật trận.
// - SDK: chỉ nạp khi chạy trên *.crazygames.com (hoặc ?cg). Ngoài CrazyGames: mọi nút quảng cáo TỰ ẨN, game chạy như cũ.
//   gameplayStart/Stop theo trạng thái trận (đang chơi, không tạm dừng, không quảng cáo), loadingStart/Stop theo màn nạp,
//   muteAudio của CrazyGames, tắt hẳn tiếng (AC.suspend) lúc quảng cáo chạy, chặn chạm trong lúc quảng cáo.
// - Quảng cáo giữa màn (midgame): CHỈ khi bấm Stages / Next / Try again ở màn kết quả, cách nhau từ 150 giây. Không bao giờ giữa trận.
// - Quảng cáo thưởng tự nguyện: x2 kim cương ở màn thắng, hồi sinh +3 tim một lần mỗi màn ở màn thua.
// - Quà đăng nhập 7 ngày (đếm số ngày ĐÃ nhận, nghỉ không mất gì), 3 nhiệm vụ ngày, mục tiêu gần trên menu, nút Share (chép link).
// - ?adtest (chỉ máy nhà): giả quảng cáo 1,8 giây để chụp thử.
(function () {
  if (typeof BOT_MODE !== 'undefined' && BOT_MODE) { window.GC = { off: 1, rects: () => ({}), log: [] }; return; }
  const QS2 = new URLSearchParams(location.search);
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const TEST = LOCAL && QS2.has('adtest');
  const ON_CG = /(^|\.)crazygames\.[a-z.]+$/i.test(location.hostname) || /crazygames\./i.test(document.referrer || '') || QS2.has('cg');
  const G = window.GC = { env: TEST ? 'test' : 'none', sdk: null, adOn: false, adK: '', adT: 0, pass: false, lastMid: performance.now(), log: [], toast: '', toastT: 0, open: null, ui: {}, playing: false, loading: false, cgMute: false, mutePrev: null };
  const lg = s => { G.log.push(s); if (G.log.length > 40) G.log.shift(); };
  const MID_GAP = 150e3;
  const inR2 = (r, x, y) => r && x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
  const reh = () => typeof REH !== 'undefined' && REH;

  // ================= SDK =================
  function sdkCall(f) { try { if (G.sdk) f(G.sdk); } catch (e) { lg('sdk err ' + (e && e.message)); } }
  if (ON_CG && !TEST) {
    G.dataWait = 1; /* 10/12: index.html chờ bản lưu CrazyGames trước khi coi là người mới */
    const sc = document.createElement('script'); sc.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'; sc.async = true;
    sc.onload = async () => {
      try {
        const SDK = window.CrazyGames && window.CrazyGames.SDK; if (!SDK) { G.dataWait = 0; return; } await SDK.init();
        if (SDK.environment !== 'crazygames' && SDK.environment !== 'local') { lg('sdk env ' + SDK.environment); G.dataWait = 0; return; }
        G.sdk = SDK; G.env = SDK.environment; lg('sdk ok ' + G.env);
        const applyMute = () => { let m = false; try { m = !!(SDK.game.settings && SDK.game.settings.muteAudio); } catch (e) { } if (m && !G.cgMute) { G.mutePrev = muted; muted = true; } else if (!m && G.cgMute) { muted = G.mutePrev == null ? muted : G.mutePrev; } G.cgMute = m; };
        applyMute(); try { SDK.game.addSettingsChangeListener(applyMute); } catch (e) { }
        try { /* 04/12: LƯU TIẾN TRÌNH qua Data Module của CrazyGames (yêu cầu khi nộp): toàn bộ khoá emw_* gộp thành một gói 'emw_all'. Mở game trên máy mới: có gói trên CrazyGames mà máy chưa có tiến trình thì chép về rồi tải lại trang. Sau đó mỗi 3 giây gói lại nếu có thay đổi */
          const D = SDK.data; if (D && D.getItem) { const snap = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('emw_') === 0) o[k] = localStorage.getItem(k); } return JSON.stringify(o); };
            let cloud = null; try { cloud = D.getItem('emw_all'); } catch (e) { }
            const has = g => { try { const a = JSON.parse(g('emw_prog') || '{}') || {}, b = JSON.parse(g('emw_w50') || '{}') || {}; return Object.keys(a).some(k => a[k] > 0) || (b.s || []).some(v => v > 0); } catch (e) { return false; } }, localHas = has(k => localStorage.getItem(k)); /* 10/12: game tự ghi emw_w50 rỗng ngay lúc mở, nên phải xét ĐÃ THẮNG MÀN NÀO CHƯA, không xét 'có khoá nào không' (trước: bản lưu không bao giờ được chép về) */
            if (cloud && !localHas && !sessionStorage.getItem('emw_cgRestored')) { try { const o = JSON.parse(cloud); for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('emw_cgRestored', '1'); location.reload(); return; } catch (e) { } }
            let last = ''; setInterval(() => { try { const v = snap(); if (v !== last) { last = v; D.setItem('emw_all', v); } } catch (e) { } }, 3000); lg('sdk data ok'); } G.dataWait = 0; } catch (e) { lg('sdk data fail'); G.dataWait = 0; }
        if (scene === 'load') { sdkCall(s => s.game.loadingStart()); G.loading = true; }
      } catch (e) { lg('sdk init fail ' + (e && e.message)); G.sdk = null; G.env = 'none'; G.dataWait = 0; }
    };
    sc.onerror = () => { lg('sdk load fail'); G.dataWait = 0; }; document.head.appendChild(sc);
  }
  const adsOk = () => G.env === 'test' || (G.sdk && G.env === 'crazygames');
  function audioOff() { try { if (AC && AC.state === 'running') AC.suspend(); } catch (e) { } }
  function audioBack() { try { if (AC && !document.hidden) AC.resume(); } catch (e) { } }
  function ad(kind, cb) { // cb(true) khi xem xong (rewarded) hoặc khi quảng cáo kết thúc / lỗi (midgame)
    if (G.adOn) return; let done = false; const fin = ok => { if (done) return; done = true; G.adOn = false; audioBack(); lg(kind + (ok ? ' ok' : ' fail')); try { cb(ok); } catch (e) { lg('cb err ' + e.message); } };
    G.adOn = true; G.adK = kind; G.adT = 0; audioOff(); if (G.playing) { G.playing = false; sdkCall(s => s.game.gameplayStop()); }
    if (G.env === 'test') { setTimeout(() => fin(true), 1800); return; }
    try { G.sdk.ad.requestAd(kind, { adStarted: () => audioOff(), adFinished: () => fin(true), adError: () => fin(false) }); } catch (e) { fin(false); }
  }
  G.ad = ad;
  setInterval(() => { // gameplayStart / Stop, loadingStart / Stop theo trạng thái thật
    if (!G.sdk) return;
    const ld = scene === 'load'; if (ld !== G.loading) { G.loading = ld; sdkCall(s => ld ? s.game.loadingStart() : s.game.loadingStop()); }
    const pl = scene === 'play' && !!S && !S.pause && !S.rdy && !G.adOn && !document.hidden && !codex; if (pl !== G.playing) { G.playing = pl; sdkCall(s => pl ? s.game.gameplayStart() : s.game.gameplayStop()); }
  }, 300);

  // ================= LƯU =================
  const st = () => { const v = load('gc', {}); if (!v.m || typeof v.m !== 'object') v.m = {}; return v; };
  const put = v => save('gc', v);
  // QUÀ ĐĂNG NHẬP: ngày thứ k (đếm số lần đã nhận, KHÔNG reset khi nghỉ); vòng 7 ngày
  const GIFT = [20, 30, 40, 50, 60, 80, 100]; // ngày 7: +100 kim cương + 10 mảnh tướng còn khoá
  const giftReady = () => { const v = st(); return v.gd !== dayNo(); };
  const giftIdx = () => { const v = st(); return ((v.gn || 0) - (giftReady() ? 0 : 1) + 70) % 7; };
  function lockedHero() { const lk = HIDS.filter(h => heroLocked(h) && !heroReady(h)).sort((a, b) => (TIER[a] || 0) - (TIER[b] || 0) || (SHARDS[b] || 0) - (SHARDS[a] || 0)); return lk[0] || null; }
  function claimGift() { if (!giftReady()) return; const v = st(), i = (v.gn || 0) % 7; v.gn = (v.gn || 0) + 1; v.gd = dayNo(); put(v); gemsAdd(GIFT[i]); let s = '+' + GIFT[i] + ' gems!'; if (i === 6) { const h = lockedHero(); if (h) { shardsAdd(h, 10); s += '  +10 ' + HERO[h].name + ' shards'; } } beep(880, 0.08); beep(1175, 0.12, 0.08); toast(s); }
  // NHIỆM VỤ NGÀY: 3 việc, đổi theo ngày, mỗi việc +20, xong cả 3 thêm +40 và 5 mảnh
  const MS = {
    play: ['Play 3 stages', 3], kill: ['Defeat 150 monsters', 150], win: ['Win 2 stages', 2], star: ['Earn 5 stars', 5],
    fuse: ['Fuse two heroes 1 time', 1], evo: ['Evolve 2 heroes to 3 stars', 2], perf: ['Win a stage with 3 stars', 1], daily: ['Beat the Daily Challenge', 1],
  };
  const POOL = [['play', 'kill'], ['win', 'star', 'fuse'], ['evo', 'perf', 'daily']];
  function today() { const d = dayNo(), v = st(); if (v.md !== d) { v.md = d; v.m = {}; v.mc = {}; v.mb = 0; put(v); } return POOL.map((p, i) => p[(d * (i + 3) + i * 7) % p.length]); }
  function mProg(k) { const v = st(); return v.md === dayNo() ? Math.min(MS[k][1], (v.m || {})[k] || 0) : 0; }
  const mDone = k => mProg(k) >= MS[k][1];
  const mClaimed = k => { const v = st(); return v.md === dayNo() && !!(v.mc || {})[k]; };
  function mAdd(k, n) { if (!n) return; today(); const v = st(); v.m[k] = (v.m[k] || 0) + n; put(v); }
  function claimM(k) { if (!mDone(k) || mClaimed(k)) return; const v = st(); v.mc = v.mc || {}; v.mc[k] = 1; put(v); gemsAdd(20); beep(880, 0.08); toast('+20 gems!'); }
  const allClaimed = () => today().every(mClaimed);
  function claimBonus() { const v = st(); if (!allClaimed() || v.mb) return; v.mb = 1; put(v); gemsAdd(40); const h = lockedHero(); if (h) shardsAdd(h, 5); beep(880, 0.08); beep(1320, 0.14, 0.1); toast('+40 gems' + (h ? '  +5 ' + HERO[h].name + ' shards' : '') + '!'); }
  const anyClaim = () => giftReady() || today().some(k => mDone(k) && !mClaimed(k)) || (allClaimed() && !st().mb);
  G.state = () => ({ gift: giftReady(), day: giftIdx() + 1, ms: today().map(k => [k, mProg(k), MS[k][1], mClaimed(k)]), v: st() });

  // ================= VÒNG 16: HUY HIỆU THÀNH TÍCH (8 huy hiệu a/huy_*, mỗi cái 3 bậc, nhận kim cương từng bậc) =================
  const TRO = [
    ['thang_dau', 'First Victory', 'Win stages', [1, 10, 25]],
    ['diet_trum', 'Boss Slayer', 'Beat zone bosses', [1, 3, 5]],
    ['san_quai', 'Monster Hunter', 'Defeat monsters', [300, 1500, 6000]],
    ['thu_hoan_hao', 'Perfect Defense', 'Win without losing a heart', [1, 5, 15]],
    ['lai', 'Fusion Master', 'Fuse two heroes', [1, 10, 30]],
    ['sao', 'Star Collector', 'Collect stars', [15, 60, 150]],
    ['giau', 'Treasure Hoarder', 'Earn gems', [300, 1500, 5000]],
    ['du_doi', 'Full Team', 'Unlock heroes', [10, 14, 20]],
  ];
  const TRO_GEMS = [25, 50, 100], TIER_C = ['#d08a4a', '#d8e0ec', '#ffd24a'], TIER_N = ['Bronze', 'Silver', 'Gold'];
  const tst = () => { const v = st(); if (!v.t || typeof v.t !== 'object') v.t = {}; if (!v.tc || typeof v.tc !== 'object') v.tc = {}; return v; };
  function troVal(k) {
    const v = tst(), t = v.t;
    try {
      if (k === 'diet_trum') { let n = 0; if (window.LV50) { const P = LV50.P || {}; for (let z = 0; z < 5; z++) if (P.s && P.s[z * 10 + 9] > 0) n++; } return Math.max(n, t.boss || 0); }
      if (k === 'sao') return window.LV50 ? LV50.total() : 0;
      if (k === 'du_doi') return HIDS.filter(h => !heroLocked(h)).length;
    } catch (e) { }
    return ({ thang_dau: t.win, san_quai: t.kill, thu_hoan_hao: t.perf, lai: t.fuse, giau: t.gem })[k] || 0;
  }
  const troNeed = (q) => q[0] === 'du_doi' ? [q[3][0], q[3][1], Math.max(q[3][1] + 1, HIDS.length)] : q[3];
  const troAt = q => { const val = troVal(q[0]), nd = troNeed(q); let n = 0; while (n < 3 && val >= nd[n]) n++; return n; };
  const troCl = q => tst().tc[q[0]] || 0;
  const troCan = q => troAt(q) > troCl(q);
  const anyTro = () => TRO.some(troCan);
  function troClaim(k) { const q = TRO.find(x => x[0] === k); if (!q || !troCan(q)) return; const v = tst(), c = troCl(q); v.tc[k] = c + 1; put(v); G.noGem = 1; try { gemsAdd(TRO_GEMS[c]); } finally { G.noGem = 0; } beep(880, 0.08); beep(1175, 0.1, 0.08); beep(1568, 0.16, 0.16); toast(q[1] + ' ' + TIER_N[c] + ': +' + TRO_GEMS[c] + ' gems!'); G.troFx = { k, t: 0 }; }
  function tAdd(o) { const v = tst(); for (const k in o) if (o[k] > 0) v.t[k] = (v.t[k] || 0) + o[k]; put(v); }
  const _gemsAdd = window.gemsAdd; // đếm kim cương KIẾM ĐƯỢC (không tính tiền thưởng huy hiệu, không tính tiêu)
  if (typeof _gemsAdd === 'function') window.gemsAdd = function (n) { _gemsAdd(n); try { if (n > 0 && !G.noGem) { const v = tst(); v.t.gem = (v.t.gem || 0) + n; put(v); } } catch (e) { } };
  G.tro = () => TRO.map(q => [q[0], troVal(q[0]), troAt(q), troCl(q)]); G.troClaim = troClaim;

  // ================= HẾT MÀN: tiến độ nhiệm vụ, happytime =================
  const _end = window.endLevel;
  window.endLevel = function (win) {
    _end(win);
    try {
      if (reh() || !S) return;
      const k0 = S.gcK || 0; mAdd('kill', Math.max(0, (S.kills || 0) - k0)); S.gcK = S.kills || 0;
      if (!S.gcPlay) { S.gcPlay = 1; mAdd('play', 1); }
      const ev = (S.stats && S.stats.evo) || 0, fu = (S.stats && S.stats.fused) || 0; mAdd('evo', Math.max(0, ev - (S.gcE || 0))); S.gcE = ev; mAdd('fuse', Math.max(0, fu - (S.gcF || 0))); S.gcF = fu;
      if (win) { mAdd('win', 1); mAdd('star', S.starsWon || 0); if (S.starsWon >= 3) { mAdd('perf', 1); sdkCall(s => s.game.happytime()); } if (S.day) mAdd('daily', 1); }
      { const a0 = TRO.map(troAt); const kk = Math.max(0, (S.kills || 0) - (S.gcTk || 0)); S.gcTk = S.kills || 0; const fz = Math.max(0, fu - (S.gcTf || 0)); S.gcTf = fu; // VÒNG 16: số liệu huy hiệu
        tAdd({ kill: kk, fuse: fz, win: win ? 1 : 0, boss: win && S.gi != null && S.gi % 10 === 9 ? 1 : 0, perf: win && !S.revived && S.hearts >= (S.gcH0 || 99) ? 1 : 0 });
        const up = TRO.filter((q, i) => troAt(q) > a0[i]); if (up.length) { G.troNew = up.map(q => q[0]); { const tf = () => { if (typeof UNLV !== 'undefined' && UNLV) setTimeout(tf, 400); else toast('New trophy: ' + up[0][1] + '!'); }; setTimeout(tf, 2600); } /* 04/12: chờ hoạt cảnh UNLOCKED! tắt rồi mới báo cúp (khỏi đè chữ) */ } }
      if (G.playing) { G.playing = false; sdkCall(s => s.game.gameplayStop()); }
    } catch (e) { lg('end err ' + e.message); }
  };

  // ================= HỒI SINH, x2 KIM CƯƠNG, SHARE =================
  function revive() {
    if (!S || scene !== 'end' || S.win || S.revived) return;
    try { if (S.saved) { const q = load('q', {}); q.tw = Math.max(0, (q.tw || 0) - ((S.stats && S.stats.twKills) || 0)); save('q', q); S.saved = 0; } } catch (e) { }
    S.revived = 1; S.hearts = 3; S.win = undefined; S.why = null; S.rew = null; S.endT = 0; S.starsWon = 0; NM = null; codex = null;
    const xl = L.x0 + 4 * L.cw; for (const e of S.enemies) if (!e.dead && e.x < xl) e.x = Math.min(1290, e.x + 300); // quái sát tường bị hất lùi
    scene = 'play'; S.pause = 0; shake(0.4, 10); banner('SECOND CHANCE!  +3 HEARTS', '#ff9ab0'); beep(660, 0.1); beep(990, 0.16, 0.1);
  }
  function dbl() { const R = S && S.rew; if (!R || R.dbl || !(R.gems > 0)) return; R.dbl = 1; gemsAdd(R.gems); R.gems2 = R.gems; toast('+' + R.gems + ' more gems!'); beep(880, 0.08); beep(1175, 0.12, 0.08); }
  async function share() {
    let url = location.origin + location.pathname;
    if (G.sdk) { try { const u = G.sdk.game.inviteLink({ from: 'share' }); url = (u && u.then ? await u : u) || url; } catch (e) { } }
    let ok = false; try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(url); ok = true; } } catch (e) { }
    if (!ok) { try { const t = document.createElement('textarea'); t.value = url; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch (e) { } }
    toast(ok ? 'Link copied! Send it to a friend' : 'Share: ' + url); mAdd('share', 1); lg('share ' + ok);
  }
  function toast(s) { G.toast = s; G.toastT = 2.4; }

  // ================= VẼ =================
  const ui = () => G.ui;
  function heartI(x, y, r) { heart(x, y, r, '#ff4a6a'); }
  function adTag(x, y) { ctx.fillStyle = '#ffe46a'; rrp(ctx, x - 20, y - 11, 40, 22, 6); ctx.fill(); ctx.strokeStyle = '#3a1c04'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#3a1c04'; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 8, y); ctx.lineTo(x - 6, y + 6); ctx.closePath(); ctx.fill(); }
  function giftIcon(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.fillStyle = '#e8403a'; ctx.strokeStyle = '#3a0c0c'; ctx.lineWidth = 2.5; rrp(ctx, -15, -4, 30, 20, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff6a5a'; rrp(ctx, -18, -11, 36, 9, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd24a'; ctx.fillRect(-3, -11, 6, 27); ctx.beginPath(); ctx.ellipse(-7, -15, 7, 4, -0.5, 0, 7); ctx.ellipse(7, -15, 7, 4, 0.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
  function chestImg(cx, by, s, f) { const im = IMG.ruong_ngay || lazy('ruong_ngay'); if (!im) return false; const fw = im.width / 2; ctx.drawImage(im, f * fw, 0, fw, im.height, cx - s / 2, by - s * im.height / fw, s, s * im.height / fw); return true; } // VÒNG 16: rương quà ngày a/ruong_ngay (2 khung: đóng, mở; neo đáy giữa)
  function redDot(x, y) { const p = 0.5 + 0.5 * Math.sin(vt * 5); ctx.fillStyle = '#e8343a'; ctx.beginPath(); ctx.arc(x, y, 11 + 1.5 * p, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); txt3('!', x, y + 1, 18, '#fff'); }
  function nearGoals() { // mục tiêu gần nhất: rương sao, mảnh tướng, vùng mới
    const out = [];
    try { if (window.LV50) { const T = LV50.total(), P = LV50.P || {}, nx = ((P.ch || 0) + 1) * 10; if (T < nx) out.push([nx - T, (nx - T) + (nx - T === 1 ? ' star' : ' stars') + ' to the next star chest', 'star']); } } catch (e) { }
    try { let best = null; for (const h of HIDS) { if (!heroLocked(h) || heroReady(h)) continue; const n = SHARD_NEED[TIER[h] || 0] - (SHARDS[h] || 0); if ((SHARDS[h] || 0) > 0 && (!best || n < best[0])) best = [n, h]; } if (best) out.push([best[0], best[0] + ' shards to unlock ' + HERO[best[1]].name, 'shard']); const rd = HIDS.find(heroReady); if (rd) out.unshift([0, HERO[rd].name + ' is ready: open HEROES!', 'shard']); } catch (e) { }
    try { let bt = null; for (const q of TRO) { const at = troAt(q); if (at >= 3) continue; const n = troNeed(q)[at] - troVal(q[0]); if (n > 0 && (!bt || n / troNeed(q)[at] < bt[3])) bt = [n, q, at, n / troNeed(q)[at]]; } if (bt && bt[3] <= 0.34) out.push([bt[0], bt[0] + ' more: ' + bt[1][1] + ' ' + TIER_N[bt[2]] + ' trophy', 'tro', bt[1][0]]); if (anyTro()) out.unshift([0, 'Trophy ready: open TROPHIES!', 'tro', (TRO.find(troCan) || [])[0]]); } catch (e) { } // VÒNG 16: huy hiệu gần đạt
    if (giftReady()) out.unshift([0, 'Daily gift ready!', 'gift']);
    return out.sort((a, b) => a[0] - b[0]);
  }
  function drawMenuX() {
    const U = ui(), x = 78, y = 10, w = 206, h = 76, can = anyClaim();
    if (can) { ctx.globalCompositeOperation = 'lighter'; glow('gold', x + w / 2, y + h / 2, 130 + 8 * Math.sin(vt * 4), 0.35); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    solid3(x, y, w, h, 22, '#ff9a4a', '#c8501a'); if (!chestImg(x + 40, y + h - 6, 74 + (can ? 3 * Math.sin(vt * 6) : 0), 0)) giftIcon(x + 40, y + h / 2 + 2, 1.25 + (can ? 0.06 * Math.sin(vt * 6) : 0)); txt3('DAILY', x + 136, y + 26, 24, '#fff', 'center', 124); txt3('REWARDS', x + 136, y + 52, 20, '#ffe8c8', 'center', 124);
    if (can) redDot(x + w - 6, y + 4); U.gift = [x - 4, y - 4, w + 8, h + 8];
    { const tx = 1030, ty = 166, tw = 168, th = 54, tc = anyTro(); // VÒNG 16: nút TROPHIES dưới nút HEROES
      if (tc) { ctx.globalCompositeOperation = 'lighter'; glow('gold', tx + tw / 2, ty + th / 2, 100 + 8 * Math.sin(vt * 4), 0.3); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
      solid3(tx, ty, tw, th, 22, '#ffd24a', '#c8781a'); const mi = IMG.huy_thang_dau || lazy('huy_thang_dau'); if (mi) ctx.drawImage(mi, tx + 6, ty + 3, 48, 48); txt('TROPHIES', tx + 106, ty + th / 2 + 1, 21, '#fff', 'center', '#6a3008', 104);
      if (tc) redDot(tx + tw - 6, ty + 4); U.tro = [tx - 4, ty - 4, tw + 8, th + 8]; }
    const g = nearGoals()[0]; if (g) { const gy = y + h + 14, gw = 290; ctx.fillStyle = 'rgba(16,6,18,.78)'; rrp(ctx, x, gy, gw, 40, 20); ctx.fill(); ctx.strokeStyle = 'rgba(255,216,106,.5)'; ctx.lineWidth = 2; ctx.stroke(); if (g[2] === 'star') { starPath(ctx, x + 22, gy + 20, 11); ctx.fillStyle = '#ffd93a'; ctx.fill(); } else if (g[2] === 'shard') shardIcon(x + 22, gy + 20, 11); else if (g[2] === 'tro') { const mi = IMG['huy_' + g[3]] || lazy('huy_' + g[3]); if (mi) ctx.drawImage(mi, x + 4, gy + 2, 36, 36); } else giftIcon(x + 22, gy + 22, 0.7); G.goalTro = g[2] === 'tro'; txt3(g[1], x + 42, gy + 21, 17, '#ffe8c8', 'left', gw - 52); U.goal = [x, gy, gw, 40]; }
  }
  function drawDG() { // 13/12 GIỮ CHÂN NGÀY SAU: thắng trận ĐẦU TIÊN trong ngày -> bảng QUÀ NGÀY hiện ngay trên màn thắng (người mới chưa từng mở menu vẫn thấy): nhận quà hôm nay, thấy rõ quà NGÀY MAI
    const U = ui(), D = G.dg, k = Math.min(1, (D.t += 1 / 60) * 4), cur = giftIdx(), nx = (cur + 1) % 7;
    ctx.globalAlpha = k * 0.86; ctx.fillStyle = '#04060e'; ctx.fillRect(-EX, 0, W + 2 * EX, H); ctx.globalAlpha = k;
    const PW = 680, PH = 476, PX = W / 2 - PW / 2, PY = 118 + (1 - k) * 30; glass3(PX, PY, PW, PH, 26, 0.96, '#ffb06a');
    ctx.globalCompositeOperation = 'lighter'; glow('gold', W / 2, PY + 112, 150 + 10 * Math.sin(vt * 4), 0.4); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
    txt3('DAILY GIFT!', W / 2, PY + 40, 40, '#ffe46a', 'center', 560);
    if (!chestImg(W / 2, PY + 166, 112 + 4 * Math.sin(vt * 6), 0)) giftIcon(W / 2, PY + 118, 2);
    { const s1 = '+' + GIFT[cur] + ' gems today'; ctx.font = font(Math.max(30, MINZ || 0)); const tw = Math.min(300, ctx.measureText(window.LT ? LT(s1) : s1).width); gemIcon(W / 2 + 18 - tw / 2 - 26, PY + 196, 1.3); txt3(s1, W / 2 + 18, PY + 198, 30, '#c8f6ff', 'center', 300); }
    const TW2 = 82, TG = 8, tx0 = W / 2 - (7 * TW2 + 6 * TG) / 2, ty = PY + 230, TH = 96;
    for (let i = 0; i < 7; i++) { const x = tx0 + i * (TW2 + TG), now = i === cur, tm = i === nx, got = i < cur;
      if (tm) { ctx.globalCompositeOperation = 'lighter'; glow('nature', x + TW2 / 2, ty + TH / 2, 70 + 6 * Math.sin(vt * 5), 0.35); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; }
      glass3(x, ty, TW2, TH, 14, now || tm ? 0.95 : 0.7, now ? '#ffe46a' : tm ? '#7dea6a' : i === 6 ? '#c89aff' : 'rgba(255,255,255,.3)');
      txt3(now ? 'Today' : tm ? 'Tomorrow' : 'Day ' + (i + 1), x + TW2 / 2, ty + 17, now || tm ? 15 : 16, now ? '#ffe46a' : tm ? '#b8ffa8' : '#d8c8e8', 'center', TW2 - 6);
      if (i === 6) { if (!chestImg(x + TW2 / 2, ty + 70, 54, 0)) giftIcon(x + TW2 / 2, ty + 48, 0.8); } else gemIcon(x + TW2 / 2, ty + 50, 0.85);
      txt3('+' + GIFT[i], x + TW2 / 2, ty + 80, 19, '#c8f6ff', 'center', TW2 - 8);
      if (got) { ctx.fillStyle = '#2fae3e'; ctx.beginPath(); ctx.arc(x + TW2 - 14, ty + 14, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + TW2 - 19, ty + 14); ctx.lineTo(x + TW2 - 15, ty + 18); ctx.lineTo(x + TW2 - 9, ty + 10); ctx.stroke(); ctx.lineCap = 'butt'; } }
    txt3('Come back tomorrow: +' + GIFT[nx] + ' gems' + (nx === 6 ? ' and a hero chest!' : '!'), W / 2, ty + TH + 30, 22, '#b8ffa8', 'center', PW - 40);
    const bx = W / 2 - 140, by = PY + PH - 82, p = 0.5 + 0.5 * Math.sin(vt * 5); btn(bx, by - p * 3, 280, 66, '#7dea6a', '#2f9a3a'); txt('COLLECT', bx + 140, by + 33 - p * 3, 32); U.dgB = [bx, by - 6, 280, 72]; ctx.globalAlpha = 1;
  }
  function drawPanel() {
    const U = ui(); U.p = {}; const P = U.p, k = Math.min(1, (G.open.t += 1 / 60) * 5);
    ctx.globalAlpha = k; ctx.fillStyle = 'rgba(4,6,14,.86)'; ctx.fillRect(-EX, 0, W + 2 * EX, H); ctx.globalAlpha = 1;
    const PX = 130, PY = 16, PW = 1020, PH = 690; glass3(PX, PY, PW, PH, 24, 0.95, '#ffb06a');
    if (!chestImg(PX + 54, PY + 82, 92, giftReady() ? 0 : 1)) giftIcon(PX + 50, PY + 44, 1.5); txt3('DAILY REWARDS', PX + 106, PY + 44, 36, '#ffe46a', 'left', 500);
    { const cx0 = PX + PW - 52, cy0 = PY + 44; glass3(cx0 - 32, cy0 - 28, 64, 56, 18, 0.85, '#f2eaff'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx0 - 11, cy0 - 11); ctx.lineTo(cx0 + 11, cy0 + 11); ctx.moveTo(cx0 + 11, cy0 - 11); ctx.lineTo(cx0 - 11, cy0 + 11); ctx.stroke(); ctx.lineCap = 'butt'; P.close = [cx0 - 44, cy0 - 40, 88, 80]; }
    // quà đăng nhập
    const rdy = giftReady(), cur = giftIdx(); txt3('LOGIN GIFT', PX + 40, PY + 104, 22, '#ffd0a0', 'left'); txt3(rdy ? 'Your gift for today is ready!' : 'Next gift: come back tomorrow (no rush, it waits for you)', PX + PW - 40, PY + 104, 18, '#d8c8e8', 'right', 560);
    const TW2 = 122, TG = 12, tx0 = PX + (PW - (7 * TW2 + 6 * TG)) / 2, ty = PY + 124, TH = 132;
    for (let i = 0; i < 7; i++) { const x = tx0 + i * (TW2 + TG), got = i < cur || (i === cur && !rdy), now = i === cur && rdy, big = i === 6;
      if (now) { ctx.globalCompositeOperation = 'lighter'; glow('gold', x + TW2 / 2, ty + TH / 2, 110 + 8 * Math.sin(vt * 5), 0.45); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
      glass3(x, ty, TW2, TH, 16, now ? 0.95 : 0.75, now ? '#ffe46a' : big ? '#c89aff' : 'rgba(255,255,255,.35)');
      const oi = IMG.o_ngay || lazy('o_ngay'); ctx.globalAlpha = got ? 0.5 : 1; // VÒNG 16: ô lịch a/o_ngay (giữa trống, mã viết Day N), ngày 7 là rương quà
      if (big && chestImg(x + TW2 / 2, ty + 100, 92, got ? 1 : 0)) txt('Day 7', x + TW2 / 2, ty + 16, 18, '#fff', 'center', '#3a1c04');
      else if (oi) { ctx.drawImage(oi, x + TW2 / 2 - 48, ty + 4, 96, 96); txt3('Day ' + (i + 1), x + TW2 / 2, ty + 56, 20, '#4a2a10', 'center', 70); }
      else txt3('Day ' + (i + 1), x + TW2 / 2, ty + 20, 18, now ? '#ffe46a' : '#d8c8e8');
      gemIcon(x + TW2 / 2 - 22 - (big ? 12 : 0), ty + 114, 0.9); if (big) shardIcon(x + TW2 / 2 + 44, ty + 114, 10); txt3('+' + GIFT[i], x + TW2 / 2 + 8 - (big ? 12 : 0), ty + 115, 22, '#c8f6ff', 'center'); ctx.globalAlpha = 1;
      if (got) { ctx.fillStyle = '#2fae3e'; ctx.beginPath(); ctx.arc(x + TW2 - 18, ty + TH - 40, 13, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + TW2 - 24, ty + TH - 40); ctx.lineTo(x + TW2 - 19, ty + TH - 35); ctx.lineTo(x + TW2 - 11, ty + TH - 46); ctx.stroke(); ctx.lineCap = 'butt'; } }
    if (rdy) { const bx = W / 2 - 120, by = ty + TH + 12; btn(bx, by, 240, 58, '#7dea6a', '#2f9a3a'); txt('CLAIM', bx + 120, by + 30, 30); P.claim = [bx, by, 240, 58]; }
    // nhiệm vụ ngày
    const my = PY + 350; ctx.fillStyle = 'rgba(255,216,106,.3)'; ctx.fillRect(PX + 40, my - 22, PW - 80, 2);
    txt3("TODAY'S MISSIONS", PX + 40, my + 6, 22, '#ffd0a0', 'left'); txt3('+20 gems each, new missions every day', PX + PW - 40, my + 6, 18, '#d8c8e8', 'right', 460);
    P.m = []; today().forEach((key, i) => { const y = my + 30 + i * 80, x = PX + 40, w = PW - 80, h = 68, pr = mProg(key), need = MS[key][1], dn = pr >= need, cl = mClaimed(key);
      glass3(x, y, w, h, 16, 0.8, dn && !cl ? '#7dea6a' : 'rgba(255,255,255,.25)');
      txt3(MS[key][0], x + 24, y + 22, 22, cl ? '#a8d8a0' : '#fff', 'left', 520);
      const bx = x + 24, bw = 500, byy = y + 44; ctx.fillStyle = 'rgba(255,255,255,.16)'; rrp(ctx, bx, byy, bw, 14, 7); ctx.fill(); ctx.fillStyle = dn ? '#7dea6a' : '#ffb04a'; rrp(ctx, bx, byy, Math.max(14, bw * pr / need), 14, 7); ctx.fill(); txt3(pr + ' / ' + need, bx + bw + 16, byy + 7, 18, '#ffe8c8', 'left', 120);
      gemIcon(x + w - 250, y + h / 2, 1.1); txt3('+20', x + w - 232, y + h / 2 + 1, 22, '#c8f6ff', 'left');
      if (cl) { txt3('DONE', x + w - 90, y + h / 2 + 1, 24, '#7dea6a'); }
      else if (dn) { btn(x + w - 170, y + 10, 156, 48, '#7dea6a', '#2f9a3a'); txt('CLAIM', x + w - 92, y + 35, 24); P.m.push([x + w - 170, y + 6, 156, 56, key]); }
      else txt3('In progress', x + w - 90, y + h / 2 + 1, 18, '#a898b0'); });
    { const y = my + 276, ac = allClaimed(), got = st().mb; txt3(got ? 'Bonus collected: see you tomorrow!' : 'Finish all 3: bonus +40 gems and hero shards', W / 2 - (ac && !got ? 110 : 0), y + 22, 20, got ? '#a8d8a0' : '#ffe8c8', 'center', 620);
      if (ac && !got) { const bx = W / 2 + 230, by = y; btn(bx, by - 4, 170, 52, '#ffe46a', '#e0901a'); txt('BONUS', bx + 85, by + 22, 24, '#3a1c04'); P.bonus = [bx, by - 8, 170, 60]; } }
  }
  function drawTro() { // VÒNG 16: bảng HUY HIỆU: 2 hàng x 4, huy hiệu xám mờ khi chưa đạt bậc nào, 3 chấm bậc Đồng / Bạc / Vàng, thanh tiến độ, nút CLAIM
    const U = ui(); U.p = {}; const P = U.p, k = Math.min(1, (G.open.t += 1 / 60) * 5);
    ctx.globalAlpha = k; ctx.fillStyle = 'rgba(4,6,14,.86)'; ctx.fillRect(-EX, 0, W + 2 * EX, H); ctx.globalAlpha = 1;
    const PX = 100, PY = 16, PW = 1080, PH = 690; glass3(PX, PY, PW, PH, 24, 0.95, '#ffd24a');
    { const mi = IMG.huy_sao || lazy('huy_sao'); if (mi) ctx.drawImage(mi, PX + 18, PY + 8, 64, 64); } txt3('TROPHIES', PX + 92, PY + 42, 36, '#ffe46a', 'left', 400);
    txt3('Every tier: Bronze +25, Silver +50, Gold +100 gems', PX + PW - 120, PY + 42, 18, '#e8dcc8', 'right', 470);
    { const cx0 = PX + PW - 52, cy0 = PY + 44; glass3(cx0 - 32, cy0 - 28, 64, 56, 18, 0.85, '#f2eaff'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx0 - 11, cy0 - 11); ctx.lineTo(cx0 + 11, cy0 + 11); ctx.moveTo(cx0 + 11, cy0 - 11); ctx.lineTo(cx0 - 11, cy0 + 11); ctx.stroke(); ctx.lineCap = 'butt'; P.close = [cx0 - 44, cy0 - 40, 88, 80]; }
    P.m = []; const CW = 246, CH = 296, GX = 16, x0 = PX + (PW - (4 * CW + 3 * GX)) / 2, y0 = PY + 86;
    TRO.forEach((q, i) => { const x = x0 + (i % 4) * (CW + GX), y = y0 + Math.floor(i / 4) * (CH + 12), at = troAt(q), cl = troCl(q), can = at > cl, val = troVal(q[0]), nd = troNeed(q), nx = Math.min(2, at), goal = nd[nx], fx = G.troFx && G.troFx.k === q[0] ? G.troFx : null;
      if (can) { ctx.globalCompositeOperation = 'lighter'; glow('gold', x + CW / 2, y + 90, 120 + 8 * Math.sin(vt * 5), 0.4); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
      glass3(x, y, CW, CH, 18, 0.8, can ? '#ffe46a' : at ? TIER_C[at - 1] : 'rgba(255,255,255,.25)');
      const im = IMG['huy_' + q[0]] || lazy('huy_' + q[0]), sz = 112 * (fx ? 1 + 0.15 * Math.sin(Math.min(1, fx.t / 0.5) * Math.PI) : 1);
      if (im) { const src = at ? im : (tinted('huy_' + q[0], '_xam', '#5a5868', 1, 'color') || im); ctx.globalAlpha = at ? 1 : 0.45; ctx.drawImage(src, x + CW / 2 - sz / 2, y + 66 - sz / 2, sz, sz); ctx.globalAlpha = 1; }
      for (let j = 0; j < 3; j++) { const sx = x + CW / 2 + (j - 1) * 30, sy = y + 134; starPath(ctx, sx, sy, 11); ctx.fillStyle = j < at ? TIER_C[j] : 'rgba(255,255,255,.15)'; ctx.fill(); ctx.strokeStyle = '#1a0e14'; ctx.lineWidth = 2; ctx.stroke(); }
      txt3(q[1], x + CW / 2, y + (MINZ ? 172 : 166), 22, '#fff', 'center', CW - 20); if (!MINZ) txt3(q[2], x + CW / 2, y + 192, 16, '#c8c0d8', 'center', CW - 20); // điện thoại: chữ phóng to, bỏ dòng mô tả cho khỏi chồng
      const bx = x + 18, bw = CW - 36, byy = y + 200, bh = 22; ctx.fillStyle = 'rgba(255,255,255,.16)'; rrp(ctx, bx, byy, bw, bh, 11); ctx.fill(); ctx.fillStyle = at >= 3 ? '#ffd24a' : '#ffb04a'; rrp(ctx, bx, byy, Math.max(bh, bw * Math.min(1, val / goal)), bh, 11); ctx.fill(); txt(at >= 3 ? 'MAX' : Math.min(val, goal) + ' / ' + goal, x + CW / 2, byy + bh / 2 + 1, 15, '#fff', 'center', '#3a1c04', bw - 10); /* 04/12 (chủ dự án: chữ dính vào thanh tiến trình): con số nằm TRONG thanh, không còn đè lên nút CLAIM */
      if (can) { btn(x + 30, y + CH - 48, CW - 60, 40, '#7dea6a', '#2f9a3a'); txt('CLAIM +' + TRO_GEMS[cl], x + CW / 2, y + CH - 28, 20, '#fff', 'center', undefined, CW - 70); P.m.push([x + 26, y + CH - 56, CW - 52, 50, q[0]]); }
      else if (at >= 3) txt3('COMPLETE', x + CW / 2, y + CH - 30, 20, '#ffd24a');
      else txt3('Next: ' + TIER_N[at], x + CW / 2, y + CH - 30, 18, at ? TIER_C[at] : '#d08a4a'); });
    if (G.troFx) { G.troFx.t += 1 / 60; if (G.troFx.t > 0.6) G.troFx = null; }
  }
  function drawGoldBtn() { // VÒNG 16: quảng cáo thưởng tự nguyện ở màn thua: chơi lại có sẵn 1 THẺ VÀNG (chỉ hiện khi có quảng cáo)
    const U = ui(); if (G.goldNext || !adsOk()) { U.gold = null; if (G.goldNext) txt3('Golden card ready: tap Try again!', 1075, 590, 17, '#ffe46a', 'center', 260); return; }
    const x = 950, y = 562, w = 250, h = 56; solid3(x, y, w, h, 22, '#ffd24a', '#c8781a'); adTag(x + 28, y + h / 2); txt('GOLDEN CARD', x + 150, y + 21, 20, '#fff', 'center', '#6a3008', 150); txt3('Watch ad, retry stronger', x + 150, y + 42, 14, '#fff4d8', 'center', 150); U.gold = [x - 4, y - 2, w + 8, h + 6];
  }
  function drawEndX() {
    const U = ui(); if (S.endT < 0.9) return;
    if (S.win) {
      const R = S.rew; if (R && R.gems > 0 && !R.dbl && adsOk()) { const x = 968, y = 512, w = 224, h = 72, p = 0.5 + 0.5 * Math.sin(vt * 4); ctx.globalCompositeOperation = 'lighter'; glow('ice', x + w / 2, y + h / 2, 120 + 8 * p, 0.3); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        solid3(x, y, w, h, 22, '#4ac8ff', '#1a62d0'); adTag(x + 28, y + h / 2); gemIcon(x + 64, y + h / 2, 1.1); txt3('x2 GEMS', x + 150, y + 26, 24, '#fff', 'center', 116); txt3('Watch ad', x + 150, y + 52, 17, '#d8f4ff', 'center', 116); U.dbl = [x - 4, y - 4, w + 8, h + 8]; }
      else U.dbl = null;
      /* GD VÒNG 20 (C5): bỏ chữ 'Gems doubled!' (đè khung UP NEXT); ô kim cương tự đếm lên số nhân đôi + huy hiệu x2 */
      { const x = 88, y = 512, w = 210, h = 72; solid3(x, y, w, h, 22, '#c87af0', '#6a2aa8'); shareIcon(x + 30, y + h / 2); txt3('SHARE', x + 128, y + 26, 24, '#fff', 'center', 124); txt3('Invite a friend', x + 128, y + 52, 16, '#f0dcff', 'center', 132); U.share = [x - 4, y - 4, w + 8, h + 8]; }
    } else {
      U.dbl = null; U.share = null;
      if (!S.revived && adsOk() && S.wave >= 1) { const x = 950, y = 462, w = 250, h = 84, p = 0.5 + 0.5 * Math.sin(vt * 4); ctx.globalCompositeOperation = 'lighter'; glow('red', x + w / 2, y + h / 2, 130 + 10 * p, 0.35); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        solid3(x, y, w, h, 24, '#ff6a8a', '#c8203a'); adTag(x + 28, y + h / 2); heartI(x + 66, y + h / 2 + 2, 14); txt3('+3 HEARTS', x + 166, y + 30, 26, '#fff', 'center', 140); txt3('Watch ad, keep going', x + 166, y + 60, 16, '#ffe0e8', 'center', 140); U.rev = [x - 4, y - 4, w + 8, h + 8]; }
      else U.rev = null;
      if (S.wave >= 1) drawGoldBtn(); else U.gold = null;
    }
    if (S.win) U.gold = null;
  }
  function shareIcon(x, y) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y - 11); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y + 11); ctx.stroke(); ctx.fillStyle = '#fff'; for (const [a, b] of [[-11, 0], [11, -11], [11, 11]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 6.5, 0, 7); ctx.fill(); } }
  function drawUnlockX() { const U = ui(); if (!UNLV || UNLV.t < 0.9 || (UNLV.auto && UNLV.t > 2.5)) { U.ushare = null; return; } const x = UNLV.auto ? W / 2 + 120 : W / 2 - 100, y = UNLV.auto ? 562 : 612, w = UNLV.auto ? 180 : 200, h = UNLV.auto ? 46 : 50; /* GD VÒNG 22 (C1): mở sau VICTORY thì nút nằm trong thẻ mở khoá, góc dưới phải */ solid3(x, y, w, h, 20, '#c87af0', '#6a2aa8'); shareIcon(x + 32, y + h / 2); txt3('SHARE', x + 118, y + h / 2 + 1, 22, '#fff', 'center', 120); U.ushare = [x - 4, y - 6, w + 8, h + 12]; }
  function drawAd() { G.adT += 1 / 60; ctx.fillStyle = 'rgba(0,0,0,.9)'; ctx.fillRect(-EX, 0, W + 2 * EX, H); txt3(G.env === 'test' ? 'AD (test mode)' : 'Advertisement', W / 2, H / 2 - 20, 34, '#fff'); txt3('The game is paused', W / 2, H / 2 + 26, 20, '#c8c0d8'); }
  function drawToast() { if (G.toastT <= 0) return; G.toastT -= 1 / 60; const a = Math.min(1, G.toastT * 3); ctx.globalAlpha = a; ctx.font = font(22); const wn = scene === 'end' && S && S.win && !G.open, w = Math.min(wn ? 300 : 900, ctx.measureText(G.toast).width + 56), x = (wn ? 1100 : W / 2) - w / 2, y = G.open ? 290 : scene === 'end' ? (S && S.win ? 168 : 6) : scene === 'play' ? (S && (S.cards || S.pause || (typeof nmOn === 'function' && nmOn())) ? 68 : 552) : 600; /* GD VÒNG 19 (C2): màn thua / kết Endless: toast lên mép trên (trên tiêu đề, không đè nút Sổ tay cam); trong trận khi có bảng PICK A REWARD, tạm dừng, NEW MONSTER: toast dưới HUD (không đè nút Reroll) */ /* GD VÒNG 18 (C4): toast không đè HUD: trong trận nằm trên khay thẻ (khay từ y 606), màn thắng nằm dưới thanh HUD, màn thua nằm dưới hai nút */ ctx.fillStyle = 'rgba(20,40,24,.94)'; rrp(ctx, x, y, w, 44, 22); ctx.fill(); ctx.strokeStyle = '#7dea6a'; ctx.lineWidth = 3; ctx.stroke(); txt3(G.toast, x + w / 2, y + 23, 22, '#e8ffe0', 'center', w - 30); /* GD VÒNG 20 (C5): màn thắng: toast ở cột phải dưới chữ VICTORY! (trên rương), không đè chữ, không đè sao */ ctx.globalAlpha = 1; }
  const _draw = window.draw;
  window.draw = function () {
    _draw();
    try {
      if (portrait()) return; ctx.setTransform(sc, 0, 0, sc, ox, oy); ctx.save(); ctx.beginPath(); ctx.rect(-EX - 1, 0, W + 2 * EX + 2, H); ctx.clip();
      const top = !codex && !HEROV && !SHOPV && !UNLV;
      if (top && scene === 'menu') drawMenuX(); else ui().gift = ui().goal = ui().tro = null;
      if (top && scene === 'end' && S) drawEndX(); else { ui().dbl = ui().rev = ui().share = ui().gold = null; }
      if (UNLV) drawUnlockX(); else ui().ushare = null;
      if (top && scene === 'end' && S && S.win && !G.dg && G.dgS !== S && S.endT > 3.2 && giftReady() && !reh() && !G.adOn) { G.dg = { t: 0 }; G.dgS = S; } /* 13/12: quà ngày hiện sau khi đếm sao xong */
      if (G.dg && (scene !== 'end' || !giftReady())) G.dg = null; if (G.dg) drawDG();
      if (G.open && scene === 'menu') { if (G.open.k === 'tro') drawTro(); else drawPanel(); } else if (G.open) G.open = null;
      if (scene === 'play' && S && S !== G.gS) { G.gS = S; S.gcH0 = S.hearts; if (G.goldNext && !reh()) { G.goldNext = 0; try { giveCard(rollCard(null, 1), false); banner('GOLDEN CARD!', '#ffe46a', 1.6); } catch (e) { lg('gold err ' + e.message); } } } // VÒNG 16: tim đầu trận (huy hiệu Perfect Defense); thẻ vàng xem quảng cáo
      drawToast(); if (G.adOn) drawAd();
      ctx.restore();
    } catch (e) { lg('draw err ' + e.message); try { ctx.restore(); } catch (e2) { } }
  };
  G.rects = () => { const U = ui(), o = {}; for (const k of ['gift', 'goal', 'tro', 'dbl', 'rev', 'share', 'ushare', 'gold']) if (U[k]) o[k] = U[k]; if (G.open && U.p) { o.close = U.p.close; o.claim = U.p.claim; o.m = U.p.m; o.bonus = U.p.bonus; } return o; };

  // ================= CHẠM (bắt trước handler chính) =================
  function tap(ev) {
    if (G.pass) { G.pass = false; return; }
    if (G.adOn) { ev.stopImmediatePropagation(); ev.preventDefault(); return; }
    if (portrait() || scene === 'load') return;
    const { x, y } = toLogic(ev), U = ui(); let eat = false;
    try { audioOn(); } catch (e) { }
    if (G.dg) { eat = true; if (G.dg.t > 0.45) { claimGift(); G.dg = null; } } /* 13/12: chạm đâu cũng nhận quà (trẻ không phải tìm nút) */
    else if (G.open && scene === 'menu') { eat = true; const P = U.p || {}; if (inR2(P.close, x, y)) G.open = null; else if (G.open.k === 'tro') { for (const m of P.m || []) if (inR2(m, x, y)) troClaim(m[4]); } else if (inR2(P.claim, x, y)) claimGift(); else if (inR2(P.bonus, x, y)) claimBonus(); else for (const m of P.m || []) if (inR2(m, x, y)) claimM(m[4]); }
    else if (UNLV && inR2(U.ushare, x, y)) { eat = true; share(); }
    else if (!codex && !HEROV && !SHOPV && !UNLV && scene === 'menu' && inR2(U.tro, x, y)) { eat = true; G.open = { t: 0, k: 'tro' }; beep(620, 0.08); for (const q of TRO) lazy('huy_' + q[0]); }
    else if (!codex && !HEROV && !SHOPV && !UNLV && scene === 'menu' && (inR2(U.gift, x, y) || inR2(U.goal, x, y))) { eat = true; G.open = (G.goalTro && inR2(U.goal, x, y)) ? { t: 0, k: 'tro' } : { t: 0 }; today(); beep(620, 0.08); }
    else if (!codex && !HEROV && !SHOPV && !UNLV && scene === 'end' && S && S.endT >= 0.9) {
      if (inR2(U.dbl, x, y)) { eat = true; ad('rewarded', ok => { if (ok) dbl(); else toast('Ad not available right now'); }); }
      else if (inR2(U.rev, x, y)) { eat = true; ad('rewarded', ok => { if (ok) revive(); else toast('Ad not available right now'); }); }
      else if (inR2(U.share, x, y)) { eat = true; share(); }
      else if (inR2(U.gold, x, y)) { eat = true; ad('rewarded', ok => { if (ok) { G.goldNext = 1; toast('Golden card ready: tap Try again!'); } else toast('Ad not available right now'); }); }
      else if ((inR2(UI.menu, x, y) || inR2(UI.again, x, y)) && adsOk() && performance.now() - G.lastMid >= MID_GAP) { // quảng cáo giữa màn: chỉ lúc chuyển màn
        eat = true; G.lastMid = performance.now(); const cx = ev.clientX, cy = ev.clientY;
        ad('midgame', () => { G.pass = true; try { cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true, cancelable: true, pointerId: 1, isPrimary: true })); } finally { G.pass = false; } });
      }
    }
    if (eat) { ev.stopImmediatePropagation(); ev.preventDefault(); G.ate = true; }
  }
  window.addEventListener('pointerdown', ev => { if (ev.target === cv) tap(ev); }, true);
  window.addEventListener('pointerup', ev => { if (ev.target === cv && (G.ate || G.adOn)) { G.ate = false; ev.stopImmediatePropagation(); } }, true);
  window.addEventListener('keydown', ev => { if (G.adOn) { ev.stopImmediatePropagation(); ev.preventDefault(); } else if (G.open && ev.key === 'Escape') { G.open = null; ev.stopImmediatePropagation(); } }, true);
  G.ad = ad; G.adTag = adTag; /* VÒNG 17: vo-tan.js (Endless) dùng chung quảng cáo thưởng */ G.share = share; G.revive = revive; G.claimGift = claimGift; G.today = today; G.mAdd = mAdd; G.nearGoals = nearGoals; G.adsOk = adsOk;
})();
