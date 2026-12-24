const state = {
  market: null, leagues: [], category: 'all', filter: 'liquid', search: '', limit: 30,
  lang: localStorage.getItem('poe2-dashboard-language') || 'zh-TW',
};
const $ = (selector) => document.querySelector(selector);

const UI = {
  'zh-TW': {
    guide9:'通貨成交資料來自 GGG · 物品與賽季資料來自 POE2Scout',
    guide8:'POE2 市場看板 · 非 GGG 官方產品',
    guide7:'低於 2% 的價差容易受延遲與滑價影響，優先考慮成交量較大的市場。',
    guide6:'預留價差',
    guide5:'遊戲內的報價會隨數量改變。先用小額測試，確認兌換比例與金幣費用。',
    guide4:'輸入交易數量',
    guide3:'確認買入市場有足夠的物品，賣出市場也有足夠的通貨。',
    guide2:'檢查雙向庫存',
    guide1:'核對以下三項資訊，判斷能否按畫面上的價格完成交易。',
    guide0:'交易前先確認',
    navMarket:'通貨市場', navGuide:'交易提示', navAbout:'資料說明', heroTitle:'POE2 國際服<br><em>通貨價格比較</em>',
    heroCopy:'比較同一通貨在崇高石、神聖石與混沌石市場中的獨立報價，快速定位值得複核的買賣路線。',
    league:'賽季', searchCurrency:'搜尋通貨', refresh:'重新整理行情', tradeable:'可交易', all:'全部',
    currency:'通貨', route:'具體操作', buyCost:'買入成本', sellReturn:'賣出所得', spread:'價差', status:'狀態',
    current:'目前', syncing:'同步市場中', cached:'本地快取 · 小時行情', live:'已更新 · 小時行情', offline:'行情連線失敗',
    retry:'請稍後點擊重新整理重試', empty:'沒有符合目前篩選條件的市場', allCategories:'全部分類',
    pay:'支付', buyOne:'買入 1 個', sellOne:'賣出 1 個', receive:'獲得', equivalent:'折合', liquid:'流動',
    abnormal:'異常 / 薄量', showing:'顯示', rows:'筆', noOpportunity:'暫無機會', snapshot:'快照',
    converted:'統一折算為崇高石', more:'顯示更多', highestSpread:'最高可見價差', divineReference:'神聖石參考價',
    exPerDivine:'崇高石 / 神聖石', liquidMarkets:'雙向流動市場', liquidityFilter:'庫存與成交量初篩',
    coveredCategories:'涵蓋分類', categoryFilter:'分類篩選', riskTitle:'價差 ≠ 保證獲利',
    riskCopy:'「可交易」要求雙向庫存、兩端成交量均 ≥ 5 且排除異常價差。仍未計入金幣與滑價，執行前請在遊戲內核對。',
    crossMarket:'跨市場價差', analyzing:'正在分析獨立市場報價', flipTitle:'倒賣推薦',
    flipDescription:'綜合價差、雙邊成交量、庫存與成交平衡度，優先顯示較容易完成來回交易的品項。',
    scoreHelp:'評分方式 ⓘ', scoreInfo:'買入支出向上取整，賣出收入向下取整。找出庫存允許、整數毛利率達 1% 且保留原價差 80% 的最小批量（最多試算 50,000 個）。買入支出超過 5,000 崇高石、500 混沌石或 20 神聖石時列為低優先。毛利按快照匯率折算，未計金幣費用及滑價。',
    highCapital:'低優先 · 高投入', batchGross:'單批毛利', batchRoi:'整數毛利率', buyBatch:'買入', sellBatch:'賣出',
    goldCost:'雙向預估金幣', goldEfficiency:'每千金幣毛利', goldUnknown:'費率缺少',
    goldHelp:'金幣效率佔 20% 評分，原評分佔 80%。雙向金幣依每段取得的通貨數量與 PoE2DB 費率估算，缺少費率時使用原評分並在同投入組排後。',
    ranking:'正在計算推薦順位', opportunityScore:'機會分', grossPer100:'每 100 EX 毛利', minVolume:'最低成交量', balance:'雙邊平衡',
    noFlip:'目前沒有通過流動性門檻的倒賣品項',
  },
  en: {
    guide9:'Trade data from GGG · Item and league metadata from POE2Scout',
    guide8:'POE2 Market Dashboard · Unofficial fan project',
    guide7:'Delays and slippage can erase spreads below 2%. Look for higher volume.',
    guide6:'Allow for slippage',
    guide5:'Quotes vary with quantity. Test a small trade and check the rate and gold fee.',
    guide4:'Enter the quantity',
    guide3:'Check item stock on the buy side and currency on the sell side.',
    guide2:'Check both sides',
    guide1:'Check these details before relying on a quoted spread.',
    guide0:'Before trading',
    navMarket:'Currency market', navGuide:'Trading tips', navAbout:'Data notes', heroTitle:'POE2 International<br><em>Currency Price Comparison</em>',
    heroCopy:'Compare independent Exalted, Divine and Chaos markets for the same item and surface routes worth verifying.',
    league:'League', searchCurrency:'Search currency', refresh:'Refresh prices', tradeable:'Tradeable', all:'All',
    currency:'Currency', route:'Exact steps', buyCost:'Buy cost', sellReturn:'Sell return', spread:'Spread', status:'Status',
    current:'Current', syncing:'Syncing market', cached:'Cached · Hourly data', live:'Updated · Hourly data', offline:'Market offline',
    retry:'Please refresh and try again', empty:'No markets match these filters', allCategories:'All categories',
    pay:'Pay', buyOne:'buy 1', sellOne:'Sell 1', receive:'receive', equivalent:'equiv.', liquid:'Liquid',
    abnormal:'Abnormal / thin', showing:'Showing', rows:'rows', noOpportunity:'No opportunity', snapshot:'Snapshot',
    converted:'values normalized to Exalted Orb', more:'Show more', highestSpread:'Highest visible spread', divineReference:'Divine reference',
    exPerDivine:'Exalted / Divine', liquidMarkets:'Two-way markets', liquidityFilter:'Stock and volume screened',
    coveredCategories:'Categories covered', categoryFilter:'Category filter', riskTitle:'Spread ≠ guaranteed profit',
    riskCopy:'Tradeable requires two-way stock, at least 5 volume on both legs, and excludes abnormal spreads. Gold and slippage are not included; verify in game.',
    crossMarket:'Cross-market spreads', analyzing:'Analyzing independent markets', flipTitle:'Flip recommendations',
    flipDescription:'Ranks items by spread, two-way volume, available stock and volume balance to favor routes that are more likely to complete.',
    scoreHelp:'Scoring method ⓘ', scoreInfo:'Round buy cost up and sell proceeds down. Find the smallest stock-supported batch (up to 50,000 items) retaining at least 80% of the spread and 1% gross ROI. Spend above 5,000 EX, 500 CHA or 20 DIV ranks lower. Gross profit uses snapshot rates and excludes fees and slippage.',
    highCapital:'Low priority · High capital', batchGross:'Gross per batch', batchRoi:'Integer gross ROI', buyBatch:'buy', sellBatch:'Sell',
    goldCost:'Estimated round-trip gold', goldEfficiency:'Gross per 1,000 gold', goldUnknown:'Fee unavailable',
    goldHelp:'Gold efficiency contributes 20% of the score. Fees are estimated from the quantity received on each leg and PoE2DB rates. Routes with missing rates keep their original score and rank lower within their capital group.',
    ranking:'Ranking flip candidates', opportunityScore:'Opportunity', grossPer100:'Gross / 100 EX', minVolume:'Min volume', balance:'Balance',
    noFlip:'No items currently pass the flip-liquidity threshold',
  },
};

