export interface MoneyFormatOptions {
  withSymbol?: boolean;
}

let currencySymbol = 'Rs.';

export function configureCurrency(
  symbolOrConfig?: string | Record<string, any>,
  _currencyCode?: string
): void {
  if (!symbolOrConfig) return;
  if (typeof symbolOrConfig === 'string') {
    if (symbolOrConfig.trim()) currencySymbol = symbolOrConfig.trim();
    return;
  }
  if (typeof symbolOrConfig === 'object') {
    const sym =
      symbolOrConfig.currencySymbol ??
      symbolOrConfig.symbol ??
      symbolOrConfig.currency_symbol;
    if (typeof sym === 'string' && sym.trim()) {
      currencySymbol = sym.trim();
    }
  }
}

function toSafeNumber(value?: number | string | null): number {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num : 0;
}

export function formatNumber(value?: number | string | null): string {
  const safe = toSafeNumber(value);
  return safe.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function formatMoney(
  value?: number | string | null,
  options: MoneyFormatOptions = {}
): string {
  const paisa = toSafeNumber(value);
  const amount = paisa / 100;
  const formatted = amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (options.withSymbol === false) return formatted;
  return `${currencySymbol} ${formatted}`;
}

export function formatCompactMoney(value?: number | string | null): string {
  const paisa = toSafeNumber(value);
  const amount = paisa / 100;
  const abs = Math.abs(amount);

  if (abs >= 1_000_000_000) {
    return `${currencySymbol} ${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    return `${currencySymbol} ${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${currencySymbol} ${(amount / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return formatMoney(paisa);
}

export function formatPercent(value?: number | string | null): string {
  const safe = toSafeNumber(value);
  return `${safe.toLocaleString('en-US', { maximumFractionDigits: 2 })}%`;
}

export function round2(value?: number | string | null): number {
  const num = toSafeNumber(value);
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function parseAmount(value?: string | number | null): number {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value * 100) : 0;
  }
  const cleaned = String(value).replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function paisaToInput(value?: number | string | null): string {
  const paisa = toSafeNumber(value);
  const amount = Math.round(paisa) / 100;
  if (!Number.isFinite(amount)) return '0';
  return String(amount);
}