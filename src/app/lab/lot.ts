import {
  Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, PlaneGeometry,
  SphereGeometry, type Texture,
} from "three";
import { batch, box, floor, halo, light, paint, place, pool, post, surface, texture } from "./model";
import { bayName } from "./scenarios";

export function bayPosition(i: number) {
  return { x: (i % 4) * 3 - 4.5, z: i < 4 ? -5.35 : 5.35 };
}

function sign(text: string, color: string, background: string, ratio = 1) {
  const ctx = surface(128 * ratio, 128);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, ctx.canvas.width, 128);
  ctx.fillStyle = color;
  ctx.font = "bold 89px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 64 * ratio, 95, ctx.canvas.width - 15);
  return new MeshBasicMaterial({ map: texture(ctx), toneMapped: false });
}

export function sensor(i: number, night: boolean, fade: Texture) {
  const { x, z } = bayPosition(i);
  const marker = new Group();
  marker.position.set(x, 0, z);
  const ctx = surface(256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, 2 * Math.PI);
  ctx.lineWidth = 14;
  ctx.fillStyle = night ? "#073c4d" : "#104f48";
  ctx.fill();
  ctx.strokeStyle = night ? "#68ffea" : "#e2ffa8";
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 105px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(bayName(i), 128, 166);
  const ink = new MeshBasicMaterial({ map: texture(ctx), transparent: true, toneMapped: false, fog: false });
  floor(marker, ink, 0, 0.036, 0, 2.35, 2.35);
  if (night) floor(marker, pool(fade, "#11ffdc", 0.56), 0, 0.03, 0, 4, 4);
  return marker;
}

export function streetside(night: boolean, fade: Texture) {
  const group = new Group();
  const curb = paint(night ? "#36415a" : "#eddcc1");
  const charcoal = paint("#29313c", 0.4, 0.35);
  const yellow = paint("#ffaf29");
  for (let i = 0; i < 8; i++) {
    const { x, z } = bayPosition(i);
    const end = Math.sign(z) * 7.56;
    box(group, charcoal, x, 0.09, end, 1.85, 0.18, 0.26, 0.05);
    for (const side of [-1, 1]) box(group, yellow, x + 0.6 * side, 0.102, end, 0.36, 0.2, 0.265, 0.035);
  }
  for (const side of [-1, 1]) {
    for (let j = -5; j <= 5; j++) {
      box(group, curb, j * 1.54, 0.14, side * 8.34, 1.52, 0.28, 0.46, 0.055);
    }
    for (const z of [-2.92, 2.92]) {
      const x = side * 6.45;
      post(group, charcoal, x, 0.42, z, 0.105, 0.84);
      post(group, night ? light("#ff9e42", 2) : yellow, x, 0.69, z, 0.11, 0.14);
      if (night) halo(group, fade, "#ff7426", x, 0.77, z, 1.2);
    }
  }
  const walls = night ? garage(group, fade) : [];
  if (!night) garden(group, fade);
  batch(group);
  return { group, walls };
}

