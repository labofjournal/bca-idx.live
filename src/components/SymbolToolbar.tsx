import { useEffect, useRef, useState } from 'react';
import { Loader2, RotateCcw, Search, X } from 'lucide-react';
import { searchSymbols } from '../services/yahooApi';
import type { SearchQuoteItem } from '../types/stock';

interface SymbolToolbarProps {
  activeSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  secondsToNextRefresh: number;
}

const FEATURED_IDX_SYMBOLS = [
  { symbol: 'BBCA.JK', label: 'BBCA.JK' },
  { symbol: 'BBRI.JK', label: 'BBRI.JK' },
  { symbol: 'BMRI.JK', label: 'BMRI.JK' },
  { symbol: 'TLKM.JK', label: 'TLKM.JK' },
];

export function SymbolToolbar({
  activeSymbol,
  onSelectSymbol,
  autoRefresh,
  onToggleAutoRefresh,
  secondsToNextRefresh,
}: SymbolToolbarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchQuoteItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const items = await searchSymbols(trimmed, controller.signal);
        setResults(items);
        setIsOpen(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setSearchError('Pencarian simbol gagal.');
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleChoose = (sym: string) => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    onSelectSymbol(sym);
  };

  return (
    <section
      aria-label="Pencarian simbol dan kontrol pembaruan"
      className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      {/* Left: Search + Quick IDX Presets */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div ref={containerRef} className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim().length >= 2) {
                setIsOpen(true);
              }
            }}
            onFocus={() => {
              if (results.length > 0 || searchError) setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsOpen(false);
              } else if (e.key === 'Enter' && query.trim()) {
                const candidate = query.trim().toUpperCase();
                handleChoose(candidate.includes('.') ? candidate : `${candidate}.JK`);
              }
            }}
            placeholder="Cari simbol IDX (mis. BBRI.JK, TLKM.JK)"
            aria-label="Cari simbol saham IDX"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
          />
          {isSearching ? (
            <Loader2
              className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400"
              aria-hidden="true"
            />
          ) : (
            query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  setIsOpen(false);
                }}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}

          {isOpen && (query.trim().length >= 2 || searchError) && (
            <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
              {searchError ? (
                <div className="px-3.5 py-2.5 text-xs text-red-700">{searchError}</div>
              ) : results.length === 0 && !isSearching ? (
                <div className="px-3.5 py-2.5 text-xs text-slate-500">
                  Tidak ada hasil. Tekan Enter untuk mencoba simbol langsung.
                </div>
              ) : (
                <ul role="listbox" className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {results.map((item) => (
                    <li key={item.symbol}>
                      <button
                        type="button"
                        onClick={() => handleChoose(item.symbol)}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-[#0B1F3A]">
                            {item.symbol}
                          </div>
                          <div className="truncate text-xs text-slate-500">
                            {item.longname || item.shortname || 'Emiten'}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">
                          {item.exchDisp || item.exchange || ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Quick IDX ticker buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FEATURED_IDX_SYMBOLS.map((item) => {
            const isActive = activeSymbol === item.symbol;
            return (
              <button
                key={item.symbol}
                type="button"
                onClick={() => onSelectSymbol(item.symbol)}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0B1F3A] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {activeSymbol !== 'BBCA.JK' && (
            <button
              type="button"
              onClick={() => onSelectSymbol('BBCA.JK')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fokus Utama BBCA.JK</span>
            </button>
          )}
        </div>
      </div>

      {/* Right: Auto-refresh control */}
      <div className="flex items-center gap-3 text-xs text-slate-600">
        <button
          type="button"
          onClick={onToggleAutoRefresh}
          aria-pressed={autoRefresh}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
            autoRefresh
              ? 'border-slate-300 bg-white text-[#0B1F3A]'
              : 'border-slate-200 bg-slate-100 text-slate-500'
          }`}
        >
          <span>{autoRefresh ? 'Auto-refresh: Aktif (60d)' : 'Auto-refresh: Nonaktif'}</span>
        </button>
        {autoRefresh && (
          <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
            Pembaruan berikutnya {secondsToNextRefresh}d
          </span>
        )}
      </div>
    </section>
  );
}
