import {
  Color, CylinderGeometry, DirectionalLight, DoubleSide, Euler, Group, HemisphereLight, InstancedMesh,
  Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Scene, SpotLight, Vector3,
} from "three";
import { car, shell } from "../car";
import { batch, box, floor, light, paint, place, pool, post, radial, surface, texture } from "../model";
import { lightingMap } from "../pavement";
import { bays, columns, pitch } from "./lot";

// What stands in front of the camera. Visitors never see it directly: only the camera's picture and its depth are used.

const span = 40;

function generator(seed: number) {
  let state = seed;
  return () => (state = Math.imul(state, 16807) >>> 0) / 4294967296;
}

function asphalt(night: boolean) {
  const size = 2048;
  const ctx = surface(size, size);
  ctx.fillStyle = night ? "#39445c" : "#77787f";
  ctx.fillRect(0, 0, size, size);
  // Fine stones, and a few repaired strips.
  const random = generator(83);
  for (let i = 0; i < 90_000; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff16" : "#00000020";
    ctx.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2);
  }
  ctx.fillStyle = "#0000001c";
  for (const [x, y, w, h] of [[640, 930, 520, 74], [1180, 700, 60, 420], [470, 1180, 58, 300], [900, 1240, 420, 50]]) ctx.fillRect(x, y, w, h);
  ctx.scale(size / span, size / span);
  ctx.translate(span / 2, span / 2);
  ctx.fillStyle = "#f3f1e8";
  const half = columns * pitch / 2;
  for (const z of [-7.2, 4]) {
    for (let i = 0; i <= columns; i++) ctx.fillRect(-half + i * pitch - 0.06, z - 2.6, 0.12, 5.2);
  }
  for (const [x, way] of [[-6, 1], [5, 1]]) {
    ctx.save();
    ctx.translate(x, -1.6);
    ctx.scale(way, 1);
    ctx.beginPath();
    for (const [a, b] of [[1.5, 0], [0.4, -0.62], [0.4, -0.14], [-1.4, -0.14], [-1.4, 0.14], [0.4, 0.14], [0.4, 0.62]]) ctx.lineTo(a, b);
    ctx.fill();
    ctx.restore();
  }
  // A crossing at the entrance gives the far edge of the picture something to hold on to.
  for (let z = -4; z < 1; z += 0.8) ctx.fillRect(10.8, z, 2.2, 0.42);
  const map = texture(ctx);
  map.anisotropy = 8;
  return map;
}

function van(color: string) {
  const body = new Group();
  const lacquer = paint(color, 0.34, 0.2);
  const dark = paint("#17202e", 0.3, 0.3);
  const stripe = paint("#2c62b4");
  const rubber = paint("#131925");
  const rim = paint("#c7cbd2", 0.31, 0.64);
  shell(body, lacquer, [
    [-2.35, 0.86, 0.36, 2.1], [-2.28, 0.95, 0.22, 2.26], [-1.6, 0.98, 0.2, 2.3], [0.85, 0.98, 0.2, 2.28],
    [1.12, 0.97, 0.2, 2.14], [1.78, 0.96, 0.2, 1.24], [2.2, 0.92, 0.22, 1.06], [2.35, 0.8, 0.32, 0.86],
  ]);
  box(body, dark, 0, 1.72, 1.5, 1.6, 0.98, 0.05, 0.02).rotation.x = -0.63;
  for (const side of [-1, 1]) {
    box(body, dark, side * 0.955, 1.62, 0.55, 0.06, 0.62, 0.95, 0.02);
    box(body, rubber, side * 0.985, 1.05, -0.72, 0.02, 1.7, 0.025);
    box(body, rubber, side * 1.08, 1.34, 1.12, 0.2, 0.3, 0.12, 0.05);
    box(body, light("#fff4cc"), side * 0.68, 0.82, 2.24, 0.34, 0.18, 0.12, 0.04);
    for (const z of [-1.5, 1.55]) {
      post(body, rubber, side * 0.9, 0.36, z, 0.37, 0.24).rotation.z = Math.PI / 2;
      post(body, rim, side * 1.025, 0.36, z, 0.23, 0.025).rotation.z = Math.PI / 2;
    }
  }
  box(body, rubber, 0, 0.42, 2.33, 1.5, 0.22, 0.1, 0.03);
  // The back doors face the camera in the near row.
  const back = -2.35;
  box(body, rubber, 0, 1.24, back, 0.025, 1.72, 0.03);
  box(body, rubber, 0, 0.36, back - 0.02, 1.72, 0.2, 0.14, 0.04);
  box(body, paint("#f0d568"), 0.38, 0.72, back - 0.01, 0.46, 0.13, 0.03);
  for (const side of [-1, 1]) {
    box(body, dark, side * 0.4, 1.66, back + 0.005, 0.6, 0.52, 0.05, 0.05);
    box(body, light("#ff3a28", 0.9), side * 0.84, 1.02, back + 0.06, 0.13, 0.52, 0.12, 0.04);
    box(body, rubber, side * 0.1, 1.14, back - 0.02, 0.05, 0.2, 0.05, 0.02);
    box(body, stripe, side * 0.99, 0.72, -0.2, 0.012, 0.1, 3);
  }
  return body;
}

