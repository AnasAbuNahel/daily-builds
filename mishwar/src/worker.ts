import { plan } from "./route";
import type { Work } from "./work";

self.onmessage = (e: MessageEvent<Work>) => { self.postMessage(plan(e.data.home, e.data.stops, e.data.terms)); };
