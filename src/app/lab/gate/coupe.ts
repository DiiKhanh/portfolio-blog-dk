import {
  BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh,
  MeshPhysicalMaterial, PlaneGeometry, TubeGeometry, Vector3,
  type Material, type Texture,
} from "three";
import { batch, box, floor, halo, light, paint, place, pool } from "../model";

const axles = [-1.34, 1.34];
const hub = 0.36;
const arch = 0.405;

function trim(parent: Group, material: Material, radius: number, points: Vector3[]) {
  const path = new CatmullRomCurve3(points);
  parent.add(new Mesh(new TubeGeometry(path, 32, radius, 8), material));
}

type Panel = (across: number, up: number) => Vector3;

function panel(parent: Group, material: Material, point: Panel) {
  const geometry = new PlaneGeometry(2, 1, 28, 12);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const p = point(vertices.getX(i), vertices.getY(i) + 0.5);
    vertices.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

function roundedRim(radius: number, thickness: number, half = false) {
  const arc = half ? Math.PI : 2 * Math.PI;
  const points = Array.from({ length: half ? 13 : 24 }, (_, i) => {
    const a = i * Math.PI / 12;
    return new Vector3(radius * Math.cos(a), radius * Math.sin(a), 0);
  });
  return new TubeGeometry(new CatmullRomCurve3(points, !half), Math.round(arc * 12), thickness, 12, !half);
}

function flanks() {
  // Sweep the sill up and over each wheel. The continuous shoulder catches
  // the sky, while the inset lower edge shades the wheel wells.
  const vertices: number[] = [];
  const faces: number[] = [];
  const sill = 0.176;
  function section(z: number, base: number, width = 0.958) {
    const side = [
      [width - 0.055, base], [width - 0.012, base], [width, base + 0.014],
      [width, 0.798], [width - 0.008, 0.82], [width - 0.03, 0.831],
    ];
    const profile = [...side.map(([x, y]) => [-x, y]), ...side.reverse()];
    const count = profile.length;
    for (let i = 0; i < count; i++) {
      const n = vertices.length / 3;
      vertices.push(...profile[i], z);
      if (n >= count) {
        const next = i === count - 1 ? n - i : n + 1;
        faces.push(n - count, n, next - count, next - count, n, next);
      }
    }
  }
  section(-2.08, sill + 0.04, 0.841);
  section(-2.055, sill, 0.922);
  section(-1.97, sill);
  for (const z of axles) {
    section(z - arch, sill);
    for (let i = 0; i <= 40; i++) {
      const a = Math.PI * i / 40;
      section(z - arch * Math.cos(a), hub + arch * Math.sin(a));
    }
    section(z + arch, sill);
  }
  section(1.94, sill);
  section(2.048, sill, 0.946);
  section(2.084, sill + 0.01, 0.904);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function coachwork(body: Group, lacquer: Material, trimBlack: Material) {
  const shell = new Mesh(flanks(), lacquer);
  box(body, lacquer, 0, 0.505, -2.021, 1.771, 0.64, 0.15, 0.073);
  box(body, lacquer, 0, 0.503, 2.036, 1.82, 0.624, 0.097, 0.041);
  shell.castShadow = shell.receiveShadow = true;
  body.add(shell);
  box(body, trimBlack, 0, 0.47, 0, 1.38, 0.54, 3.86, 0.08);
  box(body, lacquer, 0, 0.835, -0.55, 1.91, 0.23, 3.08, 0.107);

  // Bonnet and shut lines use the same curved surface.
  const bonnet: Panel = (u, v) => new Vector3(
    u * 0.958, 0.856 + 0.109 * v - (0.03 + 0.108 * v) * u ** 8, 2.112 - v * 1.28,
  );
  panel(body, lacquer, bonnet);
  box(body, lacquer, 0, 0.81, 1.48, 1.877, 0.089, 1.25, 0.044);
  for (const s of [-1, 1]) {
    trim(body, trimBlack, 0.0045, [0, 0.3, 0.7, 1].map(v => bonnet(s * (0.65 + v * 0.15), v)));
    for (const z of axles) {
      const rim = roundedRim(arch - 0.006, 0.023, true);
      place(body, new Mesh(rim, trimBlack), s * 0.954, hub, z).rotation.y = s * Math.PI / 2;
    }
    box(body, trimBlack, s * 0.954, 0.198, 0, 0.084, 0.091, 1.85, 0.023);
    box(body, trimBlack, s * 0.962, 0.585, 0, 0.019, 0.032, 1.9, 0.009);
    for (const z of [-1.93, 1.93]) {
      box(body, trimBlack, s * 0.935, 0.211, z, 0.08, 0.099, 0.352, 0.023);
    }
    for (const edge of [-1, 1]) {
      trim(body, trimBlack, 0.0055, [
        new Vector3(s * 0.95, 0.9, edge * 0.78),
        new Vector3(s * 0.963, 0.77, edge * 0.79),
        new Vector3(s * 0.959, 0.49, edge * 0.83),
        new Vector3(s * 0.959, 0.236, edge * 0.81),
      ]);
    }
    box(body, trimBlack, s * 0.968, 0.794, -0.56, 0.034, 0.047, 0.225, 0.015);
  }
}

function cabin(body: Group, lacquer: Material, rubber: Material) {
  const glass = new MeshPhysicalMaterial({
    color: "#244968", roughness: 0.12, metalness: 0.25, clearcoat: 1,
    transparent: true, opacity: 0.66, side: DoubleSide, depthWrite: false,
  });
  const width = (v: number) => 0.864 - 0.17 * v;
  const height = (v: number) => 0.932 + v * 0.535;
  const front = (v: number) => 0.93 - v * 0.625;
  const rear = (v: number) => -1.62 + v * 0.656;
  const windshield: Panel = (u, v) => new Vector3(
    u * width(v), height(v) + 0.039 * (1 - u * u), front(v) + 0.107 * (1 - u * u) * (1 - 0.45 * v),
  );
  panel(body, glass, windshield);
  panel(body, glass, (u, v) => new Vector3(-u * width(v), height(v), rear(v)));
  box(body, lacquer, 0, 1.493, -0.315, 1.485, 0.099, 1.48, 0.047);
  const top = [-1, -0.5, 0, 0.5, 1].map(u => windshield(u, 0.948));
  trim(body, rubber, 0.027, top);
  trim(body, lacquer, 0.038, top.map(p => p.clone().add(new Vector3(0, 0.042, 0.01))));
  box(body, rubber, 0, 0.967, 0.64, 1.63, 0.1, 0.51, 0.05);
  box(body, rubber, 0, 1.408, 0.332, 0.295, 0.071, 0.071, 0.023);
  for (const s of [-1, 1]) {
    const window: Panel = (u, v) => new Vector3(
      s * width(v), height(v), rear(v) + (front(v) - rear(v)) * (1 - u * s) / 2,
    );
    panel(body, glass, window);
    const rail = [0, 0.5, 1].map(v => windshield(s, v));
    trim(body, rubber, 0.055, rail);
    trim(body, lacquer, 0.038, rail.map(p => p.clone().add(new Vector3(s * 0.027, 0.019, 0.012))));
    trim(body, lacquer, 0.074, [0, 0.5, 1].map(v => window(s, v)));
    box(body, rubber, s * width(0.5), height(0.5), -0.54, 0.066, 0.575, 0.102).rotation.z = s * 0.31;
    box(body, rubber, s * 0.865, 0.953, -0.34, 0.056, 0.048, 2.56, 0.021);
    box(body, rubber, s * 0.93, 1.01, 0.665, 0.243, 0.058, 0.097, 0.028);
    box(body, rubber, s * 1.067, 1.043, 0.663, 0.233, 0.129, 0.167, 0.057);
    box(body, lacquer, s * 1.067, 1.064, 0.68, 0.239, 0.099, 0.169, 0.048);
    box(body, rubber, s * 0.43, 1.01, -0.38, 0.57, 0.37, 0.22, 0.1);
    box(body, rubber, s * 0.43, 1.277, -0.39, 0.337, 0.214, 0.184, 0.081);
    trim(body, rubber, 0.009, [-0.3, 0, 0.3].map(u => windshield(u + 0.41 * s, 0.075 + 0.05 * u)));
  }
}

function wheel(rubber: Material, alloy: Material) {
  const wheel = new Group();
  const tire = roundedRim(0.299, 0.061);
  const tread = new Mesh(tire, rubber);
  tread.scale.z = 2.13;
  tread.castShadow = true;
  wheel.add(tread);
  const hubcap = new Mesh(new CylinderGeometry(0.254, 0.254, 0.17, 56), rubber);
  hubcap.rotation.x = Math.PI / 2;
  wheel.add(hubcap);
  place(wheel, new Mesh(roundedRim(0.248, 0.017), alloy), 0, 0, 0.108);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    box(wheel, alloy, -0.131 * Math.sin(a), 0.131 * Math.cos(a), 0.108, 0.058, 0.224, 0.032, 0.012).rotation.z = a;
  }
  place(wheel, new Mesh(new CylinderGeometry(0.065, 0.065, 0.051, 32), alloy), 0, 0, 0.119).rotation.x = Math.PI / 2;
  batch(wheel);
  return wheel;
}

function nose(body: Group, lacquer: Material, rubber: Material, night: boolean, fade: Texture) {
  const inset = paint("#080f17", 0.57);
  const bevel = paint("#657285", 0.29, 0.61);
  const lens = light(night ? "#c0e6ff" : "#fff4ce");
  const amber = light("#ff962c");
  box(body, lacquer, 0, 0.715, 2.054, 1.868, 0.271, 0.16, 0.071);
  box(body, inset, 0, 0.709, 2.11, 1.817, 0.212, 0.115, 0.05);
  box(body, rubber, 0, 0.843, 2.105, 1.51, 0.011, 0.024, 0.005);
  box(body, lacquer, 0, 0.436, 2.084, 1.895, 0.343, 0.217, 0.078);
  box(body, inset, 0, 0.4, 2.181, 1.245, 0.233, 0.068, 0.032);
  box(body, rubber, 0, 0.218, 2.036, 1.94, 0.129, 0.307, 0.047);
  for (let row = -1; row <= 1; row++) {
    box(body, bevel, 0, 0.71 + row * 0.043, 2.166, 0.858, 0.014, 0.018);
    box(body, rubber, 0, 0.398 + row * 0.053, 2.216, 1.187, 0.018, 0.018);
  }
  for (const s of [-1, 1]) {
    box(body, inset, s * 0.756, 0.4, 2.165, 0.166, 0.183, 0.083, 0.038);
    box(body, bevel, s * 0.756, 0.421, 2.208, 0.118, 0.021, 0.01);
    for (const x of [0.549, 0.727]) {
      box(body, bevel, s * x, 0.71, 2.172, 0.167, 0.142, 0.025, 0.012);
      box(body, lens, s * x, 0.71, 2.184, 0.136, 0.109, 0.021, 0.01);
    }
    box(body, amber, s * 0.851, 0.71, 2.163, 0.042, 0.137, 0.028, 0.013);
    if (night) {
      halo(body, fade, "#9bd9ff", s * 0.646, 0.71, 2.231, 1.32);
      floor(body, pool(fade, "#74bafe", 0.47), s * 0.64, 0.022, 4.31, 2, 5.8);
    }
  }
  box(body, rubber, 0, 0.413, 2.239, 0.736, 0.211, 0.044, 0.019);
}

export function coupe(color: string, night: boolean, fade: Texture) {
  const body = new Group();
  const lacquer = new MeshPhysicalMaterial({
    color, roughness: 0.31, metalness: 0.28, clearcoat: 0.65, clearcoatRoughness: 0.22,
  });
  const rubber = paint("#151926", 0.74);
  const alloy = paint("#d2d8df", 0.25, 0.62);
  coachwork(body, lacquer, rubber);
  cabin(body, lacquer, rubber);
  nose(body, lacquer, rubber, night, fade);
  const tire = wheel(rubber, alloy);
  const wheels = [];
  for (const side of [-1, 1]) {
    for (const z of axles) {
      const axle = place(body, tire.clone(), 0.874 * side, hub, z);
      axle.rotation.y = side * Math.PI / 2;
      wheels.push(axle);
      floor(body, pool(fade, "#030512", 0.98, true), 0.874 * side, 0.014, z, 0.87, 1.21);
    }
  }
  const shadow = pool(fade, "#050716", 0.98, true);
  floor(body, shadow, 0, 0.016, 0, 3.9, 7.4);
  floor(body, shadow, 0, 0.018, 0, 3.32, 6.53);
  batch(body);
  return { body, wheels, lacquer };
}
