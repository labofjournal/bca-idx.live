import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const YAHOO_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
};

interface YahooSession {
  cookie: string;
  crumb: string;
  fetchedAt: number;
}

let cachedSession: YahooSession | null = null;
const SESSION_TTL_MS = 25 * 60 * 1000;

async function getYahooSession(forceRefresh = false): Promise<YahooSession | null> {
  if (!forceRefresh && cachedSession && Date.now() - cachedSession.fetchedAt < SESSION_TTL_MS) {
    return cachedSession;
  }

  try {
    const cookieRes = await fetch('https://fc.yahoo.com', {
      headers: YAHOO_HEADERS,
      redirect: 'manual',
    });

    const rawCookies =
      typeof cookieRes.headers.getSetCookie === 'function'
        ? cookieRes.headers.getSetCookie()
        : [cookieRes.headers.get('set-cookie')].filter((v): v is string => Boolean(v));

    const cookie = rawCookies.map((c) => c.split(';')[0]).join('; ');
    if (!cookie) {
      return null;
    }

    const crumbRes = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', {
      headers: {
        ...YAHOO_HEADERS,
        Cookie: cookie,
      },
    });

    if (!crumbRes.ok) {
      return null;
    }

    const crumb = (await crumbRes.text()).trim();
    if (!crumb || crumb.startsWith('<')) {
      return null;
    }

    cachedSession = { cookie, crumb, fetchedAt: Date.now() };
    return cachedSession;
  } catch {
    return null;
  }
}

function sanitizeSymbol(input: unknown): string {
  const raw = typeof input === 'string' ? input.trim().toUpperCase() : 'BBCA.JK';
  if (!raw || !/^[A-Z0-9.^=-]{1,20}$/.test(raw)) {
    return 'BBCA.JK';
  }
  return raw;
}

const VALID_RANGES = new Set(['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', 'ytd', 'max']);
const VALID_INTERVALS = new Set(['1m', '2m', '5m', '15m', '30m', '60m', '1h', '1d', '1wk', '1mo']);

