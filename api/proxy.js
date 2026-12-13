// Optional Vercel Serverless Function proxy for static deployments
// Usage: /api/proxy?target=quote&symbols=BBCA.JK or /api/proxy?target=chart&symbol=BBCA.JK&range=1d&interval=5m

const YAHOO_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json',
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { target = 'chart', symbol = 'BBCA.JK', symbols = 'BBCA.JK', range = '1d', interval = '5m', q = '' } =
    req.query || {};

  try {
    let url = '';
    if (target === 'quote') {
      url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbols)}`;
    } else if (target === 'search') {
      url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0`;
    } else {
      url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        symbol
      )}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`;
    }

    const upstream = await fetch(url, { headers: YAHOO_HEADERS });
    const text = await upstream.text();
    res.status(upstream.status).setHeader('Content-Type', 'application/json').send(text);
  } catch (error) {
    res.status(502).json({ error: error?.message || 'Proxy error' });
  }
}
