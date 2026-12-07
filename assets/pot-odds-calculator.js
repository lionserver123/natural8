/* Natural8 Texas Hold'em Pot Odds & EV Calculator — Pure Vanilla JS (Zero Dependencies) */
(function (root) {
  'use strict';

  var OUTS_PRESETS = [
    { outs: 4, label: '4 補牌', name: '卡順聽牌 (Gutshot)' },
    { outs: 8, label: '8 補牌', name: '兩頭順聽牌 (OESD)' },
    { outs: 9, label: '9 補牌', name: '同花聽牌 (Flush Draw)' },
    { outs: 12, label: '12 補牌', name: '同花＋卡順 / 兩高張' },
    { outs: 15, label: '15 補牌', name: '同花＋兩頭順 (Monster)' }
  ];

  var SCENARIO_PRESETS = [
    {
      id: 'flush-half-pot',
      label: '聽同花面對 1/2 底池下注',
      desc: '原池 $100 + 對手下注 $50 → 當前底池 $150，需跟注 $50，翻牌 9 補牌',
      pot: 150,
      call: 50,
      street: 'flop',
      outs: 9
    },
    {
      id: 'oesd-twothirds-pot',
      label: '兩頭順聽牌面對 2/3 底池下注',
      desc: '原池 $90 + 對手下注 $60 → 當前底池 $150，需跟注 $60，翻牌 8 補牌',
      pot: 150,
      call: 60,
      street: 'flop',
      outs: 8
    },
    {
      id: 'turn-flush-pot',
      label: '轉牌聽同花面對滿池下注',
      desc: '當前底池 $100，需跟注 $50，轉牌 9 補牌（檢視 -EV 與隱含賠率）',
      pot: 100,
      call: 50,
      street: 'turn',
      outs: 9
    },
    {
      id: 'overbet-allin',
      label: '超額全下測試（Overbet）',
      desc: '原池 $100 + 對手超池全下 $150 → 當前底池 $250，跟注 $150，翻牌 15 補牌',
      pot: 250,
      call: 150,
      street: 'flop',
      outs: 15
    }
  ];

  var DEFAULT_STATE = {
    pot: 100,
    call: 50,
    street: 'flop',
    outs: 9,
    equity: null
  };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function toNumber(val, fallback) {
    var n = typeof val === 'number' ? val : parseFloat(String(val == null ? '' : val).trim());
    return isFinite(n) ? n : fallback;
  }

  /**
   * Convert Texas Hold'em outs to exact & 4-2 rule equity percentages.
   * @param {number} outs - Number of clean outs (0..47)
   * @param {'flop'|'turn'} [street='flop'] - 'flop' (2 cards to come) or 'turn' (1 card to come)
   */
  function outsToEquity(outs, street) {
    var s = street === 'turn' ? 'turn' : 'flop';
    var n = clamp(Math.round(toNumber(outs, 0)), 0, 47);
    var exact, rule42;
    if (s === 'turn') {
      exact = (n / 46) * 100;
      rule42 = Math.min(100, n * 2);
    } else {
      exact = (1 - ((47 - n) / 47) * ((46 - n) / 46)) * 100;
      rule42 = Math.min(100, n * 4);
    }
    return {
      outs: n,
      street: s,
      exact: exact,
      rule42: rule42
    };
  }

  function formatCleanNumber(n, maxDecimals) {
    var d = maxDecimals == null ? 2 : maxDecimals;
    return parseFloat(n.toFixed(d)).toString();
  }

  function formatRatio(pot, call) {
    if (call <= 0) return '免費看牌';
    var ratio = pot / call;
    return formatCleanNumber(ratio, 2) + ' : 1';
  }

  function formatMoney(amount, signed) {
    var abs = Math.abs(amount);
    var str = abs >= 1000
      ? abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : abs.toFixed(2);
    if (!signed) return '$' + str;
    if (amount > 0.004) return '+$' + str;
    if (amount < -0.004) return '-$' + str;
    return '$0.00';
  }

  /**
   * Core pure calculation for Pot Odds, Required Equity, EV, Decision & Implied Odds.
   * Note: `pot` represents the current pot INCLUDING the opponent's bet facing us;
   * `call` represents the amount we must put in to call.
   * Total pot after calling = pot + call.
   * Required Equity = call / (pot + call).
   * EV(call) = Equity * pot - (1 - Equity) * call = Equity * (pot + call) - call.
   */
  function calculatePotOdds(params) {
    var p = params || {};
    var pot = Math.max(0, toNumber(p.pot, 0));
    var call = Math.max(0, toNumber(p.call, 0));
    var street = p.street === 'turn' ? 'turn' : 'flop';
    var outsInfo = (p.outs !== null && p.outs !== undefined && p.outs !== '')
      ? outsToEquity(p.outs, street)
      : null;

    var rawEquity = (p.equity !== null && p.equity !== undefined && p.equity !== '')
      ? toNumber(p.equity, NaN)
      : NaN;
    var equity = isFinite(rawEquity)
      ? clamp(rawEquity, 0, 100)
      : (outsInfo ? outsInfo.exact : 0);

    var totalPot = pot + call;
    var potOddsRatio = call > 0 ? pot / call : Infinity;
    var potOddsLabel = formatRatio(pot, call);
    var requiredEquity = call > 0 && totalPot > 0 ? (call / totalPot) * 100 : 0;
    var eqProb = equity / 100;
    var ev = call > 0 ? (eqProb * pot - (1 - eqProb) * call) : (eqProb * pot);
    var equityDiff = equity - requiredEquity;

    var decision, decisionLabel, decisionShort;
    if (call <= 0) {
      decision = 'free';
      decisionLabel = '免費看牌（Check）';
      decisionShort = '無須投入額外籌碼即可看下一張牌。';
    } else if (ev > 0.005) {
      decision = 'call';
      decisionLabel = '+EV 建議跟注（Call）';
      decisionShort = '您的預估勝率高於跟注所需門檻，長期跟注具正向期望值。';
    } else if (ev < -0.005) {
      decision = 'fold';
      decisionLabel = '-EV 建議棄牌（Fold）';
      decisionShort = '直接底池賠率不足，除非具備足夠隱含賠率或棄牌率，否則應果斷棄牌。';
    } else {
      decision = 'breakeven';
      decisionLabel = '損益兩平（Break-Even）';
      decisionShort = '您的勝率剛好落在損益兩平點，建議依位置優勢與後續隱含賠率決定。';
    }

    var impliedOddsNeeded = 0;
    var impliedOddsHint = '';
    if (call <= 0) {
      impliedOddsHint = '面對對手過牌（下注額為 $0），您不需要任何底池賠率即可免費實現手牌勝率。';
    } else if (decision === 'call') {
      impliedOddsHint =
        '直接賠率已達 +EV（勝率領先門檻 +' + equityDiff.toFixed(1) +
        '%），不需依賴隱含賠率即可直接跟注；若雙方籌碼深且成牌後對手仍會支付價值下注，實際長期獲利將更豐厚。';
    } else if (decision === 'breakeven') {
      impliedOddsHint =
        '目前直接跟注期望值趨近 $0，若有位置優勢（如 BTN/CO）且成牌後能額外多贏取任何籌碼，即轉為 +EV 跟注。';
    } else if (eqProb > 0) {
      impliedOddsNeeded = Math.max(0, (call / eqProb) - totalPot);
      var potPct = pot > 0 ? Math.round((impliedOddsNeeded / pot) * 100) : 0;
      impliedOddsHint =
        '目前直接跟注為 -EV（勝率低於門檻 ' + Math.abs(equityDiff).toFixed(1) +
        '%）。若要靠隱含賠率（Implied Odds）打平，成牌後至少需從對手身上額外多贏 ' +
        formatMoney(impliedOddsNeeded, false) +
        (pot > 0 ? '（約為當前底池的 ' + potPct + '%）' : '') +
        '；若雙方剩餘有效籌碼不足或牌面過於明顯，建議直接棄牌。';
    } else {
      impliedOddsHint = '預估勝率為 0%，無論隱含賠率多高皆不具跟注價值，請直接棄牌。';
    }

    return {
      pot: pot,
      call: call,
      totalPot: totalPot,
      street: street,
      outsInfo: outsInfo,
      equity: equity,
      potOddsRatio: potOddsRatio,
      potOddsLabel: potOddsLabel,
      requiredEquity: requiredEquity,
      equityDiff: equityDiff,
      ev: ev,
      decision: decision,
      decisionLabel: decisionLabel,
      decisionShort: decisionShort,
      impliedOddsNeeded: impliedOddsNeeded,
      impliedOddsHint: impliedOddsHint
    };
  }

  var api = {
    OUTS_PRESETS: OUTS_PRESETS,
    SCENARIO_PRESETS: SCENARIO_PRESETS,
    outsToEquity: outsToEquity,
    formatRatio: formatRatio,
    formatMoney: formatMoney,
    calculatePotOdds: calculatePotOdds
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Natural8PotOddsCalculator = api;
  }

  // Browser interactive UI mount
  if (typeof document === 'undefined') return;

  function injectStyles() {
    if (document.getElementById('n8-pot-odds-style')) return;
    var style = document.createElement('style');
    style.id = 'n8-pot-odds-style';
    style.textContent = [
      '.pot-odds-widget{color:#e4e4e7;font-family:inherit;display:grid;gap:18px;min-width:0}',
      '.n8po-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px}',
      '.n8po-title{margin:0;font-size:18px;font-weight:800;color:#fff;line-height:1.35}',
      '.n8po-sub{margin:4px 0 0;font-size:13px;color:#a1a1aa;line-height:1.55}',
      '.n8po-presets{display:flex;flex-wrap:wrap;gap:8px}',
      '.n8po-chip{appearance:none;border:1px solid #4c2b59;background:#1f162a;color:#f4e8fb;border-radius:999px;padding:7px 13px;font-size:12.5px;font-weight:600;cursor:pointer;transition:border-color .15s,background .15s,color .15s;max-width:100%;text-align:left}',
      '.n8po-chip:hover,.n8po-chip:focus-visible{border-color:#ec4899;background:#2f173c;color:#fff;outline:none}',
      '.n8po-chip.is-active{border-color:#ec4899;background:linear-gradient(135deg,#9d174d,#7e22ce);color:#fff}',
      '.n8po-chip.is-ghost{border-color:#3f3f46;background:#18181b;color:#d4d4d8}',
      '.n8po-chip.is-ghost:hover{border-color:#f5b161;color:#fff}',
      '.n8po-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}',
      '.n8po-panel{background:#120f17;border:1px solid #2d2635;border-radius:12px;padding:18px;display:grid;gap:14px;min-width:0}',
      '.n8po-panel-title{margin:0;font-size:13.5px;font-weight:700;color:#f5b161;letter-spacing:.3px}',
      '.n8po-field{display:grid;gap:6px;min-width:0}',
      '.n8po-field-label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13.5px;font-weight:700;color:#f4f4f5}',
      '.n8po-field-hint{font-size:12px;color:#a1a1aa;line-height:1.45}',
      '.n8po-input-wrap{position:relative;display:flex;align-items:center;min-width:0}',
      '.n8po-prefix,.n8po-suffix{position:absolute;font-size:14px;font-weight:700;color:#a1a1aa;pointer-events:none}',
      '.n8po-prefix{left:12px}.n8po-suffix{right:12px}',
      '.n8po-input{width:100%;box-sizing:border-box;min-height:42px;border-radius:9px;border:1px solid #3f334f;background:#1b1624;color:#fff;font-size:16px;font-weight:700;padding:8px 14px;font-variant-numeric:tabular-nums;transition:border-color .15s,box-shadow .15s}',
      '.n8po-input.has-prefix{padding-left:28px}',
      '.n8po-input.has-suffix{padding-right:32px}',
      '.n8po-input:focus{border-color:#ec4899;box-shadow:0 0 0 3px #ec489933;outline:none}',
      '.n8po-street-toggle{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.n8po-street-btn{appearance:none;border:1px solid #3b3048;background:#1a1522;color:#d4d4d8;border-radius:9px;padding:9px 10px;font-size:12.5px;font-weight:700;cursor:pointer;transition:border-color .15s,background .15s,color .15s;text-align:center}',
      '.n8po-street-btn:hover{border-color:#ec4899;color:#fff}',
      '.n8po-street-btn.is-active{border-color:#ec4899;background:#351640;color:#fff}',
      '.n8po-outs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(122px,1fr));gap:8px}',
      '.n8po-out-btn{appearance:none;border:1px solid #32293e;background:#191421;color:#e4e4e7;border-radius:9px;padding:9px 10px;cursor:pointer;text-align:left;display:grid;gap:2px;transition:border-color .15s,background .15s}',
      '.n8po-out-btn:hover{border-color:#d746ad;background:#261630}',
      '.n8po-out-btn.is-active{border-color:#ec4899;background:linear-gradient(150deg,#391544,#24122d);box-shadow:0 0 0 2px #ec489938}',
      '.n8po-out-top{display:flex;align-items:baseline;justify-content:space-between;gap:4px}',
      '.n8po-out-num{font-size:13px;font-weight:800;color:#fff}',
      '.n8po-out-eq{font-size:12px;font-weight:700;color:#f5b161;font-variant-numeric:tabular-nums}',
      '.n8po-out-name{font-size:11px;color:#b6b1bb;line-height:1.3}',
      '.n8po-outs-note{font-size:12px;color:#d8b4fe;background:#1e1428;border:1px solid #4c2b59;border-radius:8px;padding:9px 12px;line-height:1.55}',
      '.n8po-verdict{border-radius:12px;padding:16px 18px;border:1px solid #3b3048;display:grid;gap:6px}',
      '.n8po-verdict.is-call{background:linear-gradient(145deg,#0f2a1f,#121c18);border-color:#10b98180}',
      '.n8po-verdict.is-fold{background:linear-gradient(145deg,#2e121c,#1a1015);border-color:#f43f5e80}',
      '.n8po-verdict.is-breakeven,.n8po-verdict.is-free{background:linear-gradient(145deg,#292012,#191510);border-color:#f5b16180}',
      '.n8po-verdict-badge{font-size:12px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:#a1a1aa}',
      '.n8po-verdict.is-call .n8po-verdict-title{color:#34d399}',
      '.n8po-verdict.is-fold .n8po-verdict-title{color:#fb7185}',
      '.n8po-verdict.is-breakeven .n8po-verdict-title,.n8po-verdict.is-free .n8po-verdict-title{color:#f5b161}',
      '.n8po-verdict-title{margin:0;font-size:21px;font-weight:800;line-height:1.3}',
      '.n8po-verdict-desc{margin:0;font-size:13.5px;color:#e4e4e7;line-height:1.6}',
      '.n8po-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
      '.n8po-kpi{background:#191421;border:1px solid #2d2635;border-radius:10px;padding:12px 10px;text-align:center;min-width:0}',
      '.n8po-kpi-lbl{display:block;font-size:11.5px;color:#a1a1aa;margin-bottom:4px;line-height:1.3}',
      '.n8po-kpi-val{display:block;font-size:20px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}',
      '.n8po-kpi-ev.is-pos .n8po-kpi-val{color:#34d399}',
      '.n8po-kpi-ev.is-neg .n8po-kpi-val{color:#fb7185}',
      '.n8po-kpi-req .n8po-kpi-val{color:#f5b161}',
      '.n8po-meter{display:grid;gap:8px;padding:12px 14px;border-radius:10px;background:#17121f;border:1px solid #2d2635}',
      '.n8po-meter-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;font-size:12.5px;color:#d4d4d8}',
      '.n8po-meter-track{position:relative;height:14px;border-radius:999px;background:#262031;overflow:hidden}',
      '.n8po-meter-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#c026d3,#ec4899);transition:width .2s ease}',
      '.n8po-meter-fill.is-call{background:linear-gradient(90deg,#059669,#34d399)}',
      '.n8po-meter-fill.is-fold{background:linear-gradient(90deg,#e11d48,#fb7185)}',
      '.n8po-meter-marker{position:absolute;top:0;bottom:0;width:3px;background:#f5b161;box-shadow:0 0 6px #f5b161}',
      '.n8po-implied{padding:13px 14px;border-radius:10px;background:#1a1424;border-left:3px solid #f5b161;font-size:13.5px;line-height:1.65;color:#e4e4e7}',
      '.n8po-implied strong{color:#f5b161}',
      '.n8po-formula{font-size:12px;color:#a1a1aa;line-height:1.6;border-top:1px solid #262030;padding-top:10px}',
      '@media(max-width:767px){',
      '  .n8po-grid{grid-template-columns:minmax(0,1fr)}',
      '  .n8po-panel{padding:14px}',
      '  .n8po-kpis{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}',
      '  .n8po-kpi{padding:10px 6px}',
      '  .n8po-kpi-val{font-size:16px}',
      '  .n8po-verdict-title{font-size:18px}',
      '}'
    ].join('');
    document.head.appendChild(style);
  }

  function mountCalculator(container) {
    injectStyles();

    var state = {
      pot: DEFAULT_STATE.pot,
      call: DEFAULT_STATE.call,
      street: DEFAULT_STATE.street,
      outs: DEFAULT_STATE.outs,
      equity: parseFloat(outsToEquity(DEFAULT_STATE.outs, DEFAULT_STATE.street).exact.toFixed(1)),
      activePreset: null
    };

    var presetBtnsHtml = SCENARIO_PRESETS.map(function (p) {
      return '<button type="button" class="n8po-chip" data-preset="' + p.id + '" title="' + p.desc + '">' + p.label + '</button>';
    }).join('') + '<button type="button" class="n8po-chip is-ghost" data-action="reset">重設預設值</button>';

    var outsBtnsHtml = OUTS_PRESETS.map(function (item) {
      return (
        '<button type="button" class="n8po-out-btn" data-outs="' + item.outs + '">' +
          '<span class="n8po-out-top">' +
            '<span class="n8po-out-num">' + item.label + '</span>' +
            '<span class="n8po-out-eq" data-out-eq="' + item.outs + '"></span>' +
          '</span>' +
          '<span class="n8po-out-name">' + item.name + '</span>' +
        '</button>'
      );
    }).join('');

    container.innerHTML =
      '<div class="pot-odds-widget">' +
        '<div class="n8po-head">' +
          '<div>' +
            '<p class="n8po-title">Natural8 德州撲克底池賠率與 EV 期望值計算器</p>' +
            '<p class="n8po-sub">輸入當前底池與面對下注額，搭配預估勝率或一鍵選取常見聽牌補牌（Outs），即時判斷 +EV 跟注或 -EV 棄牌。</p>' +
          '</div>' +
        '</div>' +
        '<div class="n8po-presets" role="group" aria-label="常見實戰情境預設">' + presetBtnsHtml + '</div>' +
        '<div class="n8po-grid">' +
          '<div class="n8po-panel">' +
            '<p class="n8po-panel-title">① 牌局參數與聽牌補牌設定</p>' +
            '<div class="n8po-field">' +
              '<label class="n8po-field-label" for="po-pot"><span>當前底池金額（Pot，含對手下注）</span></label>' +
              '<div class="n8po-input-wrap">' +
                '<span class="n8po-prefix" aria-hidden="true">$</span>' +
                '<input id="po-pot" class="n8po-input has-prefix" type="number" min="0" step="any" inputmode="decimal" value="' + state.pot + '">' +
              '</div>' +
              '<span class="n8po-field-hint">包含對手剛剛投入的下注額（例如原池 $50 + 對手下 $50 = 100）。</span>' +
            '</div>' +
            '<div class="n8po-field">' +
              '<label class="n8po-field-label" for="po-call"><span>面對下注額 / 需跟注金額（Bet to Call）</span></label>' +
              '<div class="n8po-input-wrap">' +
                '<span class="n8po-prefix" aria-hidden="true">$</span>' +
                '<input id="po-call" class="n8po-input has-prefix" type="number" min="0" step="any" inputmode="decimal" value="' + state.call + '">' +
              '</div>' +
              '<span class="n8po-field-hint">您必須投入的跟注籌碼，跟注後總底池 = 當前底池 + 跟注額。</span>' +
            '</div>' +
            '<div class="n8po-field">' +
              '<label class="n8po-field-label" for="po-equity"><span>預估勝率（Equity %）</span><span class="n8po-field-hint" data-role="equity-source">依 9 補牌精確換算</span></label>' +
              '<div class="n8po-input-wrap">' +
                '<input id="po-equity" class="n8po-input has-suffix" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="' + state.equity + '">' +
                '<span class="n8po-suffix" aria-hidden="true">%</span>' +
              '</div>' +
              '<span class="n8po-field-hint">可直接手動輸入勝率，或由下方快速點選聽牌補牌數（Outs）自動換算。</span>' +
            '</div>' +
            '<div class="n8po-field">' +
              '<span class="n8po-field-label">快速補牌數換算（Outs → 勝率）</span>' +
              '<div class="n8po-street-toggle" role="group" aria-label="牌局階段選擇">' +
                '<button type="button" class="n8po-street-btn" data-street="flop">翻牌圈 Flop（看轉+河，×4）</button>' +
                '<button type="button" class="n8po-street-btn" data-street="turn">轉牌圈 Turn（只看河，×2）</button>' +
              '</div>' +
              '<div class="n8po-outs-grid" role="group" aria-label="常見補牌數快速選擇">' + outsBtnsHtml + '</div>' +
              '<div class="n8po-outs-note" data-role="outs-note"></div>' +
            '</div>' +
          '</div>' +
          '<div class="n8po-panel" aria-live="polite">' +
            '<p class="n8po-panel-title">② 即時底池賠率與 EV 決策分析</p>' +
            '<div class="n8po-verdict" data-role="verdict-card">' +
              '<span class="n8po-verdict-badge" data-role="verdict-badge">數學決策判定</span>' +
              '<p class="n8po-verdict-title" data-role="verdict-title"></p>' +
              '<p class="n8po-verdict-desc" data-role="verdict-desc"></p>' +
            '</div>' +
            '<div class="n8po-kpis">' +
              '<div class="n8po-kpi"><span class="n8po-kpi-lbl">底池賠率比例</span><span class="n8po-kpi-val" data-role="kpi-ratio"></span></div>' +
              '<div class="n8po-kpi n8po-kpi-req"><span class="n8po-kpi-lbl">跟注最低勝率</span><span class="n8po-kpi-val" data-role="kpi-req"></span></div>' +
              '<div class="n8po-kpi n8po-kpi-ev" data-role="kpi-ev-box"><span class="n8po-kpi-lbl">跟注期望值 (EV)</span><span class="n8po-kpi-val" data-role="kpi-ev"></span></div>' +
            '</div>' +
            '<div class="n8po-meter">' +
              '<div class="n8po-meter-head">' +
                '<span data-role="meter-eq"></span>' +
                '<span data-role="meter-req"></span>' +
              '</div>' +
              '<div class="n8po-meter-track" role="img" data-role="meter-track">' +
                '<div class="n8po-meter-fill" data-role="meter-fill"></div>' +
                '<div class="n8po-meter-marker" data-role="meter-marker" title="跟注最低所需勝率門檻"></div>' +
              '</div>' +
            '</div>' +
            '<div class="n8po-implied" data-role="implied-box"></div>' +
            '<div class="n8po-formula" data-role="formula-box"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var potInput = container.querySelector('#po-pot');
    var callInput = container.querySelector('#po-call');
    var equityInput = container.querySelector('#po-equity');
    var eqSourceEl = container.querySelector('[data-role="equity-source"]');
    var outsNoteEl = container.querySelector('[data-role="outs-note"]');
    var verdictCard = container.querySelector('[data-role="verdict-card"]');
    var verdictTitle = container.querySelector('[data-role="verdict-title"]');
    var verdictDesc = container.querySelector('[data-role="verdict-desc"]');
    var kpiRatio = container.querySelector('[data-role="kpi-ratio"]');
    var kpiReq = container.querySelector('[data-role="kpi-req"]');
    var kpiEvBox = container.querySelector('[data-role="kpi-ev-box"]');
    var kpiEv = container.querySelector('[data-role="kpi-ev"]');
    var meterEq = container.querySelector('[data-role="meter-eq"]');
    var meterReq = container.querySelector('[data-role="meter-req"]');
    var meterTrack = container.querySelector('[data-role="meter-track"]');
    var meterFill = container.querySelector('[data-role="meter-fill"]');
    var meterMarker = container.querySelector('[data-role="meter-marker"]');
    var impliedBox = container.querySelector('[data-role="implied-box"]');
    var formulaBox = container.querySelector('[data-role="formula-box"]');

    function dispatchAnalytics(res) {
      if (typeof window === 'undefined' || typeof CustomEvent !== 'function') return;
      window.dispatchEvent(new CustomEvent('n8:tool_calculate', {
        detail: {
          tool: 'pot_odds',
          pot: res.pot,
          call: res.call,
          equity: Number(res.equity.toFixed(1)),
          requiredEquity: Number(res.requiredEquity.toFixed(1)),
          ev: Number(res.ev.toFixed(2)),
          decision: res.decision
        }
      }));
    }

    function updateUI(emitEvent) {
      var res = calculatePotOdds({
        pot: state.pot,
        call: state.call,
        equity: state.equity,
        outs: state.outs,
        street: state.street
      });

      // Update outs preset labels for active street
      var outBtns = container.querySelectorAll('.n8po-out-btn');
      for (var i = 0; i < outBtns.length; i++) {
        var b = outBtns[i];
        var n = parseInt(b.getAttribute('data-outs'), 10);
        var info = outsToEquity(n, state.street);
        var eqSpan = b.querySelector('[data-out-eq]');
        if (eqSpan) eqSpan.textContent = info.exact.toFixed(1) + '%';
        var isAct = state.outs === n;
        b.classList.toggle('is-active', isAct);
        b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      }

      // Street buttons
      var stBtns = container.querySelectorAll('.n8po-street-btn');
      for (var j = 0; j < stBtns.length; j++) {
        var sb = stBtns[j];
        var activeSt = sb.getAttribute('data-street') === state.street;
        sb.classList.toggle('is-active', activeSt);
        sb.setAttribute('aria-pressed', activeSt ? 'true' : 'false');
      }

      // Preset chips
      var pBtns = container.querySelectorAll('[data-preset]');
      for (var k = 0; k < pBtns.length; k++) {
        var pb = pBtns[k];
        var activePr = pb.getAttribute('data-preset') === state.activePreset;
        pb.classList.toggle('is-active', activePr);
        pb.setAttribute('aria-pressed', activePr ? 'true' : 'false');
      }

      // Equity source & outs explanation
      if (state.outs !== null && res.outsInfo) {
        var stText = state.street === 'turn' ? '轉牌圈（只看河牌，×2）' : '翻牌圈（轉+河兩張，×4）';
        eqSourceEl.textContent = state.outs + ' 補牌自動換算';
        outsNoteEl.textContent =
          stText + '：' + state.outs + ' 張補牌精確成牌率 ' +
          res.outsInfo.exact.toFixed(1) + '%（二四法則速算約 ' +
          res.outsInfo.rule42.toFixed(0) + '%）。';
      } else {
        eqSourceEl.textContent = '自訂手牌勝率';
        outsNoteEl.textContent = '目前使用您手動輸入的預估勝率 ' + res.equity.toFixed(1) + '%；點擊上方任一補牌按鈕可立即套用精確聽牌勝率。';
      }

      // Verdict card
      verdictCard.className = 'n8po-verdict is-' + res.decision;
      verdictTitle.textContent = res.decisionLabel;
      verdictDesc.textContent = res.decisionShort;

      // KPIs
      kpiRatio.textContent = res.potOddsLabel;
      kpiReq.textContent = res.requiredEquity.toFixed(1) + '%';
      kpiEv.textContent = formatMoney(res.ev, true);
      kpiEvBox.classList.toggle('is-pos', res.ev > 0.005);
      kpiEvBox.classList.toggle('is-neg', res.ev < -0.005);

      // Visual Equity vs Required Equity bar
      meterEq.textContent = '我方預估勝率：' + res.equity.toFixed(1) + '%';
      meterReq.textContent = '最低門檻（黃線）：' + res.requiredEquity.toFixed(1) + '%';
      meterFill.style.width = clamp(res.equity, 0, 100).toFixed(1) + '%';
      meterFill.className = 'n8po-meter-fill' + (res.decision === 'call' ? ' is-call' : res.decision === 'fold' ? ' is-fold' : '');
      meterMarker.style.left = 'calc(' + clamp(res.requiredEquity, 0, 100).toFixed(1) + '% - 1.5px)';
      meterTrack.setAttribute('aria-label', '預估勝率 ' + res.equity.toFixed(1) + '%，跟注最低所需勝率 ' + res.requiredEquity.toFixed(1) + '%');

      // Implied odds hint & formula breakdown
      impliedBox.innerHTML = '<strong>隱含賠率與實戰提示：</strong>' + res.impliedOddsHint;
      formulaBox.textContent =
        '公式檢核：跟注後總底池 = $' + formatCleanNumber(res.pot, 2) + ' + $' + formatCleanNumber(res.call, 2) +
        ' = $' + formatCleanNumber(res.totalPot, 2) +
        ' ｜ 最低勝率 = ' + formatCleanNumber(res.call, 2) + ' ÷ ' + formatCleanNumber(res.totalPot, 2) +
        ' = ' + res.requiredEquity.toFixed(1) + '%' +
        ' ｜ EV = ' + res.equity.toFixed(1) + '% × $' + formatCleanNumber(res.pot, 2) +
        ' − ' + (100 - res.equity).toFixed(1) + '% × $' + formatCleanNumber(res.call, 2) +
        ' = ' + formatMoney(res.ev, true);

      if (emitEvent) {
        dispatchAnalytics(res);
      }
    }

    potInput.addEventListener('input', function () {
      state.pot = Math.max(0, toNumber(potInput.value, 0));
      state.activePreset = null;
      updateUI(true);
    });

    callInput.addEventListener('input', function () {
      state.call = Math.max(0, toNumber(callInput.value, 0));
      state.activePreset = null;
      updateUI(true);
    });

    equityInput.addEventListener('input', function () {
      state.equity = clamp(toNumber(equityInput.value, 0), 0, 100);
      state.outs = null;
      state.activePreset = null;
      updateUI(true);
    });

    container.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!btn || !container.contains(btn)) return;

      if (btn.hasAttribute('data-street')) {
        state.street = btn.getAttribute('data-street') === 'turn' ? 'turn' : 'flop';
        if (state.outs !== null) {
          state.equity = parseFloat(outsToEquity(state.outs, state.street).exact.toFixed(1));
          equityInput.value = state.equity;
        }
        state.activePreset = null;
        updateUI(true);
        return;
      }

      if (btn.hasAttribute('data-outs')) {
        var n = parseInt(btn.getAttribute('data-outs'), 10);
        if (!isFinite(n)) return;
        state.outs = n;
        state.equity = parseFloat(outsToEquity(n, state.street).exact.toFixed(1));
        equityInput.value = state.equity;
        state.activePreset = null;
        updateUI(true);
        return;
      }

      if (btn.hasAttribute('data-preset')) {
        var pid = btn.getAttribute('data-preset');
        var preset = null;
        for (var i = 0; i < SCENARIO_PRESETS.length; i++) {
          if (SCENARIO_PRESETS[i].id === pid) { preset = SCENARIO_PRESETS[i]; break; }
        }
        if (!preset) return;
        state.pot = preset.pot;
        state.call = preset.call;
        state.street = preset.street;
        state.outs = preset.outs;
        state.equity = parseFloat(outsToEquity(preset.outs, preset.street).exact.toFixed(1));
        state.activePreset = preset.id;
        potInput.value = state.pot;
        callInput.value = state.call;
        equityInput.value = state.equity;
        updateUI(true);
        return;
      }

      if (btn.getAttribute('data-action') === 'reset') {
        state.pot = DEFAULT_STATE.pot;
        state.call = DEFAULT_STATE.call;
        state.street = DEFAULT_STATE.street;
        state.outs = DEFAULT_STATE.outs;
        state.equity = parseFloat(outsToEquity(DEFAULT_STATE.outs, DEFAULT_STATE.street).exact.toFixed(1));
        state.activePreset = null;
        potInput.value = state.pot;
        callInput.value = state.call;
        equityInput.value = state.equity;
        updateUI(true);
      }
    });

    updateUI(false);
  }

  function autoInit() {
    var el = document.getElementById('pot-odds-root');
    if (el) mountCalculator(el);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})(typeof window !== 'undefined' ? window : globalThis);