const CATEGORY = {
  vaultkeys:['寶庫鑰匙','Vault Keys'], incursion:['穿越','Incursion'], idol:['魔偶','Idols'], verisium:['維里西姆','Verisium'],
  currency:['基礎通貨','Currency'], ritual:['祭祀 / 預兆','Ritual / Omens'], breach:['裂痕','Breach'],
  delirium:['譫妄','Delirium'], expedition:['探險','Expedition'], essence:['精髓','Essence'], essences:['精髓','Essences'],
  fragments:['碎片','Fragments'], fragment:['碎片','Fragments'], runes:['符文','Runes'], rune:['符文','Runes'],
  abyss:['深淵','Abyss'], ultimatum:['最後通牒','Ultimatum'], vaal:['瓦爾','Vaal'], soulcores:['靈魂核心','Soul Cores'],
  socketable:['鑲嵌物','Socketables'], uncutgems:['未切割的寶石','Uncut Gems'], lineagesupportgems:['血脈輔助寶石','Lineage Gems'], other:['其他','Other'],
};
const BASE = { exalted:['崇高石','Exalted Orb'], divine:['神聖石','Divine Orb'], chaos:['混沌石','Chaos Orb'] };
function t(key) { return UI[state.lang][key] || key; }
function categoryName(id) { return CATEGORY[id]?.[state.lang === 'zh-TW' ? 0 : 1] || id; }
function baseName(id) { return BASE[id]?.[state.lang === 'zh-TW' ? 0 : 1] || id; }
function zhName(row) {
  return globalThis.ITEMS_TW[row.id] || row.name;
}
function primaryName(row) { return state.lang === 'zh-TW' ? zhName(row) : row.name; }
function secondaryName(row) {
  const translated = zhName(row);
  if (translated === row.name) return '';
  return state.lang === 'zh-TW' ? row.name : translated;
}
function format(value, digits = 2) {
  if (!Number.isFinite(Number(value))) return '—';
  return new Intl.NumberFormat(state.lang === 'zh-TW' ? 'zh-TW' : 'en-US', {
    maximumFractionDigits: digits, notation: Math.abs(value) >= 100000 ? 'compact' : 'standard',
  }).format(value);
}
function escapeHtml(text='') {
  return String(text).replace(/[&<>'"]/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
}

function applyLanguage() {
  document.documentElement.lang = state.lang === 'zh-TW' ? 'zh-Hant' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = t(node.dataset.i18n); });
  $('#scoreInfo').textContent += ' ' + t('goldHelp');
  document.querySelectorAll('[data-i18n-html]').forEach((node) => { node.innerHTML = t(node.dataset.i18nHtml); });
  $('#language').textContent = state.lang === 'zh-TW' ? '繁中 / EN' : 'EN / 繁中';
  $('#search').placeholder = state.lang === 'zh-TW' ? '例如：神聖石、Divine、Omen…' : 'e.g. Divine, Omen, 神聖石…';
  $('#liveText').textContent = t($('.live-pill').classList.contains('error') ? 'offline'
    : !state.market || $('#refresh').disabled ? 'syncing' : state.market.cached ? 'cached' : 'live');
  Array.from($('#league').options).forEach((option, i) => {
    option.textContent = option.value + (state.leagues[i]?.current ? ' · ' + t('current') : '');
  });
  $('#more').textContent = t('more');
  if (state.market) render();
}

