import type { ReactElement } from "react";
import { mix, type Look } from "./colors";
import { placed, type Block, type Container, type Load, type Step } from "./pack";

type Point = [number, number];
/** Where a point in the container lands on the drawing. The viewer stands outside the doors, a little to the side and above. */
const at = (x: number, y: number, z: number): Point => [0.9 * x - 0.55 * y, 0.22 * x + 0.36 * y - 0.9 * z];
const path = (...p: Point[]): string => `M${p.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join("L")}`;
const face = (...p: Point[]): string => `${path(...p)}Z`;
const steps = (n: number): number[] => Array.from({ length: n - 1 }, (_, i) => i + 1);

/** A block drawn as its three visible faces, with a line at every carton edge. */
function Solid({ b, look, faded }: { b: Block; look: Look; faded: boolean }): ReactElement {
  const [a, w, h] = [b.a / 10, b.b / 10, b.c / 10], [x, y, z] = [b.x / 10, b.y / 10, b.z / 10];
  const [X, Y, Z] = [x + a * b.nx, y + w * b.ny, z + h * b.nz];
  const fill = faded ? mix(look.fill, "#8796a3", 0.62) : look.fill;
  const lines = [
    ...steps(b.nx).map((i) => path(at(x + a * i, y, Z), at(x + a * i, Y, Z), at(x + a * i, Y, z))),
    ...steps(b.ny).map((i) => path(at(x, y + w * i, Z), at(X, y + w * i, Z), at(X, y + w * i, z))),
    ...steps(b.nz).map((i) => path(at(x, Y, z + h * i), at(X, Y, z + h * i), at(X, y, z + h * i))),
  ].join("");
  const size = Math.min(46, (Z - z) * 0.62, (X - x) * 0.7), [tx, ty] = at((x + X) / 2, Y, (z + Z) / 2);
  const wide = Math.min(46, (Z - z) * 0.62, (Y - y) * 0.7), [dx, dy] = at(X, (y + Y) / 2, (z + Z) / 2);
  return (
    <g stroke={mix(fill, "#000000", 0.45)} strokeWidth="1" strokeLinejoin="round">
      <path fill={mix(fill, "#ffffff", 0.22)} d={face(at(x, y, Z), at(X, y, Z), at(X, Y, Z), at(x, Y, Z))} />
      <path fill={fill} d={face(at(x, Y, z), at(X, Y, z), at(X, Y, Z), at(x, Y, Z))} />
      <path fill={mix(fill, "#000000", 0.17)} d={face(at(X, y, z), at(X, Y, z), at(X, Y, Z), at(X, y, Z))} />
      <path fill="none" d={lines} />
      <g className="letter" fill={faded ? "#1b1b1b" : look.ink} stroke="none">
        {size > 15 && <text fontSize={size} transform={`matrix(.9 .22 0 .9 ${tx.toFixed(1)} ${ty.toFixed(1)})`} dy=".34em">{look.letter}</text>}
        {wide > 15 && <text fontSize={wide} transform={`matrix(.55 -.36 0 .9 ${dx.toFixed(1)} ${dy.toFixed(1)})`} dy=".34em">{look.letter}</text>}
      </g>
    </g>
  );
}

/** The container with its near side and roof left out, loaded up to `upTo` steps. */
export function Drawing({ box, load, upTo, looks, label }: { box: Container; load: Load | null; upTo: number; looks: Map<number, Look>; label: string }): ReactElement {
  const { l: L, w: W, h: H } = box, all = load?.steps ?? [];
  const ribs = Array.from({ length: Math.floor(L / 14) }, (_, i) => (i + 0.5) * 14), backRibs = Array.from({ length: Math.floor(W / 14) }, (_, i) => (i + 0.5) * 14);
  const leaf = W / 2, left = at(0, W, 0)[0] - 14, top = at(0, 0, H)[1] - 14, right = at(L + leaf, 0, 0)[0] + 14, bottom = at(L + leaf, W, 0)[1] + 14;
  const door = (y: number): ReactElement => (
    <g>
      <path className="leaf" d={face(at(L, y, 0), at(L + leaf, y, 0), at(L + leaf, y, H), at(L, y, H))} />
      <path className="bar" d={[0.3, 0.68].map((k) => path(at(L + leaf * k, y, 6), at(L + leaf * k, y, H - 6))).join("")} />
    </g>);
  return (
    <svg className="drawing" viewBox={`${left} ${top} ${right - left} ${bottom - top}`} role="img" aria-label={label}>
      <path className="shade" d={face(at(-12, W + 26, 0), at(L + 12, W + 26, 0), at(L + 12, 0, 0), at(-12, 0, 0))} />
      <path className="floor" d={face(at(0, 0, 0), at(L, 0, 0), at(L, W, 0), at(0, W, 0))} />
      <path className="planks" d={steps(8).map((i) => path(at(0, (W * i) / 8, 0), at(L, (W * i) / 8, 0))).join("")} />
      <path className="back" d={face(at(0, 0, 0), at(0, W, 0), at(0, W, H), at(0, 0, H))} />
      <path className="ribs" d={backRibs.map((y) => path(at(0, y, 0), at(0, y, H))).join("")} />
      <path className="wall" d={face(at(0, 0, 0), at(L, 0, 0), at(L, 0, H), at(0, 0, H))} />
      <path className="ribs" d={ribs.map((x) => path(at(x, 0, 0), at(x, 0, H))).join("")} />
      <path className="frame" d={path(at(0, W, H), at(0, 0, H), at(L, 0, H), at(L, 0, 0))} />
      {door(0)}
      {all.slice(0, upTo).map((s, i) => placed(s).map((b, k) => { const look = looks.get(b.id); return look && <Solid key={`${i}-${k}`} b={b} look={look} faded={upTo < all.length && i < upTo - 1} />; }))}
      <path className="frame" d={`${path(at(0, W, H), at(0, W, 0), at(L, W, 0), at(L, W, H))}${path(at(L, 0, 0), at(L, W, 0))}`} />
      <path className="rail" d={path(at(0, W, H), at(L, W, H), at(L, 0, H))} />
    </svg>
  );
}

/** One wall as the loader sees it from the doors. */
export function Face({ box, step, looks, label }: { box: Container; step: Step; looks: Map<number, Look>; label: string }): ReactElement {
  const { w: W, h: H } = box;
  return (
    <svg className="face" viewBox={`-6 -6 ${W + 12} ${H + 12}`} role="img" aria-label={label}>
      <rect className="inside" width={W} height={H} />
      {step.blocks.map((b, i) => {
        const look = looks.get(b.id);
        if (!look) return null;
        // y grows towards the left hand of someone looking in.
        const [w, h] = [b.b / 10, b.c / 10], [bw, bh] = [w * b.ny, h * b.nz], x = W - b.y / 10 - bw, y = H - b.z / 10 - bh;
        const lines = [...steps(b.ny).map((k) => path([x + w * k, y], [x + w * k, y + bh])), ...steps(b.nz).map((k) => path([x, y + h * k], [x + bw, y + h * k]))].join("");
        const size = Math.min(44, bw * 0.7, bh * 0.7);
        return (
          <g key={i} stroke={mix(look.fill, "#000000", 0.5)} strokeWidth="1.2">
            <rect x={x} y={y} width={bw} height={bh} fill={look.fill} /><path d={lines} />
            <text className="letter" x={x + bw / 2} y={y + bh / 2} dy=".34em" fontSize={size} fill={look.ink} stroke="none">{look.letter}</text>
          </g>);
      })}
      <rect className="frame" x="-3" y="-3" width={W + 6} height={H + 6} />
    </svg>
  );
}