function sky(night: boolean) {
  const ctx = surface(4, 256);
  const fall = ctx.createLinearGradient(0, 0, 0, 256);
  const steps = night ? ["#0c1434", "#26305f", "#b0675a"] : ["#7fb2df", "#bcd8ec", "#f6ead6"];
  steps.forEach((color, i) => fall.addColorStop([0, 0.22, 0.52][i], color));
  ctx.fillStyle = fall;
  ctx.fillRect(0, 0, 4, 256);
  return texture(ctx);
}

type Tree = [x: number, z: number, height: number, tint: string];

function trees(scene: Scene, list: Tree[]) {
  const groups: Group[] = [];
  const leaves = 1150;
  const random = generator(4021);
  const leaf = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8 });
  const blade = new PlaneGeometry(0.34, 0.2);
  const bark = paint("#6d5546");
  const at = new Vector3();
  const turn = new Quaternion();
  const scale = new Vector3();
  const matrix = new Matrix4();
  const color = new Color();
  const up = new Vector3(0, 1, 0);
  for (const [x, z, height, tint] of list) {
    const group = place(scene, new Group(), x, 0, z);
    const crown = new InstancedMesh(blade, leaf, leaves);
    groups.push(group);
    post(group, bark, 0, height * 0.3, 0, 0.17, height * 0.6, 0.08);
    // Leaves gather in rounded clumps at the ends of the branches, so the crown has holes in it.
    const clumps = Array.from({ length: 11 }, (_, i) => {
      const angle = i * 2.4;
      const reach = (0.35 + 0.65 * random()) * height * 0.27;
      return new Vector3(Math.cos(angle) * reach, height * (0.5 + 0.045 * i), Math.sin(angle) * reach);
    });
    for (const end of clumps.slice(0, 8)) {
      const from = new Vector3(0, end.y * 0.62, 0);
      const branch = new Mesh(new CylinderGeometry(0.025, 0.065, from.distanceTo(end), 6), bark);
      branch.position.copy(from).add(end).multiplyScalar(0.5);
      branch.quaternion.setFromUnitVectors(up, end.clone().sub(from).normalize());
      group.add(branch);
    }
    for (let i = 0; i < leaves; i++) {
      const clump = clumps[i % clumps.length];
      at.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
        .multiplyScalar((0.55 + 0.45 * random()) * height * 0.17).add(clump);
      at.y = clump.y + (at.y - clump.y) * 0.72;
      turn.setFromEuler(new Euler(random() * 6, random() * 6, random() * 6));
      matrix.compose(at, turn, scale.setScalar(0.7 + random() * 0.7));
      crown.setMatrixAt(i, matrix);
      crown.setColorAt(i, color.set(tint).offsetHSL((random() - 0.5) * 0.04, 0, (random() - 0.5) * 0.16));
    }
    crown.castShadow = crown.receiveShadow = true;
    group.add(crown);
  }
  return groups;
}

