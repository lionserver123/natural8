/* Natural8 Texas Hold'em Poker Odds Calculator — Pure Vanilla JS (Zero Dependencies) */
(function (root) {
  'use strict';

  var RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
  var SUITS = [
    { key: 's', symbol: '♠', label: '黑桃', colorClass: 'suit-s' },
    { key: 'h', symbol: '♥', label: '紅心', colorClass: 'suit-h' },
    { key: 'd', symbol: '♦', label: '方塊', colorClass: 'suit-d' },
    { key: 'c', symbol: '♣', label: '梅花', colorClass: 'suit-c' }
  ];
  var HAND_NAMES = [
    '高牌 (High Card)',
    '一對 (One Pair)',
    '兩對 (Two Pair)',
    '三條 (Three of a Kind)',
    '順子 (Straight)',
    '同花 (Flush)',
    '葫蘆 (Full House)',
    '四條 (Four of a Kind)',
    '同花順 (Straight Flush)'
  ];

  var RANK_MAP = {};
  for (var r = 0; r < RANKS.length; r++) {
    RANK_MAP[RANKS[r]] = r;
  }
  var SUIT_MAP = { s: 0, h: 1, d: 2, c: 3 };

  // Precompute 13-bit rank mask lookup tables (8192 entries)
  var HIGH_BIT = new Int8Array(8192);
  var STRAIGHT_HIGH = new Uint8Array(8192);
  var TOP2_SCORE = new Int32Array(8192);
  var TOP3_SCORE = new Int32Array(8192);
  var TOP5_SCORE = new Int32Array(8192);

  (function initTables() {
    for (var mask = 0; mask < 8192; mask++) {
      // Highest bit
      var hb = -1;
      for (var b = 12; b >= 0; b--) {
        if (mask & (1 << b)) {
          hb = b;
          break;
        }
      }
      HIGH_BIT[mask] = hb;

      // Straight detection (high rank index: 12 = A-high, ..., 4 = 6-high, 3 = 5-high wheel)
      var sh = 0;
      for (var top = 12; top >= 4; top--) {
        var seq = 0x1f << (top - 4);
        if ((mask & seq) === seq) {
          sh = top;
          break;
        }
      }
      if (!sh && (mask & 0x100f) === 0x100f) {
        sh = 3; // A-2-3-4-5 wheel straight
      }
      STRAIGHT_HIGH[mask] = sh;

      // Top 2, 3, 5 rank kickers packed into 4-bit nibbles
      var c2 = 0, s2 = 0;
      var c3 = 0, s3 = 0;
      var c5 = 0, s5 = 0;
      for (var k = 12; k >= 0; k--) {
        if (mask & (1 << k)) {
          if (c2 < 2) { s2 = (s2 << 4) | k; c2++; }
          if (c3 < 3) { s3 = (s3 << 4) | k; c3++; }
          if (c5 < 5) { s5 = (s5 << 4) | k; c5++; }
        }
      }
      TOP2_SCORE[mask] = s2;
      TOP3_SCORE[mask] = s3;
      TOP5_SCORE[mask] = s5;
    }
  })();

  function parseCard(str) {
    if (typeof str === 'number') {
      return (str >= 0 && str < 52) ? str : -1;
    }
    if (typeof str !== 'string') return -1;
    var s = str.trim();
    if (s.length === 3 && s.slice(0, 2) === '10') {
      s = 'T' + s[2];
    }
    if (s.length !== 2) return -1;
    var rk = RANK_MAP[s[0].toUpperCase()];
    var su = SUIT_MAP[s[1].toLowerCase()];
    if (rk === undefined || su === undefined) return -1;
    return (rk << 2) | su;
  }

  function cardToCode(card) {
    return RANKS[card >> 2] + SUITS[card & 3].key;
  }

  function cardToDisplay(card) {
    var r = RANKS[card >> 2];
    return (r === 'T' ? '10' : r) + SUITS[card & 3].symbol;
  }

  // Exact, zero-allocation 7-card Texas Hold'em evaluator
  function evaluate7(c0, c1, c2, c3, c4, c5, c6) {
    var rm = 0, pairs = 0, trips = 0, quads = 0;
    var s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    var sc0 = 0, sc1 = 0, sc2 = 0, sc3 = 0;
    var c, bit, su;

    // Unrolled loop for 7 cards
    c = c0; bit = 1 << (c >> 2);
    if (rm & bit) { if (pairs & bit) { if (trips & bit) quads |= bit; else trips |= bit; } else pairs |= bit; } else rm |= bit;
    su = c & 3; if (su === 0) { s0 |= bit; sc0++; } else if (su === 1) { s1 |= bit; sc1++; } else if (su === 2) { s2 |= bit; sc2++; } else { s3 |= bit; sc3++; }

    c = c1; bit = 1 << (c >> 2);
    if (rm & bit) { if (pairs & bit) { if (trips & bit) quads |= bit; else trips |= bit; } else pairs |= bit; } else rm |= bit;
    su = c & 3; if (su === 0) { s0 |= bit; sc0++; } else if (su === 1) { s1 |= bit; sc1++; } else if (su === 2) { s2 |= bit; sc2++; } else { s3 |= bit; sc3++; }

    c = c2; bit = 1 << (c >> 2);
    if (rm & bit) { if (pairs & bit) { if (trips & bit) quads |= bit; else trips |= bit; } else pairs |= bit; } else rm |= bit;
    su = c & 3; if (su === 0) { s0 |= bit; sc0++; } else if (su === 1) { s1 |= bit; sc1++; } else if (su === 2) { s2 |= bit; sc2++; } else { s3 |= bit; sc3++; }

    c = c3; bit = 1 << (c >> 2);
    if (rm & bit) { if (pairs & bit) { if (trips & bit) quads |= bit; else trips |= bit; } else pairs |= bit; } else rm |= bit;
    su = c & 3; if (su === 0) { s0 |= bit; sc0++; } else if (su === 1) { s1 |= bit; sc1++; } else if (su === 2) { s2 |= bit; sc2++; } else { s3 |= bit; sc3++; }

    c = c4; bit = 1 << (c >> 2);
    if (rm & bit) { if (pairs & bit) { if (trips & bit) quads |= bit; else trips |= bit; } else pairs |= bit; } else rm |= bit;
    su = c & 3; if (su === 0) { s0 |= bit; sc0++; } else if (su === 1) { s1 |= bit; sc1++; } else if (su === 2) { s2 |= bit; sc2++; } else { s3 |= bit; sc3++; }

    c = c5; bit = 1 << (c >> 2);
    if (rm & bit) { if (pairs & bit) { if (trips & bit) quads |= bit; else trips |= bit; } else pairs |= bit; } else rm |= bit;
    su = c & 3; if (su === 0) { s0 |= bit; sc0++; } else if (su === 1) { s1 |= bit; sc1++; } else if (su === 2) { s2 |= bit; sc2++; } else { s3 |= bit; sc3++; }

    c = c6; bit = 1 << (c >> 2);
    if (rm & bit) { if (pairs & bit) { if (trips & bit) quads |= bit; else trips |= bit; } else pairs |= bit; } else rm |= bit;
    su = c & 3; if (su === 0) { s0 |= bit; sc0++; } else if (su === 1) { s1 |= bit; sc1++; } else if (su === 2) { s2 |= bit; sc2++; } else { s3 |= bit; sc3++; }

    var flushMask = sc0 >= 5 ? s0 : (sc1 >= 5 ? s1 : (sc2 >= 5 ? s2 : (sc3 >= 5 ? s3 : 0)));

    // 8: Straight Flush
    if (flushMask) {
      var sf = STRAIGHT_HIGH[flushMask];
      if (sf) return (8 << 20) | sf;
    }

    // 7: Four of a Kind
    if (quads) {
      var qr = HIGH_BIT[quads];
      var qk = HIGH_BIT[rm & ~quads];
      return (7 << 20) | (qr << 4) | qk;
    }

    // 6: Full House
    if (trips) {
      var tr = HIGH_BIT[trips];
      var pm = pairs & ~(1 << tr);
      if (pm) {
        return (6 << 20) | (tr << 4) | HIGH_BIT[pm];
      }
    }

    // 5: Flush
    if (flushMask) {
      return (5 << 20) | TOP5_SCORE[flushMask];
    }

    // 4: Straight
    var st = STRAIGHT_HIGH[rm];
    if (st) {
      return (4 << 20) | st;
    }

    // 3: Three of a Kind
    if (trips) {
      var tRank = HIGH_BIT[trips];
      return (3 << 20) | (tRank << 8) | TOP2_SCORE[rm & ~(1 << tRank)];
    }

    // 2: Two Pair
    if (pairs) {
      var p1 = HIGH_BIT[pairs];
      var pRest = pairs & ~(1 << p1);
      if (pRest) {
        var p2 = HIGH_BIT[pRest];
        var tpKicker = HIGH_BIT[rm & ~((1 << p1) | (1 << p2))];
        return (2 << 20) | (p1 << 8) | (p2 << 4) | tpKicker;
      }
      // 1: One Pair
      return (1 << 20) | (p1 << 12) | TOP3_SCORE[rm & ~(1 << p1)];
    }

    // 0: High Card
    return TOP5_SCORE[rm];
  }

  /**
   * Calculate exact (flop/turn/river) or Monte Carlo (preflop) equity.
   * @param {Array<string|number>} heroCards - 2 cards
   * @param {Array<string|number>} villainCards - 2 cards
   * @param {Array<string|number>} [boardCards] - 0, 3, 4, or 5 cards
   * @param {number} [iterations=5000] - Monte Carlo trials for preflop
   */
  function calculateEquity(heroCards, villainCards, boardCards, iterations) {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var hero = (heroCards || []).map(parseCard).filter(function (x) { return x >= 0; });
    var villain = (villainCards || []).map(parseCard).filter(function (x) { return x >= 0; });
    var board = (boardCards || []).map(parseCard).filter(function (x) { return x >= 0; });

    if (hero.length !== 2 || villain.length !== 2) {
      throw new Error('Hero and Villain must each have exactly 2 valid cards.');
    }
    if (board.length !== 0 && board.length !== 3 && board.length !== 4 && board.length !== 5) {
      throw new Error('Board must have 0, 3, 4, or 5 cards.');
    }

    var used = new Uint8Array(52);
    var allKnown = hero.concat(villain, board);
    for (var i = 0; i < allKnown.length; i++) {
      if (used[allKnown[i]]) {
        throw new Error('Duplicate card detected: ' + cardToCode(allKnown[i]));
      }
      used[allKnown[i]] = 1;
    }

    var deck = new Int8Array(52 - allKnown.length);
    var dn = 0;
    for (var c = 0; c < 52; c++) {
      if (!used[c]) deck[dn++] = c;
    }

    var h0 = hero[0], h1 = hero[1];
    var v0 = villain[0], v1 = villain[1];
    var wins = 0, ties = 0, losses = 0, total = 0;
    var heroCats = new Int32Array(9);
    var villainCats = new Int32Array(9);
    var mode = 'montecarlo';
    var hs, vs;

    if (board.length === 5) {
      mode = 'exact';
      hs = evaluate7(h0, h1, board[0], board[1], board[2], board[3], board[4]);
      vs = evaluate7(v0, v1, board[0], board[1], board[2], board[3], board[4]);
      heroCats[hs >> 20]++;
      villainCats[vs >> 20]++;
      if (hs > vs) wins++; else if (hs < vs) losses++; else ties++;
      total = 1;
    } else if (board.length === 4) {
      mode = 'exact';
      var b0 = board[0], b1 = board[1], b2 = board[2], b3 = board[3];
      for (var rIdx = 0; rIdx < dn; rIdx++) {
        var rv = deck[rIdx];
        hs = evaluate7(h0, h1, b0, b1, b2, b3, rv);
        vs = evaluate7(v0, v1, b0, b1, b2, b3, rv);
        heroCats[hs >> 20]++;
        villainCats[vs >> 20]++;
        if (hs > vs) wins++; else if (hs < vs) losses++; else ties++;
        total++;
      }
    } else if (board.length === 3) {
      mode = 'exact';
      var f0 = board[0], f1 = board[1], f2 = board[2];
      for (var ti = 0; ti < dn - 1; ti++) {
        var tc = deck[ti];
        for (var ri = ti + 1; ri < dn; ri++) {
          var rc = deck[ri];
          hs = evaluate7(h0, h1, f0, f1, f2, tc, rc);
          vs = evaluate7(v0, v1, f0, f1, f2, tc, rc);
          heroCats[hs >> 20]++;
          villainCats[vs >> 20]++;
          if (hs > vs) wins++; else if (hs < vs) losses++; else ties++;
          total++;
        }
      }
    } else {
      // Preflop: Fast Monte Carlo (default 5,000 trials, <25ms)
      mode = 'montecarlo';
      var trials = Math.max(1000, Number(iterations) || 5000);
      var tmp;
      for (var t = 0; t < trials; t++) {
        // Partial Fisher-Yates for 5 random board cards
        for (var k = 0; k < 5; k++) {
          var swapIdx = k + ((Math.random() * (dn - k)) | 0);
          tmp = deck[k];
          deck[k] = deck[swapIdx];
          deck[swapIdx] = tmp;
        }
        hs = evaluate7(h0, h1, deck[0], deck[1], deck[2], deck[3], deck[4]);
        vs = evaluate7(v0, v1, deck[0], deck[1], deck[2], deck[3], deck[4]);
        heroCats[hs >> 20]++;
        villainCats[vs >> 20]++;
        if (hs > vs) wins++; else if (hs < vs) losses++; else ties++;
      }
      total = trials;
    }

    var elapsedMs = Math.max(1, Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0));
    var winPct = (wins / total) * 100;
    var tiePct = (ties / total) * 100;
    var losePct = (losses / total) * 100;
    var heroEquity = ((wins + ties * 0.5) / total) * 100;
    var villainEquity = ((losses + ties * 0.5) / total) * 100;

    var categories = [];
    for (var cat = 8; cat >= 0; cat--) {
      categories.push({
        id: cat,
        name: HAND_NAMES[cat],
        heroPct: (heroCats[cat] / total) * 100,
        villainPct: (villainCats[cat] / total) * 100
      });
    }

    return {
      mode: mode,
      trials: total,
      elapsedMs: elapsedMs,
      winPct: winPct,
      tiePct: tiePct,
      losePct: losePct,
      heroEquity: heroEquity,
      villainEquity: villainEquity,
      categories: categories
    };
  }

  var api = {
    RANKS: RANKS,
    SUITS: SUITS,
    HAND_NAMES: HAND_NAMES,
    parseCard: parseCard,
    cardToCode: cardToCode,
    cardToDisplay: cardToDisplay,
    evaluate7: evaluate7,
    calculateEquity: calculateEquity,
    simulateMatchup: calculateEquity
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Natural8OddsCalculator = api;
  }

  // Browser interactive UI mount
  if (typeof document === 'undefined') return;

  var PRESETS = [
    { label: 'AA vs KK', desc: '頂對經典對決', hero: ['As', 'Ah'], villain: ['Ks', 'Kh'], board: [] },
    { label: 'AKs vs QQ', desc: '翻牌前跑馬', hero: ['As', 'Ks'], villain: ['Qh', 'Qd'], board: [] },
    { label: 'JJ vs AKo', desc: '中大對子 vs 高張', hero: ['Jc', 'Jd'], villain: ['Ah', 'Ks'], board: [] },
    { label: '7♠6♠ vs A♦K♣', desc: '同花連張 vs 高牌', hero: ['7s', '6s'], villain: ['Ad', 'Kc'], board: [] },
    { label: '翻牌聽同花對決', desc: 'Flop 精確窮舉', hero: ['As', 'Js'], villain: ['Kh', 'Kd'], board: ['9s', '5s', '2c'] }
  ];

  var SLOT_DEFS = [
    { key: 'h0', group: 'hero', idx: 0, label: '我方手牌 1' },
    { key: 'h1', group: 'hero', idx: 1, label: '我方手牌 2' },
    { key: 'v0', group: 'villain', idx: 0, label: '對手手牌 1' },
    { key: 'v1', group: 'villain', idx: 1, label: '對手手牌 2' },
    { key: 'b0', group: 'board', idx: 0, label: '翻牌 1' },
    { key: 'b1', group: 'board', idx: 1, label: '翻牌 2' },
    { key: 'b2', group: 'board', idx: 2, label: '翻牌 3' },
    { key: 'b3', group: 'board', idx: 3, label: '轉牌' },
    { key: 'b4', group: 'board', idx: 4, label: '河牌' }
  ];

  function injectStyles() {
    if (document.getElementById('n8-odds-calc-style')) return;
    var style = document.createElement('style');
    style.id = 'n8-odds-calc-style';
    style.textContent = [
      '.n8oc{color:#e4e4e7;font-family:inherit;display:grid;gap:20px}',
      '.n8oc-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}',
      '.n8oc-title{margin:0;font-size:18px;font-weight:800;color:#fff}',
      '.n8oc-sub{margin:4px 0 0;font-size:13px;color:#a1a1aa}',
      '.n8oc-presets{display:flex;flex-wrap:wrap;gap:8px}',
      '.n8oc-chip{appearance:none;border:1px solid #4c2b59;background:#1f162a;color:#f4e8fb;border-radius:999px;padding:6px 13px;font-size:12.5px;font-weight:600;cursor:pointer;transition:border-color .15s,background .15s}',
      '.n8oc-chip:hover,.n8oc-chip:focus-visible{border-color:#ec4899;background:#2f173c;color:#fff;outline:none}',
      '.n8oc-chip.is-ghost{border-color:#3f3f46;background:#18181b;color:#d4d4d8}',
      '.n8oc-chip.is-ghost:hover{border-color:#f5b161;color:#fff}',
      '.n8oc-table-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}',
      '.n8oc-box{background:#120f17;border:1px solid #2d2635;border-radius:12px;padding:16px}',
      '.n8oc-box-board{grid-column:1/-1}',
      '.n8oc-box-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:8px}',
      '.n8oc-box-label{font-size:13px;font-weight:700;color:#f5b161;letter-spacing:.3px}',
      '.n8oc-box-eq{font-size:16px;font-weight:800;color:#fff}',
      '.n8oc-slots{display:flex;flex-wrap:wrap;gap:10px;align-items:center}',
      '.n8oc-slot{appearance:none;width:60px;height:78px;border-radius:10px;border:2px dashed #473a54;background:#1a1523;color:#a1a1aa;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;position:relative;transition:transform .12s,border-color .15s,box-shadow .15s;padding:0}',
      '.n8oc-slot:hover{border-color:#d746ad;transform:translateY(-2px)}',
      '.n8oc-slot.is-active{border-style:solid;border-color:#ec4899;box-shadow:0 0 0 3px #ec489940}',
      '.n8oc-slot.has-card{border-style:solid;background:linear-gradient(160deg,#251d30,#17131e);border-color:#5b4b6e}',
      '.n8oc-slot.has-card.is-active{border-color:#ec4899}',
      '.n8oc-slot-rank{font-size:20px;font-weight:800;line-height:1}',
      '.n8oc-slot-suit{font-size:19px;line-height:1}',
      '.n8oc-slot-empty{font-size:11px;color:#8e8699;text-align:center;line-height:1.25;padding:0 4px}',
      '.n8oc-suit-s{color:#f4f4f5}.n8oc-suit-h{color:#fb7185}.n8oc-suit-d{color:#60a5fa}.n8oc-suit-c{color:#4ade80}',
      '.n8oc-deck{background:#120f17;border:1px solid #2d2635;border-radius:12px;padding:14px;display:grid;gap:8px}',
      '.n8oc-deck-hint{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:#b6b1bb;margin-bottom:4px}',
      '.n8oc-deck-row{display:grid;grid-template-columns:28px repeat(13,minmax(0,1fr));gap:4px;align-items:center}',
      '.n8oc-suit-tag{font-size:16px;text-align:center;font-weight:700}',
      '.n8oc-card-btn{appearance:none;min-height:32px;border-radius:6px;border:1px solid #322a3d;background:#1c1726;color:#f4f4f5;font-size:12.5px;font-weight:700;cursor:pointer;padding:2px 0;transition:background .12s,border-color .12s}',
      '.n8oc-card-btn:hover:not(:disabled){border-color:#ec4899;background:#31183f}',
      '.n8oc-card-btn:disabled{opacity:.22;cursor:not-allowed;text-decoration:line-through}',
      '.n8oc-results{background:#120f17;border:1px solid #4c2b59;border-radius:12px;padding:18px;display:grid;gap:16px}',
      '.n8oc-res-top{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px}',
      '.n8oc-res-meta{font-size:12.5px;color:#a1a1aa}',
      '.n8oc-bar{height:28px;border-radius:999px;overflow:hidden;display:flex;background:#272031;border:1px solid #3d2e4c}',
      '.n8oc-bar-win{background:linear-gradient(90deg,#c026d3,#ec4899);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;transition:width .25s ease}',
      '.n8oc-bar-tie{background:#f5b161;color:#141118;display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;transition:width .25s ease}',
      '.n8oc-bar-lose{background:linear-gradient(90deg,#3b82f6,#2563eb);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;transition:width .25s ease}',
      '.n8oc-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
      '.n8oc-kpi{background:#191421;border:1px solid #2d2635;border-radius:10px;padding:12px;text-align:center}',
      '.n8oc-kpi-lbl{font-size:12px;color:#a1a1aa;display:block;margin-bottom:4px}',
      '.n8oc-kpi-val{font-size:22px;font-weight:800;color:#fff}',
      '.n8oc-kpi-win .n8oc-kpi-val{color:#f472b6}',
      '.n8oc-kpi-tie .n8oc-kpi-val{color:#f5b161}',
      '.n8oc-kpi-lose .n8oc-kpi-val{color:#60a5fa}',
      '.n8oc-cats{display:grid;gap:7px}',
      '.n8oc-cats-title{font-size:13px;font-weight:700;color:#f5b161;margin:0 0 2px}',
      '.n8oc-cat-row{display:grid;grid-template-columns:150px minmax(0,1fr) 54px;gap:10px;align-items:center;font-size:12.5px}',
      '.n8oc-cat-name{color:#d4d4d8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.n8oc-cat-track{height:8px;border-radius:999px;background:#241d2e;overflow:hidden}',
      '.n8oc-cat-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#a855f7,#ec4899);transition:width .25s ease}',
      '.n8oc-cat-pct{text-align:right;font-weight:700;color:#e4e4e7;font-variant-numeric:tabular-nums}',
      '.n8oc-notice{padding:12px 14px;border-radius:10px;background:#1f1629;border:1px solid #4c2b59;color:#e9d5ff;font-size:13.5px;line-height:1.6}',
      '@media(max-width:767px){',
      '  .n8oc-table-grid{grid-template-columns:minmax(0,1fr)}',
      '  .n8oc-slot{width:52px;height:68px}',
      '  .n8oc-deck-row{grid-template-columns:20px repeat(13,minmax(0,1fr));gap:2px}',
      '  .n8oc-card-btn{font-size:11px;min-height:28px}',
      '  .n8oc-cat-row{grid-template-columns:116px minmax(0,1fr) 46px;gap:6px;font-size:11.5px}',
      '  .n8oc-kpi-val{font-size:18px}',
      '}'
    ].join('');
    document.head.appendChild(style);
  }

  function mountCalculator(container) {
    injectStyles();

    var state = {
      hero: [parseCard('As'), parseCard('Ah')],
      villain: [parseCard('Ks'), parseCard('Kh')],
      board: [-1, -1, -1, -1, -1],
      activeSlot: 'b0'
    };

    function getSlotValue(key) {
      var def = SLOT_DEFS.find(function (d) { return d.key === key; });
      if (!def) return -1;
      return state[def.group][def.idx];
    }

    function setSlotValue(key, val) {
      var def = SLOT_DEFS.find(function (d) { return d.key === key; });
      if (!def) return;
      state[def.group][def.idx] = val;
    }

    function usedCardSet() {
      var map = {};
      state.hero.concat(state.villain, state.board).forEach(function (c) {
        if (c >= 0) map[c] = true;
      });
      return map;
    }

    function nextEmptySlot(afterKey) {
      var start = SLOT_DEFS.findIndex(function (d) { return d.key === afterKey; });
      for (var i = 1; i <= SLOT_DEFS.length; i++) {
        var def = SLOT_DEFS[(start + i) % SLOT_DEFS.length];
        if (state[def.group][def.idx] < 0) return def.key;
      }
      return afterKey;
    }

    function compactBoard() {
      var filled = state.board.filter(function (c) { return c >= 0; });
      while (filled.length < 5) filled.push(-1);
      state.board = filled;
    }

    function renderSlotBtn(def) {
      var val = state[def.group][def.idx];
      var isActive = state.activeSlot === def.key;
      var cls = 'n8oc-slot' + (val >= 0 ? ' has-card' : '') + (isActive ? ' is-active' : '');
      if (val >= 0) {
        var r = RANKS[val >> 2];
        var su = SUITS[val & 3];
        var rText = r === 'T' ? '10' : r;
        return (
          '<button type="button" class="' + cls + '" data-slot="' + def.key + '" aria-label="' + def.label + '：' + su.label + rText + '（點擊清除或重選）">' +
          '<span class="n8oc-slot-rank n8oc-' + su.colorClass + '">' + rText + '</span>' +
          '<span class="n8oc-slot-suit n8oc-' + su.colorClass + '">' + su.symbol + '</span>' +
          '</button>'
        );
      }
      return (
        '<button type="button" class="' + cls + '" data-slot="' + def.key + '" aria-label="選擇' + def.label + '">' +
        '<span class="n8oc-slot-empty">' + def.label + '</span>' +
        '</button>'
      );
    }

    function render() {
      var used = usedCardSet();
      var boardFilled = state.board.filter(function (c) { return c >= 0; });
      var heroReady = state.hero[0] >= 0 && state.hero[1] >= 0;
      var villainReady = state.villain[0] >= 0 && state.villain[1] >= 0;
      var boardValid = boardFilled.length === 0 || boardFilled.length >= 3;

      var result = null;
      var statusNote = '';
      if (!heroReady || !villainReady) {
        statusNote = '請先為「我方手牌（Hero）」與「對手手牌（Villain）」各選滿 2 張底牌，即可立即計算勝率。';
      } else if (!boardValid) {
        statusNote = '公共牌（Board）可留空（翻牌前）、或選滿 3 張（翻牌 Flop）、4 張（轉牌 Turn）或 5 張（河牌 River）。目前公共牌已選 ' + boardFilled.length + ' 張，請再選滿至 3 張或清空。';
      } else {
        result = calculateEquity(state.hero, state.villain, boardFilled, 5000);
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
          window.dispatchEvent(new CustomEvent('n8:tool_calculate', {
            detail: {
              tool: 'poker_odds',
              mode: result.mode,
              hero_equity: typeof result.heroEquity === 'number' ? Number(result.heroEquity.toFixed(1)) : null
            }
          }));
        }
      }

      var presetBtns = PRESETS.map(function (p, i) {
        return '<button type="button" class="n8oc-chip" data-preset="' + i + '" title="' + p.desc + '">' + p.label + '</button>';
      }).join('');

      var deckRows = SUITS.map(function (su, sIdx) {
        var btns = [];
        for (var rIdx = 12; rIdx >= 0; rIdx--) {
          var code = (rIdx << 2) | sIdx;
          var rLbl = RANKS[rIdx] === 'T' ? '10' : RANKS[rIdx];
          var disabled = used[code] ? ' disabled' : '';
          btns.push(
            '<button type="button" class="n8oc-card-btn n8oc-' + su.colorClass + '" data-card="' + code + '"' + disabled + ' aria-label="' + su.label + rLbl + '">' + rLbl + '</button>'
          );
        }
        return '<div class="n8oc-deck-row"><span class="n8oc-suit-tag n8oc-' + su.colorClass + '" aria-hidden="true">' + su.symbol + '</span>' + btns.join('') + '</div>';
      }).join('');

      var activeDef = SLOT_DEFS.find(function (d) { return d.key === state.activeSlot; }) || SLOT_DEFS[0];

      var resultsHtml = '';
      if (result) {
        var modeText = result.mode === 'exact'
          ? '精確窮舉 ' + result.trials.toLocaleString() + ' 種組合 · ' + result.elapsedMs + 'ms'
          : '蒙地卡羅模擬 ' + result.trials.toLocaleString() + ' 手牌 · ' + result.elapsedMs + 'ms';
        var catRows = result.categories.map(function (cat) {
          var w = Math.min(100, Math.max(0, cat.heroPct)).toFixed(1);
          return (
            '<div class="n8oc-cat-row">' +
            '<span class="n8oc-cat-name">' + cat.name + '</span>' +
            '<div class="n8oc-cat-track"><div class="n8oc-cat-fill" style="width:' + w + '%"></div></div>' +
            '<span class="n8oc-cat-pct">' + cat.heroPct.toFixed(1) + '%</span>' +
            '</div>'
          );
        }).join('');

        resultsHtml =
          '<div class="n8oc-results" aria-live="polite">' +
            '<div class="n8oc-res-top">' +
              '<span class="n8oc-box-label">即時勝率分析結果</span>' +
              '<span class="n8oc-res-meta">' + modeText + '</span>' +
            '</div>' +
            '<div class="n8oc-bar" role="img" aria-label="我方勝率 ' + result.winPct.toFixed(1) + '%，平手 ' + result.tiePct.toFixed(1) + '%，對手勝率 ' + result.losePct.toFixed(1) + '%">' +
              '<div class="n8oc-bar-win" style="width:' + result.winPct.toFixed(2) + '%">' + (result.winPct >= 10 ? result.winPct.toFixed(1) + '%' : '') + '</div>' +
              '<div class="n8oc-bar-tie" style="width:' + result.tiePct.toFixed(2) + '%">' + (result.tiePct >= 7 ? result.tiePct.toFixed(1) + '%' : '') + '</div>' +
              '<div class="n8oc-bar-lose" style="width:' + result.losePct.toFixed(2) + '%">' + (result.losePct >= 10 ? result.losePct.toFixed(1) + '%' : '') + '</div>' +
            '</div>' +
            '<div class="n8oc-kpis">' +
              '<div class="n8oc-kpi n8oc-kpi-win"><span class="n8oc-kpi-lbl">我方獲勝 (Win)</span><span class="n8oc-kpi-val">' + result.winPct.toFixed(1) + '%</span></div>' +
              '<div class="n8oc-kpi n8oc-kpi-tie"><span class="n8oc-kpi-lbl">平手分池 (Tie)</span><span class="n8oc-kpi-val">' + result.tiePct.toFixed(1) + '%</span></div>' +
              '<div class="n8oc-kpi n8oc-kpi-lose"><span class="n8oc-kpi-lbl">對手獲勝 (Lose)</span><span class="n8oc-kpi-val">' + result.losePct.toFixed(1) + '%</span></div>' +
            '</div>' +
            '<div class="n8oc-cats">' +
              '<p class="n8oc-cats-title">我方（Hero）成牌牌型分佈機率</p>' +
              catRows +
            '</div>' +
          '</div>';
      } else {
        resultsHtml = '<div class="n8oc-notice" role="status">' + statusNote + '</div>';
      }

      container.innerHTML =
        '<div class="n8oc">' +
          '<div class="n8oc-head">' +
            '<div>' +
              '<p class="n8oc-title">德州撲克即時勝率計算器（Texas Hold\'em Equity Calculator）</p>' +
              '<p class="n8oc-sub">點選下方牌位後，從 52 張撲克牌中選牌；支援翻牌前 5,000 次模擬與翻牌／轉牌／河牌精確窮舉。</p>' +
            '</div>' +
            '<div class="n8oc-presets">' +
              presetBtns +
              '<button type="button" class="n8oc-chip is-ghost" data-action="random">隨機發牌</button>' +
              '<button type="button" class="n8oc-chip is-ghost" data-action="clear-board">清空公共牌</button>' +
              '<button type="button" class="n8oc-chip is-ghost" data-action="reset">全部重設</button>' +
            '</div>' +
          '</div>' +
          '<div class="n8oc-table-grid">' +
            '<div class="n8oc-box">' +
              '<div class="n8oc-box-head">' +
                '<span class="n8oc-box-label">我方手牌（Hero）</span>' +
                '<span class="n8oc-box-eq">' + (result ? 'Equity ' + result.heroEquity.toFixed(1) + '%' : '--') + '</span>' +
              '</div>' +
              '<div class="n8oc-slots">' + renderSlotBtn(SLOT_DEFS[0]) + renderSlotBtn(SLOT_DEFS[1]) + '</div>' +
            '</div>' +
            '<div class="n8oc-box">' +
              '<div class="n8oc-box-head">' +
                '<span class="n8oc-box-label">對手手牌（Villain）</span>' +
                '<span class="n8oc-box-eq">' + (result ? 'Equity ' + result.villainEquity.toFixed(1) + '%' : '--') + '</span>' +
              '</div>' +
              '<div class="n8oc-slots">' + renderSlotBtn(SLOT_DEFS[2]) + renderSlotBtn(SLOT_DEFS[3]) + '</div>' +
            '</div>' +
            '<div class="n8oc-box n8oc-box-board">' +
              '<div class="n8oc-box-head">' +
                '<span class="n8oc-box-label">公共牌（Board：選 0 / 3 / 4 / 5 張）</span>' +
                '<span class="n8oc-res-meta">' + (boardFilled.length === 0 ? '翻牌前 (Pre-Flop)' : boardFilled.length === 3 ? '翻牌圈 (Flop)' : boardFilled.length === 4 ? '轉牌圈 (Turn)' : boardFilled.length === 5 ? '河牌圈 (River)' : '需選滿 3 張') + '</span>' +
              '</div>' +
              '<div class="n8oc-slots">' +
                renderSlotBtn(SLOT_DEFS[4]) + renderSlotBtn(SLOT_DEFS[5]) + renderSlotBtn(SLOT_DEFS[6]) +
                renderSlotBtn(SLOT_DEFS[7]) + renderSlotBtn(SLOT_DEFS[8]) +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="n8oc-deck">' +
            '<div class="n8oc-deck-hint">' +
              '<span>目前選取牌位：<strong>' + activeDef.label + '</strong>（點擊已選牌位可清除該張牌）</span>' +
              '<span>四色花色：♠ 黑桃 · ♥ 紅心 · ♦ 方塊 · ♣ 梅花</span>' +
            '</div>' +
            deckRows +
          '</div>' +
          resultsHtml +
        '</div>';
    }

    container.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn || !container.contains(btn)) return;

      if (btn.hasAttribute('data-slot')) {
        var slotKey = btn.getAttribute('data-slot');
        var cur = getSlotValue(slotKey);
        if (cur >= 0) {
          setSlotValue(slotKey, -1);
          compactBoard();
        }
        state.activeSlot = slotKey;
        render();
        return;
      }

      if (btn.hasAttribute('data-card')) {
        var cardVal = parseInt(btn.getAttribute('data-card'), 10);
        if (isNaN(cardVal) || usedCardSet()[cardVal]) return;
        setSlotValue(state.activeSlot, cardVal);
        compactBoard();
        state.activeSlot = nextEmptySlot(state.activeSlot);
        render();
        return;
      }

      if (btn.hasAttribute('data-preset')) {
        var idx = parseInt(btn.getAttribute('data-preset'), 10);
        var p = PRESETS[idx];
        if (!p) return;
        state.hero = p.hero.map(parseCard);
        state.villain = p.villain.map(parseCard);
        state.board = [-1, -1, -1, -1, -1];
        for (var i = 0; i < p.board.length; i++) {
          state.board[i] = parseCard(p.board[i]);
        }
        state.activeSlot = p.board.length < 5 ? ('b' + p.board.length) : 'h0';
        render();
        return;
      }

      var action = btn.getAttribute('data-action');
      if (action === 'clear-board') {
        state.board = [-1, -1, -1, -1, -1];
        state.activeSlot = 'b0';
        render();
      } else if (action === 'reset') {
        state.hero = [-1, -1];
        state.villain = [-1, -1];
        state.board = [-1, -1, -1, -1, -1];
        state.activeSlot = 'h0';
        render();
      } else if (action === 'random') {
        var pool = [];
        for (var c = 0; c < 52; c++) pool.push(c);
        for (var k = 0; k < 7; k++) {
          var j = k + ((Math.random() * (52 - k)) | 0);
          var t = pool[k]; pool[k] = pool[j]; pool[j] = t;
        }
        state.hero = [pool[0], pool[1]];
        state.villain = [pool[2], pool[3]];
        state.board = [pool[4], pool[5], pool[6], -1, -1];
        state.activeSlot = 'b3';
        render();
      }
    });

    render();
  }

  function autoInit() {
    var el = document.getElementById('odds-calculator-root');
    if (el) mountCalculator(el);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})(typeof window !== 'undefined' ? window : globalThis);
