import { useEffect, useRef, useState } from "react";
import type { Plan } from "./route";
import type { Work } from "./work";

/** A finished plan with the stops and settings it was made from. */
export interface Result { work: Work; plan: Plan }

/** Plans in the background, so typing never waits. Returns the last finished result. */
export function usePlan(work: Work): { result: Result | null; busy: boolean } {
  const [state, setState] = useState<{ result: Result; key: string } | null>(null);
  // Names don't change a plan.
  const key = JSON.stringify([work.home.lat, work.home.lng, work.stops.map((s) => [s.id, s.lat, s.lng, s.from, s.to]), work.terms]);
  const latest = useRef(work);
  latest.current = work;
  useEffect(() => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }), asked = latest.current;
    worker.onmessage = (e: MessageEvent<Plan>) => { setState({ result: { work: asked, plan: e.data }, key }); worker.terminate(); };
    worker.postMessage(asked);
    return () => worker.terminate();
  }, [key]);
  return { result: state?.result ?? null, busy: state?.key !== key };
}
