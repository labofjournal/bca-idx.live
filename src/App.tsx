import { useCallback, useEffect, useRef, useState } from 'react';
import { CompanyProfile } from './components/CompanyProfile';
import { Header } from './components/Header';
import { HistoryTable } from './components/HistoryTable';
import { PriceChart } from './components/PriceChart';
import { PriceHero } from './components/PriceHero';
import { SymbolToolbar } from './components/SymbolToolbar';
import { fetchChart, fetchQuote } from './services/yahooApi';
import type { ChartRangeKey, ChartSeriesResponse, StockQuote } from './types/stock';

const AUTO_REFRESH_SECONDS = 60;

export default function App() {
  const [symbol, setSymbol] = useState<string>('BBCA.JK');
  const [activeRange, setActiveRange] = useState<ChartRangeKey>('1D');

  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(true);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [chartData, setChartData] = useState<ChartSeriesResponse | null>(null);
  const [chartLoading, setChartLoading] = useState<boolean>(true);
  const [chartError, setChartError] = useState<string | null>(null);

  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(AUTO_REFRESH_SECONDS);

  const quoteAbortRef = useRef<AbortController | null>(null);
  const chartAbortRef = useRef<AbortController | null>(null);

  const loadQuote = useCallback(async (targetSymbol: string) => {
    quoteAbortRef.current?.abort();
    const controller = new AbortController();
    quoteAbortRef.current = controller;

    setQuoteLoading(true);
    setQuoteError(null);

    try {
      const data = await fetchQuote(targetSymbol, controller.signal);
      setQuote(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setQuote(null);
      setQuoteError(err instanceof Error ? err.message : 'Gagal memuat ringkasan harga.');
    } finally {
      if (!controller.signal.aborted) {
        setQuoteLoading(false);
      }
    }
  }, []);

  const loadChart = useCallback(async (targetSymbol: string, range: ChartRangeKey) => {
    chartAbortRef.current?.abort();
    const controller = new AbortController();
    chartAbortRef.current = controller;

    setChartLoading(true);
    setChartError(null);

    try {
      const data = await fetchChart(targetSymbol, range, controller.signal);
      setChartData(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setChartData(null);
      setChartError(err instanceof Error ? err.message : 'Gagal memuat data grafik.');
    } finally {
      if (!controller.signal.aborted) {
        setChartLoading(false);
      }
    }
  }, []);

  // Initial load & symbol changes
  useEffect(() => {
    setSecondsLeft(AUTO_REFRESH_SECONDS);
    loadQuote(symbol);
    loadChart(symbol, activeRange);

    return () => {
      quoteAbortRef.current?.abort();
      chartAbortRef.current?.abort();
    };
  }, [symbol]);

  // Reload chart when activeRange changes
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    loadChart(symbol, activeRange);
  }, [activeRange]);

  const handleManualRefresh = useCallback(() => {
    setSecondsLeft(AUTO_REFRESH_SECONDS);
    loadQuote(symbol);
    loadChart(symbol, activeRange);
  }, [symbol, activeRange, loadQuote, loadChart]);

  // Auto-refresh every 60 seconds: refresh quote and refresh 1D chart
  useEffect(() => {
    if (!autoRefresh) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          loadQuote(symbol);
          if (activeRange === '1D') {
            loadChart(symbol, '1D');
          }
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [autoRefresh, symbol, activeRange, loadQuote, loadChart]);

  const handleSelectSymbol = (nextSymbol: string) => {
    const normalized = nextSymbol.trim().toUpperCase();
    if (!normalized || normalized === symbol) return;
    setQuote(null);
    setChartData(null);
    setSymbol(normalized);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Header
        isRefreshing={quoteLoading || chartLoading}
        onManualRefresh={handleManualRefresh}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <SymbolToolbar
          activeSymbol={symbol}
          onSelectSymbol={handleSelectSymbol}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => {
            setAutoRefresh((prev) => !prev);
            setSecondsLeft(AUTO_REFRESH_SECONDS);
          }}
          secondsToNextRefresh={secondsLeft}
        />

        <PriceHero
          symbol={symbol}
          quote={quote}
          loading={quoteLoading}
          error={quoteError}
          onRetry={() => loadQuote(symbol)}
        />

        <PriceChart
          symbol={symbol}
          activeRange={activeRange}
          onChangeRange={(range) => setActiveRange(range)}
          chartData={chartData}
          loading={chartLoading}
          error={chartError}
          onRetry={() => loadChart(symbol, activeRange)}
        />

        <HistoryTable
          symbol={symbol}
          currency={quote?.currency || chartData?.currency || 'IDR'}
          activeRange={activeRange}
          bars={chartData?.bars ?? []}
          loading={chartLoading}
        />

        <CompanyProfile symbol={symbol} quote={quote} />
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Data bersifat delayed dari Yahoo Finance. Sumber utama: {symbol}.</p>
          <p>
            Untuk keperluan pribadi dan edukasi; bukan merupakan saran investasi atau eksekusi trading real-time.
          </p>
        </div>
      </footer>
    </div>
  );
}
