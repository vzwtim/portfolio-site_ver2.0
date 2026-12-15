import { act, render } from "@testing-library/react";
import IngredientSculpture from "../IngredientSculpture";

let mockReady=false;
let mockStart:()=>void=()=>{};
jest.mock("@/lib/homeIntro",()=>({
  useHomeIntroReady:()=>mockReady,
  deferDecoration:(start:()=>void)=>{mockStart=start;return jest.fn();},
}));
jest.mock("next/image",()=>function Preview({src,alt}:{src:string;alt:string}){return <img src={src} alt={alt}/>;});

it("does not request ingredient previews or initialize canvases until the loader and idle gate have cleared",()=>{
  Object.defineProperty(window,"matchMedia",{configurable:true,value:jest.fn(()=>({matches:false,addEventListener:jest.fn(),removeEventListener:jest.fn()}))});
  const context=jest.spyOn(HTMLCanvasElement.prototype,"getContext").mockReturnValue(null);
  const originalIntersection=global.IntersectionObserver,originalResize=global.ResizeObserver;
  global.IntersectionObserver=class {observe=jest.fn();unobserve=jest.fn();disconnect=jest.fn();} as unknown as typeof IntersectionObserver;
  global.ResizeObserver=class {observe=jest.fn();unobserve=jest.fn();disconnect=jest.fn();} as unknown as typeof ResizeObserver;
  const view=render(<section data-motion-section><IngredientSculpture /></section>);
  expect(view.container.querySelectorAll("[data-ingredient]")).toHaveLength(0);
  expect(context).not.toHaveBeenCalled();
  mockReady=true;
  view.rerender(<section data-motion-section><IngredientSculpture /></section>);
  expect(view.container.querySelectorAll("[data-ingredient]")).toHaveLength(0);
  expect(context).not.toHaveBeenCalled();
  act(()=>mockStart());
  expect(view.container.querySelectorAll("[data-ingredient]")).toHaveLength(10);
  expect(context).toHaveBeenCalled();
  view.unmount();context.mockRestore();global.IntersectionObserver=originalIntersection;global.ResizeObserver=originalResize;
});
