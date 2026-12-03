import { Moon, Sun, X, CalendarDays } from 'lucide-react';
import type { AppSettings } from '@/lib/types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onClose: () => void;
}

export default function SettingsModal({ open, settings, onChange, onClose }: SettingsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="relative w-full sm:max-w-md bg-white dark:bg-[#334155] rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-indigo-600 text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-indigo-500 transition">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Theme toggle */}
          <div className="rounded-xl border border-slate-200 dark:border-[#475569] px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-700 dark:text-[#F8FAFC] mb-3">Appearance</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChange({ ...settings, theme: 'light' })}
                className={`rounded-lg px-4 py-2.5 font-medium text-sm transition border-2 flex items-center justify-center gap-2 ${
                  settings.theme === 'light'
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                    : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-[#475569] text-slate-500 dark:text-[#CBD5E1] hover:border-slate-300'
                }`}
              >
                <Sun size={16} /> Light Mode
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...settings, theme: 'dark' })}
                className={`rounded-lg px-4 py-2.5 font-medium text-sm transition border-2 flex items-center justify-center gap-2 ${
                  settings.theme === 'dark'
                    ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                    : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-[#475569] text-slate-500 dark:text-[#CBD5E1] hover:border-slate-300'
                }`}
              >
                <Moon size={16} /> Soft Dark Mode
              </button>
            </div>
          </div>

          {/* Show item dates toggle */}
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#475569] px-4 py-3.5 cursor-pointer">
            <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-[#F8FAFC]">
              <CalendarDays size={17} className="text-slate-400 dark:text-[#CBD5E1]" />
              Show Item Dates
            </span>
            <Switch
              checked={settings.showItemDates}
              onChange={(v) => onChange({ ...settings, showItemDates: v })}
            />
          </label>

          <p className="text-xs text-slate-400 dark:text-[#CBD5E1] px-1">
            Your theme and date-display preferences are saved on this device and apply across all budgets.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition shrink-0 ${
        checked ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-[#475569]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
