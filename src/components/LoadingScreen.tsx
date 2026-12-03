"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LogoDrawing from "./LogoDrawing";

/** One short introduction per document visit; internal navigation stays immediate. */
export default function LoadingScreen() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(false);
      return;
    }
    const started = performance.now();
    let finishTimer: ReturnType<typeof setTimeout>;
    const finish = () => {
      clearTimeout(finishTimer);
      finishTimer = setTimeout(() => setVisible(false), Math.max(0, 1250 - (performance.now() - started)));
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });
    const limit = setTimeout(() => setVisible(false), 2400);
    return () => { clearTimeout(limit); clearTimeout(finishTimer); window.removeEventListener("load", finish); };
  }, []);

  return <AnimatePresence>{visible && <motion.div
    className="logoLoading" data-logo-loading aria-hidden="true"
    initial={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }}
    transition={{ duration: .42, ease: [.22, 1, .36, 1] }}
  ><LogoDrawing /></motion.div>}</AnimatePresence>;
}