const staticSite = typeof document !== 'undefined' && document.documentElement.dataset.staticSite === 'true';
async function loadLeagues() {
  const response = await fetch(staticSite ? './data/leagues.json' : '/api/leagues', {cache:'no-cache'});
  if (!response.ok) throw new Error(state.lang === 'zh-TW' ? '賽季列表讀取失敗' : 'Failed to load leagues');
  state.leagues = await response.json();
  $('#league').innerHTML = state.leagues.map((league) => `<option value="${escapeHtml(league.name)}">${escapeHtml(league.name)}${league.current ? ` · ${t('current')}` : ''}</option>`).join('');
}

let marketRequest = 0;
async function loadMarket(force = false) {
  const request = ++marketRequest;
  const button = $('#refresh');
  button.disabled = true; $('#liveText').textContent = t('syncing'); $('.live-pill').classList.remove('error');
  try {
    const league = encodeURIComponent($('#league').value);
    const url = staticSite ? `./data/${league}.json` : `/api/market?league=${league}${force ? '&refresh=1' : ''}`;
    const response = await fetch(url, {cache:'no-cache'});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || (state.lang === 'zh-TW' ? '行情讀取失敗' : 'Failed to load market'));
    if (request !== marketRequest) return;
    state.market = data; state.category = 'all'; state.limit = 30;
    $('#liveText').textContent = data.cached ? t('cached') : t('live'); render();
  } catch (error) {
    if (request !== marketRequest) return;
    $('.live-pill').classList.add('error'); $('#liveText').textContent = t('offline');
    $('#rows').innerHTML = `<tr><td colspan="6"><div class="empty">${escapeHtml(error.message)}<br>${t('retry')}</div></td></tr>`;
  } finally { if (request === marketRequest) button.disabled = false; }
}