function garage(lot: Group, fade: Texture) {
  const group = new Group();
  const walls = [{ group, direction: Math.PI }];
  lot.add(group);
  const steel = paint("#2c334a", 0.45, 0.65);
  const dark = paint("#121528", 0.3, 0.28);
  const ice = light("#65ebff", 2.8);
  const orange = light("#ff5c23", 2.6);
  const glass = paint("#112137", 0.16, 0.78);
  box(group, dark, 0, 3.7, -11, 38, 7.4, 3);
  box(group, steel, 0, 3.64, -9, 38, 0.26, 1.64);
  box(group, ice, 0, 3.62, -8.17, 34, 0.06, 0.05);
  for (let i = -60; i <= 60; i++) box(group, steel, i * 0.27, 5.62, -9.4, 0.085, 3.8, 0.17);
  for (let i = -3; i <= 3; i++) {
    const x = i * 4.6;
    const warm = i % 2 === 0;
    box(group, glass, x, 1.6, -9.42, 4.2, 3.15, 0.22);
    for (let j = 0; j < 12; j++) box(group, steel, x, j * 0.24, -9.27, 4.15, 0.06, 0.1);
    box(group, steel, x - 2.24, 1.8, -9.2, 0.4, 3.6, 0.6);
    box(group, warm ? orange : ice, x - 2.24, 1.9, -8.87, 0.105, 2.5, 0.06);
    box(group, warm ? orange : ice, x, 3.2, -9.03, 2.9, 0.07, 0.2);
    const tint = warm ? "#ff561f" : "#14cdff";
    halo(group, fade, tint, x - 2.24, 1.9, -8.7, 3.9);
    halo(group, fade, tint, x, 3.16, -8.88, 3.5);
    floor(group, pool(fade, tint, 0.52), x - 2.2, 0.024, -8.1, 5, 8);
  }
  const logo = sign("P   /   08", "#c4ffff", "#112036", 4);
  place(group, new Mesh(new PlaneGeometry(4.6, 1.15), logo), 0, 4.78, -9.15);
  batch(group);
  for (const side of [-1, 1]) {
    const wall = new Group();
    lot.add(wall);
    walls.push({ group: wall, direction: side * Math.PI / 2 });
    const tint = side < 0 ? "#ff6027" : "#389dff";
    const lit = side < 0 ? orange : ice;
    for (let i = 0; i < 8; i++) {
      const z = i * 3.2 - 6.4;
      if (Math.abs(z) < 2) continue;
      box(wall, dark, side * 14, 2.85, z, 2, 5.7, 3.1);
      box(wall, lit, side * 12.98, 2.15, z, 0.1, 3.2, 0.08);
      halo(wall, fade, tint, side * 12.8, 2.2, z, 3);
    }
    box(wall, steel, side * 13.95, 4.7, 0, 2, 2, 3.5);
    box(wall, lit, side * 12.91, 3.7, 0, 0.1, 0.1, 3.5);
    for (let i = 0; i < 11; i++) {
      box(wall, steel, side * 12.88, 4.7, i * 0.29 - 1.45, 0.14, 1.7, 0.08);
    }
    for (const z of [-4.8, 4.8, 8]) {
      for (let j = 0; j < 11; j++) {
        box(wall, steel, side * 12.94, 1.8, z + j * 0.19 - 1, 0.09, 3.55, 0.055);
      }
    }
    batch(wall);
    box(lot, steel, side * 8, 0.21, 9.1, 15.8, 0.42, 0.55);
    box(lot, lit, side * 8, 0.44, 9.1, 15.8, 0.035, 0.15);
    floor(lot, pool(fade, tint, 0.38), side * 6, 0.024, 8.46, 16, 5);
    for (let i = 0; i < 10; i++) {
      box(lot, dark, side * (0.7 + i * 1.5), 0.275, 9.54, 1.32, 0.55, 0.45, 0.04);
      box(lot, lit, side * (0.7 + i * 1.5), 0.28, 9.78, 0.58, 0.06, 0.025);
    }
  }
  return walls;
}

