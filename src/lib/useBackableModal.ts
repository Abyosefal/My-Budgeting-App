import { useEffect, useRef } from 'react';

/**
 * Makes a locally-controlled modal/dialog respond correctly to the phone's
 * hardware/browser back button: pressing back while the modal is open closes
 * just the modal (it does NOT navigate the underlying screen or exit the app).
 *
 * Usage: call with the modal's open boolean and the setter that closes it.
 *   useBackableModal(confirmDelete !== null, () => setConfirmDelete(null));
 *
 * Each open modal pushes one History entry tagged with its own token, and the
 * tokens are tracked in a module-level stack. When a popstate lands on an
 * entry tagged with ANOTHER modal's token, it means that modal above us closed
 * itself (e.g. the calculator's Done button) — not a back navigation — so we
 * stay open. This is what lets nested modals (EntryForm -> Calculator) close
 * the inner one without accidentally closing the outer form.
 */
const modalStack: string[] = [];

function removeFromStack(token: string) {
  const i = modalStack.indexOf(token);
  if (i !== -1) modalStack.splice(i, 1);
}

export function useBackableModal(isOpen: boolean, close: () => void) {
  const tokenRef = useRef(`m${Math.random().toString(36).slice(2)}`);
  const pushedRef = useRef(false);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (isOpen && !pushedRef.current) {
      window.history.pushState({ modal: tokenRef.current }, '');
      modalStack.push(tokenRef.current);
      pushedRef.current = true;
    } else if (!isOpen && pushedRef.current) {
      // Closed via an in-page action — pop our entry to keep history in sync.
      pushedRef.current = false;
      removeFromStack(tokenRef.current);
      window.history.back();
    }
  }, [isOpen]);

  useEffect(() => {
    function handler(e: PopStateEvent) {
      if (!pushedRef.current) return;
      const landed = (e.state as { modal?: string } | null)?.modal;
      if (landed === tokenRef.current) return; // a modal above us closed itself; we're still open
      // Real back navigation (or an untagged entry): close without popping again.
      pushedRef.current = false;
      removeFromStack(tokenRef.current);
      closeRef.current();
    }
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);
}
