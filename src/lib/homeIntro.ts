"use client";

import { useSyncExternalStore } from "react";

// Keep decoration work asleep until the first home intro is completely gone.
let ready = false;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function completeHomeIntro() {
  if (ready) return;
  ready = true;
  listeners.forEach(listener => listener());
}
export function useHomeIntroReady() {
  return useSyncExternalStore(subscribe, () => ready, () => false);
}

/** Give the revealed page two paint opportunities before starting optional work. */
export function deferDecoration(callback: () => void) {
  let cancelled = false, first = 0, second = 0;
  let idle: number | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  first = requestAnimationFrame(() => {
    second = requestAnimationFrame(() => {
      if (cancelled) return;
      const run = () => { if (!cancelled) callback(); };
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(run, { timeout: 1200 });
      else timer = setTimeout(run, 120);
    });
  });
  return () => {
    cancelled = true;cancelAnimationFrame(first);cancelAnimationFrame(second);
    if (idle !== undefined) window.cancelIdleCallback?.(idle);
    if (timer !== undefined) clearTimeout(timer);
  };
}
