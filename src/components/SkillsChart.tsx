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

function paperGrain() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const pixels = ctx.createImageData(96, 96);
  let seed = 1337;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const shade = seed & 256 ? 255 : 45;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = shade;
    pixels.data[i + 3] = (seed >>> 24) >> 1;
  }
  ctx.putImageData(pixels, 0, 0);
  return `url("${canvas.toDataURL()}")`;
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

    element.style.setProperty("--paper-grain", paperGrain());
    const buttons = Array.from(element.querySelectorAll<HTMLButtonElement>("[data-bubble]"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastTime = 0;
    let visible = false;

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
          x: clamp(ratioX * width, radius, width - radius),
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
        body.y = clamp(body.y, radius + 4, height - radius - 4);
        if (!body.homeY) body.homeY = body.y;
        setBubbleSize(body);
        bodies.current.set(key, body);
        place(body);
      });
      element!.dataset.ready = "true";
    }

    function tick(time: number) {
      if (!visible) return;
      frame = requestAnimationFrame(tick);
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.033) : 0;
      lastTime = time;
      if (document.hidden) return;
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
        reshape(body);
        place(body);
      }

      for (const body of bodies.current.values()) {
        if (reducedMotion.matches) continue;
        const speed = Math.hypot(body.vx, body.vy);
        const target = body === drag?.body && drag.moved ? Math.min(.22, speed / 2600) : 0;
        // A little overshoot preserves the feeling of a stretched film on release.
        body.stretchVelocity += ((target - body.stretch) * 155 - body.stretchVelocity * 13) * dt;
        body.stretch = clamp(body.stretch + body.stretchVelocity * dt, -.065, .24);
        if (Math.abs(body.stretch) < .0001 && Math.abs(body.stretchVelocity) < .001) body.stretch = 0;
        reshape(body);
      }
      if (paused.current || reducedMotion.matches) return;
      const { width, height } = size.current;

      const nodes = [...bodies.current];
      const anchored = (key: string, body: BubbleBody) =>
        grab.current?.body === body || splitKey.current === key || focused.current === key;

      // Let rims overlap, but nudge nearby bubbles apart before their labels collide.
      for (let i = 0; i < nodes.length; i++) {
        const [aKey, a] = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const [bKey, b] = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy);
          const overlap = (a.radius + b.radius) * 0.92 - distance;
          if (overlap <= 0 || distance < 0.1) continue;
          const force = overlap * dt * 2.5 / distance;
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
        const edge = body.radius + 12;
        if (body.x > width + edge) body.x = -edge;
        if (body.x < -edge) body.x = width + edge;
        place(body);
      }
    }

    const resize = new ResizeObserver(measure);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      lastTime = 0;
      if (visible) frame = requestAnimationFrame(tick);
    });
    measure();
    resize.observe(element);
    intersection.observe(element);
    return () => {
      resize.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(frame);
      clearTimers();
    };
  }, []);

  useEffect(() => {
    const height = size.current.height;
    for (const category of stageData.categories) {
      const body = bodies.current.get(category.key);
      if (!body || !height) continue;
      body.radius = bubbleRadius(category.current, size.current.width);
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
    setSplit({ key, merging: false });
    timers.current.push(setTimeout(() => merge(key), 4600));
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, key: string) {
    if (event.button !== 0 || !event.isPrimary) return;
    const body = bodies.current.get(key);
    if (!body) return;
    dragged.current = false;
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
    const x = clamp(drag.originX + dx, body.radius / 2, width - body.radius / 2);
    const y = clamp(drag.originY + dy, body.radius + 4, height - body.radius - 4);
    const dt = Math.max(8, event.timeStamp - drag.time) / 1000;
    drag.vx = 0.45 * drag.vx + 0.55 * clamp((x - drag.targetX) / dt, -820, 820);
    drag.vy = 0.45 * drag.vy + 0.55 * clamp((y - drag.targetY) / dt, -570, 570);
    drag.time = event.timeStamp;
    drag.targetX = x;
    drag.targetY = y;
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
  }

  function focusBubble(key: string) {
    focused.current = key;
    const body = bodies.current.get(key);
    if (!body) return;
    body.x = clamp(body.x, body.radius, size.current.width - body.radius);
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
        }}
      >
        <span aria-hidden="true">{motionPaused ? "▷" : "Ⅱ"}</span>
      </button>
    </div>
  );
}