function terrace(scene: Scene, night: boolean) {
  const group = new Group();
  const wall = paint(night ? "#8b7f86" : "#e8dccb");
  const brick = paint(night ? "#6f5358" : "#c46f4f");
  const trim = paint("#2c4152");
  const pane = night ? light("#ffc878", 1.6) : paint("#35566b", 0.15, 0.4);
  const dim = paint("#2a3d50", 0.2, 0.4);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 6.2;
    const height = [6.4, 7.4, 6.8, 7.8, 6.2, 7.2][i];
    box(group, i % 2 ? wall : brick, x, height / 2, -19, 6.1, height, 5);
    box(group, trim, x, height + 0.12, -18.9, 6.3, 0.26, 5.4);
    for (let row = 0; row < 2; row++) {
      for (const side of [-1.9, 0, 1.9]) {
        const y = 1.55 + row * 2.7;
        box(group, (i * 7 + row * 5 + side * 10) % 3 === 0 ? pane : dim, x + side, y, -16.48, 1.05, 1.6, 0.06);
        box(group, wall, x + side, y - 0.9, -16.4, 1.3, 0.1, 0.28);
        box(group, wall, x + side, y, -16.42, 0.06, 1.6, 0.06);
      }
    }
  }
  batch(group);
  scene.add(group);
  const kerbs = new Group();
  const curb = paint(night ? "#5b667c" : "#d8d2c6");
  box(kerbs, curb, 0, 0.09, -10.35, 34, 0.18, 0.3);
  box(kerbs, curb, 0, 0.07, -12.9, 34, 0.14, 4.9);
  for (let i = 0; i < 24; i++) box(kerbs, trim, (i - 11.5) * 1.05, 0.62, -10.75, 0.05, 1, 0.05);
  for (const y of [0.4, 1.1]) box(kerbs, trim, 0, y, -10.75, 25, 0.05, 0.05);
  for (const { x, z } of bays) box(kerbs, curb, x, 0.08, z + (z < 0 ? -2.15 : 2.15), 1.7, 0.15, 0.2, 0.04);
  for (const x of [-10.6, 10.6]) {
    for (const z of [-4.4, 1.2]) {
      post(kerbs, trim, x, 0.45, z, 0.1, 0.9);
      post(kerbs, light("#ffb35c", night ? 2 : 1), x, 0.72, z, 0.105, 0.12);
    }
  }
  // The pay machine and the barrier at the entrance.
  box(kerbs, trim, 12, 0.8, -4.9, 0.7, 1.6, 0.5, 0.06);
  box(kerbs, light("#bfe8ff", night ? 2 : 0.9), 11.98, 1.18, -4.62, 0.42, 0.3, 0.04);
  box(kerbs, paint("#d9542f"), 13.6, 0.55, 1.2, 0.4, 1.1, 0.4, 0.05);
  for (let i = 0; i < 9; i++) box(kerbs, paint(i % 2 ? "#e9e6df" : "#d9542f"), 13.6, 0.98, 0.8 - i * 0.55, 0.07, 0.12, 0.55);
  batch(kerbs);
  scene.add(kerbs);
  return group;
}

export function street(night: boolean) {
  const scene = new Scene();
  const fade = radial();
  scene.background = sky(night);
  scene.environment = lightingMap(night);
  scene.environmentIntensity = night ? 0.75 : 0.5;
  scene.add(new HemisphereLight(night ? "#8fb0ff" : "#eaf4ff", night ? "#5a4560" : "#b79a84", night ? 1.5 : 1.2));
  const sun = place(scene, new DirectionalLight(night ? "#a9c4ff" : "#fff0d2", night ? 0.9 : 3.2), -13, 15, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 20, bottom: -20, far: 60 });
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.04;

  floor(scene, new MeshStandardMaterial({ map: asphalt(night), roughness: 0.9 }), 0, 0, 0, span, span);
  floor(scene, paint(night ? "#39445c" : "#77787f", 0.9), 0, -0.03, 0, 90, 90);
  // The houses and trees, so that a view from behind can move them out of its way.
  const backdrop = [terrace(scene, night), ...trees(scene, [
    [-12.4, -13, 6.6, "#6f8f45"], [-6.6, -13.4, 5.6, "#8aa24a"], [0.2, -13.1, 7, "#5c8550"],
    [6.4, -13.5, 5.8, "#94a048"], [12.6, -12.8, 6.8, "#648a4c"], [-14.2, -4.6, 5.8, "#5c8550"], [-13.6, 3.4, 5, "#8aa24a"],
    [15.6, -7.4, 6, "#7a9a48"], [14.4, 5.4, 5, "#5c8550"],
  ])];
  const metal = paint("#36475a", 0.5, 0.4);
  for (const x of [-9.4, 0, 9.4]) {
    post(scene, metal, x, 2.7, -10.7, 0.09, 5.4, 0.05);
    box(scene, metal, x, 5.38, -10.1, 0.12, 0.08, 1.4);
    box(scene, light("#ffe1ae", night ? 5 : 1), x, 5.31, -9.55, 0.34, 0.06, 0.62);
    if (!night) continue;
    const lamp = place(scene, new SpotLight("#ffc98a", 190, 24, 1.05, 0.8), x, 5.3, -9.5);
    place(scene, lamp.target, x * 0.9, 0, -5.4);
    const fill = place(scene, new SpotLight("#ffd9ab", 150, 24, 1.1, 0.9), x, 6.5, 9);
    place(scene, fill.target, x * 0.8, 0, 2);
  }
  // None of these is the red or the green that the scene uses for its answers.
  const colors = ["#eab02f", "", "", "#dfe7ea", "#3aa0b8", "#eef1f2", "", "#2f6fc4", "", "#f3f1ea", "", "#cfd8dc", "#8f6fc0", ""];
  bays.forEach(({ kind, x, z }, i) => {
    if (kind === "-") return;
    const vehicle = kind === "v" ? van(colors[i]) : car(colors[i], false, fade, kind === "w");
    if (kind === "v") floor(vehicle, pool(fade, "#0b0c21", 0.9, true), 0, 0.018, 0, 4, 7.6);
    place(scene, vehicle, x, 0, z).rotation.y = z < 0 ? 0 : Math.PI;
  });
  return { scene, backdrop };
}
