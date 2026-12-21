let activeLocks = 0;
let previousHtmlOverflow = '';
let previousBodyOverflow = '';

/**
 * Acquires a shared document scroll lock. Each caller owns its release
 * function; the original overflow values are restored only after the last
 * owner releases the lock.
 */
export function acquireScrollLock(): () => void {
  if (typeof document === 'undefined') return () => undefined;

  if (activeLocks === 0) {
    previousHtmlOverflow = document.documentElement.style.overflow;
    previousBodyOverflow = document.body.style.overflow;
  }

  activeLocks += 1;
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks !== 0 || typeof document === 'undefined') return;

    document.documentElement.style.overflow = previousHtmlOverflow;
    document.body.style.overflow = previousBodyOverflow;
    previousHtmlOverflow = '';
    previousBodyOverflow = '';
  };
}
