import type { Budget, MasterItem, SubItem, LineItemCore, Unit } from './types';
import { UNIT_LABELS } from './types';

export function plannedTotal(item: LineItemCore): number {
  return (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
}

export function purchasedTotal(item: LineItemCore): number {
  return (Number(item.purchasedQuantity) || 0) * (Number(item.unitPrice) || 0);
}

/** Back-compat alias used by sub-items elsewhere. */
export function subItemTotal(item: SubItem): number {
  return plannedTotal(item);
}

export function masterPlannedTotal(item: MasterItem): number {
  if (item.kind === 'direct') return plannedTotal(item);
  return item.subItems.reduce((sum, s) => sum + plannedTotal(s), 0);
}

export function masterPurchasedTotal(item: MasterItem): number {
  if (item.kind === 'direct') return purchasedTotal(item);
  return item.subItems.reduce((sum, s) => sum + purchasedTotal(s), 0);
}

/** Back-compat: planned total, used anywhere the old flat "total" concept is needed. */
export function masterItemTotal(item: MasterItem): number {
  return masterPlannedTotal(item);
}

/** Progress of purchased vs planned quantity, as a 0+ percentage (uncapped). */
export function progressPercent(plannedQty: number, purchasedQty: number): number {
  const p = Number(plannedQty) || 0;
  const a = Number(purchasedQty) || 0;
  if (p <= 0) return a > 0 ? 100 : 0;
  return (a / p) * 100;
}

export function progressColor(pct: number): string {
  if (pct > 100) return '#EF4444';
  if (pct >= 95) return '#F59E0B';
  return '#10B981';
}

export function lineItemProgress(item: LineItemCore): number {
  return progressPercent(item.quantity, item.purchasedQuantity);
}

export function masterItemProgress(item: MasterItem): number {
  if (item.kind === 'direct') return lineItemProgress(item);
  const plannedQty = item.subItems.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  const purchasedQty = item.subItems.reduce((s, i) => s + (Number(i.purchasedQuantity) || 0), 0);
  return progressPercent(plannedQty, purchasedQty);
}

export interface BudgetTotals {
  income: number;
  expense: number;
  net: number;
}

export interface DualBudgetTotals {
  planned: BudgetTotals;
  purchased: BudgetTotals;
}

export function budgetTotals(budget: Budget): DualBudgetTotals {
  let plannedIncome = 0;
  let plannedExpense = 0;
  let purchasedIncome = 0;
  let purchasedExpense = 0;
  for (const item of budget.items) {
    const planned = masterPlannedTotal(item);
    const purchased = masterPurchasedTotal(item);
    if (item.type === 'income') {
      plannedIncome += planned;
      purchasedIncome += purchased;
    } else {
      plannedExpense += planned;
      purchasedExpense += purchased;
    }
  }
  return {
    planned: { income: plannedIncome, expense: plannedExpense, net: plannedIncome - plannedExpense },
    purchased: { income: purchasedIncome, expense: purchasedExpense, net: purchasedIncome - purchasedExpense },
  };
}

export function formatCurrency(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return (
    sign +
    abs.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
  );
}

export function formatDate(epochMs: number): string {
  if (!epochMs) return '';
  return new Date(epochMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/** Converts an epoch ms timestamp to a yyyy-mm-dd string for <input type="date">. */
export function toDateInputValue(epochMs: number): string {
  const d = epochMs ? new Date(epochMs) : new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/** Converts a yyyy-mm-dd string (from <input type="date">) back to epoch ms (noon local, to avoid TZ day-shift). */
export function fromDateInputValue(value: string): number {
  if (!value) return Date.now();
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return Date.now();
  return new Date(y, m - 1, d, 12, 0, 0).getTime();
}

export function unitLabel(unit: Unit | undefined): string {
  if (!unit || unit === 'none') return '';
  return UNIT_LABELS[unit];
}

export function unitSuffix(unit: Unit | undefined, quantity: number): string {
  const label = unitLabel(unit);
  if (!label) return '';
  return `${formatQty(quantity)} ${label}`;
}

export function formatQty(q: number): string {
  const n = Number(q) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}
