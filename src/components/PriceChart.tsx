import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { AlertTriangle, Loader2, RotateCw } from 'lucide-react';
import {
  CHART_RANGES,
  type ChartBar,
  type ChartRangeKey,
  type ChartSeriesResponse,
} from '../types/stock';
import {
  formatCurrency,
  formatInteger,
  formatTableTimestamp,
} from '../utils/formatters';

interface PriceChartProps {
  symbol: string;
  activeRange: ChartRangeKey;
  onChangeRange: (range: ChartRangeKey) => void;
  chartData: ChartSeriesResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function PriceChart({
  symbol,
  activeRange,
  onChangeRange,
  chartData,
  loading,
  error,
  onRetry,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const [hoveredBar, setHoveredBar] = useState<ChartBar | null>(null);

  const bars = chartData?.bars ?? [];
  const currency = chartData?.currency || 'IDR';
  const isIntraday = activeRange === '1D' || activeRange === '5D' || activeRange === '1M';

  const isPositiveRange = useMemo(() => {
    if (bars.length < 2) return true;
    const baseline =
      activeRange === '1D' && chartData?.previousClose !== null && chartData?.previousClose !== undefined
        ? chartData.previousClose
        : bars[0].close;
    const latest = bars[bars.length - 1].close;
    return latest >= baseline;
  }, [bars, activeRange, chartData?.previousClose]);

  const barByTime = useMemo(() => {
    const map = new Map<number, ChartBar>();
    for (const bar of bars) {
      map.set(bar.time, bar);
    }
    return map;
  }, [bars]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: 360,
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#475569',
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#f1f5f9' },
        horzLines: { color: '#f1f5f9' },
      },
      rightPriceScale: {
        borderColor: '#e2e8f0',
      },
      timeScale: {
        borderColor: '#e2e8f0',
        timeVisible: true,
        secondsVisible: false,
      },
      crosshair: {
        vertLine: { color: '#94a3b8', labelBackgroundColor: '#0B1F3A' },
        horzLine: { color: '#94a3b8', labelBackgroundColor: '#0B1F3A' },
      },
      localization: {
        locale: 'id-ID',
        priceFormatter: (price: number) =>
          new Intl.NumberFormat('id-ID', {
            maximumFractionDigits: Number.isInteger(price) ? 0 : 2,
          }).format(price),
      },
    });

    const lineColor = isPositiveRange ? '#15803D' : '#B91C1C';
    const topColor = isPositiveRange ? 'rgba(21, 128, 61, 0.16)' : 'rgba(185, 28, 28, 0.16)';
    const bottomColor = isPositiveRange ? 'rgba(21, 128, 61, 0.01)' : 'rgba(185, 28, 28, 0.01)';

    const series = chart.addSeries(AreaSeries, {
      lineColor,
      topColor,
      bottomColor,
      lineWidth: 2,
      priceLineVisible: true,
      lastValueVisible: true,
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: entry.contentRect.width });
        }
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  // Update series data and colors when bars or activeRange change
  useEffect(() => {
    const chart = chartRef.current;
    const series = seriesRef.current;
    if (!chart || !series) return;

    const lineColor = isPositiveRange ? '#15803D' : '#B91C1C';
    const topColor = isPositiveRange ? 'rgba(21, 128, 61, 0.16)' : 'rgba(185, 28, 28, 0.16)';
    const bottomColor = isPositiveRange ? 'rgba(21, 128, 61, 0.01)' : 'rgba(185, 28, 28, 0.01)';

    series.applyOptions({ lineColor, topColor, bottomColor });

    chart.applyOptions({
      timeScale: {
        timeVisible: isIntraday,
        secondsVisible: false,
      },
    });

    if (bars.length > 0) {
      const data = bars.map((bar) => ({
        time: bar.time as UTCTimestamp,
        value: bar.close,
      }));
      series.setData(data);
      chart.timeScale().fitContent();
    } else {
      series.setData([]);
    }

    setHoveredBar(null);
  }, [bars, isIntraday, isPositiveRange]);

  // Subscribe to crosshair hover to show OHLCV readout
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const handler = (param: { time?: Time }) => {
      if (typeof param.time === 'number') {
        setHoveredBar(barByTime.get(param.time) ?? null);
      } else {
        setHoveredBar(null);
      }
    };

    chart.subscribeCrosshairMove(handler);
    return () => {
      chart.unsubscribeCrosshairMove(handler);
    };
  }, [barByTime]);

  const activeReadout = hoveredBar ?? (bars.length > 0 ? bars[bars.length - 1] : null);

  return (
    <section
      id="grafik"
      aria-label="Grafik harga saham"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#0B1F3A]">
            Grafik Pergerakan Harga ({symbol})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Data historis langsung dari Yahoo Finance (rentang {activeRange})
          </p>
        </div>

        {/* Range selector segmented control */}
        <div
          role="tablist"
          aria-label="Pilih rentang waktu grafik"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {CHART_RANGES.map((r) => {
            const selected = activeRange === r.label;
            return (
              <button
                key={r.label}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onChangeRange(r.label)}
                className={`min-h-[36px] rounded-md px-3 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive OHLCV Readout Strip */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-y border-slate-100 py-2.5 font-mono text-xs text-slate-600 tabular-nums">
        <span>
          Waktu:{' '}
          <strong className="font-medium text-slate-900">
            {activeReadout ? formatTableTimestamp(activeReadout.time, isIntraday) : '—'}
          </strong>
        </span>
        <span>
          Open:{' '}
          <strong className="font-medium text-slate-900">
            {formatCurrency(activeReadout?.open, currency)}
          </strong>
        </span>
        <span>
          High:{' '}
          <strong className="font-medium text-slate-900">
            {formatCurrency(activeReadout?.high, currency)}
          </strong>
        </span>
        <span>
          Low:{' '}
          <strong className="font-medium text-slate-900">
            {formatCurrency(activeReadout?.low, currency)}
          </strong>
        </span>
        <span>
          Close:{' '}
          <strong className="font-medium text-[#0B1F3A]">
            {formatCurrency(activeReadout?.close, currency)}
          </strong>
        </span>
        <span>
          Vol:{' '}
          <strong className="font-medium text-slate-900">
            {formatInteger(activeReadout?.volume)}
          </strong>
        </span>
      </div>

      {/* Chart Canvas Area */}
      <div className="relative mt-4 min-h-[360px] w-full">
        <div
          ref={containerRef}
          className={`w-full ${error && bars.length === 0 ? 'opacity-20' : ''}`}
        />

        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/75 backdrop-blur-[1px]">
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#0B1F3A] shadow-xs">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Memuat grafik {symbol}...</span>
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/90 px-4 text-center">
            <AlertTriangle className="h-6 w-6 text-red-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-slate-900">
                Gagal memuat data. Periksa koneksi atau coba lagi.
              </p>
              <p className="mt-1 text-xs text-red-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#13325C]"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
