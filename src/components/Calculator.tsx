import { useEffect, useState } from 'react';
import { Delete, X } from 'lucide-react';

interface CalculatorProps {
  open: boolean;
  initialValue: string;
  onApply: (value: number) => void;
  onClose: () => void;
}

type Operator = '+' | '-' | '×' | '÷';

/**
 * Sleek in-app numeric keypad + calculator, used in place of the system
 * keyboard for the Unit Price field so quick math (e.g. 15.50 × 3) can be
 * entered and applied directly.
 */
export default function Calculator({ open, initialValue, onApply, onClose }: CalculatorProps) {
  const [display, setDisplay] = useState('0');
  const [stored, setStored] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<Operator | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);

  useEffect(() => {
    if (open) {
      setDisplay(initialValue && initialValue !== '' ? initialValue : '0');
      setStored(null);
      setPendingOp(null);
      setJustEvaluated(false);
    }
  }, [open, initialValue]);

  if (!open) return null;

  function inputDigit(d: string) {
    setDisplay((prev) => {
      if (justEvaluated) {
        setJustEvaluated(false);
        return d === '.' ? '0.' : d;
      }
      if (prev === '0' && d !== '.') return d;
      if (d === '.' && prev.includes('.')) return prev;
      return prev + d;
    });
  }

  function clearAll() {
    setDisplay('0');
    setStored(null);
    setPendingOp(null);
    setJustEvaluated(false);
  }

  function backspace() {
    setDisplay((prev) => {
      if (justEvaluated) return '0';
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith('-'))) return '0';
      return prev.slice(0, -1);
    });
  }

  function applyOp(op: Operator) {
    const current = parseFloat(display) || 0;
    if (stored === null) {
      setStored(current);
    } else if (pendingOp && !justEvaluated) {
      setStored(compute(stored, current, pendingOp));
    }
    setPendingOp(op);
    setJustEvaluated(true);
  }

  function evaluate() {
    if (pendingOp === null || stored === null) return;
    const current = parseFloat(display) || 0;
    const result = compute(stored, current, pendingOp);
    setDisplay(formatResult(result));
    setStored(null);
    setPendingOp(null);
    setJustEvaluated(true);
  }

  function handleDone() {
    let value: number;
    if (pendingOp !== null && stored !== null) {
      value = compute(stored, parseFloat(display) || 0, pendingOp);
    } else {
      value = parseFloat(display) || 0;
    }
    onApply(Math.round(value * 100) / 100);
    onClose();
  }

  const expressionPreview =
    stored !== null && pendingOp ? `${formatResult(stored)} ${pendingOp}` : '';

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="relative w-full sm:max-w-md bg-white dark:bg-[#334155] rounded-t-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3 flex items-center justify-between border-b border-slate-100 dark:border-[#475569]">
          <span className="text-sm font-semibold text-slate-500 dark:text-[#CBD5E1]">Unit Price Calculator</span>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#475569] transition">
            <X size={18} className="text-slate-400 dark:text-[#CBD5E1]" />
          </button>
        </div>

        <div className="px-5 pt-4 pb-2">
          <div className="h-5 text-right text-sm text-slate-400 dark:text-[#CBD5E1] tabular-nums truncate">
            {expressionPreview}
          </div>
          <div className="text-right text-4xl font-bold text-slate-900 dark:text-[#F8FAFC] tabular-nums truncate">
            {display}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 px-5 pt-2 pb-3">
          <CalcButton label="C" onClick={clearAll} variant="muted" />
          <CalcButton onClick={backspace} variant="muted">
            <Delete size={18} />
          </CalcButton>
          <CalcButton label="%" onClick={() => setDisplay((p) => formatResult((parseFloat(p) || 0) / 100))} variant="muted" />
          <CalcButton label="÷" onClick={() => applyOp('÷')} variant="op" active={pendingOp === '÷'} />

          <CalcButton label="7" onClick={() => inputDigit('7')} />
          <CalcButton label="8" onClick={() => inputDigit('8')} />
          <CalcButton label="9" onClick={() => inputDigit('9')} />
          <CalcButton label="×" onClick={() => applyOp('×')} variant="op" active={pendingOp === '×'} />

          <CalcButton label="4" onClick={() => inputDigit('4')} />
          <CalcButton label="5" onClick={() => inputDigit('5')} />
          <CalcButton label="6" onClick={() => inputDigit('6')} />
          <CalcButton label="-" onClick={() => applyOp('-')} variant="op" active={pendingOp === '-'} />

          <CalcButton label="1" onClick={() => inputDigit('1')} />
          <CalcButton label="2" onClick={() => inputDigit('2')} />
          <CalcButton label="3" onClick={() => inputDigit('3')} />
          <CalcButton label="+" onClick={() => applyOp('+')} variant="op" active={pendingOp === '+'} />

          <CalcButton label="0" onClick={() => inputDigit('0')} className="col-span-2" />
          <CalcButton label="." onClick={() => inputDigit('.')} />
          <CalcButton label="=" onClick={evaluate} variant="op" />
        </div>

        <div className="px-5 pb-5">
          <button
            onClick={handleDone}
            className="w-full rounded-xl bg-indigo-600 text-white font-semibold py-3.5 hover:bg-indigo-700 transition"
          >
            Done / Apply
          </button>
        </div>
      </div>
    </div>
  );
}

function compute(a: number, b: number, op: Operator): number {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b === 0 ? 0 : a / b;
  }
}

function formatResult(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Math.round(n * 1e6) / 1e6;
  return String(rounded);
}

function CalcButton({
  label,
  onClick,
  variant = 'default',
  active = false,
  className = '',
  children,
}: {
  label?: string;
  onClick: () => void;
  variant?: 'default' | 'muted' | 'op';
  active?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const base = 'rounded-xl py-3.5 text-lg font-semibold transition flex items-center justify-center';
  const styles =
    variant === 'op'
      ? active
        ? 'bg-indigo-600 text-white'
        : 'bg-indigo-50 dark:bg-[#475569] text-indigo-600 dark:text-[#F8FAFC] hover:bg-indigo-100 dark:hover:bg-[#1E293B]'
      : variant === 'muted'
      ? 'bg-slate-100 dark:bg-[#475569] text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-200 dark:hover:bg-[#1E293B]'
      : 'bg-slate-50 dark:bg-[#1E293B] text-slate-900 dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#475569]';
  return (
    <button type="button" onClick={onClick} className={`${base} ${styles} ${className}`}>
      {children ?? label}
    </button>
  );
}