function filteredRows() {
  if (!state.market) return [];
  const query = state.search.trim().toLocaleLowerCase();
  return state.market.rows.filter((row) => {
    const searchable = `${row.name} ${zhName(row)} ${row.id}`.toLocaleLowerCase();
    return (state.category === 'all' || row.category === state.category) &&
      (state.filter === 'all' || row.twoWay) && (!query || searchable.includes(query));
  });
}

function renderCategories() {
  const counts = new Map();
  state.market.rows.forEach((row) => counts.set(row.category, (counts.get(row.category) || 0) + 1));
  const list = [...counts].sort((a,b) => b[1]-a[1]);
  $('#categories').innerHTML = [['all', state.market.rows.length], ...list].map(([id,count]) =>
    `<button data-category="${escapeHtml(id)}" class="${state.category === id ? 'active':''}"><span>${id === 'all' ? t('allCategories') : categoryName(id)}</span><b>${count}</b></button>`
  ).join('');
  $('#categories').querySelectorAll('button').forEach((button) => button.onclick = () => {
    state.category = button.dataset.category; state.limit = 30; render();
  });
}

function renderRows() {
  const all = filteredRows();
  const rows = all.slice(0, state.limit);
  if (!rows.length) {
    $('#rows').innerHTML = `<tr><td colspan="6"><div class="empty">${t('empty')}</div></td></tr>`;
  } else {
    $('#rows').innerHTML = rows.map((row) => {
      const secondary = secondaryName(row);
      return `<tr>
        <td><div class="currency-cell"><img src="${escapeHtml(row.icon)}" alt="" loading="lazy"><div><b>${escapeHtml(primaryName(row))}</b>${secondary ? `<span class="secondary-name">${escapeHtml(secondary)}</span>` : ''}<small>${escapeHtml(categoryName(row.category))}</small></div></div></td>
        <td><div class="route">
          <span class="route-step"><i>1</i>${t('pay')} <b>${format(row.buy.price)} ${baseName(row.buy.base)}</b>，${t('buyOne')}</span>
          <span class="route-step"><i>2</i>${t('sellOne')}，${t('receive')} <b>${format(row.sell.price)} ${baseName(row.sell.base)}</b></span>
        </div></td>
        <td class="number">${format(row.buy.price)} <small>${escapeHtml(baseName(row.buy.base))}</small><span class="secondary-name">${t('equivalent')} ${format(row.buy.exValue)} EX</span></td>
        <td class="number">${format(row.sell.price)} <small>${escapeHtml(baseName(row.sell.base))}</small><span class="secondary-name">${t('equivalent')} ${format(row.sell.exValue)} EX</span></td>
        <td><span class="spread">+${format(row.spread)}%</span></td>
        <td><span class="badge ${row.twoWay ? 'ok':'thin'}">${row.twoWay ? `● ${t('liquid')} · ${format(row.minVolume,0)}`:`△ ${t('abnormal')}`}</span></td>
      </tr>`;
    }).join('');
  }
  $('#showing').textContent = `${t('showing')} ${Math.min(rows.length, all.length)} / ${all.length} ${t('rows')}`;
  $('#more').hidden = rows.length >= all.length;
}

