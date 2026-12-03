import { useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Layers,
  Trash2,
  Pencil,
  TrendingUp,
  TrendingDown,
  Settings,
} from 'lucide-react';
import type { AppSettings, MasterItem, SubItem } from '@/lib/types';
import {
  masterPlannedTotal,
  masterPurchasedTotal,
  plannedTotal,
  purchasedTotal,
  lineItemProgress,
  formatCurrency,
  formatDate,
  unitSuffix,
} from '@/lib/calc';
import { ConfirmDialog } from './HomeView';
import ProgressBar from './ProgressBar';
import { useBackableModal } from '@/lib/useBackableModal';

interface SubSheetViewProps {
  budgetName: string;
  master: MasterItem;
  settings: AppSettings;
  onBack: () => void;
  onAddSub: () => void;
  onEditSub: (sub: SubItem) => void;
  onDeleteSub: (id: string) => void;
  onOpenSettings: () => void;
}

export default function SubSheetView({
  budgetName,
  master,
  settings,
  onBack,
  onAddSub,
  onEditSub,
  onDeleteSub,
  onOpenSettings,
}: SubSheetViewProps) {
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  useBackableModal(confirmDelete !== null, () => setConfirmDelete(null));
  const planned = masterPlannedTotal(master);
  const purchased = masterPurchasedTotal(master);
  const isIncome = master.type === 'income';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#1E293B]">
      <header
        className={`px-5 pt-5 pb-8 rounded-b-2xl text-white ${
          isIncome ? 'bg-emerald-600' : 'bg-red-600'
        }`}
      >
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-white/80 hover:text-white text-sm transition"
            >
              <ArrowLeft size={16} /> Back to {budgetName}
            </button>
            <button
              onClick={onOpenSettings}
              aria-label="Settings"
              className="p-2 rounded-lg hover:bg-white/10 transition"
            >
              <Settings size={18} />
            </button>
          </div>
          <div className="flex items-center gap-2 mb-1">
            <Layers size={18} />
            <span className="text-sm font-medium uppercase tracking-wide text-white/80">
              Sub-Sheet · {isIncome ? 'Income' : 'Expense'}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{master.name}</h1>

          <div className="mt-5 bg-white/15 backdrop-blur rounded-2xl p-4 border border-white/20 space-y-3">
            <div>
              <p className="text-white/80 text-xs font-medium uppercase tracking-wide">Category Planned Total</p>
              <p className="text-3xl font-extrabold mt-0.5">{formatCurrency(planned)}</p>
            </div>
            <div className="border-t border-white/20 pt-3">
              <p className="text-white/80 text-xs font-medium uppercase tracking-wide">Category Purchased (Actual)</p>
              <p className="text-xl font-bold mt-0.5">{formatCurrency(purchased)}</p>
            </div>
            <p className="text-white/70 text-sm">
              {master.subItems.length} sub-item{master.subItems.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 -mt-4 pb-28">
        <button
          onClick={onAddSub}
          className="w-full mb-5 rounded-xl bg-white dark:bg-[#334155] border-2 border-dashed border-blue-200 dark:border-[#475569] text-blue-600 dark:text-[#F8FAFC] font-semibold py-4 flex items-center justify-center gap-2 hover:border-blue-400 hover:bg-blue-50/40 dark:hover:bg-[#475569]/40 transition"
        >
          <Plus size={20} /> Add Sub-Item
        </button>

        {master.subItems.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 dark:bg-[#334155] text-blue-400 mb-4">
              <Layers size={30} />
            </div>
            <p className="text-slate-500 dark:text-[#CBD5E1] font-medium">No sub-items yet</p>
            <p className="text-slate-400 dark:text-[#CBD5E1] text-sm mt-1">
              Break down "{master.name}" into individual line items
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#334155] rounded-xl border border-slate-200 dark:border-[#475569] shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-[#475569]">
              {master.subItems.map((sub) => {
                const subIncome = sub.type === 'income';
                const subPlanned = plannedTotal(sub);
                const subPurchased = purchasedTotal(sub);
                const progress = lineItemProgress(sub);
                const suffix = unitSuffix(sub.unit, sub.quantity);
                return (
                  <div key={sub.id} className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900 dark:text-[#F8FAFC] truncate">{sub.name}</p>
                        <span
                          className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${
                            subIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {subIncome ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                          {subIncome ? 'Income' : 'Expense'}
                          {suffix ? ` · ${suffix}` : ''}
                        </span>
                        {settings.showItemDates && (
                          <span className="block text-[11px] text-slate-400 dark:text-[#CBD5E1] mt-0.5">
                            {formatDate(sub.lastModified)}
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`font-semibold tabular-nums ${
                            subIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {formatCurrency(subPlanned)}
                        </p>
                        {!subIncome && (
                          <p className="text-xs text-slate-400 dark:text-[#CBD5E1] tabular-nums">
                            {formatCurrency(subPurchased)} purchased
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2.5 shrink-0">
                        <button
                          onClick={() => onEditSub(sub)}
                          className="text-slate-400 dark:text-[#CBD5E1] hover:text-slate-700 dark:hover:text-[#F8FAFC] transition"
                          aria-label="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(sub.id)}
                          className="text-slate-400 dark:text-[#CBD5E1] hover:text-red-600 transition"
                          aria-label="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    {!subIncome && (
                      <div className="mt-2.5">
                        <ProgressBar percent={progress} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="px-4 py-3 bg-slate-50 dark:bg-[#1E293B] border-t border-slate-200 dark:border-[#475569] flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600 dark:text-[#CBD5E1]">Sub-Sheet Total</span>
              <div className="text-right">
                <span className={`text-lg font-bold block ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                  {formatCurrency(planned)}
                </span>
                {!isIncome && (
                  <span className="text-xs text-slate-400 dark:text-[#CBD5E1]">{formatCurrency(purchased)} purchased</span>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete sub-item?"
          message="This sub-item will be removed from the sub-sheet. The category total will update automatically."
          confirmLabel="Delete"
          onConfirm={() => {
            onDeleteSub(confirmDelete);
            setConfirmDelete(null);
          }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
