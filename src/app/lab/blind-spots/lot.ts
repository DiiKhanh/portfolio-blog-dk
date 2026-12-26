// The lot, the camera and what the camera can see. Metres, x to the right, y up, the camera's rail at the near edge.
// Free of three.js, so that the flat plan and the 3D scene work from the same answer.

export type Point = { x: number; y: number; z: number };
export type Reading = "free" | "taken" | "unsure";

export const pitch = 2.7;
export const columns = 7;
export const rail = { z: 11.5, reach: 10, low: 2.7, high: 9 };
/** The camera's picture: half its height and half its width, one metre in front of the lens. */
export const frame = { up: 0.52, across: 0.99 };

// Back row first. c: car, w: wagon, v: van, -: free.
const layout = "c--cwv-" + "w-v-vc-";
export const kinds = Array.from(layout);

export const bays = kinds.map((kind, i) => ({
  name: (i < columns ? "A" : "B") + (i % columns + 1),
  kind,
  x: (i % columns - (columns - 1) / 2) * pitch,
  z: i < columns ? -7.2 : 4,
}));

type Box = { bay: number; x: number; z: number; wide: number; long: number; from: number; to: number };

const shapes: Record<string, Omit<Box, "bay" | "x" | "z">[]> = {
  c: [{ wide: 1.9, long: 4.2, from: 0.2, to: 0.98 }, { wide: 1.5, long: 2.3, from: 0.98, to: 1.45 }],
  w: [{ wide: 1.9, long: 4.2, from: 0.2, to: 0.98 }, { wide: 1.55, long: 2.9, from: 0.98, to: 1.64 }],
  v: [{ wide: 1.96, long: 4.7, from: 0.2, to: 2.3 }],
};

export const boxes: Box[] = bays.flatMap(({ kind, x, z }, bay) =>
  (shapes[kind] ?? []).map(shape => ({ bay, x, z, ...shape })));

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the camera hangs and what it points at. Both settings run from 0 to 1. */
export function hang(along: number, height: number) {
  const eye = { x: mix(-rail.reach, rail.reach, along), y: mix(rail.low, rail.high, height), z: rail.z };
  return { eye, aim: { x: eye.x * 0.18, y: 0, z: mix(-4.2, -1.6, height) } };
}

function crosses(eye: Point, to: Point, box: Box) {
  let enter = 0;
  let leave = 1;
  const slabs = [
    [eye.x, to.x, box.x - box.wide / 2, box.x + box.wide / 2],
    [eye.y, to.y, box.from, box.to],
    [eye.z, to.z, box.z - box.long / 2, box.z + box.long / 2],
  ];
  for (const [start, end, low, high] of slabs) {
    const run = end - start || 1e-9;
    const a = (low - start) / run;
    const b = (high - start) / run;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  return enter < leave;
}

function inPicture(eye: Point, aim: Point, to: Point) {
  const ahead = { x: aim.x - eye.x, y: aim.y - eye.y, z: aim.z - eye.z };
  const length = Math.hypot(ahead.x, ahead.y, ahead.z);
  const flat = Math.hypot(ahead.x, ahead.z);
  const d = { x: to.x - eye.x, y: to.y - eye.y, z: to.z - eye.z };
  const depth = (d.x * ahead.x + d.y * ahead.y + d.z * ahead.z) / length;
  const across = (d.z * ahead.x - d.x * ahead.z) / flat;
  const up = (d.y * flat - ahead.y * (d.x * ahead.x + d.z * ahead.z) / flat) / length;
  return depth > 0 && Math.abs(across) < depth * frame.across && Math.abs(up) < depth * frame.up;
}

// A bay is read only when the camera has a clear line to at least half of the space a car would fill.
const enough = 0.5;
const spots = [-0.8, 0, 0.8].flatMap(x => [-1.8, -0.6, 0.6, 1.8].flatMap(z => [0.1, 0.9].map(y => ({ x, y, z }))));

function clear(along: number, height: number, bay: number) {
  const { eye, aim } = hang(along, height);
  const { x, z } = bays[bay];
  const seen = spots.filter(spot => {
    const to = { x: x + spot.x, y: spot.y, z: z + spot.z };
    return inPicture(eye, aim, to) && !boxes.some(box => box.bay !== bay && crosses(eye, to, box));
  });
  return seen.length / spots.length;
}

export function read(along: number, height: number): Reading[] {
  return bays.map(({ kind }, i) => clear(along, height, i) < enough ? "unsure" : kind === "-" ? "free" : "taken");
}

/** The ground a vehicle hides from the camera, as the outline of its shadow with the lens as the lamp. */
export function shadow(eye: Point, box: Box) {
  const points: [number, number][] = [];
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
    const x = box.x + sx * box.wide;
    const z = box.z + sz * box.long;
    const stretch = box.to / (eye.y - box.to);
    points.push([x, z], [x + (x - eye.x) * stretch, z + (z - eye.z) * stretch]);
  }
  return hull(points);
}

function hull(points: [number, number][]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const kept: [number, number][] = [];
    for (const p of list) {
      while (kept.length > 1) {
        const [a, b] = kept.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        kept.pop();
      }
      kept.push(p);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
