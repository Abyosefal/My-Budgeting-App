import * as XLSX from 'xlsx';
import type { AppState, Budget, MasterItem } from './types';
import { unitLabel } from './calc';
import {
  masterPlannedTotal,
  masterPurchasedTotal,
  plannedTotal,
  purchasedTotal,
  budgetTotals,
  formatDate,
} from './calc';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export type ExportResult = 'shared' | 'downloaded' | 'failed';

function buildWorkbook(budget: Budget) {
  const wb = XLSX.utils.book_new();
  const t = budgetTotals(budget);

  // Sheet 1: Master Summary
  const summaryRows: (string | number)[][] = [
    ['Budget', budget.name],
    ['Exported', new Date().toLocaleDateString()],
    [],
    [
      'Item Name',
      'Type',
      'Unit',
      'Planned Qty',
      'Purchased Qty',
      'Unit Price',
      'Planned Total',
      'Purchased Total',
      'Date',
    ],
  ];
  for (const item of budget.items) {
    if (item.kind === 'subsheet') {
      const plannedQty = item.subItems.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
      const purchasedQty = item.subItems.reduce((s, i) => s + (Number(i.purchasedQuantity) || 0), 0);
      summaryRows.push([
        `${item.name} (Sub-Sheet)`,
        item.type === 'income' ? 'Income' : 'Expense',
        '',
        plannedQty,
        purchasedQty,
        '',
        masterPlannedTotal(item),
        masterPurchasedTotal(item),
        formatDate(item.lastModified),
      ]);
    } else {
      summaryRows.push([
        item.name,
        item.type === 'income' ? 'Income' : 'Expense',
        unitLabel(item.unit),
        item.quantity,
        item.purchasedQuantity,
        item.unitPrice,
        plannedTotal(item),
        purchasedTotal(item),
        formatDate(item.lastModified),
      ]);
    }
  }
  summaryRows.push([]);
  summaryRows.push(['Total Income (Planned)', '', '', '', '', '', t.planned.income, '', '']);
  summaryRows.push(['Total Income (Purchased)', '', '', '', '', '', '', t.purchased.income, '']);
  summaryRows.push(['Total Expense (Planned)', '', '', '', '', '', t.planned.expense, '', '']);
  summaryRows.push(['Total Expense (Purchased)', '', '', '', '', '', '', t.purchased.expense, '']);
  summaryRows.push(['Net Balance (Planned)', '', '', '', '', '', t.planned.net, '', '']);
  summaryRows.push(['Net Balance (Purchased)', '', '', '', '', '', '', t.purchased.net, '']);
  const summary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, summary, 'Master Summary');

  // One tab per sub-sheet master item
  const used = new Set<string>(['master summary']);
  for (const item of budget.items) {
    if (item.kind !== 'subsheet') continue;
    const rows: (string | number)[][] = [
      [item.name, `(${item.type === 'income' ? 'Income' : 'Expense'})`],
      [],
      ['Name', 'Type', 'Unit', 'Planned Qty', 'Purchased Qty', 'Unit Price', 'Planned Total', 'Purchased Total', 'Date'],
    ];
    for (const sub of item.subItems) {
      rows.push([
        sub.name,
        sub.type === 'income' ? 'Income' : 'Expense',
        unitLabel(sub.unit),
        sub.quantity,
        sub.purchasedQuantity,
        sub.unitPrice,
        plannedTotal(sub),
        purchasedTotal(sub),
        formatDate(sub.lastModified),
      ]);
    }
    rows.push([]);
    rows.push(['Sub-Sheet Total', '', '', '', '', '', masterPlannedTotal(item), masterPurchasedTotal(item), '']);
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const name = sanitizeSheetName(item.name, used);
    XLSX.utils.book_append_sheet(wb, sheet, name);
  }

  return wb;
}

/**
 * Saves or shares a file using a strategy chain that works inside mobile
 * WebViews / wrapped Android APKs, where silent <a download> clicks are
 * usually blocked:
 *   1. Native share sheet via the Web Share API (lets the user "Save to
 *      Files", send to Drive, etc.) — no storage permission needed.
 *   2. Blob download (normal desktop/mobile browsers).
 *   3. Base64 data-URI download (last-resort for WebViews that block blob:).
 */
