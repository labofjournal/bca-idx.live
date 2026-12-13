export type ChartRangeKey = '1D' | '5D' | '1M' | '3M' | '6M' | '1Y' | '5Y';

export interface RangeConfig {
  label: ChartRangeKey;
  range: string;
  interval: string;
}

export const CHART_RANGES: RangeConfig[] = [
  { label: '1D', range: '1d', interval: '5m' },
  { label: '5D', range: '5d', interval: '15m' },
  { label: '1M', range: '1mo', interval: '1h' },
  { label: '3M', range: '3mo', interval: '1d' },
  { label: '6M', range: '6mo', interval: '1d' },
  { label: '1Y', range: '1y', interval: '1d' },
  { label: '5Y', range: '5y', interval: '1wk' },
];

export interface StockQuote {
  symbol: string;
  longName: string | null;
  shortName: string | null;
  currency: string;
  regularMarketPrice: number | null;
  regularMarketChange: number | null;
  regularMarketChangePercent: number | null;
  regularMarketVolume: number | null;
  marketCap: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  regularMarketOpen: number | null;
  regularMarketDayHigh: number | null;
  regularMarketDayLow: number | null;
  previousClose: number | null;
  trailingPE: number | null;
  marketState: string | null;
  regularMarketTime: number | null;
  exchangeTimezoneShortName: string | null;
  fullExchangeName: string | null;
  sector: string | null;
  industry: string | null;
  dataSource: 'v7_quote' | 'v8_chart_fallback';
}

export interface ChartBar {
  time: number;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number;
  volume: number | null;
}

export interface ChartSeriesResponse {
  symbol: string;
  currency: string;
  previousClose: number | null;
  timezone: string;
  bars: ChartBar[];
}

export interface SearchQuoteItem {
  symbol: string;
  shortname?: string;
  longname?: string;
  exchDisp?: string;
  exchange?: string;
  quoteType?: string;
  sector?: string;
}