const local = (zh, en) => state.lang === 'zh-TW' ? zh : en;

const flipBudget = { exalted:5000, chaos:500, divine:20 };

function integerFlip(row) {
  const {buy,sell} = row;
  const buyRate = buy.exValue / buy.price;
  const sellRate = sell.exValue / sell.price;
  const minRoi = Math.max(1,row.spread * .8);
  const maxQuantity = Math.min(Math.floor(buy.itemStock),50000);
  for (let quantity=1; quantity<=maxQuantity; quantity++) {
    const cost = Math.ceil(Number((buy.price * quantity).toPrecision(14)));
    const proceeds = Math.floor(Number((sell.price * quantity).toPrecision(14)));
    if (proceeds > sell.baseStock) break;
    const costEx = cost * buyRate;
    const profit = proceeds * sellRate - costEx;
    const gross = profit / costEx * 100;
    if (gross + 1e-9 >= minRoi) {
      return {quantity,cost,proceeds,profit,gross,highCapital:cost > flipBudget[buy.base]};
    }
  }
  return null;
}

function flipMetrics(row, goldFees = state.market?.goldFees) {
  if (!row.twoWay || row.spread < 1 || row.spread > 50 || row.minVolume < 10 || row.liquidity <= 0) return null;
  const lowVolume = Math.min(row.buy.volume, row.sell.volume);
  const highVolume = Math.max(row.buy.volume, row.sell.volume);
  const balance = highVolume > 0 ? lowVolume / highVolume : 0;
  const batch = integerFlip(row);
  if (!batch) return null;
  let spreadFactor = Math.min(batch.gross, 25) / 25;
  if (batch.gross > 30) spreadFactor *= Math.max(.2, 1 - ((batch.gross - 30) / 25));
  const volumeFactor = Math.min(1, Math.log10(1 + row.minVolume) / 3.5);
  const availableBatches = Math.min(row.buy.itemStock / batch.quantity, row.sell.baseStock / batch.proceeds);
  const stockFactor = Math.min(1, Math.log10(1 + availableBatches) / 3);
  const sellFee = goldFees?.[row.sell.base];
  const gold = Number.isFinite(row.goldPerItem) && Number.isFinite(sellFee)
    ? batch.quantity * row.goldPerItem + batch.proceeds * sellFee : null;
  const goldYield = gold > 0 ? batch.profit * 1000 / gold : null;
  const baseScore = spreadFactor * .4 + volumeFactor * .3 + stockFactor * .2 + balance * .1;
  const score = goldYield == null ? baseScore * 100 : baseScore * 80 + 20 * goldYield / (1 + goldYield);
  return { ...batch, score, balance: balance * 100, gold, goldYield };
}

