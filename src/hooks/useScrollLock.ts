import { useEffect } from 'react';
import { acquireScrollLock } from '@/utils/scroll-lock';

export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return undefined;
    return acquireScrollLock();
  }, [locked]);
}
