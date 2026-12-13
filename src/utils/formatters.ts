export function formatCurrency(
  value: number | null | undefined,
  currency = 'IDR'
): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  const hasFraction = !Number.isInteger(value);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: currency || 'IDR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(value);
}

export function formatSignedCurrency(
  value: number | null | undefined,
  currency = 'IDR'
): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  const absFormatted = formatCurrency(Math.abs(value), currency);
  if (value > 0) return `+${absFormatted}`;
  if (value < 0) return `-${absFormatted}`;
  return absFormatted;
}

export function formatPercent(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}

export function formatInteger(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatMarketCap(
  value: number | null | undefined,
  currency = 'IDR'
): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  const prefix = currency === 'IDR' ? 'Rp ' : `${currency} `;
  if (value >= 1e12) {
    return `${prefix}${(value / 1e12).toLocaleString('id-ID', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} T`;
  }
  if (value >= 1e9) {
    return `${prefix}${(value / 1e9).toLocaleString('id-ID', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} M`;
  }
  return formatCurrency(value, currency);
}

export function formatRatio(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatMarketTime(
  unixSeconds: number | null | undefined,
  tzLabel?: string | null
): string {
  if (typeof unixSeconds !== 'number' || !Number.isFinite(unixSeconds)) {
    return '—';
  }
  const date = new Date(unixSeconds * 1000);
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  return `${formatted} ${tzLabel || 'WIB'}`;
}

export function formatTableTimestamp(
  unixSeconds: number,
  isIntraday: boolean
): string {
  const date = new Date(unixSeconds * 1000);
  if (isIntraday) {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(date);
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function formatMarketStateLabel(state: string | null | undefined): {
  label: string;
  isOpen: boolean;
} {
  if (!state) {
    return { label: '—', isOpen: false };
  }
  const normalized = state.toUpperCase();
  if (normalized === 'REGULAR' || normalized === 'OPEN') {
    return { label: 'OPEN', isOpen: true };
  }
  if (normalized === 'PRE' || normalized === 'PREPRE') {
    return { label: 'PRE-MARKET', isOpen: false };
  }
  if (normalized === 'POST' || normalized === 'POSTPOST') {
    return { label: 'POST-MARKET', isOpen: false };
  }
  return { label: 'CLOSED', isOpen: false };
}
