import { act, fireEvent, render, screen } from "@testing-library/react";
import useWheelRail from "../useWheelRail";

function Rail() { const ref = useWheelRail<HTMLDivElement>(); return <div ref={ref} role="region" tabIndex={0}><button>Play</button></div>; }
let reduce = true;
let callbacks: FrameRequestCallback[];
function setup() {
  render(<Rail />);
  const rail = screen.getByRole("region");
  Object.defineProperties(rail, { scrollWidth: { value: 1800 }, clientWidth: { value: 600 } });
  return rail;
}
function wheel(rail: HTMLElement, values: WheelEventInit) {
  const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, ...values });
  act(() => rail.dispatchEvent(event));
  return event;
}
beforeEach(() => {
  reduce = true; callbacks = [];
  window.matchMedia = jest.fn().mockImplementation(() => ({ matches: reduce }));
  window.requestAnimationFrame = jest.fn(callback => { callbacks.push(callback); return callbacks.length; });
  window.cancelAnimationFrame = jest.fn();
});
it("moves horizontally and releases the page at both rail boundaries", () => {
  const rail = setup();
  expect(wheel(rail, { deltaY: -100 }).defaultPrevented).toBe(false);
  expect(wheel(rail, { deltaY: 250 }).defaultPrevented).toBe(true);
  expect(rail.scrollLeft).toBe(250);
  wheel(rail, { deltaY: 2000 });
  expect(rail.scrollLeft).toBe(1200);
  expect(wheel(rail, { deltaY: 100 }).defaultPrevented).toBe(false);
  wheel(rail, { deltaY: -300 });
  expect(rail.scrollLeft).toBe(900);
});
it("preserves pinch zoom and native horizontal trackpad input; restores snapping for touch", () => {
  const rail = setup();
  expect(wheel(rail, { deltaY: 200, ctrlKey: true }).defaultPrevented).toBe(false);
  expect(wheel(rail, { deltaX: 200, deltaY: 10 }).defaultPrevented).toBe(false);
  expect(rail.scrollLeft).toBe(0);
  wheel(rail, { deltaY: 2, deltaMode: 1 });
  expect(rail.scrollLeft).toBe(48);
  expect(rail.dataset.wheelScrolling).toBe("true");
  fireEvent.pointerDown(rail);
  expect(rail.dataset.wheelScrolling).toBeUndefined();
});
it("accumulates wheel steps smoothly and leaves nested controls' keys alone", () => {
  reduce = false;
  const rail = setup();
  wheel(rail, { deltaY: 160 }); wheel(rail, { deltaY: 160 });
  act(() => { for (let t = 16; callbacks.length && t < 3000; t += 16) { const frame = callbacks.shift()!; frame(t); } });
  expect(rail.scrollLeft).toBe(320);
  const nested = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
  fireEvent(screen.getByRole("button"), nested);
  expect(nested.defaultPrevented).toBe(false);
});
