import { useEffect } from 'react';
import { useSessionStore } from '@/app/sessionStore';

const NOTICE_MS = 5000;

/** Short messages about saving and loading, shown at the top of the screen for a few seconds. */
export function Notice() {
  const notice = useSessionStore((state) => state.notice);

  useEffect(() => {
    if (!notice) return;
    const id = notice.id;
    const timer = window.setTimeout(() => {
      const current = useSessionStore.getState().notice;
      if (current && current.id === id) useSessionStore.getState().setNotice(null);
    }, NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;
  return (
    <p className={`notice notice--${notice.tone}`} role="status" data-testid="notice">
      {notice.text}
    </p>
  );
}
