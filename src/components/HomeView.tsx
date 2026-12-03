import { useState } from 'react';
import { Plus, Wallet, TrendingUp, TrendingDown, Trash2, ArrowRight, Settings, Copy } from 'lucide-react';
import type { Budget } from '@/lib/types';
import { budgetTotals, formatCurrency } from '@/lib/calc';
import { useBackableModal } from '@/lib/useBackableModal';

interface HomeViewProps {
  budgets: Budget[];
  onCreateBudget: (name: string) => void;
  onOpenBudget: (id: string) => void;
  onDeleteBudget: (id: string) => void;
  onCloneBudget: (id: string, newName: string, resetPurchased: boolean) => void;
  onOpenSettings: () => void;
}

export default function HomeView({
  budgets,
  onCreateBudget,
  onOpenBudget,
  onDeleteBudget,
  onCloneBudget,
  onOpenSettings,
}: HomeViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [cloneTarget, setCloneTarget] = useState<Budget | null>(null);

  useBackableModal(showCreate, () => setShowCreate(false));
  useBackableModal(confirmDelete !== null, () => setConfirmDelete(null));
  useBackableModal(cloneTarget !== null, () => setCloneTarget(null));

  function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreateBudget(trimmed);
    setName('');
    setShowCreate(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#1E293B]">
      <header className="bg-indigo-600 text-white px-5 pt-6 pb-7 rounded-b-2xl">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2.5">
              <Wallet size={22} />
              <h1 className="text-xl font-bold tracking-tight">Budgets</h1>
            </div>
            <button
              onClick={onOpenSettings}
              aria-label="Settings"
              className="p-2 rounded-lg hover:bg-indigo-500 transition"
            >
              <Settings size={20} />
            </button>
          </div>
          <p className="text-indigo-100 text-sm">
            {budgets.length} {budgets.length === 1 ? 'budget' : 'budgets'} · Hierarchical Budgeting
          </p>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 -mt-4 pb-24">
        <button
          onClick={() => setShowCreate(true)}
          className="w-full mb-5 rounded-xl bg-white dark:bg-[#334155] border-2 border-dashed border-indigo-200 dark:border-[#475569] text-indigo-600 dark:text-[#F8FAFC] font-semibold py-4 flex items-center justify-center gap-2 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-[#475569]/50 transition"
        >
          <Plus size={20} />
          Create New Budget
        </button>

        {budgets.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-50 dark:bg-[#334155] text-indigo-400 mb-4">
              <Wallet size={30} />
            </div>
            <p className="text-slate-500 dark:text-[#CBD5E1] font-medium">No budgets yet</p>
            <p className="text-slate-400 dark:text-[#CBD5E1] text-sm mt-1">Create one to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {budgets.map((b) => {
              const t = budgetTotals(b);
              return (
                <div
                  key={b.id}
                  className="group bg-white dark:bg-[#334155] rounded-xl border border-slate-200 dark:border-[#475569] shadow-sm overflow-hidden"
                >
                  <button
                    onClick={() => onOpenBudget(b.id)}
                    className="w-full text-left px-5 py-4 flex items-center gap-4 hover:bg-slate-50/70 dark:hover:bg-[#475569]/40 transition"
                  >
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 dark:text-[#F8FAFC] truncate">{b.name}</h3>
                      <p className="text-xs text-slate-400 dark:text-[#CBD5E1] mt-0.5">
                        {b.items.length} {b.items.length === 1 ? 'item' : 'items'} ·{' '}
                        {new Date(b.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-bold ${
                          t.planned.net >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {formatCurrency(t.planned.net)}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-[#CBD5E1] mt-0.5">
                        Planned
                      </div>
                      <div
                        className={`font-semibold text-sm mt-1 ${
                          t.purchased.net >= 0 ? 'text-emerald-500/80' : 'text-red-500/80'
                        }`}
                      >
                        {formatCurrency(t.purchased.net)}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-[#CBD5E1]">
                        Purchased
                      </div>
                    </div>
                    <ArrowRight size={18} className="text-slate-300 dark:text-[#CBD5E1] group-hover:text-indigo-400 transition shrink-0" />
                  </button>
                  <div className="border-t border-slate-100 dark:border-[#475569] px-5 py-2 flex justify-end gap-4">
                    <button
                      onClick={() => setCloneTarget(b)}
                      className="text-xs text-slate-400 dark:text-[#CBD5E1] hover:text-indigo-600 inline-flex items-center gap-1 py-1 transition"
                    >
                      <Copy size={13} /> Clone
                    </button>
                    <button
                      onClick={() => setConfirmDelete(b.id)}
                      className="text-xs text-slate-400 dark:text-[#CBD5E1] hover:text-red-600 inline-flex items-center gap-1 py-1 transition"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create budget modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center sm:items-end justify-center">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
          <div className="relative w-full sm:max-w-md bg-white dark:bg-[#334155] rounded-t-2xl sm:rounded-2xl shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-[#475569]">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC]">New Budget</h2>
            </div>
            <div className="p-5">
              <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">Budget Name</label>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                placeholder="e.g. October 2026 Budget"
                className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-[#475569] flex gap-3">
              <button
                onClick={() => setShowCreate(false)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-[#475569] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#1E293B] transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!name.trim()}
                className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 transition"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clone budget modal */}
      {cloneTarget && (
        <CloneDialog
          budget={cloneTarget}
          onCancel={() => setCloneTarget(null)}
          onConfirm={(newName, resetPurchased) => {
            onCloneBudget(cloneTarget.id, newName, resetPurchased);
            setCloneTarget(null);
          }}
        />
      )}

      {/* Confirm delete */}
      {confirmDelete && (
        <ConfirmDialog
          title="Delete this budget?"
          message="All master items and sub-items inside this budget will be permanently removed. This cannot be undone."
          confirmLabel="Delete Budget"
          onConfirm={() => {
            onDeleteBudget(confirmDelete);
            setConfirmDelete(null);
          }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

function CloneDialog({
  budget,
  onConfirm,
  onCancel,
}: {
  budget: Budget;
  onConfirm: (newName: string, resetPurchased: boolean) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(`Copy of ${budget.name}`);
  const [resetPurchased, setResetPurchased] = useState(true);

  return (
    <div className="fixed inset-0 z-[60] flex items-center sm:items-end justify-center">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full sm:max-w-md bg-white dark:bg-[#334155] rounded-t-2xl sm:rounded-2xl shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#475569]">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC]">Clone Budget</h2>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-[#F8FAFC] mb-1.5">New Budget Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && name.trim() && onConfirm(name.trim(), resetPurchased)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <label className="flex items-center gap-3 rounded-lg bg-blue-50 dark:bg-[#1E293B] border border-blue-200 dark:border-[#475569] px-4 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={resetPurchased}
              onChange={(e) => setResetPurchased(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span className="text-sm text-blue-900 dark:text-[#F8FAFC] font-medium">
              Reset Purchased Quantities to 0 (good for a new month)
            </span>
          </label>
        </div>
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-[#475569] flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border border-slate-300 dark:border-[#475569] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#1E293B] transition"
          >
            Cancel
          </button>
          <button
            onClick={() => name.trim() && onConfirm(name.trim(), resetPurchased)}
            disabled={!name.trim()}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 transition"
          >
            Clone
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-5">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm bg-white dark:bg-[#334155] rounded-2xl shadow-2xl p-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-[#F8FAFC]">{title}</h2>
        <p className="text-sm text-slate-500 dark:text-[#CBD5E1] mt-2 leading-relaxed">{message}</p>
        <div className="flex gap-3 mt-5">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border border-slate-300 dark:border-[#475569] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#1E293B] transition"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
