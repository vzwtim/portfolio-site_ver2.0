"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RADAR_LABEL_SHORT, type StageSkillData } from "@/data/skills";
import styles from "./SkillsChart.module.css";

const shortLabels: Record<string, string> = {
  communication: "伝える力",
  programming: "アプリ制作",
  marketing: "発信・広報",
  pm: "進行管理",
  research: "調査・分析",
  data: "データ分析",
  office: "Office",
};

type BubbleBody = {
  element: HTMLButtonElement;
  x: number;
  y: number;
  homeY: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  stretch: number;
  stretchVelocity: number;
  angle: number;
};

type Grab = {
  body: BubbleBody;
  pointer: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  time: number;
  moved: boolean;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const hues = [335, 254, 186, 43, 161, 222, 28, 308, 171, 221, 43, 337, 159, 255, 32, 188, 305, 217];
const widePositions = [
  [.15, .22], [.26, .41], [.39, .16], [.63, .13], [.76, .36],
  [.13, .57], [.43, .44], [.62, .51], [.89, .56], [.84, .16],
  [.25, .70], [.10, .80], [.53, .74], [.72, .74], [.94, .80],
  [.34, .84], [.68, .90], [.84, .83],
];

function bubbleRadius(level: number, width: number) {
  const progress = (level / 10) ** 1.85;
  const compact = width < 480;
  // Minimum diameter stays >= 68px so even low-level bubbles keep a
  // readable label and a comfortable tap target.
  return Math.round((compact ? 34 : 38) + progress * (compact ? 40 : 71));
}

function setBubbleSize(body: BubbleBody) {
  const diameter = body.radius * 2;
  body.element.style.setProperty("--diameter", `${diameter}px`);
  body.element.style.setProperty("--label-size", `${clamp(diameter * .132, 11, 27)}px`);
}

function reshape(body: BubbleBody) {
  body.element.style.setProperty("--stretch", body.stretch.toFixed(4));
  body.element.style.setProperty("--squeeze", (1 / (1 + body.stretch)).toFixed(4));
  body.element.style.setProperty("--drag-angle", `${body.angle.toFixed(3)}rad`);
}

function place(body: BubbleBody) {
  body.element.style.transform = `translate3d(${body.x.toFixed(2)}px,${body.y.toFixed(2)}px,0)`;
}

export default function SkillsChart({ stageData }: { stageData: StageSkillData }) {
  const reduceMotion = useReducedMotion();
  const field = useRef<HTMLDivElement>(null);
  const bodies = useRef(new Map<string, BubbleBody>());
  const size = useRef({ width: 0, height: 0 });
  const grab = useRef<Grab | null>(null);
  const dragged = useRef(false);
  const paused = useRef(false);
  const wake = useRef<() => void>(() => {});
  const focused = useRef<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [motionPaused, setMotionPaused] = useState(false);
  const [split, setSplit] = useState<{ key: string; merging: boolean } | null>(null);
  const splitKey = useRef<string | null>(null);
  const instructionsId = useId();

  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }

  useEffect(() => {
    const element = field.current;
    if (!element) return;

    const buttons = Array.from(element.querySelectorAll<HTMLButtonElement>("[data-bubble]"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastTime = 0;
    let visible = false;
    let nodes: [string, BubbleBody][] = [];
    let lastCollision = 0;

    function canAnimate() {
      return visible && !document.hidden && !reducedMotion.matches && (
        !paused.current || Boolean(grab.current?.moved) || nodes.some(([, b]) => b.stretch !== 0 || b.stretchVelocity !== 0)
      );
    }
    function schedule() {
      if (!frame && canAnimate()) frame = requestAnimationFrame(tick);
    }
    wake.current = schedule;

    function measure() {
      const width = element!.clientWidth;
      const height = element!.clientHeight;
      if (!width || !height) return;
      const previous = size.current;
      size.current = { width, height };
      const columns = width < 480 ? 3 : width < 760 ? 4 : 5;
      const rows = Math.ceil(buttons.length / columns);
      buttons.forEach((button, index) => {
        const key = button.dataset.bubble!;
        const level = Number(button.dataset.level);
        const radius = bubbleRadius(level, width);
        const [ratioX, ratioY] = (columns === 5 && widePositions[index]) || [
          ((index % columns) + 0.52) / columns + Math.sin(index * 2.37) * 0.085,
          (Math.floor(index / columns) + 0.52) / rows + Math.cos(index * 2.21) * 0.055,
        ];
        const body = bodies.current.get(key) ?? {
          element: button,
          x: clamp(ratioX * width, radius + 8, width - radius - 8),
          y: ratioY * height,
          homeY: 0,
          vx: 0,
          vy: 0,
          radius,
          phase: index * 2.4,
          stretch: 0,
          stretchVelocity: 0,
          angle: 0,
        };
        if (body.homeY && previous.width && previous.height) {
          body.x *= width / previous.width;
          body.y *= height / previous.height;
          body.homeY *= height / previous.height;
        }
        body.radius = radius;
        body.x = clamp(body.x, radius + 8, width - radius - 8);
        body.element.style.opacity = "1";
        body.y = clamp(body.y, radius + 4, height - radius - 4);
        if (!body.homeY) body.homeY = body.y;
        setBubbleSize(body);
        bodies.current.set(key, body);
        place(body);
      });
      nodes = Array.from(bodies.current);
      element!.dataset.ready = "true";
    }

    function tick(time: number) {
      frame = 0;
      if (!canAnimate()) { lastTime = 0; return; }
      // Static, cached skins move on compositor layers. Drift updates at 30fps;
      // an actively dragged bubble still follows the pointer at display speed.
      const interval = grab.current?.moved ? 0 : 1000 / 30;
      if (lastTime && time - lastTime < interval - 1) { schedule(); return; }
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 30;
      lastTime = time;
      const drag = grab.current;
      if (drag?.moved && !reducedMotion.matches) {
        const body = drag.body;
        const dx = drag.targetX - body.x;
        const dy = drag.targetY - body.y;
        // Damped spring: the pointer pulls a soft body instead of snapping its position.
        body.vx += (dx * 190 - body.vx * 24) * dt;
        body.vy += (dy * 190 - body.vy * 24) * dt;
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        if (Math.hypot(dx, dy) > 1.5) body.angle = Math.atan2(dy, dx);
        place(body);
      }

      for (const body of bodies.current.values()) {
        const stretching = body === drag?.body && drag.moved;
        if (!stretching && body.stretch === 0 && body.stretchVelocity === 0) continue;
        const speed = Math.hypot(body.vx, body.vy);
        const target = body === drag?.body && drag.moved ? Math.min(.22, speed / 2600) : 0;
        // A little overshoot preserves the feeling of a stretched film on release.
        body.stretchVelocity += ((target - body.stretch) * 155 - body.stretchVelocity * 13) * dt;
        body.stretch = clamp(body.stretch + body.stretchVelocity * dt, -.065, .24);
        if (Math.abs(body.stretch) < .0001 && Math.abs(body.stretchVelocity) < .001) {
          body.stretch = 0;
          body.stretchVelocity = 0;
        }
        reshape(body);
      }
      if (paused.current) { schedule(); return; }
      const { width, height } = size.current;

      const anchored = (key: string, body: BubbleBody) =>
        grab.current?.body === body || splitKey.current === key || focused.current === key;

      // Let rims overlap, but nudge nearby bubbles apart before their labels collide.
      if (time - lastCollision >= 120) {
        const collisionDt = lastCollision ? Math.min((time - lastCollision) / 1000, .16) : .12;
        lastCollision = time;
        for (let i = 0; i < nodes.length; i++) {
          const [aKey, a] = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const [bKey, b] = nodes[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distance = Math.hypot(dx, dy);
            const overlap = (a.radius + b.radius) * 0.92 - distance;
            if (overlap <= 0 || distance < 0.1) continue;
            const force = overlap * collisionDt * 2.5 / distance;
            if (!anchored(aKey, a)) {
              a.vx -= dx * force;
              a.vy -= dy * force;
            }
            if (!anchored(bKey, b)) {
              b.vx += dx * force;
              b.vy += dy * force;
            }
          }
        }

      }

      for (const [key, body] of nodes) {
        if (anchored(key, body)) continue;
        // A steady current carries the bubbles while drag velocity decays into it.
        const drift = 12 + 7 * Math.sin(body.phase + time / 4200);
        body.vx *= Math.exp(-2.65 * dt);
        body.vy *= Math.exp(-3 * dt);
        body.x += (drift + body.vx) * dt;
        const surface = body.homeY + 26 * Math.sin(time / 1900 + body.phase);
        body.y += ((surface - body.y) * 1.8 + body.vy) * dt;
        body.y = clamp(body.y, body.radius + 4, height - body.radius - 4);
        // Fade out while the complete circle is still inside the field,
        // then reappear from the other side without slipping behind a gutter.
        const left = body.radius + 8;
        const right = Math.max(left, width - body.radius - 8);
        const span = right - left;
        if (span > 0) {
          if (body.x > right) body.x = left + (body.x - left) % span;
          if (body.x < left) body.x = right - (right - body.x) % span;
        } else body.x = width / 2;
        const fadeWidth = Math.min(52, span / 4);
        const fade = fadeWidth > 0 ? clamp(Math.min(body.x - left, right - body.x) / fadeWidth, 0, 1) : 1;
        body.element.style.opacity = (fade * fade * (3 - 2 * fade)).toFixed(3);
        place(body);
      }
      schedule();
    }

    const resize = new ResizeObserver(measure);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      schedule();
    });
    const motionChange = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      if (reducedMotion.matches) {
        for (const [, body] of nodes) {
          body.stretch = body.stretchVelocity = 0;
          body.element.style.opacity = "1";
          reshape(body);
        }
      }
      schedule();
    };
    document.addEventListener("visibilitychange", motionChange);
    reducedMotion.addEventListener("change", motionChange);
    measure();
    resize.observe(element);
    intersection.observe(element);
    return () => {
      resize.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", motionChange);
      reducedMotion.removeEventListener("change", motionChange);
      wake.current = () => {};
      clearTimers();
    };
  }, []);

  useEffect(() => {
    const height = size.current.height;
    for (const category of stageData.categories) {
      const body = bodies.current.get(category.key);
      if (!body || !height) continue;
      body.radius = bubbleRadius(category.current, size.current.width);
      body.x = clamp(body.x, body.radius + 8, size.current.width - body.radius - 8);
      body.element.style.opacity = "1";
      setBubbleSize(body);
      body.y = clamp(body.y, body.radius + 4, height - body.radius - 4);
      place(body);
    }
  }, [stageData]);

  function merge(key: string) {
    clearTimers();
    setSplit({ key, merging: true });
    timers.current.push(setTimeout(() => {
      splitKey.current = null;
      setSplit(null);
    }, 760));
  }

  function toggleSplit(key: string) {
    if (splitKey.current === key && !split?.merging) {
      merge(key);
      return;
    }
    clearTimers();
    splitKey.current = key;
    const body = bodies.current.get(key);
    if (body) {
      body.x = clamp(body.x, body.radius + 8, size.current.width - body.radius - 8);
      body.element.style.opacity = "1";
      place(body);
    }
    setSplit({ key, merging: false });
    timers.current.push(setTimeout(() => merge(key), 4600));
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, key: string) {
    if (event.button !== 0 || !event.isPrimary) return;
    const body = bodies.current.get(key);
    if (!body) return;
    dragged.current = false;
    body.element.style.opacity = "1";
    grab.current = {
      body, pointer: event.pointerId,
      startX: event.clientX, startY: event.clientY,
      originX: body.x, originY: body.y,
      time: event.timeStamp, moved: false, vx: 0, vy: 0,
      targetX: body.x, targetY: body.y,
    };
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = grab.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    if (!drag.moved) {
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "true";
      drag.moved = true;
    }
    const { width, height } = size.current;
    const { body } = drag;
    const x = clamp(drag.originX + dx, body.radius + 8, width - body.radius - 8);
    const y = clamp(drag.originY + dy, body.radius + 4, height - body.radius - 4);
    const dt = Math.max(8, event.timeStamp - drag.time) / 1000;
    drag.vx = 0.45 * drag.vx + 0.55 * clamp((x - drag.targetX) / dt, -820, 820);
    drag.vy = 0.45 * drag.vy + 0.55 * clamp((y - drag.targetY) / dt, -570, 570);
    drag.time = event.timeStamp;
    drag.targetX = x;
    drag.targetY = y;
    wake.current();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      body.x = x;
      body.y = y;
      place(body);
    }
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const drag = grab.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    grab.current = null;
    if (!drag.moved) return;
    dragged.current = true;
    delete event.currentTarget.dataset.dragging;
    drag.body.homeY = drag.targetY;
    const recent = !cancelled && event.timeStamp - drag.time < 100;
    drag.body.vx = recent ? (drag.vx * .36 + (drag.targetX - drag.body.x) * 6) : 0;
    drag.body.vy = recent ? (drag.vy * .37 + (drag.targetY - drag.body.y) * 6) : 0;
    wake.current();
  }

  function focusBubble(key: string) {
    focused.current = key;
    const body = bodies.current.get(key);
    if (!body) return;
    body.x = clamp(body.x, body.radius + 8, size.current.width - body.radius - 8);
    body.element.style.opacity = "1";
    place(body);
  }

  const activeCategory = stageData.categories.find((category) => category.key === split?.key);
  const tools = stageData.tools.filter((tool) => tool.cat === activeCategory?.label);
  const activeBody = split && bodies.current.get(split.key);
  const { width, height } = size.current;
  const narrow = width < 480;
  const step = narrow ? 84 : 116;
  const spread = step * (tools.length > 2 ? 1.46 : 0.98);
  const centerX = activeBody ? clamp(activeBody.x, spread, width - spread) : 0;
  const centerY = activeBody ? clamp(activeBody.y, spread, height - spread) : 0;

  return (
    <div className={styles.scene}>
      <span id={instructionsId} className="sr-only">泡を選ぶと関連するスキルが表示されます。</span>
      <div ref={field} className={styles.field} role="group" aria-label="スキル" aria-describedby={instructionsId}>
        <div className={styles.pigment} aria-hidden="true" />
        {stageData.categories.map((category, index) => {
          const active = category.key === split?.key;
          const label = shortLabels[category.key] ?? RADAR_LABEL_SHORT[category.label] ?? category.label;
          return (
            <div className={styles.node} key={category.key} data-active={active || undefined}>
              <button
                type="button"
                data-bubble={category.key}
                data-level={category.current}
                data-emphasis={category.current >= 8 ? "main" : category.current >= 5 ? "support" : "light"}
                aria-label={`${category.label}、${category.current} / 10`}
                aria-expanded={active && !split?.merging}
                className={styles.bubble}
                style={{ "--tone": hues[index % hues.length], "--rim": `${index * 67}deg` } as CSSProperties}
                onPointerDown={(event) => startDrag(event, category.key)}
                onPointerMove={moveDrag}
                onPointerLeave={() => { if (grab.current && !grab.current.moved) grab.current = null; }}
                onPointerUp={endDrag}
                onPointerCancel={(event) => endDrag(event, true)}
                onLostPointerCapture={(event) => endDrag(event, true)}
                onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) focusBubble(category.key); }}
                onBlur={() => { focused.current = null; }}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && active && !split?.merging) merge(category.key);
                }}
                onClick={(event) => {
                  if (event.detail === 0 || !dragged.current) toggleSplit(category.key);
                }}
              >
                <span className={styles.orb} data-split={active && !split?.merging || undefined}>
                  <i className={styles.skin} aria-hidden="true" />
                  <span data-latin={/^[A-Za-z]+$/.test(label) || undefined}>{label}</span>
                </span>
                {active && activeBody && (
                  <span className={styles.children} data-merging={split?.merging || undefined} aria-hidden="true">
                    {tools.map((tool, toolIndex) => {
                      const angle = -Math.PI / 2 + (2 * Math.PI * toolIndex) / tools.length;
                      const orbit = step * (tools.length > 2 ? 0.98 : 0.49);
                      const x = centerX - activeBody.x + Math.cos(angle + (tools.length === 2 ? Math.PI / 2 : 0)) * orbit;
                      const y = centerY - activeBody.y + Math.sin(angle + (tools.length === 2 ? Math.PI / 2 : 0)) * orbit;
                      return (
                        <motion.span
                          key={tool.label}
                          className={`${styles.orb} ${styles.child}`}
                          initial={reduceMotion ? false : { x: 0, y: 0, scale: .12, opacity: 0 }}
                          animate={split?.merging ? { x: 0, y: 0, scale: .12, opacity: 0 } : { x, y, scale: 1, opacity: 1 }}
                          transition={reduceMotion ? { duration: 0 } : {
                            type: "spring", stiffness: split?.merging ? 145 : 185,
                            damping: split?.merging ? 21 : 17, mass: .8,
                            delay: toolIndex * .045,
                            opacity: { duration: .2, delay: split?.merging ? .18 : toolIndex * .045 },
                          }}
                          style={{ "--x": `${x}px`, "--y": `${y}px`, "--child-size": `${(narrow ? 67 : 87) + 3.5 * tool.level}px` } as CSSProperties}
                        >
                          <i className={styles.skin} aria-hidden="true" />
                          <span>{tool.label}</span>
                        </motion.span>
                      );
                    })}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {split && !split.merging ? tools.map((tool) => tool.label).join("、") : ""}
      </p>
      <button
        type="button"
        className={styles.motionToggle}
        aria-label="泡の動きを一時停止"
        aria-pressed={motionPaused}
        onClick={() => {
          paused.current = !paused.current;
          setMotionPaused(paused.current);
          wake.current();
        }}
      >
        <span aria-hidden="true">{motionPaused ? "▷" : "Ⅱ"}</span>
      </button>
    </div>
  );
}
