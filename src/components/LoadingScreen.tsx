"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import LogoDrawing from "./LogoDrawing";
import { completeHomeIntro } from "@/lib/homeIntro";

let introduced = false;
const INTRO_KEY = "portfolio-home-intro-v2";

/** One logo intro per tab. CSS owns the fade; decorations start after it ends. */
export default function LoadingScreen() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"off" | "drawing" | "leaving">("off");
  const enteredOnHome = useRef(pathname === "/");
  const startedHere = useRef(false);
  const finishNow = useRef(() => {});

  useEffect(() => {
    const skip = () => { setPhase("off");completeHomeIntro(); };
    if (!enteredOnHome.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { skip();return; }
    if (introduced && !startedHere.current) { skip();return; }
    try {
      if (sessionStorage.getItem(INTRO_KEY) && !startedHere.current) { skip();return; }
      sessionStorage.setItem(INTRO_KEY, "seen");
    } catch { /* The in-memory flag also works with browser storage disabled. */ }
    introduced = true;startedHere.current = true;setPhase("drawing");
    const started = performance.now();
    let disposed = false, leaving = false;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    let limit: ReturnType<typeof setTimeout> | undefined;
    const clear = () => { clearTimeout(finishTimer);clearTimeout(exitTimer);clearTimeout(limit);window.removeEventListener("load", loaded); };
    const finish = () => { if (disposed) return;clear();setPhase("off");completeHomeIntro(); };
    const exit = () => {
      if (disposed || leaving) return;
      leaving = true;clearTimeout(finishTimer);clearTimeout(limit);
      setPhase("leaving");exitTimer = setTimeout(finish, 500);
    };
    const loaded = () => {
      if (disposed || leaving) return;
      clearTimeout(finishTimer);
      finishTimer = setTimeout(exit, Math.max(0, 2700 - (performance.now() - started)));
    };
    finishNow.current = finish;
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    limit = setTimeout(exit, 4200);
    return () => { disposed = true;clear(); };
  }, []);

  useEffect(() => { if (pathname !== "/") { finishNow.current();completeHomeIntro(); } }, [pathname]);

  if (pathname !== "/" || phase === "off") return null;
  return <div className="logoLoading" data-logo-loading data-leaving={phase === "leaving"} aria-hidden="true"><LogoDrawing /></div>;
}
