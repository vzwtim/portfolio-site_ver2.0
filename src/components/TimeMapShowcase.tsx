"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./TimeMapShowcase.module.css";

const features = [
  { id: "time", title: "時間地図", en: "TIME / DISTANCE", copy: "距離を、時間で読みかえる。", image: "time", href: "https://tokyo-time-map.babachan.workers.dev/", path: "M18 82 Q54 12 102 58 T186 26", icon: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l4 2" },
  { id: "living", title: "住む駅", en: "HOME / BALANCE", copy: "通勤と家賃に、ちょうどいい駅。", image: "living", href: "https://tokyo-time-map.babachan.workers.dev/#living", path: "M16 28 L70 72 L114 30 L184 62", icon: "M3 11l9-8 9 8M6 9v12h12V9M10 21v-7h4v7" },
  { id: "meeting", title: "飲む駅", en: "MEET / IN BETWEEN", copy: "みんなの間に、集まる場所を。", image: "meeting", href: "https://tokyo-time-map.babachan.workers.dev/?nomu=35%2C90#meeting", path: "M12 20Q50 20 100 54M18 90Q64 88 100 54M190 24Q140 22 100 54", icon: "M5 3h14l-7 10L5 3M12 13v8M8 21h8" },
  { id: "roads", title: "旧街道", en: "ROADS / MEMORY", copy: "宿場をたどり、旅をひらく。", image: "roads", href: "https://tokyo-time-map.babachan.workers.dev/#roads", path: "M16 88L54 70L72 38L114 52L144 18L190 28", icon: "M5 20l6-9-4-7M11 11l8-7M11 11l8 9M4 20h3M18 20h3" },
];

export default function TimeMapShowcase({ expanded = false }: { expanded?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setReady(true); observer.disconnect(); }
    }, { threshold: .15 });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={root} className={styles.showcase} data-expanded={expanded || undefined} data-map-showcase data-ready={ready || undefined} data-active={active ?? undefined} onPointerLeave={() => setActive(null)}>
    <div className={styles.grid} role="group" aria-label="時間地図の4つの機能">
      {features.map((feature, index) => <Link key={feature.id} href={feature.href} target="_blank" rel="noopener noreferrer" className={styles.panel} data-feature={feature.id}
        onPointerEnter={event => { if (event.pointerType === "mouse") setActive(feature.id); }}
        onFocus={() => setActive(feature.id)} onBlur={() => setActive(null)}
        aria-label={`${feature.title}：${feature.copy} 別タブで開く`} style={{ "--delay": `${index * 90}ms` } as React.CSSProperties}>
        <Image src={`/images/portfolio/atlas/${feature.image}.jpg`} alt="" fill sizes={expanded ? "(max-width: 1023px) 48vw, 40vw" : "(max-width: 600px) 48vw, 300px"} quality={90} className={styles.screen} />
        <div className={styles.wash} />
        <svg className={styles.route} viewBox="0 0 200 110" fill="none" aria-hidden="true"><path d={feature.path} pathLength="1" /><circle cx={feature.id === "meeting" ? 100 : 114} cy={feature.id === "meeting" ? 54 : 52} r="4" /></svg>
        <span className={styles.symbol} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d={feature.icon} /></svg></span>
        <span className={styles.caption}><span className={styles.english}>{feature.en}</span><strong>{feature.title}</strong><span className={styles.copy}>{feature.copy}</span></span>
        <span className={styles.open} aria-hidden="true">開く</span>
      </Link>)}
    </div>
    <span className={styles.junction} aria-hidden="true"><i /></span>
  </div>;
}
