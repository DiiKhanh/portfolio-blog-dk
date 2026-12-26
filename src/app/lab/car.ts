import {
  BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Mesh,
  MeshPhysicalMaterial, TubeGeometry, Vector3, type Material, type Texture,
} from "three";
import { batch, box, floor, halo, light, paint, pool, post } from "./model";

// Each section gives depth, half-width, sill and crown. The car faces +Z.
type Section = [number, number, number, number];

export function shell(parent: Group, material: Material, profile: Section[], glass = false) {
  const positions: number[] = [];
  const triangles: number[] = [];
  const slices = 32;
  profile.forEach(([z, width, low, high], row) => {
    for (let i = 0; i < slices; i++) {
      const angle = 2 * Math.PI * i / slices;
      const u = Math.cos(angle);
      const v = Math.sin(angle);
      const h = (1 + Math.sign(v) * Math.pow(Math.abs(v), 0.42)) / 2;
      const x = Math.sign(u) * Math.pow(Math.abs(u), 0.52) * width;
      positions.push(x * (glass ? 1 - h * 0.19 : 1), low + h * (high - low), z);
      if (row === 0) continue;
      const a = (row - 1) * slices + i;
      const b = (row - 1) * slices + (i + 1) % slices;
      triangles.push(a, b, a + slices, b, b + slices, a + slices);
    }
  });
  const last = (profile.length - 1) * slices;
  for (let i = 1; i < slices - 1; i++) {
    triangles.push(0, i + 1, i, last, last + i, last + i + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

export function car(color: string, night: boolean, fade: Texture, wagon: boolean) {
  const body = new Group();
  const lacquer = new MeshPhysicalMaterial({
    color, roughness: 0.24, metalness: 0.36, clearcoat: 1, clearcoatRoughness: 0.13,
  });
  const glass = paint("#20364d", 0.18, 0.55);
  const rubber = paint("#131925");
  const rim = paint("#c7cbd2", 0.31, 0.64);
  const head = light(night ? "#c5eeff" : "#fff4cc", night ? 3 : 1);
  const tail = light("#ff3124", night ? 2 : 0.87);
  shell(body, lacquer, [
    [-2.15, 0.72, 0.33, 0.85], [-2.07, 0.89, 0.22, 0.97],
    [-1.8, 0.98, 0.19, 1.02], [-1.38, 1, 0.18, 1.03],
    [-0.7, 0.95, 0.18, 0.98], [0.42, 0.95, 0.18, 0.94],
    [1.3, 0.99, 0.18, 0.91], [1.85, 0.94, 0.19, 0.81],
    [2.09, 0.81, 0.23, 0.72], [2.17, 0.62, 0.34, 0.62],
  ]);
  const rear = wagon ? -1.51 : -0.97;
  const roof = wagon ? 1.64 : 1.45;
  shell(body, glass, [
    [-1.91, 0.77, 0.9, 1.02], [rear, 0.91, 0.92, roof - 0.07],
    [rear + 0.25, 0.91, 0.9, roof], [0.18, 0.9, 0.89, roof],
    [0.48, 0.89, 0.88, roof - 0.09], [1.15, 0.83, 0.86, 0.94],
  ], true);
  shell(body, lacquer, [
    [rear - 0.08, 0.57, roof - 0.12, roof - 0.065],
    [rear + 0.16, 0.69, roof - 0.085, roof + 0.03],
    [0.14, 0.69, roof - 0.065, roof + 0.04], [0.42, 0.6, roof - 0.1, roof - 0.035],
  ]);
  for (const side of [-1, 1]) {
    const rail = new CatmullRomCurve3([
      new Vector3(0.83 * side, 1, -1.86), new Vector3(0.68 * side, roof - 0.04, rear),
      new Vector3(0.68 * side, roof, 0.16), new Vector3(0.82 * side, 0.91, 1.14),
    ]);
    body.add(new Mesh(new TubeGeometry(rail, 24, 0.044, 6), lacquer));
    box(body, rubber, 0.82 * side, (roof + 0.96) / 2, -0.27, 0.06, roof - 0.94, 0.1).rotation.z = 0.29 * side;
    box(body, lacquer, side * 1.01, 0.99, 0.78, 0.26, 0.13, 0.22, 0.06);
    box(body, rubber, side * 0.93, 0.24, 0, 0.075, 0.12, 2.1);
    for (const z of [-0.95, 0.03]) box(body, rim, side * 0.96, 0.8, z, 0.04, 0.035, 0.2);
    for (const z of [-1.38, 1.33]) {
      post(body, rubber, side * 0.9, 0.36, z, 0.37, 0.26).rotation.z = Math.PI / 2;
      post(body, rim, side * 1.035, 0.36, z, 0.245, 0.025).rotation.z = Math.PI / 2;
      post(body, rubber, side * 1.05, 0.36, z, 0.202, 0.025).rotation.z = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        box(body, rim, side * 1.07, 0.36, z, 0.016, 0.39, 0.04).rotation.x = i * Math.PI / 3;
      }
    }
    box(body, rubber, side * 0.64, 0.655, 2.043, 0.52, 0.146, 0.165, 0.045).rotation.y = side * 0.38;
    box(body, head, side * 0.64, 0.655, 2.067, 0.44, 0.095, 0.16, 0.04).rotation.y = side * 0.38;
    box(body, tail, side * 0.57, 0.73, -2.135, 0.53, 0.11, 0.12, 0.045).rotation.y = -side * 0.18;
    if (night) {
      halo(body, fade, "#87cdff", side * 0.66, 0.67, 2.18, 2.05);
      halo(body, fade, "#ff3014", side * 0.6, 0.74, -2.23, 1.94);
      floor(body, pool(fade, "#7dc7ff", 0.6), side * 0.66, 0.022, 3.7, 2.2, 5);
      floor(body, pool(fade, "#ff3115", 0.65), side * 0.6, 0.02, -2.65, 1.7, 2.8);
    }
  }
  if (wagon) {
    for (const side of [-1, 1]) box(body, rubber, side * 0.5, roof + 0.05, -0.57, 0.046, 0.067, 1.35, 0.022);
  } else {
    box(body, glass, 0, roof + 0.039, -0.23, 1.03, 0.018, 0.63, 0.009);
  }
  box(body, rubber, 0, 0.41, 2.153, 1.24, 0.19, 0.065, 0.026);
  box(body, rubber, 0, 0.3, -2.09, 1.61, 0.13, 0.11, 0.05);
  box(body, rim, 0, 0.58, -2.16, 0.46, 0.14, 0.03);
  const shadow = pool(fade, "#0b0c21", 0.95, true);
  floor(body, shadow, 0, 0.018, 0, 4, 7.5);
  floor(body, shadow, 0, 0.016, 0, 3.1, 6);
  batch(body);
  return body;
}
