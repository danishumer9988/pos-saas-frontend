let symbol = 'Rs.';
let currencyCode = 'PKR';

export function configureCurrency(nextSymbol: string, nextCode: string): void {
  symbol = nextSymbol;
  currencyCode = nextCode;
}

export function getCurrencySymbol(): string {
  return symbol;
}

export function getCurrencyCode(): string {
  return currencyCode;
}

/** All money is an integer in the smallest unit (paisa). Rs. 150.50 = 15050. */
export function formatMoney(paisa: number, options?: { withSymbol?: boolean }): string {
  const withSymbol = options?.withSymbol ?? true;
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(Math.round(paisa));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  const body = `${new Intl.NumberFormat('en-US').format(whole)}${frac ? '.' + String(frac).padStart(2, '0') : ''}`;
  return withSymbol ? `${sign}${symbol} ${body}` : `${sign}${body}`;
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatCompactMoney(paisa: number): string {
  const abs = Math.abs(paisa);
  if (abs >= 1_000_000_000) return `${symbol} ${(paisa / 1_000_000_000).toFixed(2)}Cr`;
  if (abs >= 10_000_000) return `${symbol} ${(paisa / 10_000_000).toFixed(2)}L`;
  if (abs >= 100_000) return `${symbol} ${(paisa / 100_000).toFixed(1)}K`;
  return formatMoney(paisa);
}

export function formatPercent(value: number, decimals = 1): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/** Parse a user-entered amount ("150.50") into integer paisa (15050). */
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[^0-9.-]/g, '');
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

/** Display a paisa integer in a form field (15050 -> "150.50"). */
export function paisaToInput(paisa: number): string {
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(paisa);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  return `${sign}${whole}${frac ? '.' + String(frac).padStart(2, '0') : ''}`;
}
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}