function renderFlipList() {
  const ranked = state.market.rows
    .map((row) => ({ row, metrics: flipMetrics(row) }))
    .filter((entry) => entry.metrics)
    .sort((a, b) => Number(a.metrics.highCapital)-Number(b.metrics.highCapital)
      || Number(a.metrics.goldYield == null)-Number(b.metrics.goldYield == null)
      || b.metrics.score-a.metrics.score);
  const visible = [
    ...ranked.filter(({metrics})=>!metrics.highCapital).slice(0,8),
    ...ranked.filter(({metrics})=>metrics.highCapital).slice(0,4),
  ];
  if (!ranked.length) {
    $('#flipList').innerHTML = `<div class="flip-empty">${t('noFlip')}</div>`;
    return;
  }
  $('#flipList').innerHTML = visible.map(({ row, metrics }, index) => {
    const translated = zhName(row);
    const subname = state.lang === 'zh-TW' ? row.name : (translated === row.name ? categoryName(row.category) : translated);
    return `<article class="flip-card">
      <div class="flip-rank"><span>#${String(index + 1).padStart(2, '0')} · ${escapeHtml(categoryName(row.category))}</span><span><b class="flip-score">${format(metrics.score, 0)}</b> / 100</span></div>
      <div class="flip-item"><img src="${escapeHtml(row.icon)}" alt="" loading="lazy"><div><b>${escapeHtml(primaryName(row))}</b><small>${escapeHtml(subname)}</small></div></div>
      <div class="flip-path">
        ${metrics.highCapital ? `<div class="premium-negative">${t('highCapital')}</div>` : ''}
        ① ${t('pay')} <strong>${metrics.cost.toLocaleString()} ${baseName(row.buy.base)}</strong> · ${t('buyBatch')} ${metrics.quantity.toLocaleString()}<br>
        ② ${t('sellBatch')} ${metrics.quantity.toLocaleString()} · ${t('receive')} <strong>${metrics.proceeds.toLocaleString()} ${baseName(row.sell.base)}</strong>
      </div>
      <div class="flip-scale">
        <label>${local('批數','Batches')} <input type="number" min="1" max="1000000" step="1" value="1" data-batches="${index}"></label>
        <button type="button" data-max-batches="${index}">${local('按快照庫存取最大','Snapshot max')}</button>
        <div data-batch-total aria-live="polite"></div>
      </div>
      <div class="flip-metrics">
        <span>${t('batchGross')}<b>+${format(metrics.profit)} EX</b></span>
        <span>${t('batchRoi')}<b>+${format(metrics.gross, 2)}%</b></span>
        <span>${t('minVolume')}<b>${format(row.minVolume, 0)}</b></span>
        <span>${t('balance')}<b>${format(metrics.balance, 0)}%</b></span>
      </div>
      <div class="flip-metrics">
        <span>${t('goldCost')}<b>${metrics.gold == null ? t('goldUnknown') : metrics.gold.toLocaleString()}</b></span>
        <span>${t('goldEfficiency')}<b>${metrics.goldYield == null ? '—' : format(metrics.goldYield, 3) + ' EX'}</b></span>
      </div>
    </article>`;
  }).join('');
  const cards = $('#flipList').querySelectorAll('.flip-card');
  visible.forEach(({row,metrics},index)=>{
    const card = cards[index];
    const input = card.querySelector('[data-batches]');
    const output = card.querySelector('[data-batch-total]');
    const maxBatches = Math.min(1000000,Math.floor(Math.min(
      row.buy.itemStock / metrics.quantity, row.sell.baseStock / metrics.proceeds
    )));
    const update = () => {
      const batches = input.valueAsNumber;
      if (!input.checkValidity() || !Number.isSafeInteger(batches)) {
        output.textContent = local('請輸入 1 至 1,000,000 的整數批數。','Enter a whole number from 1 to 1,000,000.');
        return;
      }
      const quantity = batches * metrics.quantity;
      const cost = batches * metrics.cost;
      const proceeds = batches * metrics.proceeds;
      const gold = metrics.gold == null ? t('goldUnknown') : (batches * metrics.gold).toLocaleString();
      const warnings = [];
      if (batches > maxBatches) warnings.push(local('超過快照庫存','Exceeds snapshot stock'));
      if (cost > flipBudget[row.buy.base]) warnings.push(t('highCapital'));
      output.innerHTML = `<div>${t('buyBatch')} ${quantity.toLocaleString()} · ${t('pay')} ${cost.toLocaleString()} ${baseName(row.buy.base)}</div>
        <div>${t('sellBatch')} ${quantity.toLocaleString()} · ${t('receive')} ${proceeds.toLocaleString()} ${baseName(row.sell.base)}</div>
        <div>${local('總毛利','Total gross')} +${format(batches * metrics.profit)} EX · ${t('goldCost')} ${gold}</div>
        ${warnings.length ? `<div class="premium-negative">${warnings.join(' · ')}</div>` : ''}`;
    };
    const maxButton = card.querySelector('[data-max-batches]');
    maxButton.disabled = maxBatches < 1;
    maxButton.onclick = () => { input.value = maxBatches; update(); };
    input.oninput = update;
    update();
  });
}

