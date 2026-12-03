"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

export default function SiteMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const preference = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let dispose = () => {};
    const setup = () => {
      dispose();
      if (!preference.matches) return;
      const lenis = new Lenis({
        autoRaf: true, lerp: .075, wheelMultiplier: .95,
        smoothWheel: true, syncTouch: false, anchors: { offset: -32 },
        prevent: node => node.tagName === "TEXTAREA" || node.tagName === "SELECT" ||
          node.hasAttribute("data-horizontal-scroll") || node.getAttribute("role") === "dialog",
      });
      const lock = () => {
        if (document.body.style.overflow === "hidden") lenis.stop();
        else lenis.start();
      };
      const observer = new MutationObserver(lock);
      observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });
      lock();
      dispose = () => { observer.disconnect(); lenis.destroy(); };
    };
    setup();
    preference.addEventListener("change", setup);
    return () => { dispose(); preference.removeEventListener("change", setup); };
  }, [pathname]);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pressed = new Map<number, HTMLElement>();
    const animations = new Map<HTMLElement, Animation>();
    const play = (element: HTMLElement, frames: Keyframe[], duration: number, hold = false) => {
      animations.get(element)?.cancel();
      const animation = element.animate(frames, { duration, fill: "forwards", easing: "linear" });
      animations.set(element, animation);
      void animation.finished.then(() => {
        if (!hold && animations.get(element) === animation) {
          animation.cancel(); animations.delete(element);
          delete element.dataset.pressing;
        }
      }).catch(() => {});
    };
    const down = (event: globalThis.PointerEvent) => {
      if (preference.matches || event.button !== 0 || typeof Element.prototype.animate !== "function") return;
      const element = event.target instanceof Element ? event.target.closest<HTMLElement>("button, a") : null;
      if (!element || element.hasAttribute("data-bubble")) return;
      pressed.set(event.pointerId, element);
      element.dataset.pressing = "true";
      const card = element.hasAttribute("data-project-image") || element.querySelector("[data-project-image]");
      play(element, [{ scale: "1" }, { scale: card ? ".987 .98" : "1.015 .955" }], 95, true);
    };
    const up = (event: globalThis.PointerEvent) => {
      const element = pressed.get(event.pointerId);
      if (!element) return;
      pressed.delete(event.pointerId);
      const current = getComputedStyle(element).scale.split(" ").map(Number);
      const x = Number.isFinite(current[0]) ? current[0] : 1;
      const y = Number.isFinite(current[1]) ? (current[1] ?? x) : x;
      // Sample a damped spring so the release has a small, diminishing overshoot.
      const frames = Array.from({ length: 31 }, (_, index) => {
        const t = index / 30;
        const response = Math.exp(-7 * t) * Math.cos(10 * t);
        return { scale: `${1 + (x - 1) * response} ${1 + (y - 1) * response}`, offset: t };
      });
      frames[30] = { scale: "1 1", offset: 1 };
      play(element, frames, 420);
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", up, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", up, true);
      animations.forEach((animation, element) => { animation.cancel(); delete element.dataset.pressing; });
    };
  }, []);
  return null;
}
