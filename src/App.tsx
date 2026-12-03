import { useEffect, useMemo, useState } from 'react';
import type { AppSettings, AppState, Budget, MasterItem, SubItem } from '@/lib/types';
import { loadState, saveState, loadSettings, saveSettings, uid, cloneBudget } from '@/lib/storage';
import { exportBudgetXLSX, exportBudgetCSV, exportBackup, parseBackup } from '@/lib/export';
import { useBackableModal } from '@/lib/useBackableModal';
import HomeView from '@/components/HomeView';
import MasterBudgetView from '@/components/MasterBudgetView';
import SubSheetView from '@/components/SubSheetView';
import EntryForm from '@/components/EntryForm';
import SettingsModal from '@/components/SettingsModal';

type View =
  | { name: 'home' }
  | { name: 'master'; budgetId: string }
  | { name: 'sub'; budgetId: string; masterId: string };

interface FormState {
  open: boolean;
  mode: 'add' | 'edit';
  context: 'master' | 'sub';
  defaultType?: 'income' | 'expense';
  initialMaster?: MasterItem | null;
  initialSub?: SubItem | null;
}

const sameView = (a: View, b: View) => JSON.stringify(a) === JSON.stringify(b);

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [view, setView] = useState<View>({ name: 'home' });
  const [form, setForm] = useState<FormState>({ open: false, mode: 'add', context: 'master' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveSettings(settings);
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings]);

  // Ask Android to treat our storage as persistent so the system can't clear
  // the app's data (and the user's budgets) under storage pressure. Web
  // browsers ignore this; wrapped APK WebViews honor it.
  useEffect(() => {
    try {
      if (navigator.storage?.persist) navigator.storage.persist();
    } catch {
      // not supported — localStorage still works
    }
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3500);
  }

  // --- Browser/hardware back-button navigation ---
  // Each screen transition pushes a real History entry ({ screen: View }), so
  // the phone's back button walks Sub -> Master -> Home -> (exit), matching
  // in-app navigation. Modals use the separate useBackableModal hook, which
  // layers its own entry on top without disturbing this screen stack.
  useEffect(() => {
    window.history.replaceState({ screen: { name: 'home' } }, '');
  }, []);

  useEffect(() => {
    function handler(e: PopStateEvent) {
      const s = e.state as { screen?: View } | null;
      if (s && s.screen) {
        setView(s.screen);
      } else if (!s) {
        setView({ name: 'home' });
      }
    }
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  function navigate(next: View) {
    if (!sameView(next, view)) {
      window.history.pushState({ screen: next }, '');
    }
    setView(next);
  }

  function goBack() {
    window.history.back();
  }

  useBackableModal(form.open, () => setForm((f) => ({ ...f, open: false })));
  useBackableModal(settingsOpen, () => setSettingsOpen(false));

  const currentBudget = useMemo<Budget | null>(() => {
    if (view.name === 'home') return null;
    return state.budgets.find((b) => b.id === view.budgetId) ?? null;
  }, [view, state.budgets]);

  const currentMaster = useMemo<MasterItem | null>(() => {
    if (view.name !== 'sub' || !currentBudget) return null;
    return currentBudget.items.find((i) => i.id === view.masterId) ?? null;
  }, [view, currentBudget]);

  // If a budget/master disappears (deleted), bounce home / up a level.
  useEffect(() => {
    if (view.name !== 'home' && !currentBudget) navigate({ name: 'home' });
    else if (view.name === 'sub' && currentBudget && !currentMaster)
      navigate({ name: 'master', budgetId: view.budgetId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, currentBudget, currentMaster]);

  // --- Budget CRUD ---
  function createBudget(name: string) {
    const budget: Budget = { id: uid(), name, createdAt: Date.now(), items: [] };
    setState((s) => ({ budgets: [...s.budgets, budget] }));
    navigate({ name: 'master', budgetId: budget.id });
  }

  function deleteBudget(id: string) {
    setState((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) }));
  }

  function handleCloneBudget(id: string, newName: string, resetPurchased: boolean) {
    const source = state.budgets.find((b) => b.id === id);
    if (!source) return;
    const clone = cloneBudget(source, newName, resetPurchased);
    setState((s) => ({ budgets: [...s.budgets, clone] }));
  }

  async function handleBackup() {
    const result = await exportBackup(state);
    if (result === 'failed') showToast('Could not save the backup file on this device.');
    else showToast('Backup saved. Check your Files or Downloads folder.');
  }

  function handleRestoreFile(file: File) {
    file
      .text()
      .then((text) => {
        const restored = parseBackup(text);
        if (!restored || restored.budgets.length === 0) {
          showToast('That file is not a valid backup of this app.');
          return;
        }
        setState((s) => {
          const byName = new Map(s.budgets.map((b) => [b.name, b] as const));
          for (const incoming of restored.budgets) {
            const existing = byName.get(incoming.name);
            // Replace the budget's contents but keep the existing identity so
            // any links into it stay valid; otherwise append as new.
            if (existing) {
              byName.set(incoming.name, { ...incoming, id: existing.id });
            } else {
              byName.set(incoming.name, incoming);
            }
          }
          return { budgets: [...byName.values()] };
        });
        showToast(`Restored ${restored.budgets.length} budget${restored.budgets.length === 1 ? '' : 's'} from backup.`);
      })
      .catch(() => showToast('That file could not be read.'));
  }

  function updateBudget(budgetId: string, updater: (b: Budget) => Budget) {
    setState((s) => ({
      budgets: s.budgets.map((b) => (b.id === budgetId ? updater(b) : b)),
    }));
  }

  // --- Master item CRUD ---
  function upsertMasterItem(budgetId: string, item: MasterItem) {
    updateBudget(budgetId, (b) => {
      const exists = b.items.some((i) => i.id === item.id);
      return {
        ...b,
        items: exists ? b.items.map((i) => (i.id === item.id ? item : i)) : [...b.items, item],
      };
    });
  }

  function deleteMasterItem(budgetId: string, itemId: string) {
    updateBudget(budgetId, (b) => ({ ...b, items: b.items.filter((i) => i.id !== itemId) }));
  }

  // --- Sub-item CRUD ---
  function upsertSubItem(budgetId: string, masterId: string, sub: SubItem) {
    updateBudget(budgetId, (b) => ({
      ...b,
      items: b.items.map((m) => {
        if (m.id !== masterId) return m;
        const exists = m.subItems.some((s) => s.id === sub.id);
        return {
          ...m,
          subItems: exists
            ? m.subItems.map((s) => (s.id === sub.id ? sub : s))
            : [...m.subItems, sub],
        };
      }),
    }));
  }

  function deleteSubItem(budgetId: string, masterId: string, subId: string) {
    updateBudget(budgetId, (b) => ({
      ...b,
      items: b.items.map((m) =>
        m.id === masterId ? { ...m, subItems: m.subItems.filter((s) => s.id !== subId) } : m
      ),
    }));
  }

  // --- Render ---
  let screen: React.ReactNode;

  if (view.name === 'home') {
    screen = (
      <HomeView
        budgets={state.budgets}
        onCreateBudget={createBudget}
        onOpenBudget={(id) => navigate({ name: 'master', budgetId: id })}
        onDeleteBudget={deleteBudget}
        onCloneBudget={handleCloneBudget}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    );
  } else if (view.name === 'master' && currentBudget) {
    screen = (
      <MasterBudgetView
        budget={currentBudget}
        settings={settings}
        onBack={goBack}
        onAddItem={() =>
          setForm({ open: true, mode: 'add', context: 'master', defaultType: 'expense', initialMaster: null, initialSub: null })
        }
        onEditItem={(item) =>
          setForm({ open: true, mode: 'edit', context: 'master', initialMaster: item, initialSub: null })
        }
        onDeleteItem={(id) => deleteMasterItem(currentBudget.id, id)}
        onOpenSubSheet={(masterId) => navigate({ name: 'sub', budgetId: currentBudget.id, masterId })}
        onExportXLSX={() => {
          exportBudgetXLSX(currentBudget).then((r) => {
            if (r === 'failed') showToast('Could not export on this device. Try Save Backup in Settings.');
          });
        }}
        onExportCSV={() => {
          exportBudgetCSV(currentBudget).then((r) => {
            if (r === 'failed') showToast('Could not export on this device. Try Save Backup in Settings.');
          });
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    );
  } else if (view.name === 'sub' && currentBudget && currentMaster) {
    screen = (
      <SubSheetView
        budgetName={currentBudget.name}
        master={currentMaster}
        settings={settings}
        onBack={goBack}
        onAddSub={() =>
          setForm({
            open: true,
            mode: 'add',
            context: 'sub',
            defaultType: currentMaster.type,
            initialMaster: null,
            initialSub: null,
          })
        }
        onEditSub={(sub) =>
          setForm({ open: true, mode: 'edit', context: 'sub', initialSub: sub, initialMaster: null })
        }
        onDeleteSub={(id) => deleteSubItem(currentBudget.id, currentMaster.id, id)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    );
  } else {
    screen = <div className="min-h-screen bg-slate-50 dark:bg-[#1E293B]" />;
  }

  return (
    <>
      {screen}
      <EntryForm
        open={form.open}
        mode={form.mode}
        context={form.context}
        defaultType={form.defaultType}
        initialMaster={form.initialMaster ?? null}
        initialSub={form.initialSub ?? null}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSubmitMaster={(item) => {
          if (view.name === 'master' && currentBudget) upsertMasterItem(currentBudget.id, item);
        }}
        onSubmitSub={(item) => {
          if (view.name === 'sub' && currentBudget && currentMaster) {
            upsertSubItem(currentBudget.id, currentMaster.id, item);
          }
        }}
      />
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={setSettings}
        onClose={() => setSettingsOpen(false)}
        onBackup={handleBackup}
        onRestoreFile={handleRestoreFile}
      />
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] max-w-[90vw] rounded-full bg-slate-900/90 dark:bg-black/80 text-white text-sm px-5 py-2.5 shadow-xl backdrop-blur">
          {toast}
        </div>
      )}
    </>
  );
}
