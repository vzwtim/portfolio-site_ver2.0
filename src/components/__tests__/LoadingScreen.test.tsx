import { StrictMode } from "react";
import { act, render } from "@testing-library/react";
import LoadingScreen from "../LoadingScreen";
import { completeHomeIntro } from "@/lib/homeIntro";

let mockPathname = "/";
jest.mock("next/navigation", () => ({ usePathname: () => mockPathname }));
jest.mock("../LogoDrawing", () => function Logo() { return <svg data-testid="intro-logo" />; });
jest.mock("@/lib/homeIntro", () => ({ completeHomeIntro: jest.fn() }));

beforeEach(() => {
  jest.useFakeTimers();jest.clearAllMocks();sessionStorage.clear();mockPathname="/";
  Object.defineProperty(window,"matchMedia",{configurable:true,value:jest.fn(()=>({matches:false}))});
});
afterEach(() => { jest.useRealTimers();jest.restoreAllMocks(); });

it("keeps decoration work blocked through the stroke and fade, including Strict Mode, then skips a repeat visit", () => {
  jest.spyOn(document,"readyState","get").mockReturnValue("complete");
  const view=render(<StrictMode><LoadingScreen /></StrictMode>);
  expect(view.container.querySelector("[data-logo-loading]")).toBeInTheDocument();
  expect(completeHomeIntro).not.toHaveBeenCalled();
  act(()=>jest.advanceTimersByTime(2699));
  expect(view.container.querySelector("[data-logo-loading]")).toHaveAttribute("data-leaving","false");
  act(()=>jest.advanceTimersByTime(1));
  expect(view.container.querySelector("[data-logo-loading]")).toHaveAttribute("data-leaving","true");
  expect(completeHomeIntro).not.toHaveBeenCalled();
  act(()=>jest.advanceTimersByTime(500));
  expect(view.container.querySelector("[data-logo-loading]")).toBeNull();
  expect(completeHomeIntro).toHaveBeenCalledTimes(1);
  view.unmount();
  const repeat=render(<LoadingScreen />);
  expect(repeat.container.querySelector("[data-logo-loading]")).toBeNull();
  expect(completeHomeIntro).toHaveBeenCalledTimes(2);
});
it("does not block a direct work-page visit",()=>{
  mockPathname="/works/tokyo-time-warp";
  const view=render(<LoadingScreen />);
  expect(view.container.querySelector("[data-logo-loading]")).toBeNull();
  expect(completeHomeIntro).toHaveBeenCalled();
});
it("allows reduced-motion visits through without a loading animation",()=>{
  (window.matchMedia as jest.Mock).mockReturnValue({matches:true});
  const view=render(<LoadingScreen />);
  expect(view.container.querySelector("[data-logo-loading]")).toBeNull();
  expect(completeHomeIntro).toHaveBeenCalled();
});
