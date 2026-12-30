import { useEffect, useRef, useState } from "react";
import type { Carton, Container, Plan } from "./pack";
import { boxOf, SIZES, type Size, type Work } from "./work";

export interface Result { cartons: Carton[]; boxes: Record<Size, Container>; plans: Record<Size, Plan> }
export type Order = Pick<Result, "cartons" | "boxes">;

/** Plans every size in the background, so typing never waits. Returns the last finished result. */
export function usePlans(work: Work): { result: Result | null; busy: boolean } {
  const [state, setState] = useState<{ result: Result; key: string } | null>(null);
  const worker = useRef<Worker | null>(null);
  const { cartons, own, limit } = work;
  // Names don't change a plan.
  const key = JSON.stringify([cartons.map((c) => [c.id, c.l, c.w, c.h, c.kg, c.qty, c.upright, c.top]), own, limit]);
  const latest = useRef(work);
  latest.current = work;
  useEffect(() => {
    const w = latest.current;
    const order: Order = { cartons: w.cartons, boxes: Object.fromEntries(SIZES.map((s) => [s, boxOf(w, s)])) as Order["boxes"] };
    worker.current?.terminate();
    const own = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.current = own;
    own.onmessage = (e: MessageEvent<Result>) => { setState({ result: e.data, key }); own.terminate(); };
    own.postMessage(order);
    return () => own.terminate();
  }, [key]);
  return { result: state?.result ?? null, busy: state?.key !== key };
}
