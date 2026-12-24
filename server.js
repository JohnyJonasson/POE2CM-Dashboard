const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 4173);
const PUBLIC_DIR = path.join(__dirname, 'public');
const API = 'https://api.poe2scout.com';
const CACHE_MS = 30 * 60 * 1000;
const caches = new Map();
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

async function upstreamJson(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'POE2-Market-Dashboard/0.1 (local dashboard)' },
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`上游接口响应 ${response.status}`);
  return response.json();
}

async function getLeagues() {
  const key = 'leagues';
  const hit = caches.get(key);
  if (hit && Date.now() - hit.time < CACHE_MS) return hit.data;
  const raw = await upstreamJson(`${API}/poe2/Leagues`);
  const data = raw
    .filter((league) => !league.Value.startsWith('HC '))
    .map((league) => ({
      name: league.Value,
      shortName: league.ShortName,
      current: league.IsCurrent,
      divinePrice: Number(league.DivinePrice),
      chaosDivinePrice: Number(league.ChaosDivinePrice),
    }))
    .sort((a, b) => Number(b.current) - Number(a.current));
  caches.set(key, { time: Date.now(), data });
  return data;
}

function numeric(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function normalizePairs(pairs, league) {
  const bases = new Set(['exalted', 'divine', 'chaos']);
  const items = new Map();
  const baseRates = { exalted: 1, divine: league.divinePrice, chaos: 0 };

  for (const pair of pairs) {
    const a = pair.CurrencyOne;
    const b = pair.CurrencyTwo;
    const ad = pair.CurrencyOneData;
    const bd = pair.CurrencyTwoData;
    if (!a || !b || !ad || !bd) continue;
    const rate = numeric(ad.RelativePrice) / numeric(bd.RelativePrice);
    if (!Number.isFinite(rate) || rate <= 0) continue; // 1 A = rate B

    if (a.ApiId === 'divine' && b.ApiId === 'exalted') baseRates.divine = rate;
    if (b.ApiId === 'divine' && a.ApiId === 'exalted') baseRates.divine = 1 / rate;
    if (a.ApiId === 'chaos' && b.ApiId === 'exalted') baseRates.chaos = rate;
    if (b.ApiId === 'chaos' && a.ApiId === 'exalted') baseRates.chaos = 1 / rate;

    let item;
    let base;
    let itemData;
    let baseData;
    let price;
    if (!bases.has(a.ApiId) && bases.has(b.ApiId)) {
      item = a; base = b; itemData = ad; baseData = bd; price = rate;
    } else if (!bases.has(b.ApiId) && bases.has(a.ApiId)) {
      item = b; base = a; itemData = bd; baseData = ad; price = 1 / rate;
    } else {
      continue;
    }

    const record = items.get(item.ApiId) || {
      id: item.ApiId,
      name: item.Text,
      category: item.CategoryApiId || 'other',
      icon: item.IconUrl,
      books: {},
    };
    record.books[base.ApiId] = {
      price,
      itemStock: numeric(itemData.HighestStock),
      baseStock: numeric(baseData.HighestStock),
      itemVolume: numeric(itemData.VolumeTraded),
      baseVolume: numeric(baseData.VolumeTraded),
    };
    items.set(item.ApiId, record);
  }

  if (!baseRates.chaos && league.chaosDivinePrice) {
    baseRates.chaos = baseRates.divine / league.chaosDivinePrice;
  }

  const rows = [];
  for (const item of items.values()) {
    const markets = Object.entries(item.books)
      .filter(([base]) => baseRates[base] > 0)
      .map(([base, book]) => ({
        base,
        price: book.price,
        exValue: book.price * baseRates[base],
        itemStock: book.itemStock,
        baseStock: book.baseStock,
        volume: Math.min(book.itemVolume, book.baseVolume),
      }))
      .filter((market) => Number.isFinite(market.exValue) && market.exValue > 0);
    if (markets.length < 2) continue;
    markets.sort((a, b) => a.exValue - b.exValue);
    const buy = markets[0];
    const sell = markets.at(-1);
    const spread = ((sell.exValue / buy.exValue) - 1) * 100;
    const hasTwoWayStock = buy.itemStock > 0 && sell.baseStock > 0;
    const minVolume = Math.min(buy.volume, sell.volume);
    // Very thin books routinely produce spectacular but untradeable ratios.
    // Keep them visible in "all", but exclude them from the actionable view.
    const twoWay = hasTwoWayStock && minVolume >= 5 && spread > 0 && spread < 100;
    rows.push({
      ...item,
      books: undefined,
      markets,
      buy,
      sell,
      spread,
      profitPer100: spread,
      twoWay,
      hasTwoWayStock,
      minVolume,
      liquidity: Math.min(buy.itemStock, sell.baseStock),
    });
  }

  return {
    rows: rows.sort((a, b) => b.spread - a.spread),
    baseRates,
  };
}

let officialHourRequest;
async function getGoldFees() {
  const cached = caches.get('gold-fees');
  if (cached && Date.now() - cached.time < 86400000) return cached.data;
  try {
    const response = await fetch('https://poe2db.tw/us/Currency_Exchange', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    const html = await response.text();
    const fees = Object.fromEntries([...html.matchAll(/<a[^>]*>([^<>]+)<\/a><span>(\d+)<\/span>/g)]
      .map(([, name, value]) => [name.replace(/&#039;|&#39;|&apos;/g, "'").replace(/&amp;/g, '&').trim(), Number(value)]));
    if (!fees['Exalted Orb'] || !fees['Chaos Orb'] || !fees['Divine Orb']) throw Error('Incomplete exchange fee table');
    caches.set('gold-fees', {time:Date.now(), data:fees});
    return fees;
  } catch {
    return cached?.data || {};
  }
}
async function getOfficialHour() {
  const hour = Math.floor(Date.now() / 3600000) * 3600;
  const cached = caches.get('ggg-hour');
  if (cached?.data.epoch === hour - 3600) return cached.data;
  if (officialHourRequest) return officialHourRequest;
  officialHourRequest = (async () => {
    for (let offset = 1; offset <= 4; offset++) {
      const epoch = hour - offset * 3600;
      const response = await fetch(`https://web.poecdn.com/api/currency-exchange/poe2/${epoch}`, {
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 404) continue;
      if (!response.ok) throw Error(`GGG 小時行情 HTTP ${response.status}`);
      const payload = await response.json();
      if (!payload.markets?.length) continue;
      const data = {epoch, markets:payload.markets};
      caches.set('ggg-hour',{data});
      return data;
    }
    throw Error('GGG 近期沒有可用的小時行情');
  })();
  try { return await officialHourRequest; }
  finally { officialHourRequest = undefined; }
}

function officialPairs(markets, league, metadata) {
  const items = new Map();
  for (const pair of metadata) {
    for (const item of [pair.CurrencyOne,pair.CurrencyTwo]) {
      if (item?.BaseItemTypeId) items.set(item.BaseItemTypeId,item);
    }
  }
  return markets.filter(m=>m.league===league).map(m=>{
    const [a,b] = m.market_pair;
    const side = id => ({
      // Cross-market estimates use the aggregate amounts exchanged in this hour.
      RelativePrice: m.volume_traded?.[id===a?b:a],
      HighestStock: m.highest_stock?.[id],
      VolumeTraded: m.volume_traded?.[id],
    });
    return {CurrencyOne:items.get(a),CurrencyTwo:items.get(b),CurrencyOneData:side(a),CurrencyTwoData:side(b)};
  });
}

async function getMarket(leagueName, force = false) {
  const leagues = await getLeagues();
  const league = leagues.find((item) => item.name === leagueName) || leagues.find((item) => item.current) || leagues[0];
  if (!league) throw new Error('没有找到可用赛季');
  const key = `market:${league.name}`;
  const hit = caches.get(key);
  if (!force && hit && Date.now() - hit.time < 5 * 60 * 1000) return { ...hit.data, cached: true };
  const encoded = encodeURIComponent(league.name);
  const metadataKey = `item-metadata:${league.name}`;
  const saved = caches.get(metadataKey);
  const [hour, metadata, goldFees] = await Promise.all([
    getOfficialHour(),
    saved && Date.now()-saved.time<3600000 ? saved.data :
      upstreamJson(`${API}/poe2/Leagues/${encoded}/SnapshotPairs`).then(data=>{
        caches.set(metadataKey,{time:Date.now(),data});
        return data;
      }).catch(error=>{if (saved) return saved.data; throw error;}),
    getGoldFees(),
  ]);
  const normalized = normalizePairs(officialPairs(hour.markets,league.name,metadata), {});
  for (const row of normalized.rows) {
    row.goldPerItem = Object.hasOwn(goldFees,row.name) ? goldFees[row.name] : null;
  }
  if (!hour.markets.some(m=>m.league===league.name)) throw Error('此賽季在最新 GGG 小時資料中沒有成交');
  const data = {
    league: league.name,
    fetchedAt: new Date().toISOString(),
    marketEpoch: hour.epoch,
    source: 'GGG Currency Exchange',
    goldFees: {
      exalted: goldFees['Exalted Orb'] ?? null,
      chaos: goldFees['Chaos Orb'] ?? null,
      divine: goldFees['Divine Orb'] ?? null,
    },
    cached: false,
    ...normalized,
  };
  caches.set(key, { time: Date.now(), data });
  return data;
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname === '/api/leagues') return json(res, 200, await getLeagues());
    if (url.pathname === '/api/market') {
      return json(res, 200, await getMarket(url.searchParams.get('league'), url.searchParams.get('refresh') === '1'));
    }
    const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = path.resolve(PUBLIC_DIR, relative);
    if (!file.startsWith(PUBLIC_DIR + path.sep) && file !== path.join(PUBLIC_DIR, 'index.html')) {
      return json(res, 403, { error: '禁止访问' });
    }
    const content = await fs.promises.readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(content);
  } catch (error) {
    if (error.code === 'ENOENT') return json(res, 404, { error: '页面不存在' });
    console.error(error);
    json(res, 502, { error: error.message || '行情服务暂时不可用' });
  }
});

module.exports = { getMarket, server };
if (require.main === module) server.listen(PORT, () => {
  console.log(`POE2 Market Dashboard: http://localhost:${PORT}`);
});
