export type EntryType = 'income' | 'expense';

export type EntryKind = 'direct' | 'subsheet';

export type Unit = 'none' | 'kg' | 'liter' | 'pcs' | 'pack';

export const UNIT_LABELS: Record<Unit, string> = {
  none: 'None',
  kg: 'Kg',
  liter: 'Ltr',
  pcs: 'Pcs',
  pack: 'Pack',
};

/** Fields shared by every leaf line item (sub-items, and direct master items). */
export interface LineItemCore {
  id: string;
  name: string;
  type: EntryType;
  /** Planned quantity. */
  quantity: number;
  /** Actual quantity purchased so far. */
  purchasedQuantity: number;
  unitPrice: number;
  unit: Unit;
  /** Epoch ms — when this item was created or last edited (user-editable). */
  lastModified: number;
}

export interface SubItem extends LineItemCore {}

export interface MasterItem extends LineItemCore {
  kind: EntryKind;
  /** Sub-items. Only used when kind === 'subsheet'. Fields above are ignored in that case. */
  subItems: SubItem[];
}

export interface Budget {
  id: string;
  name: string;
  createdAt: number;
  items: MasterItem[];
}

export interface AppState {
  budgets: Budget[];
}

export type Theme = 'light' | 'dark';

export interface AppSettings {
  theme: Theme;
  showItemDates: boolean;
}
