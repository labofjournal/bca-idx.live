import { Building2, ExternalLink } from 'lucide-react';
import type { StockQuote } from '../types/stock';

interface CompanyProfileProps {
  symbol: string;
  quote: StockQuote | null;
}

export function CompanyProfile({ symbol, quote }: CompanyProfileProps) {
  const isBBCA = symbol === 'BBCA.JK';

  const companyName = isBBCA
    ? 'PT Bank Central Asia Tbk'
    : quote?.longName || quote?.shortName || symbol;

  const sectorDisplay = isBBCA
    ? 'Financial Services / Banks — Regional'
    : [quote?.sector, quote?.industry].filter(Boolean).join(' / ') || 'Bursa Efek Indonesia (IDX)';

  return (
    <section
      id="profil"
      aria-label="Profil perusahaan"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Building2 className="h-4 w-4 text-[#0B1F3A]" aria-hidden="true" />
            <span>Profil Emiten</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#0B1F3A]">{symbol}</span>
          </div>

          <h2 className="mt-2 text-xl font-semibold text-[#0B1F3A]">{companyName}</h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {isBBCA
              ? 'PT Bank Central Asia Tbk (BCA) adalah salah satu bank swasta terbesar di Indonesia yang menyediakan layanan perbankan komersial, korporasi, ritel, serta transaksi digital bagi nasabah individu maupun pelaku usaha di seluruh Indonesia.'
              : `Data pasar langsung untuk ${companyName} (${symbol}) yang diambil langsung dari Yahoo Finance tanpa data simulasi atau angka placeholder.`}
          </p>
        </div>

        <dl className="grid shrink-0 grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:w-80 lg:grid-cols-1 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div>
            <dt className="text-xs font-medium text-slate-500">Sektor</dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-900">{sectorDisplay}</dd>
          </div>
          {isBBCA && (
            <div>
              <dt className="text-xs font-medium text-slate-500">Situs Resmi</dt>
              <dd className="mt-0.5">
                <a
                  href="https://www.bca.co.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B1F3A] hover:underline underline-offset-4"
                >
                  <span>https://www.bca.co.id</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}
