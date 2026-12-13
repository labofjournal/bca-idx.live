import {
  CHART_RANGES,
  type ChartBar,
  type ChartRangeKey,
  type ChartSeriesResponse,
  type SearchQuoteItem,
  type StockQuote,
} from '../types/stock';

const CORS_PROXIES = [
  (url: string) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
];

async function fetchJsonWithCorsFallback(yahooUrl: string, signal?: AbortSignal): Promise<any> {
  let lastError: Error | null = null;
  for (const buildProxyUrl of CORS_PROXIES) {
    try {
      const res = await fetch(buildProxyUrl(yahooUrl), { signal });
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status}`);
        continue;
      }
      return await res.json();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error('Gagal menghubungi CORS proxy');
    }
  }
  throw lastError || new Error('Gagal memuat data dari Yahoo Finance');
}

function numOrNull(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function parseV7Quote(raw: any): StockQuote {
  return {
    symbol: String(raw.symbol || ''),
    longName: typeof raw.longName === 'string' ? raw.longName : null,
    shortName: typeof raw.shortName === 'string' ? raw.shortName : null,
    currency: typeof raw.currency === 'string' ? raw.currency : 'IDR',
    regularMarketPrice: numOrNull(raw.regularMarketPrice),
    regularMarketChange: numOrNull(raw.regularMarketChange),
    regularMarketChangePercent: numOrNull(raw.regularMarketChangePercent),
    regularMarketVolume: numOrNull(raw.regularMarketVolume),
    marketCap: numOrNull(raw.marketCap),
    fiftyTwoWeekHigh: numOrNull(raw.fiftyTwoWeekHigh),
    fiftyTwoWeekLow: numOrNull(raw.fiftyTwoWeekLow),
    regularMarketOpen: numOrNull(raw.regularMarketOpen),
    regularMarketDayHigh: numOrNull(raw.regularMarketDayHigh),
    regularMarketDayLow: numOrNull(raw.regularMarketDayLow),
    previousClose: numOrNull(raw.regularMarketPreviousClose ?? raw.previousClose),
    trailingPE: numOrNull(raw.trailingPE),
    marketState: typeof raw.marketState === 'string' ? raw.marketState : null,
    regularMarketTime: numOrNull(raw.regularMarketTime),
    exchangeTimezoneShortName:
      typeof raw.exchangeTimezoneShortName === 'string' ? raw.exchangeTimezoneShortName : 'WIB',
    fullExchangeName: typeof raw.fullExchangeName === 'string' ? raw.fullExchangeName : null,
    sector: typeof raw.sector === 'string' ? raw.sector : null,
    industry: typeof raw.industry === 'string' ? raw.industry : null,
    dataSource: raw._source === 'v8_chart_fallback' ? 'v8_chart_fallback' : 'v7_quote',
  };
}

function parseV8AsQuote(chartJson: any): StockQuote {
  const result = chartJson?.chart?.result?.[0];
  if (!result || !result.meta) {
    throw new Error('Struktur data Yahoo Finance v8 tidak valid.');
  }
  const meta = result.meta;
  const quote = result.indicators?.quote?.[0] || {};
  const opens: Array<number | null> = Array.isArray(quote.open) ? quote.open : [];
  const highs: Array<number | null> = Array.isArray(quote.high) ? quote.high : [];
  const lows: Array<number | null> = Array.isArray(quote.low) ? quote.low : [];
  const volumes: Array<number | null> = Array.isArray(quote.volume) ? quote.volume : [];

  const firstOpen = opens.find((v) => typeof v === 'number' && Number.isFinite(v)) ?? null;
  const validHighs = highs.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const validLows = lows.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const totalVol = volumes.reduce<number>(
    (acc, v) => (typeof v === 'number' && Number.isFinite(v) ? acc + v : acc),
    0
  );

  const price = numOrNull(meta.regularMarketPrice);
  const prevClose = numOrNull(meta.previousClose ?? meta.chartPreviousClose);
  const change =
    numOrNull(meta.fulldayChange) ??
    (price !== null && prevClose !== null ? price - prevClose : null);
  const changePercent =
    numOrNull(meta.regularMarketChangePercent) ??
    (change !== null && prevClose !== null && prevClose !== 0
      ? (change / prevClose) * 100
      : null);

  return {
    symbol: String(meta.symbol || ''),
    longName: typeof meta.longName === 'string' ? meta.longName : null,
    shortName: typeof meta.shortName === 'string' ? meta.shortName : null,
    currency: typeof meta.currency === 'string' ? meta.currency : 'IDR',
    regularMarketPrice: price,
    regularMarketChange: change,
    regularMarketChangePercent: changePercent,
    regularMarketVolume: numOrNull(meta.regularMarketVolume) ?? (totalVol > 0 ? totalVol : null),
    marketCap: null,
    fiftyTwoWeekHigh: numOrNull(meta.fiftyTwoWeekHigh),
    fiftyTwoWeekLow: numOrNull(meta.fiftyTwoWeekLow),
    regularMarketOpen: firstOpen,
    regularMarketDayHigh:
      numOrNull(meta.regularMarketDayHigh) ??
      (validHighs.length ? Math.max(...validHighs) : null),
    regularMarketDayLow:
      numOrNull(meta.regularMarketDayLow) ??
      (validLows.length ? Math.min(...validLows) : null),
    previousClose: prevClose,
    trailingPE: null,
    marketState: null,
    regularMarketTime: numOrNull(meta.regularMarketTime),
    exchangeTimezoneShortName: typeof meta.timezone === 'string' ? meta.timezone : 'WIB',
    fullExchangeName: typeof meta.fullExchangeName === 'string' ? meta.fullExchangeName : null,
    sector: null,
    industry: null,
    dataSource: 'v8_chart_fallback',
  };
}

export async function fetchQuote(symbol: string, signal?: AbortSignal): Promise<StockQuote> {
  const cleanSymbol = symbol.trim().toUpperCase();

  // 1. Try local Express proxy (/api/yahoo/quote) which handles cookie+crumb v7 and v8 fallback
  try {
    const localRes = await fetch(
      `/api/yahoo/quote?symbols=${encodeURIComponent(cleanSymbol)}`,
      { signal }
    );
    if (localRes.ok) {
      const json = await localRes.json();
      const first = json?.quoteResponse?.result?.[0];
      if (first && numOrNull(first.regularMarketPrice) !== null) {
        return parseV7Quote(first);
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    // Continue to public CORS proxy fallback when running as static site
  }

  // 2. Fallback for static hosting: v7 via public CORS proxy
  try {
    const v7Url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
      cleanSymbol
    )}`;
    const json = await fetchJsonWithCorsFallback(v7Url, signal);
    const first = json?.quoteResponse?.result?.[0];
    if (first && numOrNull(first.regularMarketPrice) !== null) {
      return parseV7Quote(first);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    // Fall through to v8 chart fallback
  }

  // 3. Final fallback: v8/finance/chart via public CORS proxy
  const v8Url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    cleanSymbol
  )}?range=1d&interval=5m`;
  const v8Json = await fetchJsonWithCorsFallback(v8Url, signal);
  const parsed = parseV8AsQuote(v8Json);
  if (parsed.regularMarketPrice === null) {
    throw new Error('Harga live tidak tersedia untuk simbol ini.');
  }
  return parsed;
}

export async function fetchChart(
  symbol: string,
  rangeKey: ChartRangeKey,
  signal?: AbortSignal
): Promise<ChartSeriesResponse> {
  const cleanSymbol = symbol.trim().toUpperCase();
  const config = CHART_RANGES.find((r) => r.label === rangeKey) ?? CHART_RANGES[0];

  let json: any = null;

  try {
    const localRes = await fetch(
      `/api/yahoo/chart?symbol=${encodeURIComponent(cleanSymbol)}&range=${config.range}&interval=${config.interval}`,
      { signal }
    );
    if (localRes.ok) {
      json = await localRes.json();
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
  }

  if (!json) {
    const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      cleanSymbol
    )}?range=${config.range}&interval=${config.interval}`;
    json = await fetchJsonWithCorsFallback(yahooUrl, signal);
  }

  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error('Data grafik historis kosong.');
  }

  const timestamps: number[] = Array.isArray(result.timestamp) ? result.timestamp : [];
  const quote = result.indicators?.quote?.[0] || {};
  const opens: Array<number | null> = Array.isArray(quote.open) ? quote.open : [];
  const highs: Array<number | null> = Array.isArray(quote.high) ? quote.high : [];
  const lows: Array<number | null> = Array.isArray(quote.low) ? quote.low : [];
  const closes: Array<number | null> = Array.isArray(quote.close) ? quote.close : [];
  const volumes: Array<number | null> = Array.isArray(quote.volume) ? quote.volume : [];

  const barMap = new Map<number, ChartBar>();
  for (let i = 0; i < timestamps.length; i++) {
    const t = timestamps[i];
    const c = closes[i];
    if (typeof t === 'number' && typeof c === 'number' && Number.isFinite(c)) {
      barMap.set(t, {
        time: t,
        open: numOrNull(opens[i]),
        high: numOrNull(highs[i]),
        low: numOrNull(lows[i]),
        close: c,
        volume: numOrNull(volumes[i]),
      });
    }
  }

  const bars = Array.from(barMap.values()).sort((a, b) => a.time - b.time);
  if (bars.length === 0) {
    throw new Error('Tidak ada titik harga valid pada rentang waktu ini.');
  }

  const meta = result.meta || {};
  return {
    symbol: String(meta.symbol || cleanSymbol),
    currency: typeof meta.currency === 'string' ? meta.currency : 'IDR',
    previousClose: numOrNull(meta.chartPreviousClose ?? meta.previousClose),
    timezone: typeof meta.timezone === 'string' ? meta.timezone : 'WIB',
    bars,
  };
}

export async function searchSymbols(
  query: string,
  signal?: AbortSignal
): Promise<SearchQuoteItem[]> {
  const q = query.trim();
  if (!q) return [];

  let json: any = null;
  try {
    const localRes = await fetch(`/api/yahoo/search?q=${encodeURIComponent(q)}`, { signal });
    if (localRes.ok) {
      json = await localRes.json();
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
  }

  if (!json) {
    const yahooUrl = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
      q
    )}&quotesCount=8&newsCount=0`;
    json = await fetchJsonWithCorsFallback(yahooUrl, signal);
  }

  const quotes: SearchQuoteItem[] = Array.isArray(json?.quotes) ? json.quotes : [];
  return quotes.filter((item) => Boolean(item.symbol));
}