function garden(group: Group, fade: Texture) {
  const cream = paint("#fff0ce");
  const coral = paint("#e96032");
  const trim = paint("#2c5061");
  const glass = paint("#255264", 0.17, 0.35);
  const bark = paint("#865438");
  const foliage = ["#658535", "#94ac43", "#417252", "#c2c94e"].map(hex => paint(hex));
  const contact = pool(fade, "#381b10", 0.66, true);
  // The plinth sits just above the studio floor to leave a soft rim of shadow.
  floor(group, paint("#ecdcca"), 0, -1.13, 0, 180, 180);
  floor(group, contact, 0, -1.11, 0, 37, 33);
  box(group, cream, 0, -0.6, 0, 20.6, 1.14, 18, 0.28);
  box(group, trim, 0, -0.86, 0, 20.64, 0.14, 18.04, 0.06);
  const petals = [cream, coral, paint("#ffc933")];
  for (const side of [-1, 1]) {
    for (const row of [-1, 1]) {
      const x = side * 8.1;
      const z = row * 5.64;
      box(group, cream, x, 0.16, z, 3.45, 0.32, 5.15, 0.16);
      box(group, foliage[1], x, 0.32, z, 3.12, 0.22, 4.82, 0.11);
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.4;
        const shrub = place(group, new Mesh(new IcosahedronGeometry(0.5, 1), foliage[i % 4]),
          x + Math.cos(angle), 0.57, z + Math.sin(angle) * 1.76);
        shrub.scale.set(0.88, 0.6 + (i % 3) * 0.32, 0.87);
        shrub.castShadow = shrub.receiveShadow = true;
      }
      for (let i = 0; i < 22; i++) {
        const flower = place(group, new Mesh(new IcosahedronGeometry(0.083, 1), petals[i % 3]),
          x + Math.cos(i * 1.7) * 1.18, 0.85 + 0.16 * Math.cos(i * 5), z + Math.sin(i * 1.7) * 1.96);
        flower.castShadow = true;
      }
      if (side < 0 && row < 0) continue;
      const h = row < 0 ? 3.12 : 1.87;
      post(group, bark, x, 1.15, z, 0.18, 2.1, 0.12);
      floor(group, contact, x, 0.45, z, 3.1, 4.7);
      for (let i = 0; i < 5; i++) {
        const tree = place(group, new Mesh(new SphereGeometry(1, 14, 10), foliage[(i + (row > 0 ? 1 : 0)) % 3]),
          x + Math.sin(i * 2.4) * 0.58, h + i * 0.22, z + Math.cos(i * 2.4) * 0.62);
        tree.scale.set(0.84, 0.98, 0.92);
        tree.castShadow = tree.receiveShadow = true;
      }
    }
  }
  for (const x of [-5.95, 5.95]) {
    post(group, trim, x, 1.92, -8.32, 0.068, 3.84);
    post(group, trim, x, 0.48, -8.32, 0.14, 0.58);
    box(group, trim, x, 3.83, -7.85, 0.14, 0.12, 1.04, 0.05);
    box(group, trim, x, 3.8, -7.2, 0.49, 0.17, 0.8, 0.07);
    box(group, cream, x, 3.68, -7.2, 0.42, 0.1, 0.67, 0.05);
  }
  for (const x of [-9.5, -8.94, 8.94, 9.5]) {
    box(group, trim, x, 0.055, 2.51, 0.44, 0.11, 0.44, 0.04);
    post(group, coral, x, 0.39, 2.51, 0.18, 0.59, 0.05);
    post(group, cream, x, 0.44, 2.51, 0.125, 0.11, 0.097);
  }
  box(group, cream, -8.12, 1.74, -5.7, 2.65, 2.7, 3.04, 0.16);
  box(group, glass, -8.12, 2.1, -5.7, 2.69, 1.37, 3.08, 0.09);
  box(group, coral, -8.12, 3.15, -5.7, 3.18, 0.4, 3.53, 0.18);
  for (let i = 0; i < 9; i++) {
    box(group, i % 2 ? cream : coral, -9.52 + i * 0.35, 2.92, -3.76, 0.35, 0.15, 0.88, 0.048).rotation.x = 0.3;
  }
  for (const x of [-9.36, -8.12, -6.88]) box(group, cream, x, 2.15, -4.13, 0.1, 1.55, 0.1);
  post(group, trim, -8.12, 3.9, -5.6, 0.064, 1.35);
  for (let i = 0; i < 7; i++) {
    box(group, trim, -9.24 + i * 0.105, 3.39, -6.58, 0.055, 0.14, 0.82, 0.02);
  }
  box(group, cream, -8.12, 1.38, -4.08, 2.75, 0.12, 0.32, 0.05);
  const panel = sign("P", "#ffffff", "#1b617a");
  box(group, trim, -8.12, 4.48, -5.6, 1.45, 1.45, 0.19, 0.09);
  place(group, new Mesh(new PlaneGeometry(1.33, 1.33), panel), -8.12, 4.48, -5.49);
}
