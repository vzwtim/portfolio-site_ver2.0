"use client";

import { useEffect, useRef } from "react";

/** Vertical mouse wheels move this rail; native horizontal gestures stay native. */
export default function useWheelRail<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    let frame = 0;
    let target = rail.scrollLeft;
    let last = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { cancelAnimationFrame(frame); frame = 0; last = 0; };
    const tick = (time: number) => {
      const dt = last ? Math.min(time - last, 64) : 16;
      last = time;
      rail.scrollLeft += (target - rail.scrollLeft) * (1 - Math.exp(-dt / 65));
      if (Math.abs(target - rail.scrollLeft) > 1) frame = requestAnimationFrame(tick);
      else { rail.scrollLeft = target; frame = 0; last = 0; }
    };
    const move = (delta: number) => {
      if (!frame) target = rail.scrollLeft;
      // Mandatory snapping would undo small wheel movements on every frame.
      rail.dataset.wheelScrolling = "true";
      target = Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, target + delta));
      if (reduced.matches) { stop(); rail.scrollLeft = target; }
      else if (!frame) frame = requestAnimationFrame(tick);
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) { pointer(); return; }
      if (event.deltaY === 0) return;
      const max = rail.scrollWidth - rail.clientWidth;
      if (max <= 1 || (event.deltaY < 0 && rail.scrollLeft <= 1) || (event.deltaY > 0 && rail.scrollLeft >= max - 1)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? rail.clientWidth : 1;
      move(event.deltaY * unit);
    };
    const pointer = () => { stop(); delete rail.dataset.wheelScrolling; };
    const key = (event: KeyboardEvent) => {
      if (event.target !== rail || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      move(rail.clientWidth * .8 * (event.key === "ArrowRight" ? 1 : -1));
    };
    rail.addEventListener("wheel", wheel, { passive: false });
    rail.addEventListener("pointerdown", pointer);
    rail.addEventListener("keydown", key);
    return () => { stop(); rail.removeEventListener("wheel", wheel); rail.removeEventListener("pointerdown", pointer); rail.removeEventListener("keydown", key); };
  }, []);
  return ref;
}
