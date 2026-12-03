import { useEffect, useRef } from 'react';

/**
 * Makes a locally-controlled modal/dialog respond correctly to the phone's
 * hardware/browser back button: pressing back while the modal is open closes
 * just the modal (it does NOT navigate the underlying screen or exit the app).
 *
 * Usage: call with the modal's open boolean and the setter that closes it.
 *   useBackableModal(confirmDelete !== null, () => setConfirmDelete(null));
 *
 * Works by pushing one History entry while the modal is open, so a back-press
 * pops that entry instead of a real navigation entry. Any in-page close path
 * (Cancel button, backdrop click, confirming an action) is just a normal
 * state update — this hook notices the open -> closed transition and pops
 * the entry itself, so the browser history stack never grows stale entries.
 */
export function useBackableModal(isOpen: boolean, close: () => void) {
  const pushedRef = useRef(false);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (isOpen && !pushedRef.current) {
      window.history.pushState({ modal: true }, '');
      pushedRef.current = true;
    } else if (!isOpen && pushedRef.current) {
      // Closed via an in-page action — pop our entry to keep history in sync.
      pushedRef.current = false;
      window.history.back();
    }
  }, [isOpen]);

  useEffect(() => {
    function handler() {
      if (pushedRef.current) {
        pushedRef.current = false;
        closeRef.current();
      }
    }
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);
}
