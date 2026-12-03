import { useEffect, useState } from 'react';
import { X, Plus, Calculator as CalculatorIcon } from 'lucide-react';
import type { EntryType, MasterItem, SubItem, Unit } from '@/lib/types';
import { UNIT_LABELS } from '@/lib/types';
import { uid } from '@/lib/storage';
import { plannedTotal, purchasedTotal, formatCurrency, toDateInputValue, fromDateInputValue } from '@/lib/calc';
import Calculator from './Calculator';
import { useBackableModal } from '@/lib/useBackableModal';

interface EntryFormProps {
  open: boolean;
  mode: 'add' | 'edit';
  /** When editing a master item, its current value. */
  initialMaster?: MasterItem | null;
  /** When editing a sub-item, its current value. */
  initialSub?: SubItem | null;
  /** 'master' = top-level master item; 'sub' = sub-item of a sub-sheet. */
  context: 'master' | 'sub';
  /** Default entry type for new items. */
  defaultType?: EntryType;
  onClose: () => void;
  onSubmitMaster: (item: MasterItem) => void;
  onSubmitSub: (item: SubItem) => void;
}

const UNIT_OPTIONS: Unit[] = ['none', 'kg', 'liter', 'pcs', 'pack'];

export default function EntryForm({
  open,
  mode,
  initialMaster,
  initialSub,
  context,
  defaultType = 'expense',
  onClose,
  onSubmitMaster,
  onSubmitSub,
}: EntryFormProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<EntryType>(defaultType);
  const [enableSubSheet, setEnableSubSheet] = useState(false);
  const [quantity, setQuantity] = useState<string>('1');
  const [purchasedQuantity, setPurchasedQuantity] = useState<string>('0');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [unit, setUnit] = useState<Unit>('none');
  const [dateValue, setDateValue] = useState<string>(toDateInputValue(Date.now()));
  const [calcOpen, setCalcOpen] = useState(false);

  const isLeaf = context === 'sub' || (context === 'master' && !enableSubSheet);
  // Income entries don't track purchase progress or units — those fields are
  // hidden and saved as neutral values (storage format stays unchanged).
  const isIncome = type === 'income';

  useEffect(() => {
    if (!open) return;
    if (context === 'master' && initialMaster) {
      setName(initialMaster.name);
      setType(initialMaster.type);
      setEnableSubSheet(initialMaster.kind === 'subsheet');
      setQuantity(String(initialMaster.quantity ?? '1'));
      setPurchasedQuantity(String(initialMaster.purchasedQuantity ?? '0'));
      setUnitPrice(initialMaster.unitPrice ? String(initialMaster.unitPrice) : '');
      setUnit(initialMaster.unit ?? 'none');
      setDateValue(toDateInputValue(initialMaster.lastModified ?? Date.now()));
    } else if (context === 'sub' && initialSub) {
      setName(initialSub.name);
      setType(initialSub.type);
      setQuantity(String(initialSub.quantity ?? '1'));
      setPurchasedQuantity(String(initialSub.purchasedQuantity ?? '0'));
      setUnitPrice(initialSub.unitPrice ? String(initialSub.unitPrice) : '');
      setUnit(initialSub.unit ?? 'none');
      setDateValue(toDateInputValue(initialSub.lastModified ?? Date.now()));
    } else {
      setName('');
      setType(defaultType);
      setEnableSubSheet(false);
      setQuantity('1');
      setPurchasedQuantity('0');
      setUnitPrice('');
      setUnit('none');
      setDateValue(toDateInputValue(Date.now()));
    }
  }, [open, context, initialMaster, initialSub, defaultType]);

  useBackableModal(calcOpen, () => setCalcOpen(false));

  if (!open) return null;

  const previewPlanned = isLeaf
    ? plannedTotal({
        id: '',
        name,
        type,
        quantity: num(quantity),
        purchasedQuantity: num(purchasedQuantity),
        unitPrice: num(unitPrice),
        unit,
        lastModified: 0,
      })
    : 0;
  const previewPurchased = isLeaf
    ? purchasedTotal({
        id: '',
        name,
        type,
        quantity: num(quantity),
        purchasedQuantity: num(purchasedQuantity),
        unitPrice: num(unitPrice),
        unit,
        lastModified: 0,
      })
    : 0;

  const canSubmit = name.trim().length > 0;

  function handleSubmit() {
    if (!name.trim()) return;
    const lastModified = fromDateInputValue(dateValue);
    if (context === 'sub') {
      const item: SubItem = {
        id: initialSub?.id ?? uid(),
        name: name.trim(),
        type,
        // Income is amount-only: stored as qty 1 / purchased 1 so it flows
        // into both planned and actual totals without qty/units (data shape
        // unchanged for existing saved budgets).
        quantity: isIncome ? 1 : num(quantity),
        purchasedQuantity: isIncome ? 1 : num(purchasedQuantity),
        unitPrice: num(unitPrice),
        unit: isIncome ? 'none' : unit,
        lastModified,
      };
      onSubmitSub(item);
    } else {
      const item: MasterItem = {
        id: initialMaster?.id ?? uid(),
        name: name.trim(),
        type,
        kind: enableSubSheet ? 'subsheet' : 'direct',
        quantity: enableSubSheet ? 0 : isIncome ? 1 : num(quantity),
        purchasedQuantity: enableSubSheet ? 0 : isIncome ? 1 : num(purchasedQuantity),
        unitPrice: enableSubSheet ? 0 : num(unitPrice),
        unit: enableSubSheet || isIncome ? 'none' : unit,
        lastModified,
        subItems: initialMaster?.subItems ?? [],
      };
      onSubmitMaster(item);
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative w-full sm:max-w-lg bg-white dark:bg-[#334155] rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-indigo-600 text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold">
            {mode === 'add'
              ? context === 'sub'
                ? 'Add Sub-Item'
                : 'Add Master Item'
              : 'Edit Entry'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-indigo-500 transition">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={context === 'sub' ? 'e.g. Milk, Bread' : 'e.g. Rent, Groceries, Salary'}
              className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {/* Entry type switch */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Entry Type</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setType('income')}
                className={`rounded-lg px-4 py-2.5 font-medium text-sm transition border-2 ${
                  type === 'income'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                    : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-[#475569] text-slate-500 dark:text-[#CBD5E1] hover:border-slate-300'
                }`}
              >
                Income
              </button>
              <button
                type="button"
                onClick={() => setType('expense')}
                className={`rounded-lg px-4 py-2.5 font-medium text-sm transition border-2 ${
                  type === 'expense'
                    ? 'bg-red-50 border-red-600 text-red-700'
                    : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-[#475569] text-slate-500 dark:text-[#CBD5E1] hover:border-slate-300'
                }`}
              >
                Expense
              </button>
            </div>
          </div>

          {/* Sub-sheet toggle (master only) */}
          {context === 'master' && (
            <label className="flex items-center gap-3 rounded-lg bg-blue-50 dark:bg-[#1E293B] border border-blue-200 dark:border-[#475569] px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={enableSubSheet}
                onChange={(e) => setEnableSubSheet(e.target.checked)}
                className="w-4 h-4 accent-blue-600"
              />
              <span className="text-sm text-blue-900 dark:text-[#F8FAFC] font-medium">
                Enable Sub-Sheet (break down into sub-items)
              </span>
            </label>
          )}

          {/* Leaf fields — income items only take an amount; expenses take qty/progress/unit/price */}
          {isLeaf && isIncome && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Amount</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#CBD5E1]">$</span>
                <input
                  readOnly
                  inputMode="none"
                  onFocus={(e) => {
                    e.target.blur();
                    setCalcOpen(true);
                  }}
                  onClick={() => setCalcOpen(true)}
                  value={unitPrice}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] pl-8 pr-9 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer"
                />
                <CalculatorIcon
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none"
                />
              </div>
            </div>
          )}
          {isLeaf && !isIncome && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Planned Qty</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Purchased Qty</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={purchasedQuantity}
                    onChange={(e) => setPurchasedQuantity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Unit</label>
                  <div className="flex flex-wrap gap-1.5">
                    {UNIT_OPTIONS.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition ${
                          unit === u
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-[#475569] text-slate-500 dark:text-[#CBD5E1] hover:border-slate-300'
                        }`}
                      >
                        {UNIT_LABELS[u]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Unit Price</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#CBD5E1]">$</span>
                    <input
                      readOnly
                      inputMode="none"
                      onFocus={(e) => {
                        e.target.blur();
                        setCalcOpen(true);
                      }}
                      onClick={() => setCalcOpen(true)}
                      value={unitPrice}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] pl-8 pr-9 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer"
                    />
                    <CalculatorIcon
                      size={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {isLeaf && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Date</label>
              <input
                type="date"
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          )}

          {context === 'master' && enableSubSheet && (
            <div className="rounded-lg bg-blue-50 dark:bg-[#1E293B] border border-blue-200 dark:border-[#475569] px-4 py-3 text-sm text-blue-800 dark:text-[#CBD5E1]">
              Sub-items can be added after you save this master entry. Its totals will be the sum of its sub-items.
            </div>
          )}

          {/* Live total preview */}
          {isLeaf && (
            <div className="rounded-xl bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#475569] px-4 py-3.5 space-y-2">
              {isIncome ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500 dark:text-[#CBD5E1]">Amount</span>
                  <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(num(unitPrice))}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500 dark:text-[#CBD5E1]">Planned Total</span>
                    <span className="text-base font-bold text-red-600 dark:text-red-400">
                      {formatCurrency(previewPlanned)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500 dark:text-[#CBD5E1]">Purchased Total</span>
                    <span className="text-base font-bold text-slate-600 dark:text-[#F8FAFC]">
                      {formatCurrency(previewPurchased)}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="sticky bottom-0 bg-white dark:bg-[#334155] border-t border-slate-100 dark:border-[#475569] px-5 py-3.5 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-300 dark:border-[#475569] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#1E293B] transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-center gap-1.5"
          >
            <Plus size={16} />
            {mode === 'add' ? 'Add Entry' : 'Save Changes'}
          </button>
        </div>
      </div>

      <Calculator
        open={calcOpen}
        initialValue={unitPrice}
        onApply={(v) => setUnitPrice(v === 0 ? '' : String(v))}
        onClose={() => setCalcOpen(false)}
      />
    </div>
  );
}

function num(v: string): number {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}
