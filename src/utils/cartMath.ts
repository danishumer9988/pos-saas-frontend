import { round2 } from './currency';
import type { PaymentPart } from '../types/domain';

export interface CartLineInput {
  unitPrice: number;
  quantity: number;
  /** Absolute discount amount applied to the whole line. */
  discount: number;
  taxRate: number;
  taxInclusive: boolean;
}

export interface CartLineTotals {
  gross: number;
  discount: number;
  net: number;
  tax: number;
  total: number;
}

/**
 * Line arithmetic. Tax-exclusive adds tax on top of the net amount;
 * tax-inclusive extracts the tax already contained in the price.
 */
export function computeLine(line: CartLineInput): CartLineTotals {
  const gross = round2(line.unitPrice * line.quantity);
  const discount = round2(Math.min(Math.max(line.discount, 0), gross));
  const net = round2(gross - discount);
  const rate = Math.max(line.taxRate, 0) / 100;

  if (line.taxInclusive) {
    const tax = round2(net - net / (1 + rate));
    return { gross, discount, net: round2(net - tax), tax, total: net };
  }
  const tax = round2(net * rate);
  return { gross, discount, net, tax, total: round2(net + tax) };
}

export interface CartTotalsInput {
  lines: CartLineInput[];
  /** Absolute order-level discount applied after line discounts. */
  orderDiscount: number;
}

export interface CartTotals {
  itemCount: number;
  quantity: number;
  subtotal: number;
  lineDiscount: number;
  orderDiscount: number;
  discount: number;
  tax: number;
  total: number;
}

export function computeCart({ lines, orderDiscount }: CartTotalsInput): CartTotals {
  let subtotal = 0;
  let lineDiscount = 0;
  let tax = 0;
  let quantity = 0;

  lines.forEach((line) => {
    const totals = computeLine(line);
    subtotal += totals.gross;
    lineDiscount += totals.discount;
    tax += totals.tax;
    quantity += line.quantity;
  });

  const netBeforeOrderDiscount = round2(subtotal - lineDiscount);
  const cappedOrderDiscount = round2(Math.min(Math.max(orderDiscount, 0), netBeforeOrderDiscount));
  const total = round2(netBeforeOrderDiscount - cappedOrderDiscount + tax);

  return {
    itemCount: lines.length,
    quantity,
    subtotal: round2(subtotal),
    lineDiscount: round2(lineDiscount),
    orderDiscount: cappedOrderDiscount,
    discount: round2(lineDiscount + cappedOrderDiscount),
    tax: round2(tax),
    total: Math.max(total, 0)
  };
}

export function paymentsTotal(payments: PaymentPart[]): number {
  return round2(payments.reduce((sum, p) => sum + (Number.isFinite(p.amount) ? p.amount : 0), 0));
}

export function remainingDue(total: number, payments: PaymentPart[]): number {
  return round2(total - paymentsTotal(payments));
}

export function changeDue(received: number, amountDue: number): number {
  return round2(Math.max(received - amountDue, 0));
}

export function isPaymentBalanced(total: number, payments: PaymentPart[]): boolean {
  return Math.abs(remainingDue(total, payments)) < 0.01 && payments.length > 0;
}

/** Quick tender denominations for cash payment, always >= the amount due. */
export function tenderSuggestions(amountDue: number): number[] {
  const notes = [50, 100, 500, 1000, 5000];
  const suggestions = new Set<number>();
  suggestions.add(round2(amountDue));
  notes.forEach((note) => {
    const rounded = Math.ceil(amountDue / note) * note;
    if (rounded >= amountDue) suggestions.add(rounded);
  });
  return Array.from(suggestions).
  sort((a, b) => a - b).
  slice(0, 5);
}