import { AlertTriangle, ArrowDownRight, ArrowUpRight, Minus, RotateCw } from 'lucide-react';
import type { StockQuote } from '../types/stock';
import {
  formatCurrency,
  formatInteger,
  formatMarketCap,
  formatMarketStateLabel,
  formatMarketTime,
  formatPercent,
  formatRatio,
  formatSignedCurrency,
} from '../utils/formatters';

interface PriceHeroProps {
  symbol: string;
  quote: StockQuote | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function PriceHero({ symbol, quote, loading, error, onRetry }: PriceHeroProps) {
  const currency = quote?.currency || 'IDR';
  const change = quote?.regularMarketChange ?? null;
  const changePct = quote?.regularMarketChangePercent ?? null;
  const isPositive = typeof change === 'number' && change > 0;
  const isNegative = typeof change === 'number' && change < 0;
  const marketState = formatMarketStateLabel(quote?.marketState);

  const metrics = [
    { label: 'Open', value: formatCurrency(quote?.regularMarketOpen, currency) },
    { label: 'High', value: formatCurrency(quote?.regularMarketDayHigh, currency) },
    { label: 'Low', value: formatCurrency(quote?.regularMarketDayLow, currency) },
    { label: 'Previous Close', value: formatCurrency(quote?.previousClose, currency) },
    { label: 'Volume', value: formatInteger(quote?.regularMarketVolume) },
    { label: 'Market Cap', value: formatMarketCap(quote?.marketCap, currency) },
    { label: '52-Week High', value: formatCurrency(quote?.fiftyTwoWeekHigh, currency) },
    { label: '52-Week Low', value: formatCurrency(quote?.fiftyTwoWeekLow, currency) },
    { label: 'P/E Ratio', value: formatRatio(quote?.trailingPE) },
  ];

  return (
    <section
      id="ringkasan"
      aria-label="Ringkasan harga saham"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
    >
      {error && !loading && (
        <div
          role="alert"
          className="mb-6 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <p className="font-medium">Gagal memuat data. Periksa koneksi atau coba lagi.</p>
              <p className="mt-0.5 text-xs text-red-700">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg bg-red-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0 sm:self-auto"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Top Metadata & Price Block */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          {/* Clean unboxed metadata row */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span className="font-mono font-semibold text-[#0B1F3A]">{quote?.symbol || symbol}</span>
            <span aria-hidden="true">·</span>
            <span>{quote?.fullExchangeName || 'Jakarta (IDX)'}</span>
            <span aria-hidden="true">·</span>
            <span>
              Status Pasar:{' '}
              <strong
                className={`font-semibold ${
                  marketState.isOpen ? 'text-green-700' : 'text-slate-700'
                }`}
              >
                {marketState.label}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Terakhir update: {formatMarketTime(quote?.regularMarketTime, quote?.exchangeTimezoneShortName)}
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            {loading && !quote ? (
              <span className="inline-block h-8 w-72 animate-pulse rounded bg-slate-200 align-middle" />
            ) : (
              quote?.longName || quote?.shortName || (symbol === 'BBCA.JK' ? 'PT Bank Central Asia Tbk' : symbol)
            )}
          </h1>
        </div>

        {/* Live Price + Signed Change */}
        <div className="flex flex-col items-start lg:items-end">
          {loading && !quote ? (
            <div className="space-y-2">
              <div className="h-10 w-44 animate-pulse rounded bg-slate-200" />
              <div className="h-5 w-36 animate-pulse rounded bg-slate-100" />
            </div>
          ) : (
            <>
              <div className="font-mono text-3xl font-semibold tracking-tight text-[#0B1F3A] tabular-nums sm:text-4xl">
                {formatCurrency(quote?.regularMarketPrice, currency)}
              </div>
              <div
                className={`mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm font-medium tabular-nums ${
                  isPositive
                    ? 'text-green-700'
                    : isNegative
                      ? 'text-red-700'
                      : 'text-slate-600'
                }`}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : isNegative ? (
                  <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{formatSignedCurrency(change, currency)}</span>
                <span>({formatPercent(changePct)})</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Key Metrics Grid — Hairline dividers, no nested cards */}
      <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-slate-200 pt-6 sm:grid-cols-3 lg:grid-cols-5">
        {metrics.map((metric) => (
          <div key={metric.label} className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{metric.label}</dt>
            <dd className="mt-1 font-mono text-base font-medium text-slate-900 tabular-nums">
              {loading && !quote ? (
                <span className="inline-block h-5 w-24 animate-pulse rounded bg-slate-100" />
              ) : (
                metric.value
              )}
            </dd>
          </div>
        ))}
      </div>
    </section>
  );
}
