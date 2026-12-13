import { Landmark, RefreshCw } from 'lucide-react';

interface HeaderProps {
  isRefreshing: boolean;
  onManualRefresh: () => void;
}

export function Header({ isRefreshing, onManualRefresh }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#ringkasan"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B1F3A]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0B1F3A] text-white">
            <Landmark className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display">BCA IDX</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#ringkasan"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4"
          >
            Ringkasan
          </a>
          <a
            href="#grafik"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4"
          >
            Grafik Harga
          </a>
          <a
            href="#riwayat"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4"
          >
            Riwayat Data
          </a>
          <a
            href="#profil"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0B1F3A] hover:underline underline-offset-4"
          >
            Profil Emiten
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onManualRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#13325C] disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1F3A]"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'Memuat...' : 'Refresh Data'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
