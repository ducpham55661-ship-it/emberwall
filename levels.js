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
    // ======== 20 ZONE (03/12, chủ dự án "làm 20 zone đi"): VÙNG 6-20, ĐÃ NỐI VÀO GAME ========
    // t = vùng MẪU (1-4) mượn bảng đợt quái và luật; bg = ảnh nền (bg6, bg7 riêng; còn lại TẠM dùng lại bg1-5 PHA MÀU bằng fx: [kiểu trộn, màu, độ đậm]); mfx = pha màu mảnh bản đồ (không ghi thì dùng fx)
    // add = quái thêm vào bầy { loại: [từ đợt (theo màn gốc), trọng số] }; drop = quái bỏ; fly = dơi [từ đợt, số con]; chal = số luật thử thách trong CH_RULES; tw = luật màn { k: 'fog' | 'lava' | 'storm' }
    // boss = [khoá, trùm gốc mượn hình và chỉ số, tên riêng]; hình trùm TẠM xoay vòng 6 trùm đã có (trum1-6), tên đặt khớp hình
    { name: 'Toxic Swamp', col: '#9ae04a', c2: '#3a5a1a', mon: 'z6boss', tip: 'Swamp shamans heal the crowd: hit them first', t: 1, bg: 'bg6', mus: 'tran-dam', mfx: [['color', '#7a9a30', 0.55], ['multiply', '#b8c890', 0.5]],
      add: { shaman: [2, 0.7], blob: [4, 0.6] }, chal: 5, tw: { 1: 'fog', 5: 'fog', 7: 'lava' }, boss: ['z6boss', 'trum6', 'Bog Toad Brute'],
      titles: ['Muddy Path', 'Bubble Pond', 'Poison Pools', 'Rotten Bridge', 'Tiny Terrors', 'Mushroom Bog', 'Croak Hollow', 'Slime Banks', 'Swamp Gate', 'Toad Throne'] },
    { name: 'Stone Desert', col: '#e8c46a', c2: '#7a5a2a', mon: 'digger', tip: 'Moles tunnel under fences: keep heroes behind them', t: 3, bg: 'bg7', mus: 'tran-cat', mfx: [['color', '#d8a850', 0.65], ['soft-light', '#ffe0a0', 0.3]],
      add: { wrecker: [3, 0.8] }, drop: ['blob'], chal: 6, tw: { 1: 'storm', 3: 'lava', 7: 'fog' }, boss: ['z7boss', 'ogrechief', 'Desert Raider'],
      titles: ['Dusty Trail', 'Cactus Gate', 'Sandstone Arch', 'Dry Well', 'Treasure Run', 'Scorpion Rocks', 'Mirage Road', 'Buried Wall', 'Sun Gate', 'Raider Oasis'] },
    { name: 'Blizzard Pass', col: '#8ac0ff', c2: '#1a2a6a', mon: 'yeti', tip: 'Snowstorm at dusk: Yeti packs with healers behind', t: 2, bg: 'bg3', fx: [['multiply', '#8a90c0', 0.6], ['color', '#6a70c0', 0.3]], mfx: [['color', '#5a78b8', 0.45], ['multiply', '#9aa8c8', 0.55]],
      add: { shaman: [3, 0.5], wrecker: [5, 0.6] }, chal: 7, tw: { 1: 'fog', 5: 'storm', 7: 'fog' }, boss: ['z8boss', 'frostogre', 'Blizzard Yeti'],
      titles: ['Snowdrift Gate', 'Frozen Rope Bridge', 'Whiteout Camp', 'Wolf Howl Ledge', 'Slow Giants', 'Ice Lanterns', 'Avalanche Run', 'Frostbite Wall', 'Storm Shelter', 'Blizzard Peak'] },
    { name: 'Crystal Caves', col: '#d88aff', c2: '#5a1a7a', mon: 'spark', tip: 'Sparks bounce between crystals: bring Earth heroes', t: 4, bg: 'bg4', fx: [['color', '#b050e0', 0.3], ['soft-light', '#e0a0ff', 0.25]], mfx: [['color', '#b050e0', 0.6], ['soft-light', '#e0a0ff', 0.3]],
      add: { digger: [1, 1.2], thrower: [3, 0.8] }, drop: ['shaman'], chal: 8, tw: { 1: 'lava', 3: 'fog', 7: 'lava' }, boss: ['z9boss', 'magmaking', 'Crystal Crusher'],
      titles: ['Cave Mouth', 'Glitter Tunnel', 'Echo Chamber', 'Prism Pool', 'Lightning Deal', 'Gem Garden', 'Shard Bridge', 'Quartz Hall', 'Crystal Door', 'Crusher Cavern'] },
    { name: 'Ashen Fortress', col: '#ff8a5a', c2: '#4a3a3a', mon: 'shield', tip: 'Shield walls everywhere: hit hard, hit fast', t: 3, bg: 'bg5', fx: [['color', '#909090', 0.55], ['soft-light', '#ff7040', 0.3]], mfx: [['color', '#909090', 0.75], ['soft-light', '#ff7040', 0.35]],
      add: { shield: [0, 2.2], spark: [3, 1] }, chal: 9, tw: { 1: 'storm', 5: 'storm', 7: 'lava' }, boss: ['z10boss', 'trum5', 'Ash Warlord'],
      titles: ['Ash Gate', 'Soot Stairs', 'Cinder Court', 'Smoke Tower', 'Stampede', 'Burnt Armory', 'Ember Hall', 'Charred Bridge', 'Black Keep', 'Warlord Hall'] },
    { name: 'Goblin Kingdom', col: '#9ae85a', c2: '#3a6a1a', mon: 'goblin', tip: 'Goblins flood every row: build fences early', t: 1, bg: 'bg1', fx: [['color', '#70c040', 0.32], ['soft-light', '#f0ffb0', 0.2]], mfx: [['color', '#70c040', 0.5], ['soft-light', '#f0ffb0', 0.25]],
      add: { digger: [2, 1], thrower: [4, 0.7] }, chal: 0, tw: { 1: 'fog', 3: 'storm', 7: 'fog' }, boss: ['z11boss', 'ogrechief', 'Goblin King'],
      titles: ['Goblin Road', 'Junk Market', 'Tent Town', 'Drum Circle', 'Swarm', 'Loot Pile', 'Boar Pens', 'Crooked Bridge', 'Goblin Gate', 'Goblin Throne'] },
    { name: 'Mist Marsh', col: '#6ae0c8', c2: '#1a5a5a', mon: 'shroom', tip: 'Fog hides the marsh: guard every row', t: 4, bg: 'bg6', mus: 'tran-dam', fx: [['color', '#40c0b0', 0.4], ['screen', '#304848', 0.35]], mfx: [['color', '#40c0b0', 0.6], ['screen', '#304848', 0.5]],
      add: { shroom: [0, 3], blob: [3, 0.8] }, chal: 2, tw: { 1: 'fog', 5: 'fog', 7: 'storm' }, boss: ['z12boss', 'trum6', 'Marsh Toad'],
      titles: ['Foggy Path', 'Lily Pond', 'Reed Maze', 'Sinking Bridge', 'Card Storm', 'Frog Hollow', 'Whisper Reeds', 'Misty Banks', 'Marsh Gate', 'Toad Den'] },
    { name: 'Howling Tundra', col: '#ff9ad8', c2: '#6a1a5a', mon: 'golem', tip: 'Ice golems are armored: bring crits and counters', t: 2, bg: 'bg3', fx: [['color', '#e070b0', 0.35], ['soft-light', '#ffb0d0', 0.3]], mfx: [['color', '#e070b0', 0.4], ['soft-light', '#ffb0d0', 0.3]],
      add: { golem: [1, 2.2], bo: [4, 0.4] }, chal: 5, tw: { 1: 'storm', 3: 'fog', 7: 'storm' }, boss: ['z13boss', 'frostogre', 'Tundra Yeti'],
      titles: ['Tundra Trail', 'Wind Wall', 'Frozen Herd', 'Howling Gap', 'Tiny Terrors', 'Snow Fort', 'Ice Bridge', 'Polar Camp', 'Frost Gate', 'Tundra Throne'] },
    { name: 'Iron Quarry', col: '#c8a07a', c2: '#5a4030', mon: 'thrower', tip: 'Rock lobbers and fire imps: bring Water', t: 3, bg: 'bg7', mus: 'tran-cat', fx: [['color', '#a06040', 0.5], ['multiply', '#c8b0a0', 0.5]], mfx: [['color', '#8a7060', 0.6], ['multiply', '#c0b0a8', 0.5]],
      add: { imp: [0, 3.5], blob: [1, 1.4] }, chal: 3, tw: { 1: 'lava', 5: 'lava', 7: 'storm' }, boss: ['z14boss', 'magmaking', 'Quarry Titan'],
      titles: ['Quarry Road', 'Stone Steps', 'Crane Yard', 'Rubble Ridge', 'Gold Fever', 'Cart Tracks', 'Blast Pit', 'Iron Gate', 'Deep Cut', 'Titan Pit'] },
    { name: 'Thunder Peaks', col: '#ffe46a', c2: '#7a5a10', mon: 'bo', tip: 'Beetles charge and bats dive: block the lanes', t: 4, bg: 'bg5', fx: [['color', '#e8c030', 0.4], ['screen', '#403010', 0.6]], mfx: [['color', '#e8c030', 0.55], ['soft-light', '#fff0a0', 0.3]],
      add: { digger: [2, 1], bo: [1, 0.8] }, chal: 6, tw: { 1: 'storm', 3: 'storm', 7: 'fog' }, boss: ['z15boss', 'trum5', 'Sky Brute'],
      titles: ['Cliff Path', 'Wind Gap', 'Thunder Ledge', 'Rope Bridge', 'Treasure Run', 'Beetle Nest', 'Storm Lookout', 'Rain Terrace', 'Sky Gate', 'Brute Summit'] },
    { name: 'Moonlit Ruins', col: '#8aa8ff', c2: '#1a2470', mon: 'wrecker', tip: 'They attack at night: fog hides whole rows', t: 1, bg: 'bg1', fx: [['multiply', '#7080c8', 0.7], ['color', '#4060d0', 0.3]], mfx: [['color', '#4060d0', 0.6], ['multiply', '#7080c0', 0.65]],
      add: { wrecker: [1, 2], spark: [3, 1] }, fly: [3, 6] /* VÒNG 21: 1/4 -> 1/6 (màn 154 lười 0%, giỏi 63%) */, chal: 7, tw: { 1: 'fog', 5: 'fog', 7: 'storm' }, boss: ['z16boss', 'ogrechief', 'Night Raider'],
      titles: ['Broken Gate', 'Candle Steps', 'Shadow Well', 'Ghost Banners', 'Slow Giants', 'Fallen Stables', 'Silent Bell', 'Lantern Road', 'Moon Bridge', 'Night Raider Camp'] },
    { name: 'Shadow Forest', col: '#a07aff', c2: '#3a1a6a', mon: 'moss', tip: 'Healers hide in the dark: stun them or burn them', t: 3, bg: 'bg2', fx: [['color', '#8040d0', 0.4], ['multiply', '#a090c8', 0.35]], mfx: [['color', '#8040d0', 0.6], ['multiply', '#9080c0', 0.5]],
      add: { moss: [1, 1.4], shaman: [2, 0.8] }, drop: ['thrower'], chal: 8, tw: { 1: 'fog', 3: 'lava', 7: 'fog' }, boss: ['z17boss', 'thornogre', 'Shadow Treant'],
      titles: ['Twilight Trail', 'Bramble Hollow', 'Raven Glade', 'Hanging Roots', 'Lightning Deal', 'Black Oaks', 'Witch Ring', 'Lost Stones', 'Shadow Gate', 'Shadow Heart'] },
    { name: 'Aurora Glacier', col: '#4ae8a0', c2: '#0a5a4a', mon: 'yeti', tip: 'The coldest wall: Yeti packs with beetles and lobbers', t: 2, bg: 'bg3', fx: [['color', '#30d090', 0.35], ['multiply', '#80b0b0', 0.45]], mfx: [['color', '#30d090', 0.45], ['multiply', '#80b0b0', 0.5]],
      add: { bo: [2, 0.6], thrower: [3, 1], shaman: [4, 0.6] }, chal: 9, tw: { 1: 'storm', 5: 'fog', 7: 'storm' }, boss: ['z18boss', 'frostogre', 'Sky Giant'],
      titles: ['Aurora Stairs', 'Green Sky Wall', 'Frozen Falls', 'Glow Ice Pass', 'Stampede', 'Polar Lights Camp', 'Light Bridge', 'Deep Ice Keep', 'Aurora Spire', 'Giant Throne'] },
    { name: 'Lava Sea', col: '#ffb03a', c2: '#8a2a08', mon: 'blob', tip: 'Lava everywhere: fewer safe tiles, tougher monsters', t: 3, bg: 'bg4', fx: [['soft-light', '#ffd040', 0.6], ['screen', '#501800', 0.45]],
      add: { wrecker: [2, 1.4], spark: [3, 1], shaman: [4, 0.5] }, chal: 1, tw: { 1: 'lava', 3: 'lava', 5: 'storm', 7: 'lava' }, boss: ['z19boss', 'magmaking', 'Lava Titan'],
      titles: ['Black Shore', 'Stepping Stones', 'Fire Geysers', 'Chain Bridge', 'Speed Rush', 'Melting Docks', 'Spark Reef', 'Molten Stairs', 'Lava Gate', 'Titan Island'] },
    { name: 'Horde Throne', col: '#ff5a5a', c2: '#6a0a14', mon: 'z20boss', tip: 'Every monster of the Horde marches here', t: 4, bg: 'bg5', fx: [['color', '#e03030', 0.4], ['soft-light', '#ffb040', 0.3]], mfx: [['color', '#e03030', 0.55], ['soft-light', '#ffb040', 0.3]],
      add: { yeti: [3, 0.8], moss: [3, 0.8], digger: [2, 0.8], blob: [4, 0.6] }, chal: 4, tw: { 1: 'storm', 3: 'lava', 5: 'fog', 7: 'storm' }, boss: ['z20boss', 'stormking', 'Horde Emperor'],
      titles: ['Red Dawn', 'Broken Outpost', 'War Drums', 'Siege Road', 'Iron Horde', 'Burning Fields', 'Last Bridge', 'Final Wall', 'Emperor Gate', 'The Horde Emperor'] },
  ];
  const NZ = ZONES.length, NL = NZ * 10; // 20 ZONE: số vùng, số màn (mọi chỗ khác tính theo hai số này, thêm vùng chỉ cần thêm dòng vào ZONES)
  const STAR_REQ = [0, 18, 40, 64, 90]; // sao cần để mở màn đầu mỗi vùng (mỗi vùng tối đa 30 sao)
  for (let z = STAR_REQ.length; z < NZ; z++) STAR_REQ.push(Math.round(20.4 * z)); // 20 ZONE: vùng 6-20 tăng đều 20,4 sao mỗi vùng = 68% số sao của các vùng trước (102, 122, 143 ... 388 / 570); 5 mốc cũ giữ nguyên (lưu cũ không đổi)
  const CHEST_EVERY = 10, CHEST_GEMS = 40; // rương sao: mỗi 10 sao một rương
  // ĐƯỜNG ĐỘ KHÓ trong một vùng (máu quái so với màn gốc của vùng): tăng đều, có màn THỞ (k = 3, 7) sau màn khó; k = 4 thử thách; k = 9 trùm
  const DIFF = [0.6, 0.68, 0.76, 0.7, 0.82, 0.86, 0.94, 0.8, 1.0, 1.0];
  // chỉnh riêng từng màn theo máy tự chơi (số màn 1-50: hệ số máu)
  // VÒNG 19 (thiết kế màn): ADJ 14/17/18/19/20 dày thêm (vùng 2 lười 95-98%: nay 73-93%, trùm 20 giỏi 75% lười 40%); ADJ2 các màn mượn mẫu vùng 2 (54-60, 104-110, 154-160) chia lại cùng hệ số để giữ nguyên
  // VÒNG 20 (thiết kế màn): sau khi bỏ hCap / mercy (04/12) màn 8-10 thành TƯỜNG (máy giỏi 25%, lười 17%; chủ dự án bỏ cuộc ở đây): 6 1,4->1,12; 7 1,6->1,28; 8 4->2; 9 3,7->1,85; 10 2,6->1,95; 32 2->1,5 và 34 2->1,7 (lười 50% / 75% giữa các màn lười 100%) . Đo lại: 8 -> 1,7, 9 -> 1,4, 10 -> 1,3 + máu trùm 0,95; 43 2,4->2,2, 44 3,3->2,6 (lười 58%)
  // VÒNG 21 (thiết kế màn, A3): màn 5 / 21 / 47 máy lười 100% / 93% / 91-95% -> ADJ 5 1,6->1,92, 21 1->1,2, 47 1,5->1,59 (đích lười 85-95%); ADJ2 các màn mượn mẫu 21 (71, 121, 171) và 47 (87, 117, 147, 197) chia lại cùng hệ số để giữ nguyên. Màn 44 (nghỉ, có dơi) lười 63-83% -> ADJ 2,6 -> 2,13 (thử x0,75: 92%); ADJ2 84, 114, 144, 194 KHÔNG bù (đo: 84 giỏi 20%, 144 giỏi 70%, lười 0-10%: các màn này vốn là tường sau luật 04/12, để chúng nhẹ đi theo)
  const ADJ = { 4: 1.45, 5: 1.92, 6: 1.12, 7: 1.28, 8: 1.7, 9: 1.4, 10: 1.3, 11: 1.85, 12: 1.8, 13: 1.5, 14: 3.06, 15: 1.7, 16: 1.75, 17: 1.63, 18: 1.3, 19: 1.3, 20: 1.46, 21: 1.2, 22: 1.8, 23: 2, 24: 1.8, 25: 2.76, 28: 1.75, 30: 1.05, 32: 1.5, 34: 1.7, 37: 1.3, 40: 1.2, 42: 2, 43: 2.2, 44: 2.13, 45: 2, 46: 1.56, 47: 1.59, 49: 1.15, 50: 1.2 };
  // VÒNG 22 (thiết kế màn): hệ số nhân thêm CHỈ cho màn 1-50 sau luật RAID lọt 1 con / chiêu trùm có giá của phòng logic (đo 12 ván, chup/v22tm/a-*.txt): vùng 1 màn 6 / 8 / 9 lười 58 / 75 / 58% -> bớt máu; màn 21 / 26 / 31 / 41 / 45 lười 100% -> thêm máu nhẹ (đích không màn nào lười > 95%)
  // VÒNG 22: ADJ2 màn đầu vùng 91 / 131 / 181 / 191 (lười 100%, timMin 7-10) x1,10-1,17
  const TUNE23 = { 15: { hp: 1.45 }, 35: { hp: 1.45 }, 30: { hp: 1.05 }, 40: { hp: 1.4, set: { noGs: 1 } }, 50: { hp: 1.15 },
    /* trùm vùng 6-20 (đo 12-20 ván, giỏi / lười, trước -> sau): 60 92/33 -> 95/75; 70 63/75 -> 81/81; 80 94/100 -> 80/70; 90 58/100 -> 81/63; 100 75/100 -> 100/85 (bỏ GATE STRIKE); 110 81/38 -> 81/69; 120 94/100 -> 100/70 (bỏ GATE STRIKE: còn GATE thì giỏi 60-65%); 130 94/100 -> 100/75; 140 42/83 -> 90/80; 160 69/75 -> 75/63; 170 94/100 -> 100/80 (bỏ GATE STRIKE, như 120); 180 88/88 -> 85/90; 190 67/75 -> 95/80. Trùm kiểu khổng lồ đá / dung nham (Crystal Crusher, Quarry Titan, Lava Titan, Ash Warlord, Magma Golem) ngất tướng nên GATE STRIKE chỉ phạt người giỏi: bỏ ở các trùm này */
    60: { hp: 0.9 }, 70: { boss: 0.8, hp: 1.1 }, 80: { hp: 1.4 }, 90: { hp: 1.3, set: { noGs: 1 } }, 100: { hp: 1.6, set: { noGs: 1 } }, 110: { hp: 0.85 }, 120: { hp: 1.4, set: { noGs: 1 } }, 130: { hp: 1.4 }, 140: { hp: 1.3, set: { noGs: 1 } }, 160: { boss: 0.8, hp: 1.1 }, 170: { hp: 1.5, set: { noGs: 1 } }, 180: { hp: 1.3 }, 190: { boss: 0.8, hp: 1.25, set: { noGs: 1 } } }; /* VÒNG 23 (thiết kế màn), xem cuối cfg(). Đo 30 ván (giỏi / lười): trùm 10 93/70, 20 100/73, 30 79->90/88->63, 40 58->93/92->70 (Magma Golem có ngất tướng: GATE STRIKE làm giỏi thua mà lười không bị, nên trùm 40 bỏ GATE STRIKE, dày bầy x1,4), 50 88->90/92->73. Thử thách 15, 35: lười 100% -> 96% */
  /* VÒNG 24 (thiết kế màn): luật vòng 24 (GATE STRIKE đỡ được, trần 3 tim; rào cột <= 7; RAID máu x2,5) làm game DỄ HẲN: 1-50 máy lười 100% ở 30 màn (chup/v24tm/a-*.txt). TUNE24 nhân thêm sau TUNE23 (cùng dạng). Đo 12-20 ván mỗi màn, lượt b-f; trùm 40 thử bật lại GATE STRIKE: giỏi 70% lười 95% (GATE STRIKE vẫn phạt đội mạnh ở trùm ngất tướng) nên giữ tắt. 61-195: chỉ chỉnh 6 màn đã đo (12 ván). Màn vùng 4 (31-39, 48) ít nhạy với máu: x2,3-3,9 mới hết lười 100% */
  const TUNE24 = { 5: { hp: 1.322 }, 6: { hp: 1.06 }, 7: { hp: 1.06 }, 10: { hp: 1.15, boss: 1.1 }, 12: { hp: 1.45 }, 16: { hp: 1.254 }, 18: { hp: 1.62 }, 19: { hp: 1.18 }, 20: { boss: 1.32 }, 21: { hp: 1.2 }, 22: { hp: 1.755 }, 24: { hp: 1.725 }, 25: { hp: 1.18 }, 26: { hp: 1.344 }, 27: { hp: 1.814 }, 28: { hp: 1.25 }, 29: { hp: 1.62 }, 30: { hp: 1.15, boss: 1.27 }, 31: { hp: 2.539 }, 32: { hp: 1.45 }, 33: { hp: 1.35 }, 35: { hp: 2.025 }, 36: { hp: 3.93 }, 37: { hp: 2.31 }, 38: { hp: 2.262 }, 39: { hp: 1.6 }, 40: { hp: 0.93 }, 41: { hp: 1.625 }, 42: { hp: 1.35 }, 45: { hp: 1.35 }, 46: { hp: 1.25 }, 47: { hp: 1.06 }, 48: { hp: 3 }, 49: { hp: 1.35 }, 50: { hp: 1.05, boss: 1.4 }, 90: { hp: 0.75 }, 100: { hp: 1.25 }, 170: { hp: 1.2 }, 61: { hp: 1.8 }, 65: { hp: 1.6 }, 75: { hp: 0.9 }, 125: { hp: 1.25 }, 175: { hp: 1.25 }, 195: { hp: 0.85 } };
  const ADJV = { 6: 0.95, 8: 0.9, 9: 0.86, 21: 1.12, 26: 1.3, 31: 1.3, 41: 1.3, 45: 1.1 };
  const ZONE_K = [1, 1, 1, 1, 1]; // chỉnh theo máy tự chơi (xem doi/phong-ban/15-thiet-ke-man.md)
  // 20 ZONE: máu vùng 6-20 = máu màn cùng thứ tự của vùng MẪU (kể cả ADJ, CAN50 đã cân) x ZK2[vùng - 6]; ADJ2 = chỉnh riêng từng màn 51-200 theo máy tự chơi (doi/phong-ban/20-zone.md)
  const ZK2 = [1.0, 1.03, 1.06, 1.09, 1.12, 1.15, 1.18, 1.21, 1.24, 1.27, 1.3, 1.33, 1.36, 1.39, 1.42];
  const M2CAP = 1.6, M2CAP3 = 1.0; // VÒNG 21 (thiết kế màn): trần ZK2 x KP2 x ADJ2 của màn thường vùng 6-20 = 1,6 + 0,02 mỗi vùng (vùng 20: 1,88); màn NGHỈ k = 3 (màn 4 mỗi vùng, mẫu 14/24/34/44 vốn dày, thêm dơi và quái vùng) trần 1,0 + 0,02 mỗi vùng (trần 1,6 vẫn lười 0-38%); màn thử thách, trùm không áp
  const KP2 = [1.45, 1.4, 1.35, 1.3, 1.3, 1.3, 1.25, 1.25, 1.2, 1.0]; // vùng 6-20: màn thường dày hơn vùng mẫu (đội người chơi lúc này đã mạnh), màn trùm giữ mức vùng mẫu (đo lượt 1: màn đầu vùng x1,0 thì giỏi lẫn lười thắng 100%)
  const ADJ2 = { 51: 0.58, 52: 1.61, 53: 0.89, 54: 1.62, 55: 1.01, 56: 1.5, 57: 1.01, 58: 1.69, 59: 0.88, 60: 1.04, 61: 0.52, 63: 2.2, 64: 1.72, 65: 1.4, 66: 1.87, 68: 1.31, 69: 1.07, 70: 1, 71: 1.225, 72: 2.2, 73: 2.2, 74: 1.5, 76: 1.4, 77: 1.72, 78: 0.95, 79: 1.23, 80: 0.98, 81: 0.84, 83: 2.2, 84: 2.2, 85: 2.2, 87: 0.906, 88: 1.81, 89: 1.4, 90: 0.9, 91: 0.56, 92: 0.68, 93: 2.2, 94: 1.93, 95: 0.95, 96: 1.39, 97: 0.95, 98: 1.59, 100: 0.65, 101: 1.26, 102: 1.07, 103: 0.95, 104: 1.14, 105: 1.07, 107: 0.88, 108: 1.69, 109: 0.82, 110: 0.81, 111: 0.6, 112: 0.8, 113: 2.2, 114: 1.62, 115: 2.2, 116: 1.47, 117: 0.962, 118: 1.7, 119: 1.22, 120: 0.83, 121: 0.817, 122: 2.2, 123: 2.2, 124: 1.7, 125: 1.35, 126: 1.25, 128: 1.25, 129: 1.18, 130: 0.68, 131: 0.55, 132: 1.07, 133: 2.35, 134: 1.33, 135: 1.07, 136: 1.59, 137: 1.24, 138: 1.7, 139: 1.44, 140: 1.02, 141: 0.85, 142: 0.95, 143: 2.2, 144: 1.4, 147: 1.028, 148: 2.2, 149: 1.15, 150: 0.89, 151: 0.49, 152: 1.4, 153: 0.64, 154: 1.39, 155: 0.88, 156: 0.82, 157: 0.95, 158: 1.69, 159: 0.68, 160: 0.53, 161: 0.39, 162: 0.78, 163: 1.82, 164: 2.08, 165: 2.2, 166: 0.95, 168: 1.07, 169: 0.9, 170: 0.6, 171: 0.875, 172: 2.2, 173: 1.94, 174: 1.39, 176: 1.22, 177: 1.3, 178: 1.32, 179: 1.49, 180: 0.77, 181: 0.62, 182: 0.95, 183: 2.2, 184: 2.2, 185: 0.83, 186: 1.33, 187: 0.99, 188: 1.14, 190: 0.71, 191: 0.62, 192: 0.74, 193: 1.81, 194: 1.7, 195: 0.95, 196: 1.03, 197: 1.179, 198: 1.81, 199: 1.22, 200: 0.96 }; // tự cân bằng can20.mjs (03/12): 12 lượt x 16 ván kiểu giỏi mỗi màn; trần 2,2 (màn 2-4 đầu vùng có trần mất tim nên giỏi vẫn gần 100%: không dày thêm cho khỏi lê thê)
  const Z0_HP = [1, 1.6, 2.1, 1.9, 1.5, 2.6, 3.0, 2.7, 3.3, 3.2]; // vùng 1: máu so với màn 1 gốc (0,45): màn gốc rất dễ (lười thắng 100%)
  const WAVE_CUT = [3, 3, 2, 2, 1, 1, 1, 1, 0, 0], WAVE_CUT10 = [4, 4, 3, 3, 2, 2, 2, 2, 1, 0]; /* k = 7 màn thở: ngắn như k = 6 */ // màn đầu vùng ít đợt hơn (ngắn, dễ)
  const CNT = [0.8, 0.85, 0.9, 0.85, 1, 0.95, 1, 0.95, 1.05, 1];
  const CHAL = [
    { name: 'SWARM', tip: 'Huge swarm, but every monster is weak', cnt: 1.6, hp: 0.55 },
    { name: 'SPEED RUSH', tip: 'Monsters run fast. Gold drops +30%', spd: 1.3, gold: 1.3, hp: 0.8 },
    { name: 'CARD STORM', tip: 'Cards come twice as fast, monsters are tougher', cardT: 0.55, deck: 1.6, hp: 1.25 },
    { name: 'GOLD RUSH', tip: 'Double gold, faster monsters', gold: 2, spd: 1.2, hp: 1.0 },
    { name: 'IRON HORDE', tip: 'Shield monsters everywhere: hit hard', iron: 1, hp: 0.85 },
    // 20 ZONE: 5 luật thử thách mới (số 5-9), dùng cho vùng 6-20 qua ZONES[z].chal
    { name: 'TINY TERRORS', tip: 'Twice the monsters, all tiny and quick', cnt: 1.9, hp: 0.45, spd: 1.15 },
    { name: 'TREASURE RUN', tip: 'Gold drops x2.5, but monsters are tougher', gold: 2.5, hp: 1.2 },
    { name: 'SLOW GIANTS', tip: 'Few monsters, but each one is huge and slow', cnt: 0.6, hp: 1.9, spd: 0.85 },
    { name: 'LIGHTNING DEAL', tip: 'Cards rain down, monsters run faster', cardT: 0.45, deck: 1.9, spd: 1.2, hp: 1.1 },
    { name: 'STAMPEDE', tip: 'Monsters charge at full speed. Gold drops +20%', spd: 1.5, cnt: 0.8, hp: 0.7, gold: 1.2 },
  ];
  { const R = CHAL.slice(); for (let z = 5; z < NZ; z++) CHAL[z] = R[ZONES[z].chal] || R[z % 5]; } // 20 ZONE: CHAL[vùng] = luật thử thách của vùng đó (5 vùng đầu như cũ)
  const slot = z => z < 5 ? z : ZONES[z].t; // 20 ZONE: ô LEVELS[] (0-4) mà vùng z mượn làm mẫu
  const bossOf = z => z < 5 ? BOSSV[z] : (EN[ZONES[z].boss[0]] ? ZONES[z].boss[0] : BOSSV[slot(z)]); // 20 ZONE: trùm cuối vùng (vùng 6-20 có khoá riêng z6boss ... z20boss)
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
    // 20 ZONE: trùm vùng 6-20 (tên riêng, hình và chỉ số TẠM mượn trùm gốc); luật màn (TWIST) và dòng cân (CAN50) của màn 51-200 chép từ vùng mẫu
    for (let z = 5; z < NZ; z++) { const b = ZONES[z].boss; if (!b || EN[b[0]]) continue; const base = b[1] === 'trum6' ? Object.assign({}, og, { img: 'trum6', pose: 'trum6_dap', el: 'nature', p2: 1, hp: 3300, h: 200 }) : EN[b[1]]; if (!base) continue;
      EN[b[0]] = Object.assign({}, base, { img: base.img || b[1] }); MON[b[0]] = [b[2], b[3] || (b[1] === 'trum6' ? 'Boss of the swamp (Nature): use Fire' : (MON[b[1]] || ['', 'Boss: angry at half health!'])[1])]; }
    P = loadP();
  }
  let LATE = 0; function late() { // 20 ZONE: init() chạy TRƯỚC khi index.html khai báo TWIST, CAN50 nên phần này làm muộn (lần đầu vào màn / mở bản đồ / vẽ menu)
    if (LATE) return; try { TWIST; CAN50; } catch (e) { return; } LATE = 1;
    for (let z = 5; z < NZ; z++) for (const k in ZONES[z].tw || {}) TWIST[z * 10 + (+k) + 1] = ZONES[z].tw[k];
    for (let gi = 50; gi < NL; gi++) { const k = gi % 10, src = CAN50[slot(gi / 10 | 0) * 10 + (k === 4 ? 3 : k) + 1]; if (src && !CAN50[gi + 1]) CAN50[gi + 1] = k === 4 ? [1, 1, 0, src[3], src[4], src[5]] : src.slice(); }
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
    if (gi >= NL) return false; if (!won(gi - 1)) return false; if (gi % 10 === 0) return total() >= STAR_REQ[gi / 10]; return true;
  }
  const zoneOpen = z => open(z * 10);
  function frontier() { for (let g = 0; g < NL; g++) if (!won(g)) return open(g) ? g : g - 1; return NL - 1; }

  // ======== SINH MÀN ========
  function cfg(gi) {
    const z = Math.floor(gi / 10), k = gi % 10, Z = ZONES[z], tz = slot(z), tgi = tz * 10 + k, T = BASE[tz]; if (gi === 0) return T; // 20 ZONE: vùng 6-20 lấy mẫu BASE[tz]
    const C = Object.assign({}, T), Lb = T.waves.length, n = Math.max(4, Lb - (Lb >= 10 ? WAVE_CUT10 : WAVE_CUT)[k]), f = w => Math.min(n - 1, Math.max(0, Math.round(w * (n - 1) / (Lb - 1)))), f1 = w => Math.max(1, Math.round(w * n / Lb));
    const rmk = o => { if (!o) return o; const r = {}; for (const q in o) r[f(+q)] = o[q]; return r; };
    const ch = k === 4 ? CHAL[z] : null; let cnt = CNT[k] * (ch && ch.cnt || 1);
    C.waves = []; for (let i = 0; i < n; i++) { const p = n === 1 ? Lb - 1 : i * (Lb - 1) / (n - 1), a = Math.floor(p), b = Math.min(Lb - 1, a + 1), t = p - a; C.waves.push(Math.max(3, Math.round((T.waves[a] * (1 - t) + T.waves[b] * t) * cnt))); }
    { const QK = 0.6; C.waves = C.waves.map(q => Math.max(3, Math.round(q * QK))); C.crowd = Math.max(16, Math.round((T.crowd || 52) * QK)); C.goldK = 1 / QK; /* quái ít đi thì mỗi con rơi vàng nhiều hơn tương ứng: tổng vàng cả màn giữ nguyên */ } /* 04/12 (chủ dự án chơi tới màn 12: "quá khó", "nhiều quái quá nhìn chen chúc lên nhau, không đã lắm"): từ màn 2 trở đi số quái mỗi đợt còn 60%, máu từng con giữ nguyên => tổng máu cả màn còn 60% (dễ hơn hẳn), sân thoáng hơn, vàng cả màn giữ nguyên */
    if (T.raids) { C.raids = []; for (let i = 0; i < n; i++) C.raids.push(Math.max(0, T.raids[Math.round(i * (Lb - 1) / Math.max(1, n - 1))] - (k < 2 ? 1 : 0) + (k >= 6 && k !== 7 && i >= n - 3 ? 1 : 0))); }
    if (T.ease) { C.ease = []; for (let i = 0; i < n; i++) C.ease.push(T.ease[Math.round(i * (T.ease.length - 1) / Math.max(1, n - 1))]); }
    // quái mới của vùng mở DẦN: màn đầu vùng chỉ 1 loại mới, màn 3 hai loại, từ màn 4 đủ cả
    const intro = Object.entries(T.intro || {}).sort((a, b) => a[0] - b[0]).map(e => e[1]), nNew = k <= 1 ? 1 : k <= 2 ? 2 : 9, ban = intro.slice(nNew).filter(t => !(T.main && T.main[0] === t) && !(BASE[0].pool[t])).concat(z >= 5 ? Z.drop || [] : []);
    C.pool = {}; for (const t in T.pool) if (!ban.includes(t)) C.pool[t] = [f(T.pool[t][0]), T.pool[t][1] * (ch && ch.iron && t === 'shield' ? 4 : 1)];
    if (ch && ch.iron && EN.shield && !C.pool.shield) C.pool.shield = [0, 4];
    if (z >= 5 && k >= 1) for (const t in Z.add || {}) if (EN[t]) C.pool[t] = [Math.min(n - 1, f(Z.add[t][0]) + (k < 3 ? 1 : 0)), Z.add[t][1] * (ch && ch.iron && t === 'shield' ? 2 : 1)]; // 20 ZONE: quái thêm của vùng (màn đầu vùng chưa có, màn 2-3 ra muộn hơn một đợt)
    C.intro = {}; for (const q in T.intro || {}) if (!ban.includes(T.intro[q])) C.intro[f(+q)] = T.intro[q];
    if (z >= 2 && C.fly && ban.includes('bat')) C.fly = null; else if (T.fly) C.fly = [f(T.fly[0]), T.fly[1]];
    if (z >= 5 && Z.fly && k >= 3) C.fly = [f(Z.fly[0]), Z.fly[1]];
    if (z === 0 && (k === 3 || k === 7 || k === 8)) C.fly = [Math.max(1, n - (k === 3 ? 2 : 3)), k === 3 ? 8 : 6]; /* VÒNG 20 (thiết kế màn): dơi lọt là mất tim thật (không còn hCap): màn 4 chỉ 2 đợt cuối 1/8, màn 8-9 3 đợt cuối 1/6 (máy lười thua ở đợt dơi 3/3) */ // VÒNG 19 (D1, thiết kế màn): DƠI ra mắt ở màn 4 (thẻ NEW, ít: 3 đợt cuối, 1/5 lính quái), màn 8-9 có lại (1/4; màn 7 có tường đổ nên bỏ dơi: đo 40 ván giỏi 30% khi có dơi)
    if (gi >= 4) C.spirit = 1; // VÒNG 19 (D1): thẻ NHÀ TINH LINH mở từ màn 5 (trước chỉ vùng mẫu 3-5); index.html đọc LEVELS[li].spirit
    if (T.main) C.main = [T.main[0], f(T.main[1]), T.main[2], f(T.main[3]), T.main[4]];
    C.press = rmk(T.press); C.burst = rmk(T.burst); C.cap = rmk(T.cap);
    if (k < 2 && C.press) { const ks = Object.keys(C.press); if (ks.length > 1) delete C.press[ks[0]]; }
    if (z === 0 && (k === 3 || k === 6 || k === 7 || k === 9) && C.press) /* VÒNG 22: thêm màn 8 (k = 7): sau luật RAID lọt, đợt 4 (25 quái + dồn ép 16 + 2 RAID) làm giỏi 63% lười 69% */ { const ks = Object.keys(C.press); if (ks.length > 1) { let mk = ks[0]; for (const q of ks) if (C.press[q].n > C.press[mk].n) mk = q; C.press = Object.assign({}, C.press); delete C.press[mk]; } } /* VÒNG 21 (thiết kế màn): màn 4 (lần đầu chọn đội, dơi ra mắt) và màn 7 bỏ toán dồn ép LỚN NHẤT (16 con): đo 24 ván máy lười 67% / 63% -> 92% / 96%, giỏi 100%; bớt máu không đỡ (máu x0,75 vẫn 54%). Màn trùm 10 cũng bỏ toán này nhưng trùm dày hơn (bossMul 0,95 -> 1,15): lười 25-42% -> 71-79%, giỏi 83% -> 88% (chiêu trùm của phòng logic kéo giỏi xuống tiếp) */
    C.roar = [...new Set((T.roar || []).map(f))]; C.flank = T.flank ? [...new Set(T.flank.map(f))] : T.flank;
    if (T.soft) { C.soft = {}; for (const t in T.soft) C.soft[t] = [f(T.soft[t][0]), f(T.soft[t][1]), T.soft[t][2]]; }
    if (T.hCap) { C.hCap = T.hCap.slice(); C.hCap[0] = f1(T.hCap[0]); C.hCap[1] = f1(T.hCap[1]); if (C.hCap.length > 4) C.hCap[4] = f1(T.hCap[4]); }
    if (T.upHp) { C.upHp = T.upHp.slice(); C.upHp[0] = f1(T.upHp[0]); }
    if (T.mix) C.mix = T.mix.filter(t => !ban.includes(t)); if (C.mix && C.mix.length < 2) C.mix = null;
    let hp = z === 0 ? Z0_HP[k] : DIFF[k] * ZONE_K[tz]; if (ch) hp *= ch.hp || 1;
    if (z < 5) hp *= (ADJ[gi + 1] || 1) * (ADJV[gi + 1] || 1); /* VÒNG 22: ADJV chỉ chỉnh màn 1-50, KHÔNG lan sang vùng 6-20 mượn mẫu (ef() chỉ đọc ADJ) */
    else { // 20 ZONE: màn thường và màn trùm theo màn cùng thứ tự của vùng mẫu; màn thử thách (luật khác vùng mẫu) lấy trung bình hai màn kề (kể cả hệ số CAN50)
      const ef = g => { let c = 1; if (k === 4) try { c = (CAN50[g + 1] || [1])[0] || 1; } catch (e) { } return (ADJ[g + 1] || 1) * c; };
      let m2 = ZK2[z - 5] * KP2[k] * (ADJ2[gi + 1] || 1); if (k !== 4 && k !== 9) m2 = Math.min(m2, (k === 3 ? M2CAP3 : M2CAP) + 0.02 * (z - 5)); /* VÒNG 21 (thiết kế màn): TRẦN hệ số vùng 6-20 so với màn mẫu (màn thường). ADJ2 cân 03/12 khi còn trần mất tim; bỏ trần (04/12) thì màn hệ số >= 1,95 thành tường: 54 / 84 / 114 / 154 / 194 giỏi 38-100%, lười 0-25% (đo 8 ván). Màn hệ số <= 1,65 (62, 82, 57, 146) lười 88-100% */
      hp *= (k === 4 ? Math.sqrt(ef(tgi - 1) * ef(tgi + 1)) : ef(tgi)) * m2;
    }
    C.hpMul = T.hpMul * hp * 0.82 /* 04/12 (chủ dự án lần 2: game đang khó quá): máu quái mọi màn từ màn 2 còn 82% */ * (gi === 9 ? 0.75 : 1) /* 04/12: màn trùm 10 đo lại chỉ thắng ~60% sau các luật mới: máu quái còn 75% */; C.seedK = gi * 17;
    if (z === 0 && k >= 3) { C.mercy = k >= 8 ? 2 : k >= 5 ? 3 : 4; C.hCap = k >= 7 && k <= 8 ? [1, n, 7, 6] : [1, n, 5, 4]; /* VÒNG 17 (thiết kế màn): màn 8, 9 trần tim mỗi đợt 6 (trần 4 làm máy lười thắng 100% dù máu quái tăng) */ C.bossMul = (T.bossMul || 0.12) + 0.025 * k; if (k === 9) { C.bossMul *= 0.65; C.bossLoss = 2; } /* 04/12: màn trùm 10 khó lên sau khi vũ khí bị rút tầm: máu trùm còn 65%, trùm lọt chỉ mất 2 tim */ } // vùng 1 từ màn 4: bớt nương tay (màn gốc nương rất nhiều cho người mới)
    if (k === 9) { C.boss = EN[bossOf(z)] ? bossOf(z) : T.boss; C.bossMul = BOSS_MUL[tz] * 0.8; C.bossRest = Math.max(T.bossRest || 0, 5); if (z === 0) { C.bossLoss = 3; C.bossMul = 1.15; /* VÒNG 21: 0,95 -> 1,15 cùng lúc bỏ toán dồn ép lớn nhất (xem trên) */  /* VÒNG 20 (thiết kế màn): 1,1 -> 0,95, trùm đầu tiên giỏi 65% lười 45% -> đích giỏi 75-85% */ } /* 04/12: quái ít đi thì chiêu nạp chậm hơn, trùm thành khó: máu trùm còn 80% (màn 10: 2,0 -> 1,1) */ }
    else if (z === 0) { C.boss = T.boss; } // vùng 1: ogre nhỏ cuối màn như màn 1 gốc
    else C.boss = null;
    if (ch) { if (ch.cardT) C.cardT = T.cardT * ch.cardT; if (ch.deck) C.deck = Math.round(T.deck * ch.deck); }
    C.deck = Math.max(12, Math.round((C.deck || T.deck) * (0.6 + 0.4 * n / Lb)));
    C.name = Z.name; C.zone = z; if (z >= 5 && Z.mus) C.mus = Z.mus; C.gi = gi; C.title = ZONES[z].titles[k]; C.rule = ch; C.ruins = z > 0 && RUINS.includes(k) ? 2 + (k === 8 ? 1 : 0) : 0;
    /* VÒNG 23 (thiết kế màn): TUNE23 = chỉnh riêng từng màn sau luật vòng 23 (GATE STRIKE, trận giữa sân, tim tối đa 10): hp = nhân máu quái, boss = nhân máu trùm, set = gán thẳng trường cấu hình. window.__LVT cùng dạng, CHỈ để máy tự chơi thử số (không người chơi nào có) */
    for (const T2 of [TUNE23, TUNE24, (typeof window !== 'undefined' && window.__LVT) || {}]) { const o = T2[gi + 1]; if (!o) continue; if (o.hp) C.hpMul *= o.hp; if (o.boss && C.bossMul) C.bossMul *= o.boss; if (o.set) Object.assign(C, o.set); }
    return C;
  }
  function enter(gi) { init(); late(); gi = Math.max(0, Math.min(NL - 1, gi | 0)); const zz = Math.floor(gi / 10), z = slot(zz); /* 20 ZONE: z = Ô MẪU trong LEVELS (0-4), zz = vùng thật (0-19) */ restore(); const C = cfg(gi); LEVELS[z] = C; CUR = { gi, z: zz, t: z, cfg: C }; try { bakedLi = -1; if (zz >= 5) { lazy(ZONES[zz].bg + '_toi'); } } catch (e) { } if (C.boss && EN[C.boss] && EN[C.boss].pose) { lazy(EN[C.boss].pose); if (EN[C.boss].pose2) lazy(EN[C.boss].pose2); } /* VÒNG 16: nạp sẵn khung đập của trùm */ if (P) { P.last = gi; saveP(); } return z; }
  function restore() { if (!BASE) return; for (let i = 0; i < BASE.length; i++) LEVELS[i] = BASE[i]; }
  const cur = () => CUR && LEVELS[CUR.t] === CUR.cfg ? CUR : null;

  // ======== MÓC VÀO TRẬN ========
  function onStart(St) {
    const c = cur(); if (!c || !St || St.day || St.li !== c.t) return; const C = c.cfg; St.gi = c.gi;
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
      if (c.gi === 3) text(W / 2, C.ruins ? 232 : 200, 'Bats fly over fences: archers hit them', '#d8ecff', 22, 4); // VÒNG 19 (D1)
      else if (c.gi === 4) text(W / 2, 232, 'NEW card: Spirit House. Spirits hit bats too', '#e8dcff', 22, 4.5);
    }
  }
  function onEnd(win) { const c = cur(); if (!c || !S || S.day) return; if (win) { P.s[c.gi] = Math.max(starsOf(c.gi), S.starsWon || 1); saveP(); } }
  const isWon = () => { const c = cur(); return c ? won(c.gi) : false; };
  function hasNext() { const c = cur(); return !!c && c.gi < NL - 1 && open(c.gi + 1); }
  function again(next) { const c = cur(); if (!c) return; const gi = next ? c.gi + 1 : c.gi; if (!open(gi)) { openMap(gi); return; } go(gi); }
  function go(gi) { const z = enter(gi); beep(520, 0.1); enterLevel(z); }
  const pick = () => { const c = cur(); return !!c && c.gi >= 3; }; // vùng 1 từ màn 4: được chọn đội (tướng mới mở dùng được ngay)
  function tease() { // dòng hé lộ màn sau (giao diện dùng ở màn thắng)
    const c = cur(); if (!c) return ''; const g = c.gi + 1; if (g >= NL) return 'You beat every level!';
    if (g % 10 === 0 && !open(g)) return 'Zone ' + (g / 10 + 1) + ' opens at ' + STAR_REQ[g / 10] + ' stars (you have ' + total() + ')';
    try { const ui = !won(g) && typeof unlInfo === 'function' && unlInfo(unlKeys()[g]); if (ui && !keyOn(ui.key)) return 'Next win unlocks: ' + ui.name; } catch (e) { } // 04/12: thắng màn sau mở gì (index.html: unlKeys), ưu tiên hơn trùm / quái mới
    const nm = newMons(g); if (g % 10 === 9) return 'Next: BOSS ' + (MON[cfgBoss(g)] || ['?'])[0] + '!';
    if (g === 4) return 'Next: NEW card Spirit House!'; /* VÒNG 19 (D1) */ if (g % 10 === 4) return 'Next: CHALLENGE ' + CHAL[Math.floor(g / 10)].name; if (nm.length) return 'Next: NEW monster ' + (MON[nm[0]] || [nm[0]])[0] + '!';
    return 'Next: Level ' + (g + 1) + ' ' + ZONES[Math.floor(g / 10)].titles[g % 10];
  }
  const cfgBoss = g => bossOf(Math.floor(g / 10));
  const monsOf = gi => { const C = gi === 0 ? BASE[0] : cfg(gi), s = new Set(Object.keys(C.pool)); for (const q in C.intro || {}) s.add(C.intro[q]); if (C.main) s.add(C.main[0]); if (C.fly) s.add('bat'); if (C.boss) s.add(C.boss); return [...s].filter(t => EN[t] && MON[t]); };
  const NEWC = {}, MOC = {}, monsC = g => MOC[g] || (MOC[g] = monsOf(g)); // 20 ZONE: nhớ danh sách quái từng màn (200 màn: không sinh lại cả trăm màn mỗi lần hỏi)
  function newMons(gi) { if (NEWC[gi]) return NEWC[gi]; const seen = new Set(); for (let g = 0; g < gi; g++) for (const t of monsC(g)) seen.add(t); return NEWC[gi] = monsC(gi).filter(t => !seen.has(t) && t !== 'chest' && !/^z\d+boss$/.test(t)); }

  // ======== BẢN ĐỒ THẾ GIỚI (VÒNG 16: nền a/ban_do.webp 2400x800 phóng 1,6 lần, nút màn nằm TRÊN ĐƯỜNG ĐẤT của ảnh) ========
  // ROAD: tâm con đường trong ảnh ban_do (toạ độ ảnh gốc), dò bằng màu đất rồi chỉnh tay. Mỗi vùng 480 px ảnh = 768 px bản đồ; 10 nút mỗi vùng rải đều theo chiều dài đường.
  const MS = 1.6, MOY = -273, ZWS = 480 * MS, PGW = 2400 * MS, MAPW = NZ * ZWS; // 20 ZONE: bản đồ dài NZ vùng; ảnh ban_do (5 vùng) lặp lại mỗi 5 vùng, vùng 6-20 pha màu riêng (mapSlice)
  const ROAD = [[0, 441], [40, 447], [100, 444], [140, 432], [180, 418], [220, 392], [260, 376], [300, 374], [340, 372], [380, 384], [420, 425], [440, 453], [480, 491], [520, 502], [560, 497], [600, 498], [620, 494], [650, 460], [670, 410], [700, 372], [740, 367], [800, 362], [840, 372], [880, 400], [920, 443], [960, 461], [1020, 460], [1080, 454], [1110, 420], [1140, 357], [1200, 339], [1260, 333], [1320, 339], [1360, 355], [1390, 400], [1420, 446], [1480, 463], [1560, 458], [1620, 434], [1645, 380], [1680, 340], [1720, 345], [1760, 375], [1800, 420], [1850, 450], [1900, 454], [1960, 480], [2000, 478], [2060, 470], [2090, 440], [2120, 398], [2160, 381], [2200, 380], [2260, 385], [2320, 390], [2400, 390]];
  // VÒNG 18 (thiết kế màn): đường đất của ban_do2 (trang 2: Toxic Swamp, Stone Desert, Moonlit Ruins, Crystal Caves, Ashen Fortress), dò bằng màu đất cát rồi làm mượt (chup/v18tm/mask2.png)
  const ROAD2 = [[0, 427], [40, 435], [80, 434], [120, 428], [160, 410], [200, 376], [240, 361], [280, 362], [320, 363], [360, 374], [400, 410], [440, 468], [480, 487], [520, 493], [560, 490], [600, 474], [640, 405], [680, 365], [720, 360], [760, 356], [800, 363], [840, 380], [880, 423], [920, 452], [960, 465], [1000, 460], [1040, 450], [1080, 425], [1120, 362], [1160, 334], [1200, 332], [1240, 328], [1280, 332], [1320, 346], [1360, 401], [1400, 447], [1440, 465], [1480, 468], [1520, 464], [1560, 448], [1600, 389], [1640, 350], [1680, 346], [1720, 346], [1760, 352], [1800, 369], [1840, 410], [1880, 456], [1920, 476], [1960, 482], [2000, 478], [2040, 460], [2080, 407], [2120, 382], [2160, 379], [2200, 381], [2240, 395], [2280, 412], [2320, 421], [2360, 420], [2400, 415]];
  // VÒNG 18: MẢNH BẢN ĐỒ của từng vùng 6-20: [ảnh, mảnh 0-4, pha màu (null = ảnh gốc)]. Vùng không ghi = mảnh z % 5 của ban_do pha màu ZONES[z].mfx như cũ. Vùng 8 Blizzard Pass giữ mảnh băng của ban_do (mảnh 2 của ban_do2 là Moonlit Ruins -> vùng 16)
  const MSRC = { 5: ['ban_do2', 0, null], 6: ['ban_do2', 1, null], 8: ['ban_do2', 3, null], 9: ['ban_do2', 4, null], 11: ['ban_do2', 0, [['color', '#40c0b0', 0.45], ['soft-light', '#b0fff0', 0.2]]], 15: ['ban_do2', 2, null], 19: ['ban_do2', 4, [['color', '#e03030', 0.38], ['soft-light', '#ffb040', 0.25]]] };
  const roadOf = z => MSRC[z] && MSRC[z][0] === 'ban_do2' ? ROAD2 : ROAD, sliceOf = z => MSRC[z] ? MSRC[z][1] : z % 5;
  const roadY = (R, x) => { for (let i = 0; i < R.length - 1; i++) if (x <= R[i + 1][0]) return R[i][1] + (R[i + 1][1] - R[i][1]) * (x - R[i][0]) / (R[i + 1][0] - R[i][0]); return R[R.length - 1][1]; };
  let RP = null, CUM = null, NODES = null, snapP = false, wAcc = 0, wLock = 0;
  function ptAt(s) { let i = 0; while (i < CUM.length - 2 && CUM[i + 1] < s) i++; const t = clamp((s - CUM[i]) / Math.max(1e-6, CUM[i + 1] - CUM[i]), 0, 1); return [RP[i][0] + (RP[i + 1][0] - RP[i][0]) * t, RP[i][1] + (RP[i + 1][1] - RP[i][1]) * t]; }
  function roadInit() {
    if (NODES) return; RP = []; for (let z = 0; z < NZ; z++) { const R = roadOf(z), x0 = sliceOf(z) * 480, pts = [[x0, roadY(R, x0)]]; for (const p of R) if (p[0] > x0 && p[0] < x0 + 480) pts.push(p); pts.push([x0 + 480, roadY(R, x0 + 480)]); for (let i = 0; i < pts.length; i++) { const y = pts[i][1] * MS + MOY; if (z > 0 && i === 0) { const q = RP[RP.length - 1]; q[1] = (q[1] + y) / 2; continue; } RP.push([(z * 480 + pts[i][0] - x0) * MS, y]); } } /* VÒNG 18: đường ghép THEO VÙNG từ mảnh ảnh mà vùng đó dùng (ban_do hay ban_do2), chỗ nối hai vùng lấy điểm giữa */ CUM = [0]; for (let i = 1; i < RP.length; i++) CUM.push(CUM[i - 1] + Math.hypot(RP[i][0] - RP[i - 1][0], RP[i][1] - RP[i - 1][1]));
    const sAtX = X => { for (let i = 0; i < RP.length - 1; i++) if (X <= RP[i + 1][0]) return CUM[i] + (X - RP[i][0]) / (RP[i + 1][0] - RP[i][0]) * (CUM[i + 1] - CUM[i]); return CUM[CUM.length - 1]; };
    NODES = []; for (let z = 0; z < NZ; z++) { const a = sAtX((z * 480 + (z === 0 ? 112 : 40)) * MS), b = sAtX((z * 480 + (z === NZ - 1 ? 380 : 440)) * MS); for (let k = 0; k < 10; k++) { const s = a + (b - a) * k / 9, p = ptAt(s); NODES.push([p[0], p[1], s]); } } /* VÒNG 18 (C6): nút màn 1 và Leo không sát mép trái, nút 200 BOSS không sát mép phải */
  }
  function nodePos(gi) { roadInit(); return NODES[gi]; }
  // 20 ZONE: PHA MÀU ảnh dùng lại (không dùng ctx.filter vì Safari cũ không có): mỗi bước [kiểu trộn, màu, độ đậm] tô đè lên ảnh
  function fxDraw(g, fx, x, y, w, h) { if (!fx) return; g.save(); for (const q of fx) { g.globalCompositeOperation = q[0]; g.globalAlpha = q[2]; g.fillStyle = q[1]; g.fillRect(x, y, w, h); } g.restore(); }
  const MFE = 40, MSL = {}, MSLQ = [];
  function mapSlice(z, im0) { // mảnh bản đồ 480 px ảnh của vùng z (thêm 40 px mỗi bên): VÒNG 18 lấy theo MSRC (ban_do2 khi đã nạp), không thì mảnh z % 5 của ban_do pha màu ZONES[z].mfx / fx; giữ tối đa 6 mảnh trong bộ nhớ
    const q = MSRC[z], im2 = q && (IMG[q[0]] || lazy(q[0])), own = !!im2, im = own ? im2 : im0, s = own ? q[1] : z % 5, noi = !own && IMG.ban_do_noi, key = z + '|' + (own ? 2 : 0) + (noi ? 1 : 0); if (MSL[key]) return MSL[key];
    const c = document.createElement('canvas'); c.width = 480 + 2 * MFE; c.height = 800; const g = c.getContext('2d'), sx = s * 480 - MFE;
    g.drawImage(im, -sx, 0, 2400, 800); if (noi) g.drawImage(noi, 600 - sx, 0, 640, 800);
    if (s === 0) { g.save(); g.translate(MFE, 0); g.scale(-1, 1); g.drawImage(im, 0, 0, MFE, 800, 0, 0, MFE, 800); g.restore(); } // mảnh đầu ảnh: mép trái lấy hình SOI GƯƠNG của chính nó, mờ dần vào vùng trước (không còn đường cắt thẳng giữa hai trang)
    if (s === 4) { g.save(); g.translate(480 + MFE, 0); g.scale(-1, 1); g.drawImage(im, 2400 - MFE, 0, MFE, 800, -MFE, 0, MFE, 800); g.restore(); } // VÒNG 18: mảnh cuối ảnh: mép phải soi gương (trước đây lặp đầu ảnh: lộ mẩu cảnh khác dưới chỗ nối)
    fxDraw(g, own ? q[2] : ZONES[z].mfx || ZONES[z].fx, 0, 0, c.width, 800);
    const gr = g.createLinearGradient(0, 0, 2 * MFE, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, 0, 2 * MFE, 800);
    MSLQ.push(key); if (MSLQ.length > 6) delete MSL[MSLQ.shift()]; return MSL[key] = c;
  }
  let BGC = null; // nền trận pha màu của vùng đang chơi (một tấm 1280x720, đổi vùng thì làm lại)
  function bgFor(li) { // index.html (bakeBoard) hỏi: vùng 6-20 đang chơi ở ô mẫu li thì trả ảnh nền của vùng (đã pha màu); chưa nạp xong thì null (tạm dùng nền vùng mẫu, nạp xong tự vẽ lại)
    const c = cur(); if (!c || c.z < 5 || c.t !== li) return null; const Z = ZONES[c.z], im = IMG[Z.bg + '_toi'] || IMG[Z.bg] || lazy(Z.bg + '_toi'); if (!im) return null; if (!Z.fx) return im;
    const key = c.z + '|' + im.src; if (BGC && BGC.key === key) return BGC.c; const cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H; const g = cv2.getContext('2d'); g.drawImage(im, 0, 0, W, H); fxDraw(g, Z.fx, 0, 0, W, H); BGC = { key, c: cv2 }; return cv2;
  }
  const camMin = () => EX, camMax = () => Math.max(EX, MAPW - W - EX), clampC = v => clamp(v, camMin(), camMax());
  const zoneOfCam = c => { let best = 0; for (let z = 1; z < NZ; z++) if (Math.abs(zoneCam(z) - c) < Math.abs(zoneCam(best) - c)) best = z; return best; }, zoneCam = z => clampC((clamp(z, 0, NZ - 1) + 0.5) * ZWS - W / 2);
  function stepZone(d) { const base = camTo != null ? camTo : cam; camV = 0; snapP = false; camTo = zoneCam(zoneOfCam(base) + d); beep(480, 0.03); }
  const MAP_IMG = ['ban_do', 'ban_do_noi', 'ban_do2','nut_man', 'nut_man_khoa', 'bt_map', 'leo', 'sao_nhanh', 'sao_pet', 'sao_2he', 'sao_vukhi', 'sao_tim', 'sao_it_up'];
  function openMap(gi) {
    init(); late(); roadInit(); if (gi == null) gi = cur() ? CUR.gi : frontier(); restore(); gi = Math.max(0, Math.min(NL - 1, gi)); camTo = clampC(nodePos(gi)[0] - W / 2); if (scene !== 'map') cam = camTo; scene = 'map'; sel = -1; CH = null; snapP = false;
    for (const n of MAP_IMG) lazy(n); { const zq = Math.floor(gi / 10); if (zq >= 5) lazy(ZONES[zq].bg + '_toi'); } /* 03/12: tải sẵn nền vùng đang xem, vào trận khỏi hiện nền tạm */ for (let z = 0; z < NZ; z++) { const b = bossOf(z); if (EN[b]) lazy(EN[b].img || b); } return 'map';
  }
  function quickGi() { init(); const f = frontier(); if (!won(f) && open(f)) return f; for (let g = 0; g <= f; g++) if (starsOf(g) < 3) return g; return f; } // 19/12 CHƠI NHANH: màn kế; vùng sau còn thiếu sao thì về màn đầu tiên chưa đủ 3 sao
  function quick() { const gi = quickGi(); sel = -1; go(gi); if (scene === 'team') { try { if (!teamStart()) return; } catch (e) { } } } // vào thẳng trận với đội đã lưu hoặc đội gợi ý; muốn đổi đội thì chạm màn trên bản đồ
  function menuPrep() { init(); late(); if (scene === 'menu') restore(); }
  function openZone(z) { init(); const f = frontier(), gi = Math.floor(f / 10) === z ? f : z * 10; openMap(gi); }
  function draw() {
    init(); roadInit();
    if (!drag) { if (camTo != null) { cam += (camTo - cam) * 0.16; if (Math.abs(camTo - cam) < 1) { cam = camTo; camTo = null; } } else if (Math.abs(camV) > 0.6) { cam += camV; camV *= 0.9; } else if (snapP) { snapP = false; camV = 0; camTo = zoneCam(zoneOfCam(cam)); } } // thả tay: trôi theo đà rồi DỪNG ĐÚNG VÙNG (snap)
    cam = clampC(cam);
    ctx.fillStyle = '#120c1c'; ctx.fillRect(-EX, 0, W + 2 * EX, H);
    ctx.save(); ctx.translate(-cam, 0);
    const vx0 = cam - EX, vx1 = cam + W + EX, im = IMG.ban_do || lazy('ban_do'); if (!IMG.ban_do_noi) lazy('ban_do_noi'); /* VÒNG 19 (A7): ảnh bản đồ tải lỗi (hết 3 lần thử) thì mỗi 5 giây tự xin tải lại */
    if (im) { if (vx0 < PGW) ctx.drawImage(im, 0, MOY, PGW, 800 * MS); } // nền một tấm, trải hết bề ngang (không còn dải đen giữa các vùng)
    else for (let z = 0; z < NZ; z++) { ctx.fillStyle = ZONES[z].c2; ctx.fillRect(z * ZWS, 0, ZWS, H); }
    if (im && IMG.ban_do_noi && vx1 > 600 * MS && vx0 < 1240 * MS) ctx.drawImage(IMG.ban_do_noi, 600 * MS, MOY, 640 * MS, 800 * MS); // VÒNG 17: dải nối rừng → tuyết (phòng hình, mép alpha mờ dần) đè đúng toạ độ ảnh (600, 0)
    if (im && vx1 > PGW && vx0 < PGW + MFE * MS) { ctx.save(); ctx.translate(PGW, 0); ctx.scale(-1, 1); ctx.drawImage(im, 2400 - MFE, 0, MFE, 800, -MFE * MS, MOY, MFE * MS, 800 * MS); ctx.restore(); } // VÒNG 18: dải lót sau mép phải trang 1 = SOI GƯƠNG mép phải ban_do (trước: lấy đầu ảnh, cỏ xanh, lộ đường cắt dọc ở chỗ nối vùng 5 -> 6)
    if (im) for (let z = 5; z < NZ; z++) { const x0 = z * ZWS - MFE * MS; if (x0 > vx1 || x0 + (480 + 2 * MFE) * MS < vx0) continue; ctx.drawImage(mapSlice(z, im), x0, MOY, (480 + 2 * MFE) * MS, 800 * MS); } // 20 ZONE: vùng 6-20 = mảnh ảnh của vùng (z % 5) pha màu riêng, mép trái mờ dần đè lên vùng trước
    { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(14,6,20,.78)'); g.addColorStop(0.24, 'rgba(14,6,20,.12)'); g.addColorStop(0.78, 'rgba(14,6,20,0)'); g.addColorStop(1, 'rgba(14,6,20,.6)'); ctx.fillStyle = g; ctx.fillRect(vx0, 0, vx1 - vx0, H); }
    for (let z = 0; z < NZ; z++) if (!zoneOpen(z) && (z === 0 || zoneOpen(z - 1))) { let e = z; while (e + 1 < NZ && !zoneOpen(e + 1)) e++; const zx = z * ZWS, zr = (e + 1) * ZWS, FD = 260; if (zx - FD > vx1 || zr < vx0) { z = e; continue; } const gg = ctx.createLinearGradient(zx - FD / 2, 0, zx + FD / 2, 0); for (let k = 0; k <= 6; k++) { const t = k / 6; gg.addColorStop(t, 'rgba(10,6,20,' + (0.55 * t * t * (3 - 2 * t)).toFixed(3) + ')'); } ctx.fillStyle = gg; ctx.fillRect(zx - FD / 2, 0, FD, H); ctx.fillStyle = 'rgba(10,6,20,.55)'; const a0 = Math.max(zx + FD / 2, vx0), a1 = Math.min(zr, vx1); if (a1 > a0) ctx.fillRect(a0, 0, a1 - a0, H); z = e; } /* GD VÒNG 19 (C4): lớp tối vùng khoá vẽ MỘT lần cho cả dải vùng khoá liền nhau, mép mờ dần 260 px (trước: mỗi vùng một lớp, chỗ nối chồng hai lớp thành vạch dọc) */
    for (let z = 0; z < NZ; z++) drawZoneHead(z, vx0, vx1);
    // vệt chấm trên con đường: phần đã qua màu vàng chạy
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let gi = 0; gi < NL - 1; gi++) { const a = NODES[gi], b = NODES[gi + 1]; if (b[0] < vx0 - 60 || a[0] > vx1 + 60) continue; const pts = [[a[0], a[1]]]; for (let i = 0; i < RP.length; i++) if (CUM[i] > a[2] && CUM[i] < b[2]) pts.push(RP[i]); pts.push([b[0], b[1]]);
      const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
      const w = won(gi); ctx.strokeStyle = 'rgba(60,30,10,.35)'; ctx.lineWidth = 12; ctx.setLineDash([3, 15]); ctx.lineDashOffset = w ? -vt * 18 : 0; path(); ctx.stroke();
      ctx.strokeStyle = w ? '#ffd24a' : 'rgba(255,248,230,.7)'; ctx.lineWidth = 7; path(); ctx.stroke(); ctx.setLineDash([]); }
    ctx.lineCap = 'butt';
    const fr = frontier(); UI.wm = []; LAB_R.length = 0; for (let z = 0; z < NZ; z++) { const g = z * 10 + 9, bz = bossOf(z), bi = (EN[bz] && EN[bz].img) || 'ogre'; if (NODES[g][0] < vx0 - 400 || NODES[g][0] > vx1 + 400) continue; const bim = IMG[bi] || IMG.ogre; if (bim) LAB_R.push(bossPlace(g, bim)[4]); }
    for (let gi = 0; gi < NL; gi++) { const [x, y] = NODES[gi]; if (x < vx0 - 90 || x > vx1 + 90) continue; drawNode(gi, x, y, gi === fr); UI.wm.push([gi, x - cam, y]); } for (const f of NODE_LAB) f(); NODE_LAB.length = 0;
    ctx.restore();
    drawTop(); if (sel >= 0) { UI.wmQuick = null; drawPanel(sel); } else drawHint();
    UI.wmArr = {}; for (const s of [-1, 1]) { const ax = s < 0 ? 30 - EX : W - 30 + EX, can = s < 0 ? cam > camMin() + 2 : cam < camMax() - 2; if (!can || sel >= 0) continue;
      let ay = 380, bp = 1e9; { const rs = nodeRects(-1).concat(LAB_R).map(r => [r[0] - cam, r[1], r[2] - cam, r[3]]); for (const yy of [380, 300, 460, 540, 230, 610]) { const p = ovArea([ax - 32, yy - 32, ax + 32, yy + 32], rs) + Math.abs(yy - 380) * 0.5; if (p < bp) { bp = p; ay = yy; } } } UI.wmArr[s] = ay; /* VÒNG 18 (C6): mũi tên tìm chỗ TRỐNG theo chiều dọc (trước: đè nút 184 ở mép trái) */
      ctx.globalAlpha = 0.85; ctx.fillStyle = 'rgba(16,6,18,.72)'; ctx.beginPath(); ctx.arc(ax, ay, 26, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffe8c8'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(ax - 5 * s, ay - 13); ctx.lineTo(ax + 7 * s, ay); ctx.lineTo(ax - 5 * s, ay + 13); ctx.stroke(); ctx.globalAlpha = 1; }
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
    else { lockIcon(hx + 28, y2 + 3, 0.75); txt('Need ' + STAR_REQ[z] + ' stars and beat stage ' + (z * 10), hx + 50, y2, 18, '#fff', 'left', undefined, bw - 64); }
  }
  function starIcon(x, y, r, c) { starPath(ctx, x, y, r); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3a1c10'; ctx.stroke(); }
  function lockIcon(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = '#e8e0f0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -8, 9, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#ffd86a'; ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 2.5; rrp(ctx, -14, -8, 28, 22, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2a1410'; ctx.beginPath(); ctx.arc(0, 2, 3.5, 0, 7); ctx.fill(); ctx.restore(); }
  function pill(s, x, yc, w, bg) { const ph = MINZ ? 30 : 24; ctx.fillStyle = bg; rrp(ctx, x - w / 2, yc - ph / 2, w, ph, ph / 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); txt(s, x, yc + 1, 15, '#fff', 'center', 0, w - 12); return ph; }
  // VÒNG 17 (thiết kế màn): khung chiếm chỗ của từng nút (nút + hàng sao + chữ BOSS) để đặt nhãn và hình trùm vào chỗ trống
  const LAB_R = [], BPOS = {};
  function nodeRects(skip) { const out = []; for (let g = 0; g < NODES.length; g++) { if (g === skip) continue; const [nx, ny] = NODES[g], rr = kind(g) === 'boss' ? 40 : 30; out.push([nx - rr - 5, ny - rr - 5, nx + rr + 5, ny + rr + (kind(g) === 'boss' ? 44 : won(g) ? 24 : 6)]); } return out; }
  function ovArea(R, list) { let s = 0; for (const q of list) { const w = Math.min(R[2], q[2]) - Math.max(R[0], q[0]), h = Math.min(R[3], q[3]) - Math.max(R[1], q[1]); if (w > 0 && h > 0) s += w * h; } return s; }
  function bossPlace(gi, im) { // chỗ vẽ hình trùm cạnh nút trùm: thử trên đầu, lệch ngang, hai bên; chọn chỗ ít đè nút khác nhất (tính một lần cho mỗi ảnh)
    const key = gi + '|' + im.width; if (BPOS[key]) return BPOS[key]; const [x, y] = NODES[gi], r = 40, hh = Math.min(104, 108 * im.height / im.width), ww = hh * im.width / im.height, rs = nodeRects(gi).concat(won(gi) ? [] : [[x - 58, y - 58, x + 58, y + 62]]) /* GD VÒNG 24 (C5): chừa trọn vòng bóng trùm quanh nút */; let best = null;
    for (const [dx, dy] of [[0, -30], [-36, -30], [36, -30], [0, 0], [-36, 0], [36, 0], [-64, 0], [64, 0], [-(r + ww / 2 + 2), r + hh - 22], [r + ww / 2 + 2, r + hh - 22], [-(r + ww / 2 - 10), 40], [r + ww / 2 - 10, 40]]) { const bx = x + dx - ww / 2, by = y - r - hh + 10 + dy, R = [bx + ww * 0.12, by + hh * 0.08, bx + ww * 0.88, by + hh]; const pen = ovArea(R, rs) + (by < 150 ? (150 - by) * ww : 0) + Math.abs(dx) * 2 + dy * 3; if (!best || pen < best[0]) best = [pen, bx, by, R]; }
    return BPOS[key] = [best[1], best[2], ww, hh, best[3]];
  }
  const NODE_LAB = []; function drawNode(gi, x, y, isCur) {
    const z = Math.floor(gi / 10), kd = kind(gi), op = open(gi), st = starsOf(gi), Z = ZONES[z], r = kd === 'boss' ? 40 : 30, p = 0.5 + 0.5 * Math.sin(vt * 4 + gi);
    if (isCur && op) { ctx.globalCompositeOperation = 'lighter'; glow('gold', x, y, r * 2.2 + 8 * p, 0.45 + 0.25 * p); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (kd === 'boss') { const bz = bossOf(z), bi = (EN[bz] && EN[bz].img) || 'ogre', im = IMG[bi] || IMG.ogre, bp = im && bossPlace(gi, im); if (bp) { const src = op ? im : (tinted(IMG[bi] ? bi : 'ogre', '_blk', '#0c0614', 1) || im); ctx.globalAlpha = op ? 1 : 0.85; ctx.drawImage(src, bp[0], bp[1] + (op ? Math.sin(vt * 2.5) * 3 : 0), bp[2], bp[3]); ctx.globalAlpha = 1; } } /* VÒNG 17 (thiết kế màn): hình trùm đặt chỗ TRỐNG (không đè nút bên cạnh, ví dụ Yeti King từng đè nút 29) */
    ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.88, r * 1.1, r * 0.32, 0, 0, 7); ctx.fill();
    const nm = op ? 'nut_man' : 'nut_man_khoa', ni = IMG[nm], d = r * 2.36;
    const mb = kd === 'boss' && !won(gi) ? (IMG.map_boss_bong2 || (typeof lazy === 'function' ? lazy('map_boss_bong2') : null) || IMG.map_boss_bong || (typeof lazy === 'function' ? lazy('map_boss_bong') : null)) : null; /* GD VÒNG 22 (B1): bóng trùm mờ viền sáng a/map_boss_bong2 (chưa tải thì dùng bản cũ) */ /* GD VÒNG 21 (C8): trùm chưa hạ: huy hiệu bóng trùm + dấu "?" (a/map_boss_bong), viền sáng */
    if (mb) { const d2 = r * 2.8, pu = 0.5 + 0.5 * Math.sin(vt * 3 + gi); if (op) { ctx.globalCompositeOperation = 'lighter'; glow('red', x, y, r * 2 + 10 * pu, 0.45 + 0.25 * pu); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; } ctx.save(); if (!op) ctx.globalAlpha = 0.75; ctx.drawImage(mb, x - d2 / 2, y - d2 / 2, d2, d2); ctx.restore(); ctx.lineWidth = 4; ctx.strokeStyle = sel === gi ? '#fff' : op ? 'rgba(255,' + Math.round(170 + 60 * pu) + ',110,' + (0.65 + 0.35 * pu) + ')' : 'rgba(200,190,220,.45)'; ctx.beginPath(); ctx.arc(x, y, r * 1.28, 0, 7); ctx.stroke();
      const nx = x + r * 1.02, ny = y - r * 0.98; ctx.fillStyle = op ? '#8a1410' : '#3a343e'; ctx.beginPath(); ctx.arc(nx, ny, 17, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffe0b0'; ctx.lineWidth = 2.5; ctx.stroke(); txt('' + (gi + 1), nx, ny + 1, 18, '#fff', 'center', 0); if (!op) lockIcon(x + r * 1.02, y + r * 0.85, 0.6); }
    else if (ni) { const src = !op ? ni : kd === 'boss' ? (tinted(nm, '_boss', '#ff3a2a', 0.62, 'color') || ni) : kd === 'chal' ? (tinted(nm, '_chal', '#b44aff', 0.62, 'color') || ni) : ni; ctx.drawImage(src, x - d / 2, y - d / 2, d, d); if (sel === gi) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 7); ctx.stroke(); } }
    else { const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r), c1 = !op ? '#7a7280' : kd === 'chal' ? '#d88aff' : kd === 'boss' ? '#ff6a4a' : Z.col, c2 = !op ? '#3a343e' : kd === 'chal' ? '#5a2a8a' : kd === 'boss' ? '#6a1410' : Z.c2; g.addColorStop(0, '#fff'); g.addColorStop(0.25, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = sel === gi ? '#fff' : '#2a1410'; ctx.stroke(); if (!op) lockIcon(x, y + 4, 0.9); }
    if (kd === 'chal' && op) { ctx.strokeStyle = 'rgba(255,230,120,.9)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.lineDashOffset = vt * 20; ctx.beginPath(); ctx.arc(x, y, r + 8, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (op && !mb) txt('' + (gi + 1), x, y + 1, kd === 'boss' ? 30 : 24, '#fff', 'center', '#1a0c14');
    if (op && won(gi)) NODE_LAB.push(() => { for (let q = 0; q < 3; q++) starIcon(x + (q - 1) * 21, y + r + 12 - (q === 1 ? 4 : 0), 10, q < st ? '#ffd93a' : '#4a3a44'); }); /* 19/12: sao vẽ lượt sau, nút trùm kế bên không che */
    if (kd === 'boss') { const by = y + (mb ? r * 1.28 + 16 : r + (won(gi) ? 40 : 15)), bz = tzMin(18) + 9; ctx.font = font(tzMin(18)); const bw = ctx.measureText('BOSS').width + 20; ctx.fillStyle = 'rgba(40,6,10,.86)'; rrp(ctx, x - bw / 2, by - bz / 2, bw, bz, bz / 2); ctx.fill(); txt('BOSS', x, by + 1, 18, '#ffb09a', 'center'); } /* GD VÒNG 21: chữ BOSS có nền tối */
    // nhãn NEW / CHALLENGE: XẾP CHỒNG PHÍA TRÊN nút (không đè số), Leo đứng trên cùng
    NODE_LAB.push(() => { /* GD VÒNG 16 (C1): nhãn CHALLENGE / NEW và Leo vẽ ở LƯỢT SAU, trên mọi nút (trước: nút kế bên che mất chữ CHALLENGE) */
    // VÒNG 17 (thiết kế màn): chồng nhãn tìm CHỖ TRỐNG (trên / dưới / lệch ngang), không chạm vành nút khác, hình trùm hay nhãn khác; luôn nằm trong khung nhìn
    const labs = []; if (kd === 'chal') labs.push(['CHALLENGE', 112, '#7a2ab8']); if (kd !== 'boss' && op && !won(gi) && newMons(gi).length) labs.push(['NEW', 60, '#e8284a']);
    let top = y - r - 6, lx = x;
    if (labs.length) { const ph = MINZ ? 30 : 24, gap = 4, hs = labs.length * (ph + gap), wmax = Math.max(...labs.map(l => l[1])), below = y + r + (won(gi) ? 26 : 8) + 2, vx0 = cam - EX, vx1 = cam + W + EX;
      let best = null; for (const [dx, up] of [[0, 1], [0, 0], [-34, 1], [34, 1], [-34, 0], [34, 0], [-62, 1], [62, 1], [-62, 0], [62, 0]]) { const cx = clamp(x + dx, vx0 + wmax / 2 + 8, vx1 - wmax / 2 - 8), y0 = up ? top - hs : below, R = [cx - wmax / 2 - 10, y0 - 3, cx + wmax / 2 + 10, y0 + hs + 3]; let pen = ovArea(R, nodeRects(gi)) + ovArea(R, LAB_R) + (y0 < 84 ? 9e3 : 0) + (y0 + hs > H - 84 ? 9e3 : 0) + Math.abs(dx) * 0.5 + (up ? 0 : 6); if (!best || pen < best[0]) best = [pen, cx, y0, up, R]; }
      LAB_R.push(best[4]); let yy = best[2]; for (const l of (best[3] ? labs.slice().reverse() : labs)) { pill(l[0], best[1], yy + ph / 2, l[1], l[2]); yy += ph + gap; } if (best[3]) { top = best[2] - 4; lx = best[1]; } }
    if (isCur && op && IMG.leo) { const bob = Math.abs(Math.sin(vt * 3.4)) * 6; if (kd === 'boss' || labs.length) { const rs = nodeRects(gi).concat(LAB_R), sc = cx => ovArea([cx - 28, y + r * 0.7 - 74, cx + 28, y + r * 0.7], rs) + (cx - 30 < cam - EX + 4 || cx + 30 > Math.min(MAPW, cam + W + EX) - 4 ? 1e5 : 0), lx2 = sc(x - r - 34) <= sc(x + r + 34) ? x - r - 34 : x + r + 34; drawImgH(ctx, 'leo', lx2, y + r * 0.7 - bob, 74); } /* VÒNG 18 (C6): Leo đứng bên TRỐNG của nút (trước: luôn bên trái, che nút 199 cạnh nút trùm 200) */ /* VÒNG 17: nút có nhãn thì Leo đứng cạnh nút, không chen giữa các nhãn */ else drawImgH(ctx, 'leo', lx, top - bob, 72); } });
  }
  function drawTop() {
    ctx.fillStyle = 'rgba(16,6,18,.84)'; ctx.fillRect(-EX, 0, W + 2 * EX, 78); ctx.fillStyle = 'rgba(255,216,106,.35)'; ctx.fillRect(-EX, 77, W + 2 * EX, 2);
    btn(16, 12, 124, 56, '#8a7cff', '#5040c0'); txt('MENU', 78, 40, 24, '#fff', 'center', undefined, 108); UI.wmBack = [12, 6, 134, 68];
    const T = total(); starIcon(170, 40, 16, '#ffd93a'); txt(T + '/' + NL * 3, 192, 41, 24, '#ffe46a', 'left', undefined, 104);
    // rương sao: thanh tiến độ tới rương sau
    const can = Math.floor(T / CHEST_EVERY) > (P.ch || 0), nx = ((P.ch || 0) + 1) * CHEST_EVERY, bx = 306, ph = 0.5 + 0.5 * Math.sin(vt * 5);
    if (can) { ctx.globalCompositeOperation = 'lighter'; glow('gold', bx + 26, 40, 58 + 8 * ph, 0.5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    chestIcon(bx + 26, 42, 1 + (can ? 0.08 * ph : 0), can);
    if (can) { btn(bx + 58, 16, 200, 48, '#7dea6a', '#2f9a3a'); txt('OPEN CHEST!', bx + 158, 41, 22, '#fff', 'center', undefined, 184); UI.wmChest = [bx, 6, 266, 68]; }
    else { UI.wmChest = null; const k = clamp((T - (P.ch || 0) * CHEST_EVERY) / CHEST_EVERY, 0, 1), bw = 222; ctx.fillStyle = 'rgba(0,0,0,.62)'; rrp(ctx, bx + 58, 40, bw, 24, 12); ctx.fill(); ctx.strokeStyle = 'rgba(255,216,106,.8)'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#ffc23a'; rrp(ctx, bx + 60, 42, Math.max(20, (bw - 4) * k), 20, 10); ctx.fill(); txt((T - (P.ch || 0) * CHEST_EVERY) + ' / ' + CHEST_EVERY, bx + 58 + bw / 2, 53, 18, '#fff', 'center', '#3a1c04', bw - 10); txt('Chest at ' + nx + ' stars', bx + 58, 22, 20, '#ffe8c8', 'left', undefined, bw); } /* GD VÒNG 21 (C8): nhãn rương sao to hơn, thanh tiến trình dày, có số */
    // kim cương và SHOP TÁCH RIÊNG (số không dính chữ SHOP)
    if (typeof gemOn !== 'function' || gemOn()) { const gx = 790, gw = 150; ctx.fillStyle = 'rgba(0,0,0,.5)'; rrp(ctx, gx, 16, gw, 48, 24); ctx.fill(); ctx.strokeStyle = 'rgba(127,224,255,.7)'; ctx.lineWidth = 2; ctx.stroke(); if (typeof gemIcon === 'function') gemIcon(gx + 26, 40, 1.05); txt('' + (typeof GEMS !== 'undefined' ? GEMS : 0), gx + 48, 41, 24, '#c8f6ff', 'left', undefined, gw - 58); }
    btn(952, 12, 140, 56, '#4ac8ff', '#1a6aa8'); txt('SHOP', 1022, 40, 24, '#fff', 'center', undefined, 124); UI.wmShop = [786, 6, 310, 68];
    let rdy = false; try { rdy = HIDS.some(heroReady); } catch (e) { }
    btn(1104, 12, 160, 56, '#ffb04a', '#a8541a'); txt('HEROES', 1184, 40, 22, '#fff', 'center', undefined, 144); UI.wmHero = [1100, 6, 168, 68];
    if (rdy) { const r = 12 + 1.5 * ph; ctx.fillStyle = '#e8343a'; ctx.beginPath(); ctx.arc(1258, 18, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); txt('!', 1258, 19, 18, '#fff', 'center', 0); }
  }
  function chestIcon(x, y, s, gold) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.fillStyle = gold ? '#e8a23a' : '#a8743a'; ctx.strokeStyle = '#3a1c08'; ctx.lineWidth = 3; rrp(ctx, -22, -6, 44, 26, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = gold ? '#ffcf5a' : '#c8904a'; ctx.beginPath(); ctx.moveTo(-22, -6); ctx.quadraticCurveTo(0, -30, 22, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffe46a'; rrp(ctx, -5, -6, 10, 13, 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  function drawHint() { // 19/12: thay dòng gợi ý dài bằng nút CHƠI NHANH
    const gi = quickGi(), w = 460, h = 74, x = W / 2 - w / 2, y = 636, p = 0.5 + 0.5 * Math.sin(vt * 4);
    ctx.globalCompositeOperation = 'lighter'; glow('green', W / 2, y + h / 2, 230 + 16 * p, 0.3 + 0.12 * p); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    btn(x, y, w, h, '#7dea6a', '#2f9a3a'); const px = x + 52 + 2 * p, py = y + h / 2; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1c5a24'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(px - 14, py - 20); ctx.lineTo(px + 20, py); ctx.lineTo(px - 14, py + 20); ctx.closePath(); ctx.stroke(); ctx.fill();
    txt('PLAY', x + 170, py + 1, 38, '#fff', 'center', '#1c5a24', 150); txt('Stage ' + (gi + 1), x + 350, py + 1, 28, '#f2ffd8', 'center', '#1c5a24', 180); UI.wmQuick = [x - 6, y - 6, w + 12, h + 12];
  }
  const S3IMG = { fast: 'sao_nhanh', pet: 'sao_pet', el2: 'sao_2he', wpn: 'sao_vukhi', last: 'sao_tim', pu: 'sao_it_up' };
  const S3C = {}; // 20 ZONE: nhớ kết quả (star3Of duyệt mọi màn trước đó: 200 màn thì không tính lại mỗi khung hình)
  function star3Key(gi) { if (S3C[gi]) return S3C[gi]; // điều kiện sao thứ 3 của màn (luật phòng logic: star3Of trong index.html), cùng số đợt như lúc vào trận
    if (gi <= 0 || typeof star3Of !== 'function') return null; try { let n = cfg(gi).waves.length; const q = typeof CAN50 !== 'undefined' && CAN50[gi + 1]; if (q && q[2] && n < q[2]) n = q[2]; return S3C[gi] = star3Of(gi, n); } catch (e) { return null; }
  }
  function drawPanel(gi) {
    const z = Math.floor(gi / 10), k = gi % 10, C = gi === 0 ? BASE[0] : cfg(gi), Z = ZONES[z], op = open(gi), x = 150, y = 470, w = 980, h = 236;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(-EX, 0, W + 2 * EX, H);
    ctx.fillStyle = 'rgb(20,10,28)'; /* VÒNG 17: bảng màn ĐẶC, không lộ số nút phía sau */ rrp(ctx, x, y, w, h, 24); ctx.fill(); ctx.strokeStyle = Z.col; ctx.lineWidth = 4; ctx.stroke();
    txt('STAGE ' + (gi + 1), x + 30, y + 30, 24, Z.col, 'left', undefined, 420); txt(Z.titles[k], x + 30, y + 68, 34, '#fff', 'left', undefined, 420);
    const tw = typeof TWIST !== 'undefined' && typeof TWIST_TXT !== 'undefined' ? TWIST_TXT[TWIST[gi + 1] || (C.ruins ? 'ruins' : '')] : null;
    const tag = k === 9 ? ['BOSS: ' + ((MON[bossOf(z)] || [''])[0]).toUpperCase(), '#ff7a5a'] : k === 4 ? ['CHALLENGE: ' + CHAL[z].name, '#e8a0ff'] : tw ? [tw[0], tw[2]] : null;
    if (tag) txt(tag[0], x + 30, y + 106, 21, tag[1], 'left', undefined, 420);
    txt(k === 4 ? CHAL[z].tip : k === 9 ? (MON[bossOf(z)] || ['', ''])[1] : tw ? tw[1] : Z.tip, x + 30, y + (tag ? 140 : 108), 19, '#e8dcc8', 'left', undefined, 430);
    for (let q = 0; q < 3; q++) starIcon(x + 44 + q * 36, y + 196, 15, q < starsOf(gi) ? '#ffd93a' : '#4a3a44');
    const s3 = star3Key(gi);
    if (s3 && typeof STAR3 !== 'undefined' && STAR3[s3]) { const si = IMG[S3IMG[s3]]; if (si) ctx.drawImage(si, x + 150, y + 176, 40, 40); else if (S3IMG[s3]) lazy(S3IMG[s3]); txt(STAR3[s3][0], x + 198, y + 197, 18, '#ffe8a0', 'left', undefined, 262); }
    else txt(won(gi) ? 'Replay for more stars' : 'Win to earn stars', x + 160, y + 197, 18, won(gi) ? '#c8ffb8' : '#ffe46a', 'left', undefined, 290);
    // quái của màn: ô 68x80, nhãn NEW nằm TRONG đầu ô (không đè chữ Monsters)
    const ms = monsOf(gi).filter(t => t !== 'chest').slice(0, 8), nw = newMons(gi), mx0 = x + 480; txt('Monsters', mx0, y + 26, 20, '#d8d0e8', 'left', undefined, 300);
    ms.forEach((t, i) => { const im = IMG[(EN[t].img || t)] || null, bx = mx0 + (i % 4) * 78, by = y + 48 + Math.floor(i / 4) * 88, seen = typeof SEEN === 'undefined' || SEEN[t] || won(gi), isN = nw.includes(t); ctx.fillStyle = isN ? 'rgba(255,58,90,.16)' : 'rgba(255,255,255,.07)'; rrp(ctx, bx, by, 68, 80, 12); ctx.fill();
      if (im) { const hh = EN[t].boss ? 58 : 52, ww = Math.min(66, hh * im.width / im.height), h2 = ww * im.height / im.width, src = seen ? im : (tinted(EN[t].img || t, '_mo', '#6a5a86', 1) || im); ctx.drawImage(src, bx + 34 - ww / 2, by + 76 - h2, ww, h2); if (!seen) txt('?', bx + 34, by + 44, 30, '#fff'); } else { lazy(EN[t].img || t); txt('?', bx + 34, by + 46, 30, '#fff'); }
      if (isN) { ctx.fillStyle = '#ff3a5a'; rrp(ctx, bx + 8, by + 3, 52, 19, 9); ctx.fill(); txt('NEW', bx + 34, by + 13, 13, '#fff', 'center', 0, 46); } });
    if (won(gi)) txt('Replay for more stars', x + w - 105, y + h - 116, 17, '#c8ffb8', 'center', undefined, 176); else { gemIcon(x + w - 126, y + h - 118, 1.1); txt('x2', x + w - 106, y + h - 116, 24, '#ffe46a', 'left'); } /* 19/12: thắng lần đầu: hình kim cương x2 thay câu chữ li ti */
    if (op) { btn(x + w - 190, y + h - 96, 170, 80, '#7dea6a', '#2f9a3a'); txt('PLAY', x + w - 105, y + h - 56, 38, '#fff', 'center', undefined, 150); UI.wmPlay = [x + w - 190, y + h - 96, 170, 80]; }
    else { UI.wmPlay = null; lockIcon(x + w - 160, y + h - 56, 1.1); txt(gi % 10 === 0 && won(gi - 1) ? 'Need ' + STAR_REQ[z] + ' stars' : 'Beat stage ' + gi, x + w - 134, y + h - 58, 20, '#e8e0f0', 'left', undefined, 122); }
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
    if (inR(UI.wmQuick, x, y)) { quick(); return; }
    { const A = UI.wmArr || {}; if (A[-1] != null && x < 70 - EX && Math.abs(y - A[-1]) < 40) { stepZone(-1); return; } if (A[1] != null && x > W - 70 + EX && Math.abs(y - A[1]) < 40) { stepZone(1); return; } } // VÒNG 18: vùng chạm theo đúng chỗ mũi tên đang vẽ
    if (y > 82) { let best = -1, bd = 62; for (const [gi, nx, ny] of UI.wm || []) { const d = Math.hypot(x - nx, y - ny); if (d < bd) { bd = d; best = gi; } } if (best >= 0) { sel = best; beep(open(best) ? 620 : 200, 0.06); return; } }
  }
  const busy = () => (typeof codex !== 'undefined' && (codex || HEROV || SHOPV || UNLV)) || (window.__ovlT && performance.now() - window.__ovlT < 450);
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
  // ======== 20 ZONE: HÀNG THẺ VÙNG CUỘN NGANG Ở MENU (kéo chuột / vuốt, bánh xe, hai mũi tên; tự cuộn tới vùng đang chơi) ========
  // Thẻ i nằm ở x = 44 + i * 192 - mSc, chỉ vẽ trong khung [MCX, MCX + MCW]. Chạm (nhấn rồi thả không kéo) mới mở bản đồ vùng: index.html gọi LV50.open lúc NHẤN thì bỏ qua (mDrag), việc mở làm ở lúc THẢ (menuTap).
  let mSc = 0, mTo = null, mV = 0, mDrag = null, mSeen = -1e9, mFresh = 1; /* VÒNG 19 (A1): mFresh = vừa rời menu, lần vẽ menu kế tiếp mới đặt lại mSc (không dựa vào khung > 500 ms nữa) */
  const MCX = 40, MCW = 960, MG = 34, MC0 = MCX + MG + 4, MPIT = 178 /* 03/12: thẻ 172 + hở 6: hàng hiện ĐỦ 5 thẻ, mũi tên không cắt ngang thẻ */, mMax = () => Math.max(0, NZ * MPIT - (MCW - 2 * MG)), /* MG = rãnh mũi tên mỗi đầu; khung thẻ = [MCX + MG, MCX + MCW - MG] */ mSnap = v => clamp(Math.round(v / MPIT) * MPIT, 0, mMax()), allOpen = () => typeof DEV !== 'undefined' && DEV && QS.has('all');
  function mTick() {
    const now = performance.now(); if (mFresh) { mFresh = 0; if (!mDrag) { mSc = mSnap((Math.floor(Math.max(0, frontier()) / 10) - 1) * MPIT); mTo = null; mV = 0; } } /* vừa vào menu: vùng đang chơi là thẻ thứ 2 trong hàng. VÒNG 19 (A1): KHÔNG xoá mDrag (lỗi: khung đầu menu dài > 500 ms xoá mDrag giữa lúc nhấn và thả, chạm đầu bị nuốt) */ mSeen = now;
    if (mDrag) return; if (mTo != null) { mSc += (mTo - mSc) * 0.22; if (Math.abs(mTo - mSc) < 1) { mSc = mTo; mTo = null; } } else if (Math.abs(mV) > 0.5) { mSc = clamp(mSc + mV, 0, mMax()); mV *= 0.92; if (Math.abs(mV) <= 0.5) mTo = mSnap(mSc); }
  }
  function mArrows() {
    UI.lvArr = []; for (const s of [-1, 1]) { const can = s < 0 ? mSc > 2 : mSc < mMax() - 2, ax = s < 0 ? MCX + MG / 2 - 1 : MCX + MCW - MG / 2 + 1, ay = 529, ph = can ? 0.5 + 0.5 * Math.sin(vt * 4) : 0;
      ctx.globalAlpha = can ? 1 : 0.35; ctx.fillStyle = can ? 'rgba(60,30,90,.92)' : 'rgba(16,6,18,.7)'; rrp(ctx, ax - 14, 468, 28, 122, 12); ctx.fill(); ctx.strokeStyle = '#ffd86a'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax - 4 * s + ph * 2 * s, ay - 12); ctx.lineTo(ax + 6 * s + ph * 2 * s, ay); ctx.lineTo(ax - 4 * s + ph * 2 * s, ay + 12); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1; if (can) UI.lvArr.push([ax - 22, 460, 44, 138, s]); }
    const bw = 320, bx = MCX + MCW / 2 - bw / 2, by = 597, k = MCW / (NZ * MPIT), k0 = mSc / (NZ * MPIT); ctx.fillStyle = 'rgba(0,0,0,.5)'; rrp(ctx, bx, by, bw, 7, 3.5); ctx.fill(); ctx.fillStyle = '#ffd86a'; rrp(ctx, bx + bw * k0, by, Math.max(24, bw * k), 7, 3.5); ctx.fill(); // vạch cho biết đang xem đoạn nào của 20 vùng
  }
  function menuTap(x, y) {
    for (const a of UI.lvArr || []) if (inR(a, x, y)) { mTo = mSnap((mTo != null ? mTo : mSc) + a[4] * 5 * MPIT); mV = 0; beep(480, 0.03); return; }
    if (y < 468 || y > 590 || x < MCX + MG || x > MCX + MCW - MG) return; const u = x - MC0 + mSc, i = Math.floor(u / MPIT); if (i < 0 || i >= NZ || u - i * MPIT > 172) return;
    if (zoneOpen(i) || allOpen()) openZone(i); else { beep(200, 0.06); openMap(i * 10); } // vùng còn khoá: vẫn mở bản đồ tới vùng đó (thấy ngay cần bao nhiêu sao)
  }
  const CARDC = {};
  function cardBg(i) { // ảnh thẻ vùng: 5 vùng đầu trả ảnh nền gốc (vẽ như cũ); vùng 6-20 trả mảnh ảnh ĐÃ PHA MÀU cỡ thẻ (làm một lần rồi nhớ), kèm hệ số cân độ sáng __bri
    if (i < 5) return IMG['bg' + (i + 1)] || lazy('bg' + (i + 1) + '_the') || IMG['bg' + (i + 1) + '_toi'] || null; /* VÒNG 18 (tối ưu tải): thẻ vùng 1-5 dùng ảnh nhỏ bgN_the (640x360, ~35 KB) thay ảnh nền gốc (~150 KB): menu đỡ ~570 KB lúc đầu; nền gốc đã nạp thì dùng nền gốc */
    const Z = ZONES[i], im = IMG[Z.bg] || lazy(Z.bg) || IMG[Z.bg + '_toi'] || null; if (!im) return null; const key = i + '|' + im.src; if (CARDC[key]) return CARDC[key];
    const c = document.createElement('canvas'); c.width = 348; c.height = 224; const g = c.getContext('2d'), kx = im.width / W, ky = im.height / H; g.drawImage(im, 250 * kx, 110 * ky, 560 * kx, 360 * ky, 0, 0, 348, 224); fxDraw(g, Z.fx, 0, 0, 348, 224);
    let v = 1.3; try { const d = g.getImageData(0, 0, 348, 224).data; let L = 0, n = 0; for (let q = 0; q < d.length; q += 16) { L += 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]; n++; } v = Math.max(0.8, Math.min(2.6, 128 / Math.max(20, L / n))); } catch (e) { }
    c.__card = 1; c.__bri = +v.toFixed(2); return CARDC[key] = c;
  }
  function hookMenu() {
    const c = document.getElementById('c'); if (!c || c.__lv20) return; c.__lv20 = 1;
    const inRow = p => p.x >= MCX && p.x <= MCX + MCW && p.y >= 440 && p.y <= 606, mOk = () => false && scene === 'menu' && !busy() && !portrait() && !(window.GC && (GC.open || GC.adOn));
    addEventListener('pointerdown', ev => { mDrag = null; if (ev.target !== c || !mOk()) return; const p = toLogic(ev); if (!inRow(p)) return; mDrag = { x: p.x, s0: mSc, moved: false, lx: p.x }; mTo = null; mV = 0; }, true);
    addEventListener('pointermove', ev => { if (!mDrag) return; if (scene !== 'menu') { mDrag = null; return; } const p = toLogic(ev); if (!mDrag.moved && Math.abs(p.x - mDrag.x) > 12) mDrag.moved = true; if (mDrag.moved) { mV = mDrag.lx - p.x; mSc = clamp(mDrag.s0 - (p.x - mDrag.x), 0, mMax()); } mDrag.lx = p.x; }, true);
    addEventListener('pointerup', ev => { const d = mDrag; mDrag = null; if (!mOk()) return; if (d && d.moved) { mV = clamp(mV, -60, 60); if (Math.abs(mV) <= 0.5) mTo = mSnap(mSc); return; } if (!d && ev.target !== c) return; const p = toLogic(ev); if (!d && !inRow(p)) return; menuTap(p.x, p.y); }, true); /* VÒNG 19 (A1): thả trong hàng thẻ luôn gọi menuTap */
    (function wch() { if (scene !== 'menu') mFresh = 1; requestAnimationFrame(wch); })(); /* VÒNG 19 (A1): theo dõi rời menu */
    addEventListener('pointercancel', () => { mDrag = null; }, true);
    c.addEventListener('wheel', ev => { if (!mOk()) return; const p = toLogic(ev); if (!inRow(p)) return; ev.preventDefault(); const dv = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY; if (!dv) return; mTo = mSnap((mTo != null ? mTo : mSc) + Math.sign(dv) * MPIT); mV = 0; }, { passive: false });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => { hook(); hookMenu(); }); else setTimeout(() => { hook(); hookMenu(); }, 0);


  // ======== 5 THẺ VÙNG Ở MENU (thay 5 thẻ màn cũ, cùng chỗ, cùng cỡ) ========
  const ZBRI = {}; // 03/12: cân ĐỘ SÁNG ảnh 5 thẻ vùng về cùng một mức (ảnh tuyết vốn sáng hơn ảnh rừng, núi lửa)
  function zBri(bg, i) { const k = i + '|' + bg.src; if (ZBRI[k]) return ZBRI[k]; let v = 1.5; try { const c = document.createElement('canvas'); c.width = 32; c.height = 20; const g = c.getContext('2d'), kx = bg.width / W, ky = bg.height / H; g.drawImage(bg, 250 * kx, 110 * ky, 560 * kx, 360 * ky, 0, 0, 32, 20); const d = g.getImageData(0, 0, 32, 20).data; let L = 0; for (let q = 0; q < d.length; q += 4) L += 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]; L /= d.length / 4; v = Math.max(0.7, Math.min(3, 128 / Math.max(20, L))); } catch (e) {} return ZBRI[k] = +v.toFixed(2); }
  function menuCards() {
    init(); late(); if (scene === 'menu') restore(); UI.lv = []; mTick(); ctx.save(); ctx.beginPath(); ctx.rect(MCX + MG, 418, MCW - 2 * MG, 176); ctx.clip(); // 20 ZONE: 20 thẻ cuộn ngang, chỉ vẽ trong khung hàng thẻ
    for (let i = 0; i < NZ; i++) { if (MC0 + i * MPIT - mSc > MCX + MCW - MG || MC0 + i * MPIT - mSc + 172 < MCX + MG) continue; const Z = ZONES[i]; const open1 = zoneOpen(i) || (typeof DEV !== 'undefined' && DEV && QS.has('all')), w = 172, x = MC0 + i * MPIT - Math.round(mSc), y = 468, h = 122, bg = cardBg(i), mon = ZONES[i].mon, mi = IMG[(EN[mon] && EN[mon].img) || mon] || lazy((EN[mon] && EN[mon].img) || mon); /* VÒNG 19: thẻ vùng 2-5 xin ảnh quái chủ đạo (trước chỉ vùng 6+ nên vùng 2-5 hiện goblin); chưa nạp xong thì chưa vẽ quái, không thay bằng goblin */
      btn(x, y, w, h, open1 ? ['#e8924a', '#4aa86a', '#5a9ae8', '#e8603a', '#9a72e8'][i] || Z.col : '#6a6470', open1 ? ['#8a3a1a', '#1a5a34', '#243a8a', '#7a1e10', '#3a2470'][i] || Z.c2 : '#3a343e');
      ctx.save(); rrp(ctx, x + 5, y + 5, w - 10, h - 10, 12); ctx.clip();
      if (bg && bg.__card) { if ('filter' in ctx) ctx.filter = 'brightness(' + bg.__bri + ') saturate(1.2) contrast(1.08)'; ctx.drawImage(bg, x + 5, y + 5, w - 10, h - 10); if ('filter' in ctx) ctx.filter = 'none'; } /* 20 ZONE: vùng 6-20 ảnh đã pha màu riêng */
      else if (bg) { const kx = bg.width / W, ky = bg.height / H; ctx.globalAlpha = 1; if ('filter' in ctx) ctx.filter = 'brightness(' + zBri(bg, i) + ') saturate(1.45) contrast(1.08)'; ctx.drawImage(bg, 250 * kx, 110 * ky, 560 * kx, 360 * ky, x + 5, y + 5, w - 10, h - 10); if ('filter' in ctx) ctx.filter = 'none'; ctx.globalAlpha = 1; } /* 03/12: HIỆN RÕ ẢNH VÙNG (cả vùng khoá) */
      { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(14,6,20,.6)'); g.addColorStop(0.42, 'rgba(14,6,20,' + (open1 ? 0 : 0.12) + ')'); g.addColorStop(0.66, 'rgba(14,6,20,' + (open1 ? 0 : 0.12) + ')'); g.addColorStop(1, 'rgba(14,6,20,.7)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
      if (mi) { const hh = 76, ww = hh * mi.width / mi.height, src = open1 ? mi : tinted((EN[mon] && EN[mon].img) || mon, '_blk', '#0c0614', 1) || mi; ctx.globalAlpha = open1 ? 1 : 0.75; ctx.drawImage(src, x + w - ww - 6, y + h - hh - 5 + (open1 ? Math.sin(vt * 3 + i) * 2 : 0), ww, hh); ctx.globalAlpha = 1; }
      ctx.restore(); ctx.shadowColor = 'rgba(8,4,14,.95)'; ctx.shadowBlur = 8; /* 03/12: bỏ bảng đen sau chữ (che cảnh), chỉ để bóng tối quanh chữ */
      { const zl = () => txt('ZONE ' + (i + 1), x + 14, y + 23, 20, open1 ? '#ffe46a' : '#e8e0f0', 'left'); /* 03/12: điện thoại, tên hai dòng thì bỏ dòng ZONE n cho khỏi chồng chữ */ const nm = window.LT ? LT(ZONES[i].name) : ZONES[i].name /* VÒNG 18 (đa ngôn ngữ): dịch NGUYÊN tên rồi mới cắt dòng */, mw = w - 26, nc = open1 ? '#fff' : '#f0eaf6', zf = Math.max(19, MINZ ? Math.ceil(MINZ / UIK) : 0); ctx.font = font(zf); const ws = nm.split(' '); /* VÒNG 18 (C5): tên vùng dài không bị BÓP: xuống hai dòng */
        if (ctx.measureText(nm).width <= mw * 1.04 || ws.length < 2) { zl(); txt(nm, x + 14, y + 51, 19, nc, 'left', undefined, mw); }
        else { if (!MINZ) zl(); /* GD VÒNG 19 (C5): điện thoại, tên hai dòng: số vùng thành HUY HIỆU tròn ở đầu hàng sao (dòng ZONE n không còn chỗ ở cỡ chữ 16 px thật) */ let bk = 1, bw = 1e9; for (let q = 1; q < ws.length; q++) { const m = Math.max(ctx.measureText(ws.slice(0, q).join(' ')).width, ctx.measureText(ws.slice(q).join(' ')).width); if (m < bw) { bw = m; bk = q; } } const l1 = MINZ ? 27 : 45, l2 = MINZ ? Math.round(l1 + zf * 0.92) : 66; txt(ws.slice(0, bk).join(' '), x + 14, y + l1, 18, nc, 'left', undefined, mw); txt(ws.slice(bk).join(' '), x + 14, y + l2, 18, nc, 'left', undefined, mw); } }
      { const dy = MINZ ? 5 : 0; /* VÒNG 18: điện thoại chữ to: hàng sao xuống 5 px cho hai dòng tên */ const zb = MINZ ? 34 : 0; if (zb) { const bx = x + 26, by = y + 95 + dy; ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(bx, by, 17, 0, 7); ctx.fillStyle = open1 ? '#ffd24a' : '#8a8494'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = open1 ? '#7a3a08' : '#2a2430'; ctx.stroke(); txt('' + (i + 1), bx, by + 1, 20, open1 ? '#4a1a04' : '#fff', 'center', 'rgba(0,0,0,0)'); ctx.shadowBlur = 8; } /* GD VÒNG 19 (C5): điện thoại: số vùng là huy hiệu tròn đầu hàng sao */ if (open1) { starIcon(x + 30 + zb, y + 95 + dy, 15, '#ffd93a'); txt(zoneStars(i) + '/30', x + 52 + zb - (zb ? 6 : 0), y + 96 + dy, 22, '#fff', 'left', undefined, w - 66 - zb + (zb ? 6 : 0)); /* GD VÒNG 24 (C4): số sao chừa lề phải 14 px */ }
      else { lockIcon(x + 32 + zb, y + 96 + dy, 1); if (zb) { starIcon(x + 58 + zb, y + 95 + dy, 13, '#cfc8d8'); txt('' + STAR_REQ[i], x + 72 + zb, y + 97 + dy, 20, '#e8e0f0', 'left'); } else txt(STAR_REQ[i] + ' stars', x + 56, y + 97 + dy, 20, '#e8e0f0', 'left'); } }
      ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
      { const xa = Math.max(x, MCX + MG), xb = Math.min(x + w, MCX + MCW - MG); if (open1 && xb - xa > 40) UI.lv[i] = [xa, y, xb - xa, h]; } // chỉ phần thẻ đang lộ trong khung mới nhận chạm
    }
    { // VÒNG 16: nút BẢN ĐỒ (a/bt_map) gắn trên thẻ vùng đang chơi: chạm thẻ là mở bản đồ thế giới
      const z = Math.floor(frontier() / 10), im = IMG.bt_map || lazy('bt_map'); if (im && UI.lv[z]) { const s = 52 + 3 * Math.sin(vt * 3), cx = MC0 + z * MPIT - Math.round(mSc) + 172 - 26, cy = 468 - 21; /* VÒNG 18 (C5): nút bản đồ nằm TRÊN mép thẻ, không đè tên vùng */ ctx.globalCompositeOperation = 'lighter'; glow('gold', cx, cy, 44, 0.35); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(im, cx - s / 2, cy - s / 2, s, s); }
    }
    ctx.restore(); mArrows(); // 20 ZONE: hết khung cắt của hàng thẻ; mũi tên trái / phải và vạch vị trí
  }
  return { go, init, enter, restore, cfg, cur, onStart, onEnd, won: isWon, hasNext, again, pick, tease, open: z => z == null ? openMap() : mDrag ? null /* 20 ZONE: đang nhấn trên hàng thẻ cuộn: thả tay mới mở (menuTap) */ : openZone(z), openMap, quick, quickGi, menuPrep, NZ, NL, bgFor, bossOf, slot, get mSc() { return mSc; }, mScroll: v => { mTo = mSnap(v); }, mJump: v => { mSc = clamp(v, 0, mMax()); mTo = null; mV = 0; }, draw, menuCards, newMons, monsOf, total, frontier, levelOpen: open, ZONES, CHAL, STAR_REQ, get P() { return P; }, setP: p => { P = p; }, get cam() { return cam; } };
})();
