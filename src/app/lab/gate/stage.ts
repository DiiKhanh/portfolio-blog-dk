import {
  ACESFilmicToneMapping, Color, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight,
  InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PointLight, Scene, ShaderMaterial, Sprite, Vector3, WebGLRenderer, type Texture,
} from "three";
import { car } from "../car";
import { coupe } from "./coupe";
import type { Phase } from "./check-in";
import { batch, box, floor, light, paint, place, radial, surface, texture } from "../model";
import { lightingMap, pavement } from "../pavement";

function plate(number: string) {
  const ctx = surface(512, 128);
  ctx.fillStyle = "#151c27";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#f9f5eb";
  ctx.fillRect(6, 6, 500, 116);
  ctx.fillStyle = "#151c27";
  ctx.font = "bold 106px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(number, 256, 102, 458);
  return new Mesh(new PlaneGeometry(0.68, 0.17), new MeshBasicMaterial({ map: texture(ctx), toneMapped: false }));
}

function gate(parent: Group, night: boolean) {
  const metal = paint("#273449", 0.36, 0.45);
  const ivory = paint("#fff8ea");
  const orange = paint("#ff741b", 0.38);
  const signal = light("#ff372c");
  const cabinet = place(parent, new Group(), -1.78, 0, 2.84);
  box(cabinet, metal, 0, 0.11, 0, 0.38, 0.22, 0.4, 0.032);
  box(cabinet, orange, 0, 0.8, 0, 0.317, 1.25, 0.34, 0.036);
  box(cabinet, metal, 0, 1.418, 0, 0.335, 0.12, 0.36, 0.021);
  box(cabinet, signal, 0, 1.49, 0, 0.309, 0.054, 0.334, 0.022);
  box(cabinet, metal, 0, 1.546, 0, 0.335, 0.087, 0.36, 0.031);
  const arm = place(cabinet, new Group(), 0, 1.34, 0.236);
  const bands = surface(1024, 4);
  bands.fillStyle = "#fff8e9";
  bands.fillRect(0, 0, 1024, 4);
  bands.fillStyle = "#f42418";
  for (let x = 85; x < 1024; x += 123) bands.fillRect(x, 0, 59, 4);
  const finish = paint("#ffffff", 0.42);
  finish.map = texture(bands);
  finish.emissiveMap = finish.map;
  finish.emissive.setScalar(night ? 0.33 : 0.1);
  const beam = box(arm, finish, 1.91, 0, 0, 4, 0.14, 0.08, 0.015);
  // Longitudinal UVs wrap each band continuously around the rounded beam.
  const { position, uv } = beam.geometry.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 4 + 0.5, 0.5);
  for (const [radius, depth, z, material] of [
    [0.135, 0.124, 0.035, metal], [0.1, 0.018, 0.102, orange], [0.042, 0.022, 0.115, metal],
  ] as const) {
    const disc = new Mesh(new CylinderGeometry(radius, radius, depth, 96), material);
    place(arm, disc, 0, 0, z).rotation.x = Math.PI / 2;
  }
  const lamp = place(cabinet, new PointLight("#ff4822", night ? 1.5 : 0, 2), 0, 1.51, 0.47);

  const booth = place(parent, new Group(), 3.07, 0, 0.4);
  box(booth, metal, 0, 0.51, 0, 1.8, 1.02, 1.95);
  box(booth, night ? light("#ffbe72") : paint("#396077", 0.16, 0.48), 0, 1.66, 0, 1.74, 1.3, 1.88);
  for (const x of [-0.87, 0, 0.87]) {
    box(booth, metal, x, 1.64, 0.94, 0.085, 1.3, 0.08);
  }
  for (const z of [-0.91, -0.38, 0.34, 0.92]) {
    box(booth, metal, -0.88, 1.64, z, 0.086, 1.31, 0.068);
  }
  box(booth, metal, 0, 2.153, 0, 1.84, 0.276, 2);
  box(booth, metal, 0, 1.013, 0, 1.943, 0.08, 2.07, 0.02);
  box(booth, ivory, 0, 2.38, 0, 2.21, 0.22, 2.3, 0.04);
  box(booth, light("#ffda91"), 0, 2.26, 1.05, 2.1, 0.04, 0.08);
  const sign = surface(256, 256);
  sign.fillStyle = "#1759a8";
  sign.fillRect(0, 0, 256, 256);
  sign.fillStyle = "#fbf6ef";
  sign.font = "bold 204px system-ui";
  sign.textAlign = "center";
  sign.fillText("P", 128, 202);
  const parking = new MeshBasicMaterial({ map: texture(sign), toneMapped: false });
  box(booth, metal, -1.12, 2.17, 1.185, 0.5, 0.5, 0.1, 0.034).rotation.y = -0.63;
  place(booth, new Mesh(new PlaneGeometry(0.451, 0.451), parking), -1.152, 2.17, 1.229).rotation.y = -0.63;
  if (night) place(booth, new PointLight("#ffad54", 6, 5), -1.06, 1.58, 1.42);
  return { arm, lamp, signal };
}

