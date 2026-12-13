import type { ChartBar, ChartRangeKey } from '../types/stock';
import {
  formatCurrency,
  formatInteger,
  formatTableTimestamp,
} from '../utils/formatters';

interface HistoryTableProps {
  symbol: string;
  currency: string;
  activeRange: ChartRangeKey;
  bars: ChartBar[];
  loading: boolean;
}

export function HistoryTable({
  symbol,
  currency,
  activeRange,
  bars,
  loading,
}: HistoryTableProps) {
  const isIntraday = activeRange === '1D' || activeRange === '5D' || activeRange === '1M';
  const lastTenBars = bars.slice(-10).reverse();

  return (
    <section
      id="riwayat"
      aria-label="Riwayat 10 bar terakhir"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#0B1F3A]">
            Riwayat Harga Terakhir ({symbol})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            10 interval perdagangan terakhir pada rentang {activeRange}
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500">
          Mata uang: {currency}
        </span>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
              <th scope="col" className="py-2.5 pr-4">
                Waktu (WIB)
              </th>
              <th scope="col" className="px-3 py-2.5 text-right">
                Open
              </th>
              <th scope="col" className="px-3 py-2.5 text-right">
                High
              </th>
              <th scope="col" className="px-3 py-2.5 text-right">
                Low
              </th>
              <th scope="col" className="px-3 py-2.5 text-right">
                Close
              </th>
              <th scope="col" className="py-2.5 pl-3 text-right">
                Volume
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
            {loading && lastTenBars.length === 0 ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="h-10">
                  <td colSpan={6} className="py-2">
                    <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  </td>
                </tr>
              ))
            ) : lastTenBars.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center font-sans text-sm text-slate-500">
                  Belum ada data riwayat yang tersedia untuk ditampilkan.
                </td>
              </tr>
            ) : (
              lastTenBars.map((bar) => (
                <tr
                  key={bar.time}
                  className="h-10 text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                    {formatTableTimestamp(bar.time, isIntraday)}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    {formatCurrency(bar.open, currency)}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    {formatCurrency(bar.high, currency)}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    {formatCurrency(bar.low, currency)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-[#0B1F3A] whitespace-nowrap">
                    {formatCurrency(bar.close, currency)}
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                    {formatInteger(bar.volume)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
