import { useRef, useState } from 'react';
import { Moon, Sun, X, CalendarDays, DatabaseBackup, Upload, ShieldCheck } from 'lucide-react';
import type { AppSettings } from '@/lib/types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onClose: () => void;
  onBackup: () => void;
  onRestoreFile: (file: File) => void;
}

export default function SettingsModal({ open, settings, onChange, onClose, onBackup, onRestoreFile }: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  if (!open) return null;

  function pickFile() {
    // Opening the picker from a real user gesture; on Android the file picker
    // itself needs no storage permission (SAF handles access).
    fileRef.current?.click();
  }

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

          {/* Backup & restore */}
          <div className="rounded-xl border border-slate-200 dark:border-[#475569] px-4 py-3.5">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-[#F8FAFC] mb-1">
              <DatabaseBackup size={17} className="text-indigo-500 dark:text-indigo-400" /> Backup &amp; Restore
            </p>
            <p className="text-xs text-slate-500 dark:text-[#CBD5E1] leading-relaxed mb-3">
              Save a backup file of all budgets before updating the app, then restore it on any device. The file is
              saved through the share sheet or your browser's download — pick "Save to Files" or Downloads.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onBackup}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-sm text-white hover:bg-indigo-700 transition flex items-center justify-center gap-2"
              >
                <DatabaseBackup size={15} /> Save Backup
              </button>
              <button
                type="button"
                onClick={pickFile}
                className="rounded-lg border-2 border-indigo-600 px-4 py-2.5 font-semibold text-sm text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-[#1E293B] transition flex items-center justify-center gap-2"
              >
                <Upload size={15} /> Restore
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) setPendingFile(f);
              }}
            />
            {pendingFile && (
              <div className="mt-3 rounded-lg bg-amber-50 dark:bg-[#1E293B] border border-amber-300 dark:border-[#475569] p-3">
                <p className="text-xs font-medium text-amber-900 dark:text-amber-300 mb-2.5 leading-relaxed">
                  Restore "{pendingFile.name}"? Budgets in the file are added and replace ones with the same name.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreFile(pendingFile);
                      setPendingFile(null);
                    }}
                    className="flex-1 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingFile(null)}
                    className="flex-1 rounded-md border border-slate-300 dark:border-[#475569] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-50 dark:hover:bg-[#334155] transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="flex items-start gap-1.5 text-xs text-slate-400 dark:text-[#CBD5E1] px-1">
            <ShieldCheck size={14} className="shrink-0 mt-0.5" />
            <span>
              Your data lives only on this device. Saving backups through the share sheet needs no special storage
              permission on Android — the system saves the file where you choose.
            </span>
          </p>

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
