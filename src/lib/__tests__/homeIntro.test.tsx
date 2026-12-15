import { act, render, screen } from "@testing-library/react";
import { completeHomeIntro, deferDecoration, useHomeIntroReady } from "../homeIntro";

it("releases subscribed decorations only when the intro explicitly completes",()=>{
  function Consumer(){return <span>{useHomeIntroReady()?"ready":"waiting"}</span>;}
  render(<Consumer />);expect(screen.getByText("waiting")).toBeInTheDocument();
  act(()=>completeHomeIntro());expect(screen.getByText("ready")).toBeInTheDocument();
  act(()=>completeHomeIntro());expect(screen.getByText("ready")).toBeInTheDocument();
});
it("gives the page two animation frames and an idle slot before optional work",()=>{
  const frames:FrameRequestCallback[]=[],idle:IdleRequestCallback[]=[];
  jest.spyOn(window,"requestAnimationFrame").mockImplementation(cb=>{frames.push(cb);return frames.length;});
  jest.spyOn(window,"cancelAnimationFrame").mockImplementation(()=>{});
  Object.defineProperty(window,"requestIdleCallback",{configurable:true,value:jest.fn(cb=>{idle.push(cb);return 1;})});
  Object.defineProperty(window,"cancelIdleCallback",{configurable:true,value:jest.fn()});
  const work=jest.fn(),cancel=deferDecoration(work);
  cancel();
  const stop=deferDecoration(work);
  frames.shift()!(0);frames.shift()!(0);expect(work).not.toHaveBeenCalled();
  while(frames.length)frames.shift()!(16);
  expect(work).not.toHaveBeenCalled();
  idle.shift()!({didTimeout:false,timeRemaining:()=>20});expect(work).toHaveBeenCalledTimes(1);
  stop();jest.restoreAllMocks();delete (window as Partial<Window>).requestIdleCallback;delete (window as Partial<Window>).cancelIdleCallback;
});
