import { useState } from 'react';
import {
  ArrowLeft,
  Plus,
  TrendingUp,
  TrendingDown,
  Layers,
  FileSpreadsheet,
  Trash2,
  Pencil,
  Download,
  ChevronRight,
  Settings,
} from 'lucide-react';
import type { AppSettings, Budget, MasterItem } from '@/lib/types';
import {
  budgetTotals,
  masterPlannedTotal,
  masterPurchasedTotal,
  masterItemProgress,
  formatCurrency,
  formatDate,
  unitSuffix,
} from '@/lib/calc';
import { ConfirmDialog } from './HomeView';
import ProgressBar from './ProgressBar';
import { useBackableModal } from '@/lib/useBackableModal';

interface MasterBudgetViewProps {
  budget: Budget;
  settings: AppSettings;
  onBack: () => void;
  onAddItem: () => void;
  onEditItem: (item: MasterItem) => void;
  onDeleteItem: (id: string) => void;
  onOpenSubSheet: (id: string) => void;
  onExportXLSX: () => void;
  onExportCSV: () => void;
  onOpenSettings: () => void;
}

export default function MasterBudgetView({
  budget,
  settings,
  onBack,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onOpenSubSheet,
  onExportXLSX,
  onExportCSV,
  onOpenSettings,
}: MasterBudgetViewProps) {
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  useBackableModal(confirmDelete !== null, () => setConfirmDelete(null));
  const t = budgetTotals(budget);

  const incomeItems = budget.items.filter((i) => i.type === 'income');
  const expenseItems = budget.items.filter((i) => i.type === 'expense');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#1E293B]">
      <header className="bg-indigo-600 text-white px-5 pt-4 pb-7 rounded-b-2xl">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-indigo-100 hover:text-white text-sm transition"
            >
              <ArrowLeft size={16} /> All Budgets
            </button>
            <button
              onClick={onOpenSettings}
              aria-label="Settings"
              className="p-2 rounded-lg hover:bg-indigo-500 transition"
            >
              <Settings size={18} />
            </button>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{budget.name}</h1>

          <div className="mt-3 bg-white/10 backdrop-blur rounded-xl p-3.5 border border-white/15">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-indigo-100 text-[11px] font-medium uppercase tracking-wide">Planned Net</p>
                <p className="text-2xl font-extrabold mt-0.5 tabular-nums">{formatCurrency(t.planned.net)}</p>
                <p className="text-[11px] mt-1 leading-relaxed">
                  <span className="text-emerald-200 font-medium">+{formatCurrency(t.planned.income)}</span>
                  <span className="text-indigo-200"> / </span>
                  <span className="text-red-200 font-medium">-{formatCurrency(t.planned.expense)}</span>
                </p>
              </div>
              <div className="border-l border-white/15 pl-4">
                <p className="text-indigo-100 text-[11px] font-medium uppercase tracking-wide">Actual Net</p>
                <p className="text-2xl font-extrabold mt-0.5 tabular-nums">{formatCurrency(t.purchased.net)}</p>
                <p className="text-[11px] mt-1 leading-relaxed">
                  <span className="text-emerald-200 font-medium">+{formatCurrency(t.purchased.income)}</span>
                  <span className="text-indigo-200"> / </span>
                  <span className="text-red-200 font-medium">-{formatCurrency(t.purchased.expense)}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 -mt-4 pb-28">
        {/* Action bar */}
        <div className="flex gap-2.5 mb-5">
          <button
            onClick={onAddItem}
            className="flex-1 rounded-xl bg-indigo-600 text-white font-semibold py-3.5 flex items-center justify-center gap-2 hover:bg-indigo-700 transition shadow-sm"
          >
            <Plus size={18} /> Add Master Item
          </button>
          <div className="relative">
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="h-full rounded-xl border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#334155] text-slate-700 dark:text-[#F8FAFC] font-medium px-4 flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-[#475569] transition"
            >
              <Download size={18} /> Export
            </button>
            {exportOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
                <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-[#334155] rounded-lg shadow-xl border border-slate-200 dark:border-[#475569] z-20 py-1">
                  <button
                    onClick={() => {
                      onExportXLSX();
                      setExportOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#475569] flex items-center gap-2"
                  >
                    <FileSpreadsheet size={15} className="text-emerald-600" /> Excel (.xlsx)
                  </button>
                  <button
                    onClick={() => {
                      onExportCSV();
                      setExportOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#475569] flex items-center gap-2"
                  >
                    <FileSpreadsheet size={15} className="text-blue-600" /> CSV
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {budget.items.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-50 dark:bg-[#334155] text-indigo-400 mb-4">
              <Layers size={30} />
            </div>
            <p className="text-slate-500 dark:text-[#CBD5E1] font-medium">No master items yet</p>
            <p className="text-slate-400 dark:text-[#CBD5E1] text-sm mt-1">Add income or expense entries to build your budget</p>
          </div>
        ) : (
          <div className="space-y-6">
            {incomeItems.length > 0 && (
              <Section
                title="Income"
                accent="emerald"
                plannedTotal={incomeItems.reduce((s, i) => s + masterPlannedTotal(i), 0)}
                purchasedTotal={incomeItems.reduce((s, i) => s + masterPurchasedTotal(i), 0)}
                showPurchased={false}
              >
                {incomeItems.map((item) => (
                  <MasterRow
                    key={item.id}
                    item={item}
                    settings={settings}
                    onEdit={() => onEditItem(item)}
                    onDelete={() => setConfirmDelete(item.id)}
                    onOpenSubSheet={() => onOpenSubSheet(item.id)}
                  />
                ))}
              </Section>
            )}
            {expenseItems.length > 0 && (
              <Section
                title="Expenses"
                accent="red"
                plannedTotal={expenseItems.reduce((s, i) => s + masterPlannedTotal(i), 0)}
                purchasedTotal={expenseItems.reduce((s, i) => s + masterPurchasedTotal(i), 0)}
              >
                {expenseItems.map((item) => (
                  <MasterRow
                    key={item.id}
                    item={item}
                    settings={settings}
                    onEdit={() => onEditItem(item)}
                    onDelete={() => setConfirmDelete(item.id)}
                    onOpenSubSheet={() => onOpenSubSheet(item.id)}
                  />
                ))}
              </Section>
            )}
          </div>
        )}
      </main>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete this item?"
          message="This master item and all of its sub-items will be removed from the budget."
          confirmLabel="Delete"
          onConfirm={() => {
            onDeleteItem(confirmDelete);
            setConfirmDelete(null);
          }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

function Section({
  title,
  accent,
  plannedTotal,
  purchasedTotal,
  showPurchased = true,
  children,
}: {
  title: string;
  accent: 'emerald' | 'red';
  plannedTotal: number;
  purchasedTotal: number;
  showPurchased?: boolean;
  children: React.ReactNode;
}) {
  const labelColor = accent === 'emerald' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400';
  return (
    <div>
      <div className="flex items-center justify-between mb-2.5 px-1">
        <h2 className={`text-sm font-bold uppercase tracking-wide ${labelColor}`}>{title}</h2>
        <div className="text-right">
          <span className={`text-sm font-semibold ${labelColor}`}>{formatCurrency(plannedTotal)}</span>
          {showPurchased && (
            <span className="text-xs text-slate-400 dark:text-[#CBD5E1] ml-2">
              ({formatCurrency(purchasedTotal)} purchased)
            </span>
          )}
        </div>
      </div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

function MasterRow({
  item,
  settings,
  onEdit,
  onDelete,
  onOpenSubSheet,
}: {
  item: MasterItem;
  settings: AppSettings;
  onEdit: () => void;
  onDelete: () => void;
  onOpenSubSheet: () => void;
}) {
  const isSub = item.kind === 'subsheet';
  const planned = masterPlannedTotal(item);
  const purchased = masterPurchasedTotal(item);
  const progress = masterItemProgress(item);

  if (isSub) {
    return (
      <div className="group bg-blue-50 dark:bg-[#334155] rounded-xl border border-blue-200 dark:border-[#475569] overflow-hidden">
        <button
          onClick={onOpenSubSheet}
          className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-blue-100/60 dark:hover:bg-[#475569]/60 transition"
        >
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Layers size={17} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-blue-900 dark:text-[#F8FAFC] truncate">{item.name}</p>
            <span className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-[#CBD5E1] font-medium mt-0.5">
              Sub-Sheet ↗ · {item.subItems.length} sub-items
            </span>
            {settings.showItemDates && (
              <span className="block text-[11px] text-blue-400 dark:text-[#CBD5E1] mt-0.5">
                {formatDate(item.lastModified)}
              </span>
            )}
          </div>
          <div className="text-right shrink-0">
            <span className="font-bold text-blue-900 dark:text-[#F8FAFC] block">{formatCurrency(planned)}</span>
            <span className="text-xs text-blue-500 dark:text-[#CBD5E1]">{formatCurrency(purchased)} purchased</span>
          </div>
          <ChevronRight size={18} className="text-blue-400 shrink-0" />
        </button>
        <div className="px-4 pb-3">
          <ProgressBar percent={progress} />
        </div>
        <RowActions onEdit={onEdit} onDelete={onDelete} accent="blue" />
      </div>
    );
  }

  const isIncome = item.type === 'income';
  const suffix = unitSuffix(item.unit, item.quantity);
  return (
    <div className="group bg-white dark:bg-[#334155] rounded-xl border border-slate-200 dark:border-[#475569] shadow-sm overflow-hidden">
      <div className="px-4 py-3.5 flex items-center gap-3">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
            isIncome ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {isIncome ? <TrendingUp size={17} /> : <TrendingDown size={17} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-900 dark:text-[#F8FAFC] truncate">{item.name}</p>
          <span className={`text-xs font-medium ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {isIncome ? 'Income' : 'Expense'} · Direct{suffix ? ` · ${suffix}` : ''}
          </span>
          {settings.showItemDates && (
            <span className="block text-[11px] text-slate-400 dark:text-[#CBD5E1] mt-0.5">
              {formatDate(item.lastModified)}
            </span>
          )}
        </div>
        <div className="text-right shrink-0">
          <span className={`font-bold block ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatCurrency(planned)}
          </span>
          {!isIncome && (
            <span className="text-xs text-slate-400 dark:text-[#CBD5E1]">{formatCurrency(purchased)} purchased</span>
          )}
        </div>
      </div>
      {!isIncome && (
        <div className="px-4 pb-3">
          <ProgressBar percent={progress} />
        </div>
      )}
      <RowActions onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}

function RowActions({
  onEdit,
  onDelete,
  accent = 'slate',
}: {
  onEdit: () => void;
  onDelete: () => void;
  accent?: 'slate' | 'blue';
}) {
  return (
    <div className="border-t border-slate-100/80 dark:border-[#475569] px-4 py-1.5 flex justify-end gap-3">
      <button
        onClick={onEdit}
        className={`text-xs inline-flex items-center gap-1 py-1 transition ${
          accent === 'blue' ? 'text-blue-500 hover:text-blue-700' : 'text-slate-400 dark:text-[#CBD5E1] hover:text-slate-700 dark:hover:text-[#F8FAFC]'
        }`}
      >
        <Pencil size={13} /> Edit
      </button>
      <button
        onClick={onDelete}
        className="text-xs text-slate-400 dark:text-[#CBD5E1] hover:text-red-600 inline-flex items-center gap-1 py-1 transition"
      >
        <Trash2 size={13} /> Delete
      </button>
    </div>
  );
}
