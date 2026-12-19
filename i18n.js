'use strict';
// VÒNG 15, BỘ PHẬN ĐA NGÔN NGỮ: 9 thứ tiếng (en mặc định, es, pt, fr, de, ru, tr, id, vi).
// Cách làm: game vẽ mọi chữ bằng canvas (fillText / strokeText / measureText). Tệp này nạp TRƯỚC script chính và bọc 3 hàm đó:
//   chữ tiếng Anh đi vào -> tra bảng I18N_D[lang] -> vẽ chữ đã dịch. Tiếng Anh: KHÔNG bọc gì (0 tốn).
//   Tra theo thứ tự: nguyên câu -> khuôn (số thay bằng #, tên riêng thay bằng @) -> tách ": " / ". " / " | " rồi dịch từng phần.
//   Chữ dịch dài hơn chỗ của chữ Anh: thu nhỏ cho vừa (đo cả measureText nên nút, viên thuốc tự co giãn đúng), không tràn ô.
// Chọn tiếng: ?lang=xx > localStorage emw_lang > ngôn ngữ trình duyệt > en. Nút đổi tiếng: nút quả cầu trên menu (DOM, chỉ hiện ở menu).
(function () {
  const LANGS = ['en', 'es', 'pt', 'fr', 'de', 'ru', 'tr', 'id', 'vi'];
  const NATIVE = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', ru: 'Русский', tr: 'Türkçe', id: 'Bahasa Indonesia', vi: 'Tiếng Việt' };
  let lang = 'en';
  try {
    const q = (location.search.match(/[?&]lang=([a-z]{2})/) || [])[1];
    let s = null; try { s = localStorage.getItem('emw_lang'); } catch (e) { }
    if (q && LANGS.includes(q)) lang = q;
    else if (s && LANGS.includes(s)) lang = s;
    else { const nl = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']); for (const l of nl) { const p = String(l || '').slice(0, 2).toLowerCase(); if (LANGS.includes(p)) { lang = p; break; } } }
  } catch (e) { }
  const CAP = /[?&]i18ncap\b/.test(typeof location !== 'undefined' ? location.search : '');
  const I = window.I18N = { lang, LANGS, NATIVE, get D() { return window.I18N_D || {}; }, miss: new Set(), seen: new Set(), clamp: new Map(), set: setLang };
  try { document.documentElement.lang = lang; } catch (e) { }
  // Bảng dịch: chỉ tải tệp của tiếng đang chọn (i18n/<tiếng>.js, ~37 KB, nén còn ~12 KB); tiếng Anh không tải gì.
  // Đang dựng trang: document.write chèn ngay sau tệp này (chạy xong mới tới levels.js và script chính) nên khung đầu tiên đã có chữ dịch.
  if (lang !== 'en' && !(window.I18N_D && window.I18N_D[lang])) {
    try {
      const cs = document.currentScript, base = cs && cs.src ? cs.src.replace(/[^/]*$/, '') : '', src = base + 'i18n/' + lang + '.js';
      if (document.readyState === 'loading') document.write('<script src="' + src + '"><\/script>');
      else { const el = document.createElement('script'); el.src = src; el.onload = () => { try { I.reset(); } catch (e) { } }; document.head.appendChild(el); }
    } catch (e) { }
  }
  function setLang(l) { if (!LANGS.includes(l)) return; try { localStorage.setItem('emw_lang', l); } catch (e) { } try { const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString()); } catch (e) { location.reload(); } }

  // Tên riêng giữ nguyên (tướng, địa danh): thay bằng @ khi dò khuôn. Tên quái, vũ khí thì có trong bảng dịch (dịch nếu bảng có).
  const KEEP = ['Blaze Lion', 'Grove Huntress', 'Frost Seraph', 'Storm Phoenix', 'Thunder Doe', 'Thunder King', 'Mist Queen', 'Magma Lord', 'Stone Colossus', 'Tidehorn', 'Magnus', 'Talon', 'Ember', 'Flint', 'Frost', 'Hoot', 'Leo', 'Lynx', 'Pip', 'Pyra', 'Ram', 'Rhino', 'Sylva', 'Tusk', 'Vela', 'Zap', 'Emberwall', 'EMBERWALL', 'Cinder', 'Rowan', 'Opal', 'Bjorn', 'Sable', 'Bramble']; // VÒNG 16: tướng lô C giữ tên; VÒNG 20: lô D (Sable, Bramble)
  let NAMES = null, NAMERE = null, NAMEUP = null;
  function names() {
    if (NAMES) return NAMES;
    const set = new Set(KEEP);
    try { const Z = window.LV50 && window.LV50.ZONES; if (Z) for (const z of Z) { set.add(z.name); for (const t of z.titles || []) set.add(t); } } catch (e) { }
    // tên quái / vũ khí / chiêu có trong bảng dịch cũng thành @ (để câu "Drop it on Fire Wolf" ra "... @" rồi dịch tên riêng)
    for (const k of (window.I18N_NAMES || [])) set.add(k);
    NAMES = [...set].filter(n => n && n.length > 1).sort((a, b) => b.length - a.length);
    NAMERE = new RegExp('\\b(' + NAMES.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'gi'); // không phân biệt hoa thường: "BULL WRECKER" cũng là tên
    NAMEUP = new Map(NAMES.map(n => [n.toUpperCase(), n]));
    return NAMES;
  }

  const DONE = new Set(); // chữ đã là bản dịch: không tra lại
  const CACHE = new Map();
  function look(D, k) { const v = D[k]; return typeof v === 'string' ? v : null; }
  const LOWS = new Map(); // bảng tra không phân biệt hoa thường (theo từng tiếng)
  function low(D, k) { let m = LOWS.get(D); if (!m) { m = new Map(); for (const q in D) m.set(q.toLowerCase(), D[q]); LOWS.set(D, m); } const v = m.get(k.toLowerCase()); return v === undefined ? null : v; }
  const UP = v => v.toLocaleUpperCase(lang === 'tr' ? 'tr' : undefined);
  function core(s, D, depth) {
    let v = look(D, s); if (v != null) return v;
    if (/^[a-z]/.test(s)) { const v1 = look(D, cap1(s)); if (v1 != null) return lc1(v1); } // "use Storm!" -> bảng có "Use Storm!"
    const up = s.toUpperCase() === s && /[A-Z]/.test(s);
    { const v2 = low(D, s); if (v2 != null) return up ? UP(v2) : /^[a-z]/.test(s) ? lc1(v2) : v2; } // "TODAY'S MISSIONS", "ARCHER BOND: ...
    // khuôn: số -> #, tên -> @
    names();
    const nums = [], nms = [];
    let t = s.replace(/\d+(?:[.,]\d+)?/g, m => { nums.push(m); return '#'; });
    if (nums.length) { const t0 = t, v0 = look(D, t0) ?? low(D, t0); if (v0 != null && !/@/.test(v0)) { let i = 0; const r0 = v0.replace(/#/g, () => nums[i++] ?? ''); return up ? UP(r0) : r0; } } // VÒNG 20: khuôn chỉ có số tra TRƯỚC khi thay tên (chữ thường như "lightning" trùng tên riêng "Lightning" làm hỏng khuôn)
    if (NAMERE) t = t.replace(NAMERE, m => { nms.push(m); return '@'; });
    if (t !== s) {
      let tv = look(D, t);
      const bare = t.replace(/[@#]/g, ''), upT = !up && /[A-Z]{2}/.test(bare) && bare.toUpperCase() === bare; // "FUSED: Magma Lord": phần chữ viết hoa, tên viết thường
      if (tv == null) { const v3 = low(D, t); if (v3 != null) tv = (up || upT) ? UP(v3) : v3; }
      if (tv == null && nms.length && nms.length === 1 && t === '@') tv = null;
      if (tv != null) { let i = 0, j = 0; return tv.replace(/[#@]/g, c => c === '#' ? (nums[i++] ?? '') : nameTr(nms[j++] ?? '', D)); }
    }
    { const m = s.match(/^(.*?[A-Za-z].*?)(\s+[\d.,:/%x+\-\s]+[hms%]?)$/); if (m && depth < 2) { const a = tr1(m[1], D, depth + 1); if (a !== m[1]) return a + m[2]; } } // "Common 50%", "Shards 6 / 5": dịch phần chữ, giữ đuôi số
    { const m = s.match(/^(.*[A-Za-z])(\s*[!?]+)$/); if (m && depth < 3) { const a = core(m[1], D, depth + 1); if (a != null) return a + (lang === 'fr' ? ' ' + m[2].trim() : m[2]); } } // "METEOR SHOWER!" -> bảng có "Meteor Shower"
    if (depth < 2) for (const sep of [': ', '. ', ' | ', ' - ', '! ', ', ', ' (', ' · ']) {
      const ix = s.indexOf(sep); if (ix <= 0) continue;
      const a = s.slice(0, ix), b = s.slice(ix + sep.length);
      const b2 = sep === ' (' ? '(' + b : b, ta = part(a, D, depth + 1), tb = part(b2, D, depth + 1);
      if (ta != null && tb != null) return sep === ' (' ? ta + ' ' + tb : ta + sep + tb;
    }
    if (depth === 0 && /^\(.*\)$/.test(s)) { const m = tr1(s.slice(1, -1), D, 1); if (m !== s.slice(1, -1)) return '(' + m + ')'; }
    return null;
  }
  function part(x, D, depth) { // một mẩu khi tách câu: có bản dịch (kể cả bản dịch trùng tiếng Anh), không có chữ, hoặc là tên -> dùng được; không thì null
    const m = x.match(/^(\s*)([\s\S]*?)(\s*)$/), c = m[2];
    if (!/[A-Za-z]{2}/.test(c)) return x;
    if (isName(c)) return m[1] + nameTr(c, D) + m[3];
    const v = core(c, D, depth); return v == null ? null : m[1] + v + m[3];
  }
  function nameTr(n, D) { const nu = n.toUpperCase() === n, c = NAMEUP.get(n.toUpperCase()) || n, v = look(D, c); return v == null ? n : nu ? v.toLocaleUpperCase(lang === 'tr' ? 'tr' : undefined) : v; }
  function isName(s) { const t = s.trim(), u = t.toUpperCase(); return names().some(n => n === t || n.toUpperCase() === u); }
  function partOfDone(s) { for (const d of DONE) if (d.indexOf(s) >= 0) return true; return false; } // mẩu của câu đã dịch (cắt dòng) thì không phải thiếu
  const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  const lc1 = s => (lang === 'de' ? s : s.charAt(0).toLocaleLowerCase(lang) + s.slice(1)); // tiếng Đức: danh từ luôn viết hoa
  const titleCase = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
  function tr1(s, D, depth, up) {
    if (!s || !/[A-Za-z]{2}/.test(s)) return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); const c = m[2];
    let v = core(c, D, depth || 0);
    if (v == null && depth === 0) { if (!isName(c) && !partOfDone(c) && I.miss.size < 2000) I.miss.add(c); return s; }
    if (v == null) return s;
    if (up && v.toUpperCase() !== v) v = v.toLocaleUpperCase(lang === 'tr' ? 'tr' : undefined);
    return m[1] + v + m[3];
  }
  function tr(s) {
    if (lang === 'en' || typeof s !== 'string') return s;
    if (DONE.has(s)) return s;
    let v = CACHE.get(s); if (v !== undefined) return v;
    const D = I.D[lang] || {};
    v = tr1(s, D, 0);
    if (CACHE.size > 4000) CACHE.clear();
    CACHE.set(s, v); if (v !== s) { if (DONE.size > 4000) DONE.clear(); DONE.add(v); }
    return v;
  }
  I.tr = tr;
  I.reset = () => { CACHE.clear(); DONE.clear(); LOWS.clear(); I.miss.clear(); try { TXC.clear(); } catch (e) { } }; // bảng về muộn (trang đã dựng xong): xoá bộ nhớ đệm, kể cả ảnh chữ của game
  I.the = s => { const d = (window.I18N_D || {})[lang] || {}, v = d['~c ' + s.toLowerCase()] || d['~c ' + s]; if (v) DONE.add(v); return v || tr(s); }; // 19/12: chữ NGẮN riêng cho thẻ khay
  window.LT = tr; // dùng trong index.html khi phải dịch NGUYÊN câu trước khi cắt dòng

  const P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (CAP && P) { // ?i18ncap: ghi mọi chữ được vẽ (khuôn số) để biết còn thiếu gì
    const f0 = P.fillText; P.fillText = function (s, x, y, w) { if (typeof s === 'string' && /[A-Za-z]{2}/.test(s)) I.seen.add(s.replace(/\d+(?:[.,]\d+)?/g, '#')); return w === undefined ? f0.call(this, s, x, y) : f0.call(this, s, x, y, w); };
  }
  if (lang === 'en' || !P) return;

  // Phông: Fredoka không có chữ Kirin và dấu tiếng Việt -> dùng phông máy có đủ dấu (đậm) cho ru, vi
  if (lang === 'tr') { // Fredoka vẽ hỏng chữ Ş/ş (móc lệch, ăn mất dấu cách): bản Fredoka bỏ riêng hai chữ này, chúng lấy từ phông dự phòng
    try { const st = document.createElement('style'); st.textContent = "@font-face{font-family:FredokaTR;src:url(a/font/Fredoka.ttf) format('truetype');font-weight:300 700;font-display:swap;unicode-range:U+0000-015D,U+0160-0326,U+0328-FFFF}"; document.head.appendChild(st); document.fonts.load('700 20px FredokaTR', 'Aa'); } catch (e) { } // nạp ngay (cùng tệp Fredoka đã nạp: không tải thêm)
    const dsc = Object.getOwnPropertyDescriptor(P, 'font');
    if (dsc && dsc.set) { const FC = new Map(); Object.defineProperty(P, 'font', { configurable: true, enumerable: dsc.enumerable, get: dsc.get, set(v) { let r = FC.get(v); if (r === undefined) { r = String(v).replace(/Fredoka,/, 'FredokaTR,'); if (FC.size < 500) FC.set(v, r); } dsc.set.call(this, r); } }); }
  }
  if (lang === 'ru' || lang === 'vi') { // 19/12: phông tròn vui cùng kiểu Fredoka cho tiếng Việt (Itim) và chữ Nga (Pangolin); chữ số, chữ Latin của bản Nga vẫn Fredoka
    try { const ff = (n, f, u, x) => "@font-face{font-family:" + n + ";src:url(a/font/" + f + ")" + (f.endsWith('2') ? " format('woff2')" : '') + ";font-display:swap;" + (x || '') + "unicode-range:" + u + "}", st = document.createElement('style');
      st.textContent = lang === 'vi' ? ff('EmbSo', 'Fredoka.ttf', 'U+0025,U+002B,U+002F-0039', 'font-weight:300 700;') + ff('EmbChu', 'itim-latin.woff2', 'U+0000-00FF,U+2000-206F', 'size-adjust:117%;') + ff('EmbChu', 'itim-viet.woff2', 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB', 'size-adjust:117%;') : ff('EmbChu', 'pangolin-nga.woff2', 'U+0400-045F,U+0490-0491,U+2116', 'size-adjust:108%;');
      document.head.appendChild(st); const xong = () => { W.clear(); I.reset(); I.phong = (I.phong || 0) + 1; }; Promise.all([document.fonts.load('700 20px EmbChu', lang === 'vi' ? 'Aa ạưđ' : 'Жя'), document.fonts.load('700 20px EmbSo', '12')]).then(xong, xong); } catch (e) { }
    const dsc = Object.getOwnPropertyDescriptor(P, 'font');
    if (dsc && dsc.set) { const FC = new Map(); Object.defineProperty(P, 'font', { configurable: true, enumerable: dsc.enumerable, get: dsc.get, set(v) { let r = FC.get(v); if (r === undefined) { r = String(v).replace(/Fredoka,\s*'Trebuchet MS',/, (lang === 'vi' ? 'EmbSo,EmbChu,' : 'Fredoka,EmbChu,') + "'Segoe UI',Roboto,'Noto Sans','Helvetica Neue',Arial,").replace(/\bLilita,/, (lang === 'vi' ? 'EmbSo,EmbChu,' : 'Lilita,EmbChu,') + "'Segoe UI',Roboto,'Noto Sans',Arial,"); if (FC.size < 500) FC.set(v, r); } dsc.set.call(this, r); } }); }
  }

  const fT = P.fillText, sT = P.strokeText, mT = P.measureText;
  const W = new Map(); // font|en|tr -> [scale]
  function fit(ctx, s, t) { // trả hệ số thu nhỏ để chữ dịch không dài hơn chỗ của chữ Anh (cho phép dài hơn 18% hoặc 0,7 cỡ chữ)
    const k = ctx.font + '|' + s + '|' + t; let r = W.get(k);
    if (r === undefined) {
      const we = mT.call(ctx, s).width, wt = mT.call(ctx, t).width;
      const px = +((ctx.font.match(/(\d+(?:\.\d+)?)px/) || [])[1] || 20);
      const lim = Math.max(we * 1.22, we + px * 1.2); // chữ ngắn được dài thêm khoảng một chữ cái
      r = [wt > lim ? lim / wt : 1, wt];
      if (W.size > 3000) W.clear(); W.set(k, r);
      if (r[0] < 1) { const c = I.clamp.get(s); if (!c || c > r[0]) I.clamp.set(s, +r[0].toFixed(2)); }
    }
    return r;
  }
  let dailyT = -1e9; // nút "DAILY / REWARDS" vẽ hai dòng rời: dòng 2 vẽ NGAY sau dòng 1 thì dùng chữ dòng 2 riêng (tiếng có tính từ đứng sau: "PREMIOS / DIARIOS")
  function draw(fn, ctx, s, x, y, mw) {
    let t;
    if (s === 'DAILY') { dailyT = performance.now(); t = tr(s); }
    else if (s === 'REWARDS' && performance.now() - dailyT < 4) { const v = ((window.I18N_D || {})[lang] || {})['~daily2']; t = v ? UP(v) : tr(s); }
    else t = tr(s);
    if (t === s) return mw === undefined ? fn.call(ctx, s, x, y) : fn.call(ctx, s, x, y, mw);
    let k, wt, lim;
    if (mw !== undefined) { wt = mT.call(ctx, t).width; k = Math.min(1, mw / Math.max(1, wt)); lim = mw; } // game đã cho bề rộng ô: theo ô
    else { [k, wt] = fit(ctx, s, t); lim = wt * k; }
    if (k >= 0.8) return k >= 1 ? (mw === undefined ? fn.call(ctx, t, x, y) : fn.call(ctx, t, x, y, mw)) : fn.call(ctx, t, x, y, lim);
    // co nhiều: nhỏ cỡ chữ (giữ dáng chữ), phần còn lại ép ngang nhẹ
    const f = ctx.font, px = +((f.match(/(\d+(?:\.\d+)?)px/) || [])[1] || 0);
    if (!px) return fn.call(ctx, t, x, y, lim);
    dsetFont(ctx, f.replace(/(\d+(?:\.\d+)?)px/, (Math.max(8, px * k / 0.88)).toFixed(1) + 'px'));
    fn.call(ctx, t, x, y, lim); dsetFont(ctx, f);
  }
  const FD = Object.getOwnPropertyDescriptor(P, 'font');
  const dsetFont = (ctx, v) => { ctx.font = v; };
  P.fillText = function (s, x, y, mw) { return draw(fT, this, s, x, y, mw); };
  P.strokeText = function (s, x, y, mw) { return draw(sT, this, s, x, y, mw); };
  P.measureText = function (s) {
    const t = tr(s); if (t === s) return mT.call(this, s);
    const [k, wt] = fit(this, s, t), m = mT.call(this, t);
    if (k >= 1) return m;
    return { width: wt * k, actualBoundingBoxLeft: m.actualBoundingBoxLeft * k, actualBoundingBoxRight: m.actualBoundingBoxRight * k, actualBoundingBoxAscent: m.actualBoundingBoxAscent, actualBoundingBoxDescent: m.actualBoundingBoxDescent, fontBoundingBoxAscent: m.fontBoundingBoxAscent, fontBoundingBoxDescent: m.fontBoundingBoxDescent };
  };
})();

// Nút đổi tiếng (DOM, nằm trên canvas, chỉ hiện ở menu chính). Vị trí theo toạ độ game (__g.toClient) nên đúng ở mọi cỡ màn hình.
(function () {
  const I = window.I18N; if (!I || typeof document === 'undefined') return;
  const FLAG = { en: 'EN', es: 'ES', pt: 'PT', fr: 'FR', de: 'DE', ru: 'RU', tr: 'TR', id: 'ID', vi: 'VI' };
  let btn = null, panel = null;
  const stop = e => { e.stopPropagation(); };
  function mk() {
    btn = document.createElement('button');
    btn.setAttribute('aria-label', 'Language');
    btn.style.cssText = 'position:fixed;z-index:20;display:none;align-items:center;justify-content:center;gap:4px;padding:0;border:2px solid #f5c04a;border-radius:12px;background:rgba(36,18,28,.88);color:#ffe9a8;font:700 15px Fredoka,"Trebuchet MS",sans-serif;cursor:pointer;touch-action:manipulation;box-shadow:0 2px 6px rgba(0,0,0,.5)';
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19"/></svg><span>' + FLAG[I.lang] + '</span>';
    for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click']) btn.addEventListener(ev, stop);
    btn.addEventListener('click', e => { e.preventDefault(); open(); });
    document.body.appendChild(btn);
  }
  function open() {
    if (panel) { close(); return; }
    panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;inset:0;z-index:21;display:flex;align-items:center;justify-content:center;background:rgba(10,4,18,.72)';
    const box = document.createElement('div');
    box.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:14px;max-width:min(560px,94vw);background:#24121c;border:3px solid #f5c04a;border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.6)';
    for (const l of I.LANGS) {
      const b = document.createElement('button');
      b.textContent = I.NATIVE[l];
      b.style.cssText = 'min-height:44px;padding:6px 10px;border-radius:10px;border:2px solid ' + (l === I.lang ? '#7dea6a' : '#6b4a5a') + ';background:' + (l === I.lang ? '#2f6a2a' : '#3a2230') + ';color:#fff;font:700 16px "Segoe UI",Roboto,"Noto Sans",Arial,sans-serif;cursor:pointer;touch-action:manipulation;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
      b.addEventListener('click', e => { e.stopPropagation(); if (l === I.lang) close(); else I.set(l); });
      box.appendChild(b);
    }
    panel.appendChild(box);
    for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) panel.addEventListener(ev, stop);
    panel.addEventListener('click', e => { e.stopPropagation(); if (e.target === panel) close(); });
    document.body.appendChild(panel);
  }
  function close() { if (panel) { panel.remove(); panel = null; } }
  // vị trí: ngay dưới nút Sổ tay (góc trên trái menu, chỗ trống trên nền tường), toạ độ game 1280x720
  const R = [1, 74, 67, 40];
  let lastKey = '';
  function tick() {
    try {
      const g = window.__g; let ov = false; try { ov = !!(SHOPV || UNLV || HEROV) || !!(window.GC && GC.open); } catch (e) { } // lớp phủ (cửa hàng, tướng, quà ngày) đang mở: ẩn nút
      const on = !!(g && g.scene === 'menu' && !g.codex && !g.NM && !ov);
      if (!btn) { if (!document.body) return; mk(); }
      if (!on) { if (btn.style.display !== 'none') btn.style.display = 'none'; if (panel && g && g.scene !== 'menu') close(); return; }
      const a = g.toClient(R[0], R[1]), b = g.toClient(R[0] + R[2], R[1] + R[3]);
      const key = a.join() + b.join();
      if (key !== lastKey) { lastKey = key; const w = b[0] - a[0], h = b[1] - a[1]; btn.style.left = a[0] + 'px'; btn.style.top = a[1] + 'px'; btn.style.width = Math.max(44, w) + 'px'; btn.style.height = Math.max(30, h) + 'px'; btn.style.fontSize = Math.max(11, Math.min(17, h * 0.4)) + 'px'; }
      if (btn.style.display !== 'flex') btn.style.display = 'flex';
    } catch (e) { }
  }
  setInterval(tick, 250);
})();

// ================== TÊN DỊCH ĐƯỢC ==================
// Bảng dịch nằm ở i18n/bang.txt, dựng ra i18n/<tiếng>.js bằng: python i18n/dung.py (game chỉ tải tệp của tiếng đang chọn).
// Tên trong danh sách này thành @ khi dò khuôn câu ("Drop it on Fire Wolf" -> "Drop it on @"), rồi tự dịch nếu bảng có dòng riêng. Tên tướng giữ nguyên.
window.I18N_NAMES = ['Frost Gremlin', 'War Hound', 'Mire Crawler', 'Tundra Howler', 'Rust Gnawer', 'Thunder Ram', 'Ruin Gargoyle', 'Gloom Spider', 'Aurora Walrus', 'Magma Slug', 'Horde Troll', /* VÒNG 19: quái chủ đạo vùng 8, 11-20 tên mới */ 'Goblin Drummer', 'Spore Puff', 'Frost Shellback', 'Blast Sapper', 'Volt Eater', 'Moon Wraith', 'Bramble Beast', 'Cloud Hopper', 'Obsidian Brute', 'Horde Bannerman', 'Moss Beast', /* VÒNG 18: quái chủ đạo vùng 11-20 + tên mới của Elder Shroom */ 'Goblin', 'Shroom', 'Elder Shroom', 'Elder Moss', 'Rock Golem', 'Golem', 'Fire Imp', 'Imp', 'Yeti', 'Shield Knight', 'Knight', 'Ogre Boss', 'Ogre Chief', 'Thorn Ogre', 'Frost Ogre', 'Storm Ogre', 'Ogre', 'Magma Golem', 'Thunder Bat', 'Bat', 'Gold Runner', 'Spark Brute', 'Brute', 'Tunnel Mole', 'Mole', 'Rock Lobber', 'Lobber', 'Swamp Shaman', 'Shaman', 'Bull Wrecker', 'Wrecker',
    'Boar Warlord', 'Thorn Treant', 'Yeti King', 'Horde King', 'Lava Blob', 'Blobling', 'Storm Beetle', // VÒNG 16: trùm vùng 1-3, quái mới
    'Sand Scorpion King', 'Bog Lurker', 'Sand Mummy', // VÒNG 17: quái mới vùng 6-7, trùm vùng 7
    'Bog Toad Brute', 'Desert Raider', 'Blizzard Yeti', 'Crystal Crusher', 'Ash Warlord', 'Goblin King', 'Marsh Toad', 'Tundra Yeti', 'Quarry Titan', 'Sky Brute', 'Night Raider', 'Shadow Treant', 'Sky Giant', 'Lava Titan', 'Horde Emperor', // 20 ZONE: trùm vùng 6-20
    'Crossbow', 'Rainbow Cannon', 'Stone Giant', 'Black Hole', 'Star Shower', 'Fire Cannon', 'Cannon', 'Catapult', 'Goo Gun', 'Frost Gun', 'Storm Pylon', 'Pylon', 'Mortar Squad', 'Mortar', 'Wood Fence', 'Brick Wall', 'Stone Wall', 'Iron Spikes', 'Spikes', 'Trap', 'Lure', 'Spirit House', 'Fence',
    'Fire Wolf', 'Moss Bear', 'Rock Turtle', 'Ice Falcon', 'Lucky Bug', 'Wolf', 'Bear', 'Turtle', 'Falcon', 'Bug', 'Wolf Den', 'Bear Hollow', 'Turtle Rock', 'Falcon Perch', 'Bug Mound',
    'Sunset Courtyard', 'Whisper Woods', 'Frostfang Rampart', 'Ember Canyon', 'Storm Bastion', 'Card Storm', 'Gold Rush', 'Golden Deck', 'No Weapons', 'Fire & Water'];
