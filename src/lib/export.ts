import * as XLSX from 'xlsx';
import type { Budget, MasterItem } from './types';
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
 * Exports the budget as a multi-sheet .xlsx file, using a strategy chain that
 * works reliably inside mobile WebViews / wrapped Android APKs, where a plain
 * blob <a download> often fails silently:
 *   1. Native share sheet via the Web Share API (navigator.share with files),
 *      if the platform supports sharing files.
 *   2. Base64 data: URI download (works in many WebViews that block blob:).
 *   3. Plain blob download (normal desktop browsers).
 */
export async function exportBudgetXLSX(budget: Budget): Promise<void> {
  const wb = buildWorkbook(budget);
  const fileName = `${sanitizeFileName(budget.name)}.xlsx`;
  const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }) as string;

  // Strategy 1: native share sheet (best for Android WebView / APK wrappers)
  try {
    const nav = navigator as Navigator & {
      canShare?: (data: any) => boolean;
      share?: (data: any) => Promise<void>;
    };
    if (nav.share && typeof File !== 'undefined') {
      const file = base64ToFile(base64, fileName, XLSX_MIME);
      const canShareFiles = !nav.canShare || nav.canShare({ files: [file] });
      if (canShareFiles) {
        await nav.share({ files: [file], title: fileName, text: `${budget.name} — exported budget` });
        return;
      }
    }
  } catch {
    // user cancelled share, or share failed — fall through to next strategy
  }

  // Strategy 2: base64 data: URI (survives inside WebViews that block blob: downloads)
  try {
    const dataUri = `data:${XLSX_MIME};base64,${base64}`;
    const a = document.createElement('a');
    a.href = dataUri;
    a.download = fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  } catch {
    // fall through
  }

  // Strategy 3: plain blob download (normal desktop browsers)
  XLSX.writeFile(wb, fileName);
}

export function exportBudgetCSV(budget: Budget): void {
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

  downloadTextFile(lines.join('\n'), `${sanitizeFileName(budget.name)}.csv`, 'text/csv');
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

function downloadTextFile(content: string, filename: string, type: string): void {
  // Data URI first (works better inside WebViews/APKs), blob as fallback.
  try {
    const dataUri = `data:${type};charset=utf-8,${encodeURIComponent(content)}`;
    const a = document.createElement('a');
    a.href = dataUri;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  } catch {
    // fall through
  }
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
