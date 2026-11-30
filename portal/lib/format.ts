export function money(n: number | string | null | undefined, opts: { cents?: boolean } = {}) {
  if (n === null || n === undefined || n === '') return '—';
  const v = typeof n === 'string' ? Number(n) : n;
  return v.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: opts.cents ? 2 : 0,
    minimumFractionDigits: opts.cents ? 2 : 0,
  });
}

export function shortMoney(n: number | string | null | undefined) {
  if (n === null || n === undefined) return '—';
  const v = Number(n);
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(v % 1_000 === 0 ? 0 : 1)}K`;
  return money(v);
}

export function date(d: string | null | undefined) {
  if (!d) return '—';
  // Plain dates (YYYY-MM-DD) are calendar dates; don't shift them by time zone.
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T12:00:00` : d;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function bytes(n: number | null | undefined) {
  if (!n) return '';
  if (n > 1_048_576) return `${(n / 1_048_576).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  coming_soon: 'Coming soon',
  open: 'Open',
  closed: 'Closed',
  funded: 'Funded',
  pending: 'Pending review',
  approved: 'Approved',
  declined: 'Declined',
  started: 'Awaiting signature',
  signed: 'Signed · awaiting funds',
  cancelled: 'Cancelled',
};
