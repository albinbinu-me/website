'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';

function resolveIntervalMs(propMinutes?: number): number {
  const raw = propMinutes ?? Number(process.env.NEXT_PUBLIC_AUTO_REFRESH_MINUTES ?? '3');
  if (!Number.isFinite(raw) || raw <= 0) {
    return 0;
  }
  return Math.max(1, raw) * 60_000;
}

function isUserTyping(): boolean {
  const active = document.activeElement;
  if (!active) {
    return false;
  }
  const tag = active.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function AutoRefresh({ intervalMinutes }: { intervalMinutes?: number }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const lastSyncRef = useRef<number>(0);

  useEffect(() => {
    lastSyncRef.current = Date.now();
    const intervalMs = resolveIntervalMs(intervalMinutes);
    if (intervalMs <= 0) {
      return;
    }

    const triggerRefresh = () => {
      if (document.visibilityState !== 'visible' || isUserTyping()) {
        return;
      }
      lastSyncRef.current = Date.now();
      startTransition(() => {
        router.refresh();
      });
    };

    const timer = window.setInterval(triggerRefresh, intervalMs);

    const handleResume = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncRef.current >= intervalMs
      ) {
        triggerRefresh();
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [intervalMinutes, router, startTransition]);

  return null;
}
