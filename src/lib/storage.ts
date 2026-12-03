import type { AppState, AppSettings, Budget, MasterItem, SubItem, Unit } from './types';

const STORAGE_KEY = 'hierarchical-budget-app:v1';
const SETTINGS_KEY = 'hierarchical-budget-app:settings:v1';

const emptyState: AppState = { budgets: [] };

const defaultSettings: AppSettings = { theme: 'light', showItemDates: true };

function migrateLineItem<T extends Partial<SubItem>>(raw: any, fallbackCreatedAt: number): SubItem {
  const unit: Unit = raw && typeof raw.unit === 'string' ? raw.unit : 'none';
  return {
    id: raw?.id ?? uid(),
    name: raw?.name ?? '',
    type: raw?.type === 'income' ? 'income' : 'expense',
    quantity: Number.isFinite(raw?.quantity) ? raw.quantity : 1,
    purchasedQuantity: Number.isFinite(raw?.purchasedQuantity) ? raw.purchasedQuantity : 0,
    unitPrice: Number.isFinite(raw?.unitPrice) ? raw.unitPrice : 0,
    unit,
    lastModified: Number.isFinite(raw?.lastModified) ? raw.lastModified : fallbackCreatedAt,
  };
}

function migrateMasterItem(raw: any, fallbackCreatedAt: number): MasterItem {
  const kind = raw?.kind === 'subsheet' ? 'subsheet' : 'direct';
  // Legacy direct items stored a flat "amount" instead of quantity * unitPrice.
  const hasLegacyAmount = typeof raw?.amount === 'number' && !Number.isFinite(raw?.unitPrice);
  const base = migrateLineItem(raw, fallbackCreatedAt);
  const resolved: MasterItem = {
    ...base,
    quantity: hasLegacyAmount ? 1 : base.quantity,
    unitPrice: hasLegacyAmount ? Number(raw.amount) || 0 : base.unitPrice,
    kind,
    subItems: Array.isArray(raw?.subItems)
      ? raw.subItems.map((s: any) => migrateLineItem(s, fallbackCreatedAt))
      : [],
  };
  return resolved;
}

function migrateBudget(raw: any): Budget {
  const createdAt = Number.isFinite(raw?.createdAt) ? raw.createdAt : Date.now();
  return {
    id: raw?.id ?? uid(),
    name: raw?.name ?? 'Untitled Budget',
    createdAt,
    items: Array.isArray(raw?.items) ? raw.items.map((i: any) => migrateMasterItem(i, createdAt)) : [],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.budgets)) return emptyState;
    return { budgets: parsed.budgets.map(migrateBudget) };
  } catch {
    return emptyState;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable — silently ignore
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...defaultSettings };
    const parsed = JSON.parse(raw);
    return {
      theme: parsed?.theme === 'dark' ? 'dark' : 'light',
      showItemDates: parsed?.showItemDates !== false,
    };
  } catch {
    return { ...defaultSettings };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/** Deep-clones a budget with new ids for everything, optionally zeroing purchased quantities. */
export function cloneBudget(source: Budget, newName: string, resetPurchased: boolean): Budget {
  return {
    id: uid(),
    name: newName,
    createdAt: Date.now(),
    items: source.items.map((item) => ({
      ...item,
      id: uid(),
      purchasedQuantity: resetPurchased ? 0 : item.purchasedQuantity,
      lastModified: Date.now(),
      subItems: item.subItems.map((sub) => ({
        ...sub,
        id: uid(),
        purchasedQuantity: resetPurchased ? 0 : sub.purchasedQuantity,
        lastModified: Date.now(),
      })),
    })),
  };
}