async function shareOrDownload(file: File): Promise<ExportResult> {
  const nav = navigator as Navigator & {
    canShare?: (data: { files?: File[] }) => boolean;
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
  };

  if (typeof nav.share === 'function' && typeof File !== 'undefined') {
    try {
      const canShareFiles = !nav.canShare || nav.canShare({ files: [file] });
      if (canShareFiles) {
        await nav.share({ files: [file], title: file.name });
        return 'shared';
      }
    } catch (err) {
      // User closed the share sheet — treat as done, don't auto-download.
      if (err instanceof DOMException && err.name === 'AbortError') return 'shared';
      // Otherwise fall through to the download strategies.
    }
  }

  try {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return 'downloaded';
  } catch {
    // fall through
  }

  try {
    const base64 = await fileToBase64(file);
    const dataUri = `data:${file.type || 'application/octet-stream'};base64,${base64}`;
    const a = document.createElement('a');
    a.href = dataUri;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma === -1 ? '' : result.slice(comma + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function exportBudgetXLSX(budget: Budget): Promise<ExportResult> {
  try {
    const wb = buildWorkbook(budget);
    const fileName = `${sanitizeFileName(budget.name)}.xlsx`;
    const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }) as string;
    const file = base64ToFile(base64, fileName, XLSX_MIME);
    return await shareOrDownload(file);
  } catch {
    return 'failed';
  }
}

export async function exportBudgetCSV(budget: Budget): Promise<ExportResult> {
  try {
    const file = new File([buildCsv(budget)], `${sanitizeFileName(budget.name)}.csv`, { type: 'text/csv' });
    return await shareOrDownload(file);
  } catch {
    return 'failed';
  }
}

/** Writes every budget to a single .json backup file the user can keep anywhere. */
export async function exportBackup(state: AppState): Promise<ExportResult> {
  try {
    const payload = JSON.stringify({ app: 'hierarchical-budget', version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2);
    const stamp = new Date().toISOString().slice(0, 10);
    const file = new File([payload], `budget-backup-${stamp}.json`, { type: 'application/json' });
    return await shareOrDownload(file);
  } catch {
    return 'failed';
  }
}

/** Parses a chosen backup file; returns the restored state or null if invalid. */
export function parseBackup(text: string): AppState | null {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.budgets)) return null;
    return { budgets: parsed.budgets };
  } catch {
    return null;
  }
}

function buildCsv(budget: Budget): string {
  const t = budgetTotals(budget);
  const lines: string[] = [];
  lines.push(`Budget,${csvEscape(budget.name)}`);
  lines.push('');
  lines.push('Name,Type,Unit,Planned Qty,Purchased Qty,Unit Price,Planned Total,Purchased Total,Date');
  for (const item of budget.items) {
    if (item.kind === 'subsheet') {
      const plannedQty = item.subItems.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
      const purchasedQty = item.subItems.reduce((s, i) => s + (Number(i.purchasedQuantity) || 0), 0);
      lines.push(
        [
          csvEscape(`${item.name} (Sub-Sheet)`),
          item.type === 'income' ? 'Income' : 'Expense',
          '',
          plannedQty,
          purchasedQty,
          '',
          masterPlannedTotal(item).toFixed(2),
          masterPurchasedTotal(item).toFixed(2),
          formatDate(item.lastModified),
        ].join(',')
      );
    } else {
      lines.push(
        [
          csvEscape(item.name),
          item.type === 'income' ? 'Income' : 'Expense',
          unitLabel(item.unit),
          item.quantity,
          item.purchasedQuantity,
          item.unitPrice.toFixed(2),
          plannedTotal(item).toFixed(2),
          purchasedTotal(item).toFixed(2),
          formatDate(item.lastModified),
        ].join(',')
      );
    }
  }
  lines.push('');
  lines.push(`Total Income (Planned),,,,,,${t.planned.income.toFixed(2)},,`);
  lines.push(`Total Income (Purchased),,,,,,,${t.purchased.income.toFixed(2)},`);
  lines.push(`Total Expense (Planned),,,,,,${t.planned.expense.toFixed(2)},,`);
  lines.push(`Total Expense (Purchased),,,,,,,${t.purchased.expense.toFixed(2)},`);
  lines.push(`Net Balance (Planned),,,,,,${t.planned.net.toFixed(2)},,`);
  lines.push(`Net Balance (Purchased),,,,,,,${t.purchased.net.toFixed(2)},`);
  lines.push('');

  for (const item of budget.items) {
    if (item.kind !== 'subsheet') continue;
    lines.push(`# Sub-Sheet: ${csvEscape(item.name)}`);
    lines.push('Name,Type,Unit,Planned Qty,Purchased Qty,Unit Price,Planned Total,Purchased Total,Date');
    for (const sub of item.subItems) {
      lines.push(
        [
          csvEscape(sub.name),
          sub.type === 'income' ? 'Income' : 'Expense',
          unitLabel(sub.unit),
          sub.quantity,
          sub.purchasedQuantity,
          sub.unitPrice.toFixed(2),
          plannedTotal(sub).toFixed(2),
          purchasedTotal(sub).toFixed(2),
          formatDate(sub.lastModified),
        ].join(',')
      );
    }
    lines.push(`Sub-Sheet Total,,,,,,${masterPlannedTotal(item).toFixed(2)},${masterPurchasedTotal(item).toFixed(2)},`);
    lines.push('');
  }

  return lines.join('\n');
}

// ---- helpers ----

function base64ToFile(base64: string, fileName: string, mime: string): File {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
  const byteArray = new Uint8Array(byteNumbers);
  return new File([byteArray], fileName, { type: mime });
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function sanitizeSheetName(name: string, used: Set<string>): string {
  let base = name.replace(/[\\/?*[\]:]/g, '').slice(0, 28) || 'Sheet';
  let candidate = base;
  let i = 2;
  while (used.has(candidate.toLowerCase())) {
    candidate = `${base.slice(0, 25)} ${i++}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^\w.-]+/g, '_').replace(/_+/g, '_') || 'budget';
}
