import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry,
  Group, InstancedMesh, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Texture,
  type BufferGeometry, type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function surface(width: number, height: number) {
  const image = document.createElement("canvas");
  image.width = width;
  image.height = height;
  const ctx = image.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  return ctx;
}

export function texture(ctx: CanvasRenderingContext2D) {
  const map = new CanvasTexture(ctx.canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function paint(color: string, roughness = 0.72, metalness = 0) {
  return new MeshStandardMaterial({ color, roughness, metalness });
}

export function light(color: string, intensity = 1) {
  return new MeshBasicMaterial({ color: new Color(color).multiplyScalar(intensity), toneMapped: false });
}

export function place<T extends Object3D>(parent: Object3D, item: T, x: number, y: number, z: number) {
  parent.add(item);
  item.position.set(x, y, z);
  return item;
}

export function box(parent: Object3D, color: Material, x: number, y: number, z: number,
  width: number, height: number, depth: number, radius = 0) {
  const geometry = radius ? new RoundedBoxGeometry(width, height, depth, 2, radius) : new BoxGeometry(width, height, depth);
  const item = place(parent, new Mesh(geometry, color), x, y, z);
  item.castShadow = item.receiveShadow = true;
  return item;
}

export function post(parent: Object3D, color: Material, x: number, y: number, z: number,
  radius: number, height: number, top = radius) {
  const item = place(parent, new Mesh(new CylinderGeometry(top, radius, height, 20), color), x, y, z);
  item.castShadow = item.receiveShadow = true;
  return item;
}

export function floor(parent: Object3D, color: Material, x: number, y: number, z: number, w: number, d: number) {
  const item = place(parent, new Mesh(new PlaneGeometry(w, d), color), x, y, z);
  item.rotation.x = -Math.PI / 2;
  item.receiveShadow = true;
  return item;
}

export function radial() {
  const ctx = surface(128, 128);
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.16, "#ffffff99");
  gradient.addColorStop(0.52, "#ffffff29");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return texture(ctx);
}

export function pool(map: Texture, color: string, opacity: number, shadow = false) {
  const material = new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, opacity });
  if (!shadow) material.blending = AdditiveBlending;
  return material;
}

export function halo(parent: Object3D, map: Texture, color: string, x: number, y: number, z: number, scale: number) {
  const glow = new SpriteMaterial({ map, color, blending: AdditiveBlending, depthWrite: false, opacity: 0.68 });
  place(parent, new Sprite(glow), x, y, z).scale.setScalar(scale);
}

// Identical static pieces, such as the ribs on the garage, share one draw call.
export function batch(group: Group) {
  const sets = new Map<string, Mesh<BufferGeometry, Material>[]>();
  for (const child of group.children) {
    if (!(child instanceof Mesh) || !child.geometry.parameters || child.material.transparent) continue;
    const key = [child.geometry.type, JSON.stringify(child.geometry.parameters), child.material.id].join("/");
    const meshes = sets.get(key) ?? [];
    meshes.push(child);
    sets.set(key, meshes);
  }
  for (const meshes of sets.values()) {
    if (meshes.length < 3) continue;
    const first = meshes[0];
    const combined = new InstancedMesh(first.geometry, first.material, meshes.length);
    combined.castShadow = first.castShadow;
    combined.receiveShadow = first.receiveShadow;
    meshes.forEach((mesh, i) => {
      mesh.updateMatrix();
      combined.setMatrixAt(i, mesh.matrix);
      group.remove(mesh);
      if (mesh.geometry !== first.geometry) mesh.geometry.dispose();
    });
    group.add(combined);
  }
}
