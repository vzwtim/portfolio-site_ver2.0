"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import LogoDrawing from "./LogoDrawing";

let introduced = false;
const INTRO_KEY = "portfolio-home-intro-v2";

/** Introduce the first home visit in this tab; work pages never show a loader. */
export default function LoadingScreen() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const enteredOnHome = useRef(pathname === "/");
  const startedHere = useRef(false);

  useEffect(() => {
    if (!enteredOnHome.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (introduced && !startedHere.current) return;
    try {
      if (sessionStorage.getItem(INTRO_KEY) && !startedHere.current) return;
      sessionStorage.setItem(INTRO_KEY, "seen");
    } catch { /* The in-memory flag also works when browser storage is disabled. */ }
    introduced = true;
    startedHere.current = true;
    setVisible(true);

    const started = performance.now();
    let finishTimer: ReturnType<typeof setTimeout>;
    const finish = () => {
      clearTimeout(finishTimer);
      finishTimer = setTimeout(() => setVisible(false), Math.max(0, 2700 - (performance.now() - started)));
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });
    const limit = setTimeout(() => setVisible(false), 4200);
    return () => { clearTimeout(limit); clearTimeout(finishTimer); window.removeEventListener("load", finish); };
  }, []);

  if (pathname !== "/") return null;
  return <AnimatePresence>{visible && <motion.div
    className="logoLoading" data-logo-loading aria-hidden="true"
    initial={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }}
    transition={{ duration: .8, ease: [.22, 1, .36, 1] }}
  ><LogoDrawing /></motion.div>}</AnimatePresence>;
}