function snapshotAge(timestamp, locale, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - timestamp.getTime()) / 60000));
  if (minutes === 0) return local('不到 1 分鐘前','less than 1 minute ago');
  const relative = new Intl.RelativeTimeFormat(locale);
  if (minutes < 60) return relative.format(-minutes,'minute');
  if (minutes < 1440) return relative.format(-Math.floor(minutes / 60),'hour');
  return relative.format(-Math.floor(minutes / 1440),'day');
}

function render() {
  const data = state.market;
  if (!data) return;
  const liquid = data.rows.filter((row) => row.twoWay);
  const top = liquid[0] || data.rows[0];
  $('#topSpread').textContent = top ? `+${format(top.spread)}%` : '—';
  $('#topItem').textContent = top ? primaryName(top) : t('noOpportunity');
  $('#divineRate').textContent = format(data.baseRates.divine, 1);
  $('#liquidCount').textContent = format(liquid.length, 0);
  $('#categoryCount').textContent = new Set(data.rows.map((row) => row.category)).size;
  $('#totalRows').textContent = `${data.rows.length} ${t('rows')}`;
  const epoch = Number(data.marketEpoch);
  const timestamp = Number.isFinite(epoch) && epoch > 0 ? new Date(epoch * 1000) : null;
  const locale = state.lang === 'zh-TW' ? 'zh-TW' : 'en-US';
  const sourceTime = timestamp && Number.isFinite(timestamp.getTime())
    ? local('成交快照 ','Trade snapshot ') + snapshotAge(timestamp, locale) + '（' + timestamp.toLocaleString(locale) + '）'
    : local('快照時間未知','Snapshot time unknown');
  $('#updatedAt').textContent = `${data.league} · ${sourceTime} · ${local('讀取於','Fetched at')} ${new Date(data.fetchedAt).toLocaleTimeString(locale)} · ${local('歷史成交比例，請在遊戲內核對當前報價','Historical ratios. Check current offers in game.')}`;
  renderFlipList(); renderCategories(); renderRows();
}

$('#search').addEventListener('input', (event) => { state.search = event.target.value; state.limit = 30; renderRows(); });
$('#league').addEventListener('change', () => {
  state.market = null;
  for (const id of ['rows','categories','flipList']) $('#'+id).innerHTML='';
  for (const id of ['topSpread','topItem','divineRate','liquidCount','categoryCount','updatedAt','totalRows','showing']) $('#'+id).textContent='—';
  loadMarket();
});
$('#refresh').addEventListener('click', () => loadMarket(true));
$('#more').addEventListener('click', () => { state.limit += 30; renderRows(); });
$('#scoreHelp').addEventListener('click', () => { $('#scoreInfo').hidden = !$('#scoreInfo').hidden; });
$('#language').addEventListener('click', () => {
  state.lang = state.lang === 'zh-TW' ? 'en' : 'zh-TW';
  localStorage.setItem('poe2-dashboard-language', state.lang); applyLanguage();
});
document.querySelectorAll('.segmented button').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('.segmented button').forEach((item) => item.classList.remove('active'));
  button.classList.add('active'); state.filter = button.dataset.filter; state.limit = 30; renderRows();
}));

(async () => {
  applyLanguage();
  try { await loadLeagues(); await loadMarket(); }
  catch (error) {
    $('#liveText').textContent = t('offline'); $('.live-pill').classList.add('error');
    $('#rows').innerHTML = `<tr><td colspan="6"><div class="empty">${escapeHtml(error.message)}</div></td></tr>`;
  }
})();