export function mount(
  canvas: HTMLCanvasElement, crop: HTMLCanvasElement, night: boolean,
  view: { elapsed: number; angle: number }, finish: (phase: Phase) => void, fail: () => void,
) {
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context || (night && !context.getExtension("EXT_color_buffer_float"))) {
    throw new Error("WebGL unavailable");
  }
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !night;
  renderer.shadowMap.type = PCFShadowMap;
  const camera = new PerspectiveCamera(34, 16 / 9, 0.1, 80);
  const scene = new Scene();
  const fade = radial();
  const sky = night ? "#223d65" : "#f9deb3";
  scene.background = new Color(sky);
  const fog = new Fog(sky, 7, 28);
  scene.fog = fog;
  scene.environment = lightingMap(night);
  scene.environmentIntensity = night ? 0.66 : 0.36;
  scene.add(new HemisphereLight(night ? "#9ed5ff" : "#e1f3ff", "#92697c", night ? 0.58 : 1.08));
  const sun = place(scene, new DirectionalLight(night ? "#76cfff" : "#ffdfae", night ? 1.65 : 3.45), -6, 5, 2);
  sun.castShadow = !night;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.015;
  const street = new Group();
  scene.add(street);
  const road = place(street, new Group(), 0.64, 0, 0);
  road.rotation.y = Math.PI / 2;
  const mirror = pavement(road, night);
  // The existing two-way lot has an opposing arrow here. Reuse the clear
  // asphalt between its arrows for the one-way entrance.
  const asphalt = mirror
    ? (mirror.material as ShaderMaterial).uniforms.road.value
    : ((road.children[0] as Mesh).material as MeshStandardMaterial).map;
  const image = asphalt.image as HTMLCanvasElement;
  const ctx = image.getContext("2d")!;
  const unit = image.width / 24;
  ctx.drawImage(image, 10.7 * unit, 11 * unit, 2.6 * unit, 2 * unit, -5.7, -1, 2.6, 2);
  // Continue the bay markings into the first space beyond the barrier.
  ctx.drawImage(image, 6 * unit, 4 * unit, 3 * unit, 5.5 * unit, -9, -8, 3, 5.5);
  floor(street, paint(night ? "#1d2536" : "#817f85"), 0, -0.035, 0, 60, 60);
  if (!night) {
    road.children[0].scale.set(24 / 20, 24 / 17.4, 1);
    asphalt.repeat.set(1, 1);
    asphalt.offset.set(0, 0);
  }
  const parked = car("#688cb3", night, fade, true);
  place(street, parked, 4.89, 0, -4.6).rotation.y = -Math.PI / 2;
  const white = paint("#fff0d0");
  for (const side of [-1, 1]) {
    floor(street, white, 0.64 + side * 1.47, 0.004, 0, 0.08, 15);
  }
  const facade = paint(night ? "#253059" : "#bf866d");
  const level = paint(night ? "#0b2242" : "#61483e");
  const office = light(night ? "#bf8966" : "#c3bcad");
  for (let i = -4; i < 10; i++) {
    const height = 2 + (i * 7 + 30) % 5;
    const x = i * 2.6 - 2;
    const z = -11 - i % 3;
    box(street, facade, x, height / 2 - 0.3, z, 2.55, height + 0.6, 3);
    for (let j = 0; j < height; j++) {
      box(street, level, x, j + 0.54, z + 1.5, 2.23, 0.47, 0.04);
      box(street, level, x - 1.21, j + 0.54, z, 0.04, 0.47, 2.91);
      if ((i + j) % 3) box(street, office, x + (j % 2 - 0.5), j + 0.54, z + 1.53, 0.43, 0.41, 0.041);
    }
  }
  box(street, facade, 0, 3, -15, 48, 7, 1);
  box(street, facade, 15, 1, -2, 4, 4, 26);
  batch(street);
  const { arm, lamp, signal } = gate(street, night);
  const { body, wheels, lacquer } = coupe("#ff9522", night, fade);
  place(street, body, 0.64, 0, 0);
  if (night) {
    place(scene, new PointLight("#ff9147", 6, 5), 1, 2.4, 3.3);
    place(scene, new PointLight("#ffe4bb", 14, 6), -6, 3, 9);
  }
  let tag = place(body, plate("TEST248"), 0, 0.413, 2.264);
  let number = "TEST248";
  let phase: Phase = "still";
  let frame = 0;
  let previous = 0;
  let visible = false;
  let narrow = false;
  let aspect = 16 / 9;
  let slow = 0;
  let quality = 1;

  const focus = new Vector3();
  const up = new Vector3(0, 1, 0);
  const radius = 3.6;
  const straight = 7.5 - radius;
  const arc = radius * Math.PI / 2;
  const route = straight + arc + 1.65;

  function draw() {
    const t = view.elapsed;
    const arriving = phase === "arriving";
    const leaving = phase === "leaving";
    const approach = Math.min(1, t / 2000);
    const travel = phase === "clear" ? 1 : leaving ? MathUtils.smoothstep(t, 1100, 5700) : 0;
    const lift = MathUtils.smootherstep(t, 80, 1330);
    const lower = MathUtils.smootherstep(t, 3650, 4910);
    const open = leaving ? lift - lower : 0;
    const pullBack = leaving ? MathUtils.smootherstep(t, 0, 1380) : phase === "clear" ? 1 : 0;
    const distance = arriving ? -4.4 * (1 - approach) ** 2 : route * travel;
    const bend = MathUtils.clamp((distance - straight) / radius, 0, Math.PI / 2);
    const run = Math.max(0, distance - straight - arc);
    body.position.x = 0.64 - radius * (1 - Math.cos(bend)) - run;
    body.position.z = Math.min(straight, distance) + radius * Math.sin(bend);
    body.rotation.y = -bend;
    for (const wheel of wheels) wheel.rotation.z = Math.sign(wheel.position.x) * distance / 0.36;
    arm.rotation.z = open * 1.49;
    signal.color.set(open > 0.8 ? "#4ef6a4" : "#ff372c");
    lamp.color.copy(signal.color);

    // Apply the manual orbit relative to the moving camera, keeping the
    // original low angle at zero and the full route in frame at the limits.
    const follow = MathUtils.smootherstep(travel, 0.03, 1);
    camera.position.set(-2.35 - pullBack * 0.95 - follow * 6.2,
      0.63 + pullBack * 1.87 + follow * 4.4, 6.55 + pullBack * 3.25 + follow * 6.7);
    const park = MathUtils.smootherstep(travel, 0.52, 1);
    focus.set(0.44 + pullBack * 0.58 - park * 1.62, 0.86 + pullBack * 1.37 - follow * 1.73,
      2.1 + pullBack * 0.2 + follow * 3.1);
    camera.position.sub(focus).applyAxisAngle(up, MathUtils.degToRad(view.angle)).add(focus);
    const turn = Math.abs(view.angle) / 15;
    camera.position.y += turn * (0.62 - 0.42 * pullBack);
    camera.lookAt(focus);
    camera.fov = 34 + 17 * pullBack - 9 * follow + turn * (6 - 3 * pullBack);
    if (narrow) camera.setViewOffset(1600, 900, 0, -95 + follow * 160, 1333, 1333 / aspect);
    else camera.clearViewOffset();
    fog.far = 28 + 9 * follow;
    renderer.render(scene, camera);

    if (leaving || phase === "clear") return;
    // Sample the actual bumper in the same frame, before WebGL clears the drawing buffer.
    const center = tag.getWorldPosition(new Vector3()).project(camera);
    const width = canvas.width * 0.195 * (narrow ? 1.2 : 1);
    const height = width * crop.height / crop.width;
    const left = (center.x + 1) * canvas.width / 2 - width / 2;
    const top = (1 - center.y) * canvas.height / 2 - height * 0.6;
    crop.getContext("2d")?.drawImage(canvas, left, top, width, height, 0, 0, crop.width, crop.height);
  }

  function schedule() {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    aspect = width / height;
    narrow = aspect < 1.4;
    renderer.setPixelRatio(Math.min(devicePixelRatio, narrow ? 3 : 2) * quality);
    renderer.setSize(width, height, false);
    schedule();
  }

  function tick(now: number) {
    frame = 0;
    if (!visible || document.hidden) return;
    const delta = previous ? now - previous : 0;
    previous = now;
    if (quality === 1 && delta > 0) {
      slow = delta > 22 ? slow + 1 : 0;
      if (slow >= 5) {
        quality = 0.72;
        mirror?.getRenderTarget().setSize(448, 288);
        resize();
      }
    }
    // Count long frames on software renderers, excluding time spent off screen.
    view.elapsed += Math.min(250, delta);
    try {
      draw();
    } catch {
      fail();
      return;
    }
    if (phase !== "arriving" && phase !== "leaving") return;
    if (view.elapsed < (phase === "arriving" ? 2340 : 5700)) schedule();
    else finish(phase === "arriving" ? "review" : "clear");
  }

  function visibility() {
    previous = 0;
    schedule();
  }
  function turn(degrees: number) {
    view.angle = MathUtils.clamp(view.angle + degrees, -10, 15);
    schedule();
  }

  let pointerX = 0;
  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointerX = event.clientX;
  }
  function drag(event: PointerEvent) {
    if (!event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return;
    turn((pointerX - event.clientX) * 45 / canvas.clientWidth);
    pointerX = event.clientX;
  }
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", drag);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visibility();
  });
  const size = new ResizeObserver(resize);
  observer.observe(canvas);
  size.observe(canvas);
  document.addEventListener("visibilitychange", visibility);
  resize();

  return {
    turn,
    reset() { turn(-view.angle); },
    show(next: Phase, plateNumber: string) {
      if (number !== plateNumber) {
        number = plateNumber;
        lacquer.color.set(number === "TEST248" ? "#ff9522" : "#2ebbbc");
        body.remove(tag);
        tag.material.map?.dispose();
        tag.material.dispose();
        tag.geometry.dispose();
        tag = place(body, plate(number), 0, 0.413, 2.264);
      }
      phase = next;
      previous = 0;
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", drag);
      observer.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      mirror?.dispose();
      sun.shadow.dispose();
      scene.environment?.dispose();
      const maps = new Set<Texture>();
      scene.traverse(item => {
        if (item instanceof InstancedMesh) item.dispose();
        if (!(item instanceof Mesh || item instanceof Sprite)) return;
        if (item instanceof Mesh) item.geometry.dispose();
        if (item.material.map) maps.add(item.material.map);
        if (item.material instanceof ShaderMaterial) maps.add(item.material.uniforms.road.value);
        item.material.dispose();
      });
      for (const map of maps) map.dispose();
      renderer.dispose();
    },
  };
}