function buildQuoteFallbackFromV8(chartJson: any) {
  const result = chartJson?.chart?.result?.[0];
  if (!result || !result.meta) {
    return null;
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

  const price = typeof meta.regularMarketPrice === 'number' ? meta.regularMarketPrice : null;
  const prevClose =
    typeof meta.previousClose === 'number'
      ? meta.previousClose
      : typeof meta.chartPreviousClose === 'number'
        ? meta.chartPreviousClose
        : null;

  const change =
    typeof meta.fulldayChange === 'number'
      ? meta.fulldayChange
      : price !== null && prevClose !== null
        ? price - prevClose
        : null;

  const changePercent =
    typeof meta.regularMarketChangePercent === 'number'
      ? meta.regularMarketChangePercent
      : change !== null && prevClose !== null && prevClose !== 0
        ? (change / prevClose) * 100
        : null;

  const regularPeriod = meta.currentTradingPeriod?.regular;
  const nowSec = Math.floor(Date.now() / 1000);
  const marketState =
    regularPeriod && typeof regularPeriod.start === 'number' && typeof regularPeriod.end === 'number'
      ? nowSec >= regularPeriod.start && nowSec <= regularPeriod.end
        ? 'REGULAR'
        : 'CLOSED'
      : null;

  return {
    quoteResponse: {
      result: [
        {
          symbol: meta.symbol,
          longName: meta.longName || meta.shortName || meta.symbol,
          shortName: meta.shortName || meta.symbol,
          currency: meta.currency || 'IDR',
          exchange: meta.exchangeName,
          fullExchangeName: meta.fullExchangeName,
          exchangeTimezoneShortName: meta.timezone || 'WIB',
          marketState,
          regularMarketPrice: price,
          regularMarketChange: change,
          regularMarketChangePercent: changePercent,
          regularMarketOpen: firstOpen,
          regularMarketDayHigh:
            typeof meta.regularMarketDayHigh === 'number'
              ? meta.regularMarketDayHigh
              : validHighs.length
                ? Math.max(...validHighs)
                : null,
          regularMarketDayLow:
            typeof meta.regularMarketDayLow === 'number'
              ? meta.regularMarketDayLow
              : validLows.length
                ? Math.min(...validLows)
                : null,
          regularMarketPreviousClose: prevClose,
          previousClose: prevClose,
          regularMarketVolume:
            typeof meta.regularMarketVolume === 'number'
              ? meta.regularMarketVolume
              : totalVol > 0
                ? totalVol
                : null,
          fiftyTwoWeekHigh: typeof meta.fiftyTwoWeekHigh === 'number' ? meta.fiftyTwoWeekHigh : null,
          fiftyTwoWeekLow: typeof meta.fiftyTwoWeekLow === 'number' ? meta.fiftyTwoWeekLow : null,
          regularMarketTime: typeof meta.regularMarketTime === 'number' ? meta.regularMarketTime : null,
          marketCap: null,
          trailingPE: null,
          _source: 'v8_chart_fallback',
        },
      ],
      error: null,
    },
  };
}

async function createApp() {
  const app = express();
  app.use(express.json());

  // Live Quote endpoint: tries Yahoo v7 with cookie+crumb, falls back to v8 chart meta if v7 fails
  app.get('/api/yahoo/quote', async (req: Request, res: Response) => {
    const symbol = sanitizeSymbol(req.query.symbols ?? req.query.symbol);

    try {
      let session = await getYahooSession();
      if (session) {
        const v7Url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
          symbol
        )}&crumb=${encodeURIComponent(session.crumb)}`;

        let v7Res = await fetch(v7Url, {
          headers: { ...YAHOO_HEADERS, Cookie: session.cookie },
        });

        if (v7Res.status === 401 || v7Res.status === 403) {
          session = await getYahooSession(true);
          if (session) {
            v7Res = await fetch(
              `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
                symbol
              )}&crumb=${encodeURIComponent(session.crumb)}`,
              { headers: { ...YAHOO_HEADERS, Cookie: session.cookie } }
            );
          }
        }

        if (v7Res.ok) {
          const json = await v7Res.json();
          if (Array.isArray(json?.quoteResponse?.result) && json.quoteResponse.result.length > 0) {
            return res.json(json);
          }
        }
      }

      // Fallback to v8/finance/chart as specified
      const v8Url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        symbol
      )}?range=1d&interval=5m`;
      const v8Res = await fetch(v8Url, { headers: YAHOO_HEADERS });

      if (!v8Res.ok) {
        return res.status(502).json({
          error: `Yahoo Finance upstream error (${v8Res.status})`,
        });
      }

      const v8Json = await v8Res.json();
      const normalized = buildQuoteFallbackFromV8(v8Json);
      if (!normalized) {
        return res.status(404).json({
          error: `Simbol ${symbol} tidak ditemukan pada Yahoo Finance.`,
        });
      }

      return res.json(normalized);
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Gagal menghubungi Yahoo Finance.',
      });
    }
  });

  // Historical chart endpoint (v8/finance/chart)
  app.get('/api/yahoo/chart', async (req: Request, res: Response) => {
    const symbol = sanitizeSymbol(req.query.symbol);
    const rangeRaw = typeof req.query.range === 'string' ? req.query.range.trim().toLowerCase() : '1d';
    const intervalRaw =
      typeof req.query.interval === 'string' ? req.query.interval.trim().toLowerCase() : '5m';

    const range = VALID_RANGES.has(rangeRaw) ? rangeRaw : '1d';
    const interval = VALID_INTERVALS.has(intervalRaw) ? intervalRaw : '5m';

    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        symbol
      )}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`;
      const upstream = await fetch(url, { headers: YAHOO_HEADERS });

      if (!upstream.ok) {
        return res.status(502).json({
          error: `Yahoo Finance chart error (${upstream.status})`,
        });
      }

      const data = await upstream.json();
      if (!data?.chart?.result?.length) {
        return res.status(404).json({
          error: `Data grafik untuk ${symbol} tidak tersedia.`,
        });
      }

      return res.json(data);
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Gagal mengambil data grafik.',
      });
    }
  });

  // Search IDX symbols endpoint (v1/finance/search)
  app.get('/api/yahoo/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      return res.json({ quotes: [] });
    }

    try {
      const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
        q
      )}&quotesCount=8&newsCount=0`;
      const upstream = await fetch(url, { headers: YAHOO_HEADERS });

      if (!upstream.ok) {
        return res.status(502).json({ error: `Yahoo search error (${upstream.status})` });
      }

      const data = await upstream.json();
      return res.json(data);
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Gagal mencari simbol.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BCA IDX server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
