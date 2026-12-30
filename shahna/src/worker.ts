import { plan } from "./pack";
import type { Order, Result } from "./planner";
import { SIZES } from "./work";

self.onmessage = (e: MessageEvent<Order>) => {
  const { cartons, boxes } = e.data;
  self.postMessage({ cartons, boxes, plans: Object.fromEntries(SIZES.map((s) => [s, plan(cartons, boxes[s])])) } as Result);
};
