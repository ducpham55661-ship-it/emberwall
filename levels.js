'use strict';
// VÒNG 15, BỘ PHẬN THIẾT KẾ MÀN: 50 MÀN = 5 VÙNG x 10 màn + BẢN ĐỒ THẾ GIỚI.
// Tệp này nạp TRƯỚC script chính của index.html; mọi hàm ở đây chỉ chạy sau khi script chính đã chạy (dùng chung biến toàn cục: LEVELS, EN, MON, S, ctx, txt, btn...).
// Cách làm: 5 màn viết tay (LEVELS[0..4]) là MẪU của 5 vùng. Vào màn số gi (0..49) thì LEVELS[vùng] được thay bằng bản sinh cho màn đó (LV50.enter), mọi mã cũ đọc LEVELS[li] chạy như cũ.
// Về menu thì trả lại 5 màn gốc (thử thách ngày và máy tự chơi cũ không đổi). Màn 1 (gi 0) chính là màn 1 viết tay (có hướng dẫn).
window.LV50 = (function () {
  const ZONES = [
    { name: 'Sunset Courtyard', col: '#ffb04a', c2: '#8a3a1a', gl: 'fire', mon: 'imp', tip: 'Place heroes, star them up, build fences',
      titles: ['Gate Watch', 'Lantern Steps', 'Well Square', 'Banner Walk', 'Goblin Flood', 'Old Stables', 'Bell Tower', 'Market Road', 'Torch Bridge', 'Warlord Gate'] },
    { name: 'Whisper Woods', col: '#5ad07a', c2: '#1a5a34', gl: 'nature', mon: 'golem', tip: 'Elder Moss is tough: bring Fire',
      titles: ['Mossy Trail', 'Fern Hollow', 'Owl Glade', 'Root Bridge', 'Speed Rush', 'Twisted Oaks', 'Mushroom Ring', 'Sleeping Stones', 'Thorn Gate', 'Heart of Thorns'] },
    { name: 'Frostfang Rampart', col: '#6ab0ff', c2: '#243a8a', gl: 'ice', mon: 'yeti', tip: 'Yeti and flying bats: bring Storm and archers',
      titles: ['Snow Stairs', 'Icicle Wall', 'Frozen Yard', 'Howling Pass', 'Card Storm', 'Bat Cave Gate', 'Crystal Bridge', 'Glacier Keep', 'Frost Spire', 'Yeti Throne'] },
    { name: 'Ember Canyon', col: '#ff7a3a', c2: '#7a1e10', gl: 'fire', mon: 'trum4', tip: 'Moles dig under fences, lobbers throw rocks',
      titles: ['Ash Road', 'Cinder Steps', 'Lava Falls', 'Mole Tunnels', 'Gold Fever', 'Rock Rain', 'Smoke Ridge', 'Obsidian Gate', 'Fire Pit', 'Magma Core'] },
    { name: 'Storm Bastion', col: '#b08aff', c2: '#3a2470', gl: 'storm', mon: 'trum5', tip: 'Shamans heal, wreckers smash weapons',
      titles: ['Thunder Steps', 'Rain Wall', 'Shaman Fen', 'Bat Storm', 'Iron Horde', 'Wrecker Yard', 'Lightning Keep', 'Cloud Bridge', 'Storm Crown', 'Eye of the Storm'] },
  ];
  const STAR_REQ = [0, 18, 40, 64, 90]; // sao cần để mở màn đầu mỗi vùng (mỗi vùng tối đa 30 sao)
  const CHEST_EVERY = 10, CHEST_GEMS = 40; // rương sao: mỗi 10 sao một rương
  // ĐƯỜNG ĐỘ KHÓ trong một vùng (máu quái so với màn gốc của vùng): tăng đều, có màn THỞ (k = 3, 7) sau màn khó; k = 4 thử thách; k = 9 trùm
  const DIFF = [0.6, 0.68, 0.76, 0.7, 0.82, 0.86, 0.94, 0.8, 1.0, 1.0];
  // chỉnh riêng từng màn theo máy tự chơi (số màn 1-50: hệ số máu)
  const ADJ = { 4: 1.45, 5: 1.6, 6: 1.4, 7: 1.6, 8: 2, 9: 2.2, 10: 2.6, 12: 1.8, 13: 1.5, 14: 1.4, 20: 1.3, 22: 1.8, 23: 1.5, 24: 1.3, 25: 2.4, 30: 1.05, 32: 2.0, 34: 1.3, 37: 1.3, 40: 1.2, 42: 2.0, 43: 2.4, 44: 2.08, 46: 1.3, 47: 1.5, 50: 1.2 };
  const ZONE_K = [1, 1, 1, 1, 1]; // chỉnh theo máy tự chơi (xem doi/phong-ban/15-thiet-ke-man.md)
  const Z0_HP = [1, 1.6, 2.1, 1.9, 1.5, 2.6, 3.0, 2.7, 3.3, 3.2]; // vùng 1: máu so với màn 1 gốc (0,45): màn gốc rất dễ (lười thắng 100%)
  const WAVE_CUT = [3, 3, 2, 2, 1, 1, 1, 1, 0, 0], WAVE_CUT10 = [4, 4, 3, 3, 2, 2, 2, 2, 1, 0]; /* k = 7 màn thở: ngắn như k = 6 */ // màn đầu vùng ít đợt hơn (ngắn, dễ)
  const CNT = [0.8, 0.85, 0.9, 0.85, 1, 0.95, 1, 0.95, 1.05, 1];
  const CHAL = [
    { name: 'SWARM', tip: 'Huge swarm, but every monster is weak', cnt: 1.6, hp: 0.55 },
    { name: 'SPEED RUSH', tip: 'Monsters run fast. Gold drops +30%', spd: 1.3, gold: 1.3, hp: 0.8 },
    { name: 'CARD STORM', tip: 'Cards come twice as fast, monsters are tougher', cardT: 0.55, deck: 1.6, hp: 1.25 },
    { name: 'GOLD RUSH', tip: 'Double gold, faster monsters', gold: 2, spd: 1.2, hp: 1.0 },
    { name: 'IRON HORDE', tip: 'Shield monsters everywhere: hit hard', iron: 1, hp: 0.85 },
  ];
  const BOSS_MUL = [0.5, 0.85, 0.8, 0.8, 0.75];
  const BOSSV = ['ogrechief', 'thornogre', 'frostogre', 'magmaking', 'stormking'];
  const RUINS = [2, 6, 8]; // màn có TƯỜNG ĐỔ trên sân (vật cản chiếm ô, quái phải phá)
  let BASE = null, CUR = null, P = null, cam = 0, camV = 0, camTo = null, sel = -1, drag = null, CH = null, wheelT = 0;

  function init() {
    if (BASE) return; BASE = LEVELS.slice();
    const og = EN.ogre;
    // VÒNG 16 (thiết kế màn): 3 TRÙM HÌNH RIÊNG cho màn 10, 20, 30 (a/trum1-3 + _walk 4 khung + _dap, phòng hình tự duyệt vòng 16). Khoá trong (ogrechief...) giữ nguyên để lưu và bảng cân không đổi
    EN.ogrechief = Object.assign({}, og, { img: 'trum1', pose: 'trum1_dap', p2: 1, h: 196 });
    EN.thornogre = Object.assign({}, og, { img: 'trum2', pose: 'trum2_dap', el: 'nature', p2: 1, hp: 3200, h: 200 });
    EN.frostogre = Object.assign({}, og, { img: 'trum3', pose: 'trum3_dap', el: 'ice', p2: 1, hp: 3400, chill: 1, h: 200 });
    if (EN.trum4) EN.magmaking = Object.assign({}, EN.trum4, { img: 'trum4', p2: 1 });
    if (EN.trum5) EN.stormking = Object.assign({}, EN.trum5, { img: 'trum5', h: Math.round((EN.trum5.h || 206) * 1.5) }); // trùm cuối màn 50: to gấp 1,5, có pha 2 (p2 của trum5)
    MON.ogrechief = ['Boar Warlord', 'Boss: goblin chief on a war boar. Angry at half health!'];
    MON.thornogre = ['Thorn Treant', 'Boss of the woods (Nature): use Fire'];
    MON.frostogre = ['Yeti King', 'Boss of the rampart (Water): use Storm'];
    if (EN.magmaking) MON.magmaking = ['Magma Golem', 'Boss: angry at half health. Use Water'];
    if (EN.stormking) MON.stormking = ['Storm Ogre', 'Boss: angry at half health. Use Earth'];
    P = loadP();
  }
  function loadP() {
    let p = typeof BOT_MODE !== 'undefined' && BOT_MODE ? null : load('w50', {});
    if (!p || typeof p !== 'object' || !p.s || typeof p.s !== 'object') p = { s: {}, ch: 0, last: 0 };
    if (!p.mig && !(typeof BOT_MODE !== 'undefined' && BOT_MODE)) { // tiến độ cũ (5 màn): màn đã thắng = màn đầu vùng đó đã thắng
      const o = load('prog', {}); for (let z = 0; z < 5; z++) if (o[z] > 0 && !p.s[z * 10]) p.s[z * 10] = Math.min(3, o[z]); p.mig = 1; saveP(p);
    }
    return p;
  }
  function saveP(p) { if (typeof BOT_MODE !== 'undefined' && BOT_MODE) return; save('w50', p || P); }
  const kind = gi => gi % 10 === 9 ? 'boss' : gi % 10 === 4 ? 'chal' : 'norm';
  const starsOf = gi => (P && P.s[gi]) || 0, won = gi => starsOf(gi) > 0;
  const total = () => { let n = 0; for (const k in P.s) n += Math.min(3, P.s[k] || 0); return n; };
  const zoneStars = z => { let n = 0; for (let k = 0; k < 10; k++) n += starsOf(z * 10 + k); return n; };
  function open(gi) {
    if (gi <= 0) return true; if (typeof DEV !== 'undefined' && DEV && QS.has('all')) return true; if (won(gi)) return true;
    if (!won(gi - 1)) return false; if (gi % 10 === 0) return total() >= STAR_REQ[gi / 10]; return true;
  }
  const zoneOpen = z => open(z * 10);
  function frontier() { for (let g = 0; g < 50; g++) if (!won(g)) return open(g) ? g : g - 1; return 49; }

  // ======== SINH MÀN ========
  function cfg(gi) {
    const z = Math.floor(gi / 10), k = gi % 10, T = BASE[z]; if (gi === 0) return T;
    const C = Object.assign({}, T), Lb = T.waves.length, n = Math.max(4, Lb - (Lb >= 10 ? WAVE_CUT10 : WAVE_CUT)[k]), f = w => Math.min(n - 1, Math.max(0, Math.round(w * (n - 1) / (Lb - 1)))), f1 = w => Math.max(1, Math.round(w * n / Lb));
    const rmk = o => { if (!o) return o; const r = {}; for (const q in o) r[f(+q)] = o[q]; return r; };
    const ch = k === 4 ? CHAL[z] : null; let cnt = CNT[k] * (ch && ch.cnt || 1);
    C.waves = []; for (let i = 0; i < n; i++) { const p = n === 1 ? Lb - 1 : i * (Lb - 1) / (n - 1), a = Math.floor(p), b = Math.min(Lb - 1, a + 1), t = p - a; C.waves.push(Math.max(3, Math.round((T.waves[a] * (1 - t) + T.waves[b] * t) * cnt))); }
    if (T.raids) { C.raids = []; for (let i = 0; i < n; i++) C.raids.push(Math.max(0, T.raids[Math.round(i * (Lb - 1) / Math.max(1, n - 1))] - (k < 2 ? 1 : 0) + (k >= 6 && k !== 7 && i >= n - 3 ? 1 : 0))); }
    if (T.ease) { C.ease = []; for (let i = 0; i < n; i++) C.ease.push(T.ease[Math.round(i * (T.ease.length - 1) / Math.max(1, n - 1))]); }
    // quái mới của vùng mở DẦN: màn đầu vùng chỉ 1 loại mới, màn 3 hai loại, từ màn 4 đủ cả
    const intro = Object.entries(T.intro || {}).sort((a, b) => a[0] - b[0]).map(e => e[1]), nNew = k <= 1 ? 1 : k <= 2 ? 2 : 9, ban = intro.slice(nNew).filter(t => !(T.main && T.main[0] === t) && !(BASE[0].pool[t]));
    C.pool = {}; for (const t in T.pool) if (!ban.includes(t)) C.pool[t] = [f(T.pool[t][0]), T.pool[t][1] * (ch && ch.iron && t === 'shield' ? 4 : 1)];
    if (ch && ch.iron && EN.shield && !C.pool.shield) C.pool.shield = [0, 4];
    C.intro = {}; for (const q in T.intro || {}) if (!ban.includes(T.intro[q])) C.intro[f(+q)] = T.intro[q];
    if (z >= 2 && C.fly && ban.includes('bat')) C.fly = null; else if (T.fly) C.fly = [f(T.fly[0]), T.fly[1]];
    if (T.main) C.main = [T.main[0], f(T.main[1]), T.main[2], f(T.main[3]), T.main[4]];
    C.press = rmk(T.press); C.burst = rmk(T.burst); C.cap = rmk(T.cap);
    if (k < 2 && C.press) { const ks = Object.keys(C.press); if (ks.length > 1) delete C.press[ks[0]]; }
    C.roar = [...new Set((T.roar || []).map(f))]; C.flank = T.flank ? [...new Set(T.flank.map(f))] : T.flank;
    if (T.soft) { C.soft = {}; for (const t in T.soft) C.soft[t] = [f(T.soft[t][0]), f(T.soft[t][1]), T.soft[t][2]]; }
    if (T.hCap) { C.hCap = T.hCap.slice(); C.hCap[0] = f1(T.hCap[0]); C.hCap[1] = f1(T.hCap[1]); if (C.hCap.length > 4) C.hCap[4] = f1(T.hCap[4]); }
    if (T.upHp) { C.upHp = T.upHp.slice(); C.upHp[0] = f1(T.upHp[0]); }
    if (T.mix) C.mix = T.mix.filter(t => !ban.includes(t)); if (C.mix && C.mix.length < 2) C.mix = null;
    let hp = z === 0 ? Z0_HP[k] : DIFF[k] * ZONE_K[z]; if (ch) hp *= ch.hp || 1;
    hp *= ADJ[gi + 1] || 1; C.hpMul = T.hpMul * hp; C.seedK = gi * 17;
    if (z === 0 && k >= 3) { C.mercy = k >= 8 ? 2 : k >= 5 ? 3 : 4; C.hCap = [1, n, 5, 4]; C.bossMul = (T.bossMul || 0.12) + 0.025 * k; } // vùng 1 từ màn 4: bớt nương tay (màn gốc nương rất nhiều cho người mới)
    if (k === 9) { C.boss = EN[BOSSV[z]] ? BOSSV[z] : T.boss; C.bossMul = BOSS_MUL[z]; C.bossRest = Math.max(T.bossRest || 0, 5); if (z === 0) { C.bossLoss = 3; C.bossMul = 2.0; } }
    else if (z === 0) { C.boss = T.boss; } // vùng 1: ogre nhỏ cuối màn như màn 1 gốc
    else C.boss = null;
    if (ch) { if (ch.cardT) C.cardT = T.cardT * ch.cardT; if (ch.deck) C.deck = Math.round(T.deck * ch.deck); }
    C.deck = Math.max(12, Math.round((C.deck || T.deck) * (0.6 + 0.4 * n / Lb)));
    C.name = T.name; C.gi = gi; C.title = ZONES[z].titles[k]; C.rule = ch; C.ruins = z > 0 && RUINS.includes(k) ? 2 + (k === 8 ? 1 : 0) : 0;
    return C;
  }
  function enter(gi) { init(); gi = Math.max(0, Math.min(49, gi | 0)); const z = Math.floor(gi / 10); restore(); const C = cfg(gi); LEVELS[z] = C; CUR = { gi, z, cfg: C }; if (C.boss && EN[C.boss] && EN[C.boss].pose) { lazy(EN[C.boss].pose); if (EN[C.boss].pose2) lazy(EN[C.boss].pose2); } /* VÒNG 16: nạp sẵn khung đập của trùm */ if (P) { P.last = gi; saveP(); } return z; }
  function restore() { if (!BASE) return; for (let i = 0; i < BASE.length; i++) LEVELS[i] = BASE[i]; }
  const cur = () => CUR && LEVELS[CUR.z] === CUR.cfg ? CUR : null;

  // ======== MÓC VÀO TRẬN ========
  function onStart(St) {
    const c = cur(); if (!c || !St || St.day || St.li !== c.z) return; const C = c.cfg; St.gi = c.gi;
    if (C.rule) { St.spdMul *= C.rule.spd || 1; St.goldMul *= C.rule.gold || 1; }
    if (C.ruins) { // tường đổ: rào cũ đặt sẵn ở nửa phải sân, chiếm ô, quái phải phá mới qua
      const rs = [1, 3, 5, 2, 4].map(r => Math.min(L.rows - 2, r)), cs = [8, 9, 7]; let sd = c.gi * 7 + 3;
      for (let i = 0; i < C.ruins; i++) { const r = rs[(sd + i * 2) % rs.length], cc = cs[i % cs.length]; sd += 5; try { if (canPlaceFence(cc, r)) { const u = addUnit('fence', null, cc, r, false); u.ruin = 1; } } catch (e) { } }
    }
    if (typeof NOFX !== 'undefined' && !NOFX && !St.tut) {
      banner('LEVEL ' + (c.gi + 1) + ': ' + C.title.toUpperCase(), ZONES[c.z].col, 4);
      if (C.rule) { banner('CHALLENGE: ' + C.rule.name, '#e8b0ff', 4); text(W / 2, 200, C.rule.tip, '#f0dcff', 24, 6); }
      else if (c.gi % 10 === 9) banner('BOSS LEVEL', '#ff8a6a', 2.4);
      else if (C.ruins) text(W / 2, 200, 'Old walls block some tiles', '#ffe8c8', 22, 3.5);
    }
  }
  function onEnd(win) { const c = cur(); if (!c || !S || S.day) return; if (win) { P.s[c.gi] = Math.max(starsOf(c.gi), S.starsWon || 1); saveP(); } }
  const isWon = () => { const c = cur(); return c ? won(c.gi) : false; };
  function hasNext() { const c = cur(); return !!c && c.gi < 49 && open(c.gi + 1); }
  function again(next) { const c = cur(); if (!c) return; const gi = next ? c.gi + 1 : c.gi; if (!open(gi)) { openMap(gi); return; } go(gi); }
  function go(gi) { const z = enter(gi); beep(520, 0.1); enterLevel(z); }
  const pick = () => { const c = cur(); return !!c && c.gi >= 3; }; // vùng 1 từ màn 4: được chọn đội (tướng mới mở dùng được ngay)
  function tease() { // dòng hé lộ màn sau (giao diện dùng ở màn thắng)
    const c = cur(); if (!c) return ''; const g = c.gi + 1; if (g >= 50) return 'You beat every level!';
    if (g % 10 === 0 && !open(g)) return 'Zone ' + (g / 10 + 1) + ' opens at ' + STAR_REQ[g / 10] + ' stars (you have ' + total() + ')';
    const nm = newMons(g); if (g % 10 === 9) return 'Next: BOSS ' + (MON[cfgBoss(g)] || ['?'])[0] + '!';
    if (g % 10 === 4) return 'Next: CHALLENGE ' + CHAL[Math.floor(g / 10)].name; if (nm.length) return 'Next: NEW monster ' + (MON[nm[0]] || [nm[0]])[0] + '!';
    return 'Next: Level ' + (g + 1) + ' ' + ZONES[Math.floor(g / 10)].titles[g % 10];
  }
  const cfgBoss = g => BOSSV[Math.floor(g / 10)];
  const monsOf = gi => { const C = gi === 0 ? BASE[0] : cfg(gi), s = new Set(Object.keys(C.pool)); for (const q in C.intro || {}) s.add(C.intro[q]); if (C.main) s.add(C.main[0]); if (C.fly) s.add('bat'); if (C.boss) s.add(C.boss); return [...s].filter(t => EN[t] && MON[t]); };
  const NEWC = {}; function newMons(gi) { if (NEWC[gi]) return NEWC[gi]; const seen = new Set(); for (let g = 0; g < gi; g++) for (const t of monsOf(g)) seen.add(t); return NEWC[gi] = monsOf(gi).filter(t => !seen.has(t) && t !== 'chest'); }

  // ======== BẢN ĐỒ THẾ GIỚI (VÒNG 16: nền a/ban_do.webp 2400x800 phóng 1,6 lần, nút màn nằm TRÊN ĐƯỜNG ĐẤT của ảnh) ========
  // ROAD: tâm con đường trong ảnh ban_do (toạ độ ảnh gốc), dò bằng màu đất rồi chỉnh tay. Mỗi vùng 480 px ảnh = 768 px bản đồ; 10 nút mỗi vùng rải đều theo chiều dài đường.
  const MS = 1.6, MOY = -273, ZWS = 480 * MS, MAPW = 2400 * MS;
  const ROAD = [[0, 441], [40, 447], [100, 444], [140, 432], [180, 418], [220, 392], [260, 376], [300, 374], [340, 372], [380, 384], [420, 425], [440, 453], [480, 491], [520, 502], [560, 497], [600, 498], [620, 494], [650, 460], [670, 410], [700, 372], [740, 367], [800, 362], [840, 372], [880, 400], [920, 443], [960, 461], [1020, 460], [1080, 454], [1110, 420], [1140, 357], [1200, 339], [1260, 333], [1320, 339], [1360, 355], [1390, 400], [1420, 446], [1480, 463], [1560, 458], [1620, 434], [1645, 380], [1680, 340], [1720, 345], [1760, 375], [1800, 420], [1850, 450], [1900, 454], [1960, 480], [2000, 478], [2060, 470], [2090, 440], [2120, 398], [2160, 381], [2200, 380], [2260, 385], [2320, 390], [2400, 390]];
  let RP = null, CUM = null, NODES = null, snapP = false, wAcc = 0, wLock = 0;
  function ptAt(s) { let i = 0; while (i < CUM.length - 2 && CUM[i + 1] < s) i++; const t = clamp((s - CUM[i]) / Math.max(1e-6, CUM[i + 1] - CUM[i]), 0, 1); return [RP[i][0] + (RP[i + 1][0] - RP[i][0]) * t, RP[i][1] + (RP[i + 1][1] - RP[i][1]) * t]; }
  function roadInit() {
    if (NODES) return; RP = ROAD.map(p => [p[0] * MS, p[1] * MS + MOY]); CUM = [0]; for (let i = 1; i < RP.length; i++) CUM.push(CUM[i - 1] + Math.hypot(RP[i][0] - RP[i - 1][0], RP[i][1] - RP[i - 1][1]));
    const sAtX = X => { for (let i = 0; i < RP.length - 1; i++) if (X <= RP[i + 1][0]) return CUM[i] + (X - RP[i][0]) / (RP[i + 1][0] - RP[i][0]) * (CUM[i + 1] - CUM[i]); return CUM[CUM.length - 1]; };
    NODES = []; for (let z = 0; z < 5; z++) { const a = sAtX((z * 480 + 40) * MS), b = sAtX((z * 480 + 440) * MS); for (let k = 0; k < 10; k++) { const s = a + (b - a) * k / 9, p = ptAt(s); NODES.push([p[0], p[1], s]); } }
  }
  function nodePos(gi) { roadInit(); return NODES[gi]; }
  const camMin = () => EX, camMax = () => Math.max(EX, MAPW - W - EX), clampC = v => clamp(v, camMin(), camMax());
  const zoneOfCam = c => { let best = 0; for (let z = 1; z < 5; z++) if (Math.abs(zoneCam(z) - c) < Math.abs(zoneCam(best) - c)) best = z; return best; }, zoneCam = z => clampC((clamp(z, 0, 4) + 0.5) * ZWS - W / 2);
  function stepZone(d) { const base = camTo != null ? camTo : cam; camV = 0; snapP = false; camTo = zoneCam(zoneOfCam(base) + d); beep(480, 0.03); }
  const MAP_IMG = ['ban_do', 'nut_man', 'nut_man_khoa', 'bt_map', 'leo', 'sao_nhanh', 'sao_pet', 'sao_2he', 'sao_vukhi', 'sao_tim', 'sao_it_up'];
  function openMap(gi) {
    init(); roadInit(); if (gi == null) gi = cur() ? CUR.gi : frontier(); restore(); gi = Math.max(0, Math.min(49, gi)); camTo = clampC(nodePos(gi)[0] - W / 2); if (scene !== 'map') cam = camTo; scene = 'map'; sel = -1; CH = null; snapP = false;
    for (const n of MAP_IMG) lazy(n); for (const b of BOSSV) if (EN[b]) lazy(EN[b].img || b); return 'map';
  }
  function openZone(z) { init(); const f = frontier(), gi = Math.floor(f / 10) === z ? f : z * 10; openMap(gi); }
  function draw() {
    init(); roadInit();
    if (!drag) { if (camTo != null) { cam += (camTo - cam) * 0.16; if (Math.abs(camTo - cam) < 1) { cam = camTo; camTo = null; } } else if (Math.abs(camV) > 0.6) { cam += camV; camV *= 0.9; } else if (snapP) { snapP = false; camV = 0; camTo = zoneCam(zoneOfCam(cam)); } } // thả tay: trôi theo đà rồi DỪNG ĐÚNG VÙNG (snap)
    cam = clampC(cam);
    ctx.fillStyle = '#120c1c'; ctx.fillRect(-EX, 0, W + 2 * EX, H);
    ctx.save(); ctx.translate(-cam, 0);
    const vx0 = cam - EX, vx1 = cam + W + EX, im = IMG.ban_do;
    if (im) ctx.drawImage(im, 0, MOY, MAPW, 800 * MS); // nền một tấm, trải hết bề ngang (không còn dải đen giữa các vùng)
    else for (let z = 0; z < 5; z++) { ctx.fillStyle = ZONES[z].c2; ctx.fillRect(z * ZWS, 0, ZWS, H); }
    { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(14,6,20,.78)'); g.addColorStop(0.24, 'rgba(14,6,20,.12)'); g.addColorStop(0.78, 'rgba(14,6,20,0)'); g.addColorStop(1, 'rgba(14,6,20,.6)'); ctx.fillStyle = g; ctx.fillRect(vx0, 0, vx1 - vx0, H); }
    for (let z = 0; z < 5; z++) if (!zoneOpen(z)) { const zx = z * ZWS; if (zx > vx1 || zx + ZWS < vx0) continue; const gg = ctx.createLinearGradient(zx - 40, 0, zx + 60, 0); gg.addColorStop(0, 'rgba(10,6,20,0)'); gg.addColorStop(1, 'rgba(10,6,20,.55)'); ctx.fillStyle = gg; ctx.fillRect(zx - 40, 0, 100, H); ctx.fillStyle = 'rgba(10,6,20,.55)'; ctx.fillRect(zx + 60, 0, ZWS - 60, H); }
    for (let z = 0; z < 5; z++) drawZoneHead(z, vx0, vx1);
    // vệt chấm trên con đường: phần đã qua màu vàng chạy
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let gi = 0; gi < 49; gi++) { const a = NODES[gi], b = NODES[gi + 1]; if (b[0] < vx0 - 60 || a[0] > vx1 + 60) continue; const pts = [[a[0], a[1]]]; for (let i = 0; i < RP.length; i++) if (CUM[i] > a[2] && CUM[i] < b[2]) pts.push(RP[i]); pts.push([b[0], b[1]]);
      const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
      const w = won(gi); ctx.strokeStyle = 'rgba(60,30,10,.35)'; ctx.lineWidth = 12; ctx.setLineDash([3, 15]); ctx.lineDashOffset = w ? -vt * 18 : 0; path(); ctx.stroke();
      ctx.strokeStyle = w ? '#ffd24a' : 'rgba(255,248,230,.7)'; ctx.lineWidth = 7; path(); ctx.stroke(); ctx.setLineDash([]); }
    ctx.lineCap = 'butt';
    const fr = frontier(); UI.wm = [];
    for (let gi = 0; gi < 50; gi++) { const [x, y] = NODES[gi]; if (x < vx0 - 90 || x > vx1 + 90) continue; drawNode(gi, x, y, gi === fr); UI.wm.push([gi, x - cam, y]); } for (const f of NODE_LAB) f(); NODE_LAB.length = 0;
    ctx.restore();
    drawTop(); if (sel >= 0) drawPanel(sel); else drawHint(fr);
    for (const s of [-1, 1]) { const ax = s < 0 ? 30 - EX : W - 30 + EX, can = s < 0 ? cam > camMin() + 2 : cam < camMax() - 2; if (!can || sel >= 0) continue; ctx.globalAlpha = 0.85; ctx.fillStyle = 'rgba(16,6,18,.72)'; ctx.beginPath(); ctx.arc(ax, 380, 26, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffe8c8'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(ax - 5 * s, 367); ctx.lineTo(ax + 7 * s, 380); ctx.lineTo(ax - 5 * s, 393); ctx.stroke(); ctx.globalAlpha = 1; }
    if (CH) drawChest();
  }
  // TÊN VÙNG + SAO: hộp DÍNH trong khung nhìn (vùng chỉ lộ một phần thì hộp trượt theo, không bị cắt ở mép)
  function drawZoneHead(z, vx0, vx1) {
    const Z = ZONES[z], zo = zoneOpen(z), x0 = z * ZWS, bw = Math.min(560, W + 2 * EX - 40), bh = MINZ ? 88 : 68, by = 88;
    if (x0 > vx1 || x0 + ZWS < vx0) return; const hx = Math.min(x0 + ZWS - bw - 16, Math.max(x0 + 16, vx0 + 14)); // dính trong khung nhìn nhưng không ra ngoài vùng của nó
    if (hx < vx0 + 4 || hx + bw > vx1 - 4) return; // hộp bị mép màn hình cắt thì không vẽ (vùng chỉ lộ một mẩu)
    ctx.fillStyle = 'rgba(16,6,22,.76)'; rrp(ctx, hx, by, bw, bh, 16); ctx.fill(); ctx.strokeStyle = Z.col; ctx.globalAlpha = 0.7; ctx.lineWidth = 2.5; ctx.stroke(); ctx.globalAlpha = 1;
    const y1 = by + (MINZ ? 23 : 21), y2 = by + bh - (MINZ ? 22 : 18);
    txt('ZONE ' + (z + 1), hx + 14, y1, 20, Z.col, 'left'); const zw = ctx.measureText('ZONE ' + (z + 1)).width;
    txt(zoneStars(z) + '/30', hx + bw - 14, y1, 22, '#ffe46a', 'right', undefined, 80); const sw = ctx.measureText(zoneStars(z) + '/30').width; starIcon(hx + bw - 30 - Math.min(80, sw), y1, 12, '#ffd93a');
    txt(Z.name, hx + 26 + zw, y1, 26, '#fff', 'left', undefined, Math.max(60, bw - zw - Math.min(80, sw) - 84));
    if (zo) txt(Z.tip, hx + 14, y2, 17, '#e8dcc8', 'left', undefined, bw - 28);
    else { lockIcon(hx + 28, y2 + 3, 0.75); txt('Need ' + STAR_REQ[z] + ' stars and beat level ' + (z * 10), hx + 50, y2, 18, '#fff', 'left', undefined, bw - 64); }
  }
  function starIcon(x, y, r, c) { starPath(ctx, x, y, r); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3a1c10'; ctx.stroke(); }
  function lockIcon(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = '#e8e0f0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -8, 9, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#ffd86a'; ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 2.5; rrp(ctx, -14, -8, 28, 22, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2a1410'; ctx.beginPath(); ctx.arc(0, 2, 3.5, 0, 7); ctx.fill(); ctx.restore(); }
  function pill(s, x, yc, w, bg) { const ph = MINZ ? 30 : 24; ctx.fillStyle = bg; rrp(ctx, x - w / 2, yc - ph / 2, w, ph, ph / 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); txt(s, x, yc + 1, 15, '#fff', 'center', 0, w - 12); return ph; }
  const NODE_LAB = []; function drawNode(gi, x, y, isCur) {
    const z = Math.floor(gi / 10), kd = kind(gi), op = open(gi), st = starsOf(gi), Z = ZONES[z], r = kd === 'boss' ? 40 : 30, p = 0.5 + 0.5 * Math.sin(vt * 4 + gi);
    if (isCur && op) { ctx.globalCompositeOperation = 'lighter'; glow('gold', x, y, r * 2.2 + 8 * p, 0.45 + 0.25 * p); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (kd === 'boss') { const bi = (EN[BOSSV[z]] && EN[BOSSV[z]].img) || 'ogre', im = IMG[bi] || IMG.ogre; if (im) { const hh = Math.min(112, 116 * im.height / im.width), ww = hh * im.width / im.height, src = op ? im : (tinted(IMG[bi] ? bi : 'ogre', '_blk', '#0c0614', 1) || im); ctx.globalAlpha = op ? 1 : 0.85; ctx.drawImage(src, x - ww / 2, y - r - hh + 10 + (op ? Math.sin(vt * 2.5) * 3 : 0), ww, hh); ctx.globalAlpha = 1; } }
    ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.88, r * 1.1, r * 0.32, 0, 0, 7); ctx.fill();
    const nm = op ? 'nut_man' : 'nut_man_khoa', ni = IMG[nm], d = r * 2.36;
    if (ni) { const src = !op ? ni : kd === 'boss' ? (tinted(nm, '_boss', '#ff3a2a', 0.62, 'color') || ni) : kd === 'chal' ? (tinted(nm, '_chal', '#b44aff', 0.62, 'color') || ni) : ni; ctx.drawImage(src, x - d / 2, y - d / 2, d, d); if (sel === gi) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 7); ctx.stroke(); } }
    else { const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r), c1 = !op ? '#7a7280' : kd === 'chal' ? '#d88aff' : kd === 'boss' ? '#ff6a4a' : Z.col, c2 = !op ? '#3a343e' : kd === 'chal' ? '#5a2a8a' : kd === 'boss' ? '#6a1410' : Z.c2; g.addColorStop(0, '#fff'); g.addColorStop(0.25, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = sel === gi ? '#fff' : '#2a1410'; ctx.stroke(); if (!op) lockIcon(x, y + 4, 0.9); }
    if (kd === 'chal' && op) { ctx.strokeStyle = 'rgba(255,230,120,.9)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.lineDashOffset = vt * 20; ctx.beginPath(); ctx.arc(x, y, r + 8, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (op) txt('' + (gi + 1), x, y + 1, kd === 'boss' ? 30 : 24, '#fff', 'center', '#1a0c14');
    if (op && won(gi)) for (let q = 0; q < 3; q++) starIcon(x + (q - 1) * 21, y + r + 12 - (q === 1 ? 4 : 0), 10, q < st ? '#ffd93a' : '#4a3a44');
    if (kd === 'boss') txt('BOSS', x, y + r + (won(gi) ? 34 : 15), 18, '#ffb09a', 'center');
    // nhãn NEW / CHALLENGE: XẾP CHỒNG PHÍA TRÊN nút (không đè số), Leo đứng trên cùng
    NODE_LAB.push(() => { /* GD VÒNG 16 (C1): nhãn CHALLENGE / NEW và Leo vẽ ở LƯỢT SAU, trên mọi nút (trước: nút kế bên che mất chữ CHALLENGE) */ let top = y - r - 6;
    if (kd === 'chal') { const ph = pill('CHALLENGE', x, top - (MINZ ? 15 : 12), 112, '#7a2ab8'); top -= ph + 4; }
    if (kd !== 'boss' && op && !won(gi) && newMons(gi).length) { const ph = pill('NEW', x, top - (MINZ ? 15 : 12), 60, '#e8284a'); top -= ph + 4; }
    if (isCur && op && IMG.leo) { const bob = Math.abs(Math.sin(vt * 3.4)) * 6; if (kd === 'boss') drawImgH(ctx, 'leo', x - r - 34, y + r * 0.7 - bob, 74); else drawImgH(ctx, 'leo', x, top - bob, 72); } });
  }
  function drawTop() {
    ctx.fillStyle = 'rgba(16,6,18,.84)'; ctx.fillRect(-EX, 0, W + 2 * EX, 78); ctx.fillStyle = 'rgba(255,216,106,.35)'; ctx.fillRect(-EX, 77, W + 2 * EX, 2);
    btn(16, 12, 124, 56, '#8a7cff', '#5040c0'); txt('MENU', 78, 40, 24, '#fff', 'center', undefined, 108); UI.wmBack = [12, 6, 134, 68];
    const T = total(); starIcon(170, 40, 16, '#ffd93a'); txt(T + '/150', 192, 41, 24, '#ffe46a', 'left', undefined, 104);
    // rương sao: thanh tiến độ tới rương sau
    const can = Math.floor(T / CHEST_EVERY) > (P.ch || 0), nx = ((P.ch || 0) + 1) * CHEST_EVERY, bx = 306, ph = 0.5 + 0.5 * Math.sin(vt * 5);
    if (can) { ctx.globalCompositeOperation = 'lighter'; glow('gold', bx + 26, 40, 58 + 8 * ph, 0.5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    chestIcon(bx + 26, 42, 1 + (can ? 0.08 * ph : 0), can);
    if (can) { btn(bx + 58, 16, 200, 48, '#7dea6a', '#2f9a3a'); txt('OPEN CHEST!', bx + 158, 41, 22, '#fff', 'center', undefined, 184); UI.wmChest = [bx, 6, 266, 68]; }
    else { UI.wmChest = null; const k = clamp((T - (P.ch || 0) * CHEST_EVERY) / CHEST_EVERY, 0, 1), bw = 220; ctx.fillStyle = 'rgba(0,0,0,.5)'; rrp(ctx, bx + 58, 44, bw, 14, 7); ctx.fill(); ctx.fillStyle = '#ffd24a'; rrp(ctx, bx + 58, 44, Math.max(14, bw * k), 14, 7); ctx.fill(); txt('Star chest at ' + nx + ' stars', bx + 58, 25, 17, '#ffe8c8', 'left', undefined, bw); }
    txt('WORLD MAP', 680, 40, 28, '#ffd24a', 'center', '#3a0c0c', 170);
    // kim cương và SHOP TÁCH RIÊNG (số không dính chữ SHOP)
    { const gx = 790, gw = 150; ctx.fillStyle = 'rgba(0,0,0,.5)'; rrp(ctx, gx, 16, gw, 48, 24); ctx.fill(); ctx.strokeStyle = 'rgba(127,224,255,.7)'; ctx.lineWidth = 2; ctx.stroke(); if (typeof gemIcon === 'function') gemIcon(gx + 26, 40, 1.05); txt('' + (typeof GEMS !== 'undefined' ? GEMS : 0), gx + 48, 41, 24, '#c8f6ff', 'left', undefined, gw - 58); }
    btn(952, 12, 140, 56, '#4ac8ff', '#1a6aa8'); txt('SHOP', 1022, 40, 24, '#fff', 'center', undefined, 124); UI.wmShop = [786, 6, 310, 68];
    let rdy = false; try { rdy = HIDS.some(heroReady); } catch (e) { }
    btn(1104, 12, 160, 56, '#ffb04a', '#a8541a'); txt('HEROES', 1184, 40, 22, '#fff', 'center', undefined, 144); UI.wmHero = [1100, 6, 168, 68];
    if (rdy) { const r = 12 + 1.5 * ph; ctx.fillStyle = '#e8343a'; ctx.beginPath(); ctx.arc(1092, 18, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); txt('!', 1092, 19, 18, '#fff', 'center', 0); }
  }
  function chestIcon(x, y, s, gold) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.fillStyle = gold ? '#e8a23a' : '#a8743a'; ctx.strokeStyle = '#3a1c08'; ctx.lineWidth = 3; rrp(ctx, -22, -6, 44, 26, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = gold ? '#ffcf5a' : '#c8904a'; ctx.beginPath(); ctx.moveTo(-22, -6); ctx.quadraticCurveTo(0, -30, 22, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffe46a'; rrp(ctx, -5, -6, 10, 13, 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  function drawHint(fr) {
    const T = total(), msgs = []; const nxc = ((P.ch || 0) + 1) * CHEST_EVERY; if (T < nxc) msgs.push((nxc - T) + (nxc - T === 1 ? ' star' : ' stars') + ' to the next chest');
    const zN = Math.floor(fr / 10) + 1; if (zN < 5 && !zoneOpen(zN)) { const left = zN * 10 - 1 - fr; msgs.push(left > 0 ? 'Zone ' + (zN + 1) + ' in ' + left + (left === 1 ? ' level' : ' levels') : 'Zone ' + (zN + 1) + ' needs ' + STAR_REQ[zN] + ' stars'); }
    const y = 644, w = 860, x = W / 2 - w / 2; ctx.fillStyle = 'rgba(16,6,18,.8)'; rrp(ctx, x, y, w, 60, 20); ctx.fill(); ctx.strokeStyle = 'rgba(255,216,106,.45)'; ctx.lineWidth = 2; ctx.stroke();
    txt('Tap a level to play' + (msgs.length ? '   |   ' + msgs.join('   |   ') : ''), W / 2, y + 30, 22, '#ffe8c8', 'center', undefined, w - 30);
  }
  const S3IMG = { fast: 'sao_nhanh', pet: 'sao_pet', el2: 'sao_2he', wpn: 'sao_vukhi', last: 'sao_tim', pu: 'sao_it_up' };
  function star3Key(gi) { // điều kiện sao thứ 3 của màn (luật phòng logic: star3Of trong index.html), cùng số đợt như lúc vào trận
    if (gi <= 0 || typeof star3Of !== 'function') return null; try { let n = cfg(gi).waves.length; const q = typeof CAN50 !== 'undefined' && CAN50[gi + 1]; if (q && q[2] && n < q[2]) n = q[2]; return star3Of(gi, n); } catch (e) { return null; }
  }
  function drawPanel(gi) {
    const z = Math.floor(gi / 10), k = gi % 10, C = gi === 0 ? BASE[0] : cfg(gi), Z = ZONES[z], op = open(gi), x = 150, y = 470, w = 980, h = 236;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-EX, 0, W + 2 * EX, H);
    ctx.fillStyle = 'rgba(20,10,28,.95)'; rrp(ctx, x, y, w, h, 24); ctx.fill(); ctx.strokeStyle = Z.col; ctx.lineWidth = 4; ctx.stroke();
    txt('LEVEL ' + (gi + 1), x + 30, y + 30, 24, Z.col, 'left', undefined, 420); txt(Z.titles[k], x + 30, y + 68, 34, '#fff', 'left', undefined, 420);
    const tw = typeof TWIST !== 'undefined' && typeof TWIST_TXT !== 'undefined' ? TWIST_TXT[TWIST[gi + 1] || (C.ruins ? 'ruins' : '')] : null;
    const tag = k === 9 ? ['BOSS: ' + ((MON[BOSSV[z]] || [''])[0]).toUpperCase(), '#ff7a5a'] : k === 4 ? ['CHALLENGE: ' + CHAL[z].name, '#e8a0ff'] : tw ? [tw[0], tw[2]] : null;
    if (tag) txt(tag[0], x + 30, y + 106, 21, tag[1], 'left', undefined, 420);
    txt(k === 4 ? CHAL[z].tip : k === 9 ? (MON[BOSSV[z]] || ['', ''])[1] : tw ? tw[1] : Z.tip, x + 30, y + (tag ? 140 : 108), 19, '#e8dcc8', 'left', undefined, 430);
    for (let q = 0; q < 3; q++) starIcon(x + 44 + q * 36, y + 196, 15, q < starsOf(gi) ? '#ffd93a' : '#4a3a44');
    const s3 = star3Key(gi);
    if (s3 && typeof STAR3 !== 'undefined' && STAR3[s3]) { const si = IMG[S3IMG[s3]]; if (si) ctx.drawImage(si, x + 150, y + 176, 40, 40); else if (S3IMG[s3]) lazy(S3IMG[s3]); txt(STAR3[s3][0], x + 198, y + 197, 18, '#ffe8a0', 'left', undefined, 262); }
    else txt(won(gi) ? 'Replay for more stars' : 'Win to earn stars', x + 160, y + 197, 18, won(gi) ? '#c8ffb8' : '#ffe46a', 'left', undefined, 290);
    // quái của màn: ô 68x80, nhãn NEW nằm TRONG đầu ô (không đè chữ Monsters)
    const ms = monsOf(gi).filter(t => t !== 'chest').slice(0, 8), nw = newMons(gi), mx0 = x + 480; txt('Monsters', mx0, y + 26, 20, '#d8d0e8', 'left', undefined, 300);
    ms.forEach((t, i) => { const im = IMG[(EN[t].img || t)] || null, bx = mx0 + (i % 4) * 78, by = y + 48 + Math.floor(i / 4) * 88, seen = typeof SEEN === 'undefined' || SEEN[t] || won(gi), isN = nw.includes(t); ctx.fillStyle = isN ? 'rgba(255,58,90,.16)' : 'rgba(255,255,255,.07)'; rrp(ctx, bx, by, 68, 80, 12); ctx.fill();
      if (im) { const hh = EN[t].boss ? 58 : 52, ww = Math.min(66, hh * im.width / im.height), h2 = ww * im.height / im.width, src = seen ? im : (tinted(EN[t].img || t, '_blk', '#0c0614', 1) || im); ctx.drawImage(src, bx + 34 - ww / 2, by + 76 - h2, ww, h2); } else { lazy(EN[t].img || t); txt('?', bx + 34, by + 46, 30, '#fff'); }
      if (isN) { ctx.fillStyle = '#ff3a5a'; rrp(ctx, bx + 8, by + 3, 52, 19, 9); ctx.fill(); txt('NEW', bx + 34, by + 13, 13, '#fff', 'center', 0, 46); } });
    txt(won(gi) ? 'Replay for more stars' : 'First win: x2 gems', x + w - 105, y + h - 116, 17, won(gi) ? '#c8ffb8' : '#ffe46a', 'center', undefined, 176);
    if (op) { btn(x + w - 190, y + h - 96, 170, 80, '#7dea6a', '#2f9a3a'); txt('PLAY', x + w - 105, y + h - 56, 38, '#fff', 'center', undefined, 150); UI.wmPlay = [x + w - 190, y + h - 96, 170, 80]; }
    else { UI.wmPlay = null; lockIcon(x + w - 160, y + h - 56, 1.1); txt(gi % 10 === 0 && won(gi - 1) ? 'Need ' + STAR_REQ[z] + ' stars' : 'Beat level ' + gi, x + w - 134, y + h - 58, 20, '#e8e0f0', 'left', undefined, 122); }
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x + w - 30, y + 30, 22, 0, 7); ctx.fill(); txt('X', x + w - 30, y + 31, 22, '#fff'); UI.wmX = [x + w - 58, y + 2, 56, 56]; UI.wmPanel = [x, y, w, h];
  }
  function drawChest() {
    const t = (CH.t += 1 / 60); ctx.fillStyle = 'rgba(8,4,14,' + Math.min(0.8, t * 3) + ')'; ctx.fillRect(-EX, 0, W + 2 * EX, H);
    ctx.globalCompositeOperation = 'lighter'; glow('gold', W / 2, 300, 240 + 20 * Math.sin(vt * 3), 0.6); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    txt('STAR CHEST!', W / 2, 130, 56, '#ffd24a', 'center', '#3a0c0c'); chestIcon(W / 2 - 170, 330, 3 + Math.sin(vt * 6) * 0.06, true);
    if (typeof gemIcon === 'function') gemIcon(W / 2 + 10, 280, 2); txt('+' + CH.gems, W / 2 + 50, 282, 40, '#c8f6ff', 'left');
    if (CH.id && HERO[CH.id]) { drawImgH(ctx, CH.id, W / 2 + 250, 420, 190); txt('+' + CH.n + ' ' + HERO[CH.id].name + ' shards', W / 2 + 10, 360, 30, '#ffe46a', 'left'); }
    if (t > 0.8) txt('Tap to continue', W / 2, 560, 26, '#fff');
  }
  function claim() {
    P.ch = (P.ch || 0) + 1; saveP(); let id = null, n = 0; try { id = pickPackHero(); n = PACK_N[TIER[id] || 0][1] + 1; shardsAdd(id, n); lazy(id); } catch (e) { id = null; }
    try { gemsAdd(CHEST_GEMS); } catch (e) { } CH = { t: 0, gems: CHEST_GEMS, id, n }; beep(660, 0.12); beep(880, 0.14, 0.1); beep(1180, 0.2, 0.2);
  }
  function tap(x, y) {
    if (CH) { if (CH.t > 0.8) CH = null; return; }
    if (inR(UI.wmBack, x, y)) { beep(420, 0.05); sel = -1; scene = 'menu'; return; }
    if (inR(UI.wmChest, x, y)) { claim(); return; }
    if (inR(UI.wmShop, x, y) && typeof shopOpen === 'function') { shopOpen(); return; }
    if (inR(UI.wmHero, x, y) && typeof heroesOpen === 'function') { heroesOpen(); return; }
    if (sel >= 0) { if (inR(UI.wmPlay, x, y)) { const g = sel; sel = -1; go(g); return; } if (inR(UI.wmX, x, y) || !inR(UI.wmPanel, x, y)) { sel = -1; beep(360, 0.04); } return; }
    if (x < 64 - EX && y > 300 && y < 460) { stepZone(-1); return; } if (x > W - 64 + EX && y > 300 && y < 460) { stepZone(1); return; }
    if (y > 82) { let best = -1, bd = 62; for (const [gi, nx, ny] of UI.wm || []) { const d = Math.hypot(x - nx, y - ny); if (d < bd) { bd = d; best = gi; } } if (best >= 0) { sel = best; beep(open(best) ? 620 : 200, 0.06); return; } }
  }
  const busy = () => typeof codex !== 'undefined' && (codex || HEROV || SHOPV || UNLV);
  function hook() {
    const c = document.getElementById('c'); if (!c || c.__lv50) return; c.__lv50 = 1;
    c.addEventListener('pointerdown', ev => { if (scene !== 'map' || busy() || portrait()) return; const p = toLogic(ev); drag = { x: p.x, y: p.y, c0: cam, moved: false, lx: p.x, t: performance.now() }; camTo = null; camV = 0; snapP = false; });
    c.addEventListener('pointermove', ev => { if (scene !== 'map' || !drag) return; const p = toLogic(ev); if (!drag.moved && Math.abs(p.x - drag.x) + Math.abs(p.y - drag.y) > 14) drag.moved = true; if (drag.moved && sel < 0 && !CH) { camV = drag.lx - p.x; cam = clampC(drag.c0 - (p.x - drag.x)); } drag.lx = p.x; });
    const up = ev => { if (scene !== 'map' || !drag) { drag = null; return; } const d = drag; drag = null; if (!d.moved) { const p = toLogic(ev); tap(p.x, p.y); } else if (sel < 0 && !CH) { camV = clamp(camV, -40, 40); snapP = true; } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { drag = null; snapP = true; });
    // bánh xe: mỗi lần cuộn đi ĐÚNG MỘT VÙNG (khoá 0,38 giây), không nhảy qua vùng
    c.addEventListener('wheel', ev => { if (scene !== 'map' || busy()) return; ev.preventDefault(); if (sel >= 0 || CH) return; const dv = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY, now = performance.now(); wAcc += dv; if (now < wLock) { wAcc = 0; wLock = now + 260; return; } /* cùng một lượt cuộn (sự kiện liên tiếp) thì vẫn khoá */ if (Math.abs(wAcc) >= 30) { stepZone(Math.sign(wAcc)); wAcc = 0; wLock = now + 380; } }, { passive: false });
    addEventListener('keydown', ev => { if (scene !== 'map' || busy()) return; if (ev.key === 'Escape') { if (CH) CH = null; else if (sel >= 0) sel = -1; else scene = 'menu'; } else if (ev.key === 'ArrowRight') stepZone(1); else if (ev.key === 'ArrowLeft') stepZone(-1); else if (ev.key === 'Enter' && sel >= 0 && open(sel)) { const g = sel; sel = -1; go(g); } });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', hook); else setTimeout(hook, 0);


  // ======== 5 THẺ VÙNG Ở MENU (thay 5 thẻ màn cũ, cùng chỗ, cùng cỡ) ========
  const ZBRI = {}; // 03/12: cân ĐỘ SÁNG ảnh 5 thẻ vùng về cùng một mức (ảnh tuyết vốn sáng hơn ảnh rừng, núi lửa)
  function zBri(bg, i) { const k = i + '|' + bg.src; if (ZBRI[k]) return ZBRI[k]; let v = 1.5; try { const c = document.createElement('canvas'); c.width = 32; c.height = 20; const g = c.getContext('2d'), kx = bg.width / W, ky = bg.height / H; g.drawImage(bg, 250 * kx, 110 * ky, 560 * kx, 360 * ky, 0, 0, 32, 20); const d = g.getImageData(0, 0, 32, 20).data; let L = 0; for (let q = 0; q < d.length; q += 4) L += 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]; L /= d.length / 4; v = Math.max(0.7, Math.min(3, 128 / Math.max(20, L))); } catch (e) {} return ZBRI[k] = +v.toFixed(2); }
  function menuCards() {
    init(); if (scene === 'menu') restore(); UI.lv = [];
    for (let i = 0; i < 5; i++) { const open1 = zoneOpen(i) || (typeof DEV !== 'undefined' && DEV && QS.has('all')), w = 184, x = 44 + i * 192, y = 468, h = 122, bg = IMG['bg' + (i + 1)] || (typeof lazy === 'function' && lazy('bg' + (i + 1))) || IMG['bg' + (i + 1) + '_toi'] || null, mon = ZONES[i].mon, mi = IMG[(EN[mon] && EN[mon].img) || mon] || IMG.goblin;
      btn(x, y, w, h, open1 ? ['#e8924a', '#4aa86a', '#5a9ae8', '#e8603a', '#9a72e8'][i] : '#6a6470', open1 ? ['#8a3a1a', '#1a5a34', '#243a8a', '#7a1e10', '#3a2470'][i] : '#3a343e');
      ctx.save(); rrp(ctx, x + 5, y + 5, w - 10, h - 10, 12); ctx.clip();
      if (bg) { const kx = bg.width / W, ky = bg.height / H; ctx.globalAlpha = 1; if ('filter' in ctx) ctx.filter = 'brightness(' + zBri(bg, i) + ') saturate(1.45) contrast(1.08)'; ctx.drawImage(bg, 250 * kx, 110 * ky, 560 * kx, 360 * ky, x + 5, y + 5, w - 10, h - 10); if ('filter' in ctx) ctx.filter = 'none'; ctx.globalAlpha = 1; } /* 03/12: HIỆN RÕ ẢNH VÙNG (cả vùng khoá) */
      { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(14,6,20,.6)'); g.addColorStop(0.42, 'rgba(14,6,20,' + (open1 ? 0 : 0.12) + ')'); g.addColorStop(0.66, 'rgba(14,6,20,' + (open1 ? 0 : 0.12) + ')'); g.addColorStop(1, 'rgba(14,6,20,.7)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
      if (mi) { const hh = 76, ww = hh * mi.width / mi.height, src = open1 ? mi : tinted((EN[mon] && EN[mon].img) || mon, '_blk', '#0c0614', 1) || mi; ctx.globalAlpha = open1 ? 1 : 0.75; ctx.drawImage(src, x + w - ww - 6, y + h - hh - 5 + (open1 ? Math.sin(vt * 3 + i) * 2 : 0), ww, hh); ctx.globalAlpha = 1; }
      ctx.restore();
      txt('ZONE ' + (i + 1), x + 14, y + 23, 20, open1 ? '#ffe46a' : '#c8c0d0', 'left'); txt(ZONES[i].name, x + 14, y + 51, 19, open1 ? '#fff' : '#c8c0d0', 'left', undefined, w - 26);
      if (open1) { starIcon(x + 30, y + 95, 15, '#ffd93a'); txt(zoneStars(i) + '/30', x + 52, y + 96, 22, '#fff', 'left'); }
      else { lockIcon(x + 32, y + 96, 1); txt(STAR_REQ[i] + ' stars', x + 56, y + 97, 20, '#e8e0f0', 'left'); }
      UI.lv.push(open1 ? [x, y, w, h] : null);
    }
    { // VÒNG 16: nút BẢN ĐỒ (a/bt_map) gắn trên thẻ vùng đang chơi: chạm thẻ là mở bản đồ thế giới
      const z = Math.floor(frontier() / 10), im = IMG.bt_map || lazy('bt_map'); if (im && UI.lv[z]) { const s = 62 + 3 * Math.sin(vt * 3), cx = 44 + z * 192 + 184 - 24, cy = 468 - 8; ctx.globalCompositeOperation = 'lighter'; glow('gold', cx, cy, 44, 0.35); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(im, cx - s / 2, cy - s / 2, s, s); }
    }
  }
  return { init, enter, restore, cfg, cur, onStart, onEnd, won: isWon, hasNext, again, pick, tease, open: z => z == null ? openMap() : openZone(z), openMap, draw, menuCards, newMons, monsOf, total, frontier, levelOpen: open, ZONES, CHAL, STAR_REQ, get P() { return P; }, setP: p => { P = p; }, get cam() { return cam; } };
})();
