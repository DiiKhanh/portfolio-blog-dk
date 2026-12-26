import {
  DepthTexture, DirectionalLight, Group, HalfFloatType, InstancedMesh, LineSegments, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  NearestFilter, PCFShadowMap, PerspectiveCamera, Points, Quaternion, Scene, ShaderMaterial, SpotLight, Sprite, SpriteMaterial, Texture,
  UnsignedIntType, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { box, halo, post, radial, surface, texture } from "../model";
import { chart, cloud, count, ground, marks, measurements, palette, reach, threads } from "./cloud";
import { finish } from "./finish";
import { frame, hang, rail, read } from "./lot";
import { street } from "./street";

const shot = { width: 1600, height: 840 };
const outside = { fov: 25, azimuth: 14, elevation: 26, middle: new Vector3(0.2, 2, -1.6) };
/** Seconds between the lens and the outside view, and for the wave to cross the street. */
const journey = 3.4;
const crossing = 2.6;
/** Frames that may be slow because shaders are still being compiled. */
const warmUp = 5;

const isNight = () => document.documentElement.classList.contains("dark");
const quarter = Math.PI / 2;

function label(text: string, night: boolean) {
  const ctx = surface(512, 128);
  ctx.fillStyle = night ? "#dbe9ff" : "#16307c";
  ctx.beginPath();
  ctx.roundRect(6, 14, 500, 100, 22);
  ctx.fill();
  ctx.fillStyle = night ? "#0a1226" : "#ffffff";
  ctx.font = "700 72px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 90);
  return new Sprite(new SpriteMaterial({ map: texture(ctx), transparent: true, depthTest: false }));
}

function release(scene: Scene) {
  scene.environment?.dispose();
  if (scene.background instanceof Texture) scene.background.dispose();
  const maps = new Set<Texture>();
  scene.traverse(item => {
    if (item instanceof DirectionalLight || item instanceof SpotLight) item.dispose();
    if (item instanceof InstancedMesh) item.dispose();
    if (!(item instanceof Mesh || item instanceof Sprite || item instanceof Points || item instanceof LineSegments)) return;
    if (!(item instanceof Sprite)) item.geometry.dispose();
    const material = item.material;
    if (material.map) maps.add(material.map);
    if (material instanceof ShaderMaterial && material.uniforms.tNames) maps.add(material.uniforms.tNames.value);
    material.dispose();
  });
  for (const map of maps) map.dispose();
}

/** The camera on its pole, as it stands in the lot. */
function pole(night: boolean) {
  const ink = palette(night);
  const metal = new MeshBasicMaterial({ color: night ? "#5f7fb8" : "#16307c" });
  const faint = new MeshBasicMaterial({ color: night ? "#223a68" : "#8ea3d3" });
  const glass = new MeshBasicMaterial({ color: ink.crest.clone().multiplyScalar(night ? 5 : 1) });
  const all = new Group();
  box(all, faint, 0, 0.03, rail.z + 0.35, rail.reach * 2 + 1.4, 0.04, 0.05);
  for (const side of [-1, 1]) box(all, faint, side * (rail.reach + 0.7), 0.12, rail.z + 0.35, 0.08, 0.24, 0.5);
  const mast = post(all, metal, 0, 0.5, rail.z + 0.35, 0.1, 1);
  const foot = box(all, metal, 0, 0.12, rail.z + 0.35, 0.7, 0.16, 0.42);
  const head = new Group();
  all.add(head);
  box(head, metal, 0, 0, 0.62, 0.74, 0.62, 1.2, 0.1);
  box(head, faint, 0, 0.37, 0.42, 0.9, 0.07, 1.6, 0.03);
  post(head, glass, 0, 0, -0.02, 0.24, 0.1).rotation.x = quarter;
  const name = label("Camera", night);
  name.scale.set(2.7, 0.675, 1);
  name.renderOrder = 9;
  all.add(name);
  if (night) halo(head, radial(), "#cfeaff", 0, 0, -0.1, 2.6);
  return { all, mast, foot, head, name };
}

export type Start = { along: number; height: number };

export function mount(canvas: HTMLCanvasElement, start: Start, ready: () => void, fail: () => void) {
  const context = canvas.getContext("webgl2", { antialias: false });
  if (!context) throw new Error("WebGL 2 is unavailable");
  if (!context.getExtension("EXT_color_buffer_float")) throw new Error("Floating-point pictures are unavailable");
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lens = new PerspectiveCamera(MathUtils.radToDeg(2 * Math.atan(frame.up)), frame.across / frame.up, 0.6, 70);
  const viewer = new PerspectiveCamera(30, 1, 0.5, 140);
  let points = matchMedia("(pointer: coarse)").matches ? 230_000 : 460_000;

  let visible = false;
  let pending = 0;
  let previous = 0;
  let initialized = false;
  let quality = 1;
  let slowFrames = 0;
  let settled = 0;
  // Where things are now, and where they are going. Each follows its goal with its own weight.
  const now = { along: start.along, height: start.height, azimuth: outside.azimuth, elevation: outside.elevation, trip: 1, wave: 0 };
  const goal = { ...now };
  let asked = false;
  let pulse = -9;
  let measuredAt = "";
  let readings = read(now.along, now.height);

  function open(night: boolean) {
    const ink = palette(night);
    const depth = new DepthTexture(shot.width, shot.height, UnsignedIntType);
    const photo = new WebGLRenderTarget(shot.width, shot.height, { type: HalfFloatType, depthTexture: depth });
    depth.minFilter = depth.magFilter = NearestFilter;
    const { scene: world, backdrop } = street(night);
    const real = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(4, 4) });
    const uniforms = measurements(night, photo.texture, depth);
    uniforms.uSize.value.set(shot.width, shot.height);
    const view = new Scene();
    const dots = cloud(uniforms);
    const camera = pole(night);
    const solid = ground(uniforms, night, ink.back, real.texture, real.depthTexture!);
    view.add(solid.mesh, dots, threads(uniforms, night), chart(uniforms), ...marks(uniforms, night), camera.all);
    renderer.shadowMap.needsUpdate = true;
    measuredAt = "";
    return { night, world, backdrop, photo, real, solid, view, uniforms, dots, camera, end: finish(night, ink.back, ink.car) };
  }

  let look = open(isNight());

  function close() {
    release(look.world);
    release(look.view);
    look.photo.depthTexture?.dispose();
    look.photo.dispose();
    look.real.depthTexture?.dispose();
    look.real.dispose();
    look.end.dispose();
  }

  /** Takes the camera's picture and its depth again, only when the camera has moved. */
  function measure() {
    const key = `${now.along.toFixed(4)} ${now.height.toFixed(4)}`;
    if (key === measuredAt) return;
    measuredAt = key;
    const { eye, aim } = hang(now.along, now.height);
    lens.position.set(eye.x, eye.y, eye.z);
    lens.lookAt(aim.x, aim.y, aim.z);
    lens.updateMatrixWorld();
    for (const piece of look.backdrop) piece.position.y = 0;
    renderer.setRenderTarget(look.photo);
    renderer.clear();
    renderer.render(look.world, lens);
    const { uSee, uUnsee, uEye } = look.uniforms;
    uSee.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
    uUnsee.value.multiplyMatrices(lens.matrixWorld, lens.projectionMatrixInverse);
    uEye.value.copy(lens.position);
    const { mast, foot, head, name } = look.camera;
    name.position.set(eye.x, eye.y + 1.25, rail.z);
    mast.position.set(eye.x, eye.y / 2, rail.z + 0.35);
    mast.scale.y = eye.y;
    foot.position.x = eye.x;
    head.position.copy(lens.position);
    head.quaternion.copy(lens.quaternion);
  }

  const far = new Vector3();
  const middle = new Vector3();
  const turned = new Quaternion();
  const upright = new Matrix4();

  function frameUp() {
    const { uniforms, end } = look;
    const wave = now.wave * reach;
    const out = MathUtils.smootherstep(now.trip, 0, 1);
    const azimuth = MathUtils.degToRad(now.azimuth);
    const elevation = MathUtils.degToRad(now.elevation);
    const distance = Math.max(52, 74 / viewer.aspect);
    // A narrow picture keeps the lens and lets the far trees go.
    middle.set(Math.cos(azimuth), 0, -Math.sin(azimuth)).multiplyScalar(-1.6 * MathUtils.clamp((1.9 - viewer.aspect) / 0.7, 0, 1)).add(outside.middle);
    far.setFromSphericalCoords(distance, quarter - elevation, azimuth).add(middle);
    turned.setFromRotationMatrix(upright.lookAt(far, middle, viewer.up));
    viewer.position.lerpVectors(lens.position, far, out);
    // Rise before travelling, so the path clears the pole and the points open from above.
    viewer.position.y += Math.sin(out * Math.PI) * 2.4;
    viewer.quaternion.slerpQuaternions(lens.quaternion, turned, MathUtils.smoothstep(out, 0, 0.92));
    // The lens view stays inside what the camera measured, whatever the shape of the page.
    const crop = Math.min(frame.up, frame.across / viewer.aspect) * 0.985;
    const half = MathUtils.lerp(crop, Math.tan(MathUtils.degToRad(outside.fov / 2)), MathUtils.smoothstep(out, 0, 0.8));
    viewer.fov = MathUtils.radToDeg(2 * Math.atan(half));
    viewer.updateProjectionMatrix();
    viewer.updateMatrixWorld();
    look.solid.behind.multiplyMatrices(viewer.matrixWorld, viewer.projectionMatrixInverse);
    // Houses and trees sink when they would stand between the viewer and the lot.
    for (const piece of look.backdrop) {
      const x = piece.position.x;
      const z = piece.position.z || -19;
      const between = (x * viewer.position.x + z * viewer.position.z) / (Math.hypot(x, z) * Math.hypot(viewer.position.x, viewer.position.z));
      piece.position.y = -9 * out * MathUtils.smoothstep(between, 0.1, 0.6);
    }
    look.camera.all.visible = viewer.position.distanceTo(lens.position) > 4;
    uniforms.uWave.value = wave;
    uniforms.uPulse.value = pulse;
    uniforms.uOut.value = out;
    uniforms.uSpread.value = Math.sqrt(4 * frame.up * frame.across / points);
    uniforms.uFocal.value = end.target.height / 2 / half;
    end.uniforms.uClip.value.set(viewer.near, viewer.far);
    end.uniforms.uMachine.value = MathUtils.smoothstep(now.wave, 0.1, 0.7);
    end.uniforms.uOut.value = out;
  }

  function draw() {
    try {
      measure();
      frameUp();
      look.dots.geometry.setDrawRange(0, points);
      renderer.setRenderTarget(look.real);
      renderer.clear();
      renderer.render(look.world, viewer);
      renderer.setRenderTarget(look.end.target);
      // Set after the target: three.js converts the colour for whatever it is drawing to.
      renderer.setClearColor(look.end.uniforms.uBack.value);
      renderer.clear();
      renderer.render(look.view, viewer);
      look.end.draw(renderer);
    } catch {
      fail();
      return;
    }
    if (!initialized) {
      initialized = true;
      ready();
    }
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2) * quality;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    look.end.resize(canvas.width, canvas.height, ratio);
    look.real.setSize(canvas.width, canvas.height);
    look.uniforms.uSmallest.value = ratio * 1.05;
    viewer.aspect = w / h;
    invalidate();
  }

  /** Moves everything one step towards its goal. Returns whether anything is still on its way. */
  function advance(seconds: number) {
    const still = reduced.matches && !asked;
    let moving = false;
    const follow = (from: number, to: number, weight: number, close: number) => {
      const next = still || Math.abs(to - from) < close ? to : from + (to - from) * (1 - Math.exp(-seconds * weight));
      if (next !== to) moving = true;
      return next;
    };
    const travelling = now.along !== goal.along || now.height !== goal.height;
    now.along = follow(now.along, goal.along, 3.4, 0.0006);
    now.height = follow(now.height, goal.height, 3.4, 0.0006);
    if (travelling) readings = read(now.along, now.height);
    now.azimuth = follow(now.azimuth, goal.azimuth, 7, 0.03);
    now.elevation = follow(now.elevation, goal.elevation, 7, 0.03);
    const step = seconds / journey;
    now.trip = still ? goal.trip : now.trip + MathUtils.clamp(goal.trip - now.trip, -step * 1.7, step);
    const sweep = seconds / crossing;
    now.wave = still ? goal.wave : now.wave + MathUtils.clamp(goal.wave - now.wave, -sweep * 2.2, sweep);
    if (now.trip !== goal.trip || now.wave !== goal.wave) moving = true;
    // One wave of measurement leaves the lens when the camera comes to rest.
    if (travelling && now.along === goal.along && now.height === goal.height && !still && now.wave === 1) pulse = 0;
    if (pulse >= 0) {
      pulse += seconds * 26;
      if (still || pulse > reach) pulse = -9;
      else moving = true;
    }
    const { uFree, uUnsure } = look.uniforms;
    for (let i = 0; i < count; i++) {
      uFree.value[i] = follow(uFree.value[i], readings[i] === "free" ? 1 : 0, 6, 0.004);
      uUnsure.value[i] = follow(uUnsure.value[i], readings[i] === "unsure" ? 1 : 0, 6, 0.004);
    }
    return moving;
  }

  function tick(stamp: number) {
    pending = 0;
    if (!visible || document.hidden) return;
    const delta = previous ? stamp - previous : 0;
    previous = stamp;
    // Ignore the first shader compilation. Fewer points and pixels when frames stay slower than 30 a second.
    if (quality === 1 && delta > 0 && ++settled > warmUp) {
      slowFrames = delta > 1000 / 30 ? slowFrames + 1 : 0;
      if (slowFrames >= 6) {
        quality = 0.7;
        points /= 2;
        resize();
      }
    }
    const moving = advance(Math.min(delta, 50) / 1000);
    draw();
    if (moving) invalidate();
    else previous = 0;
  }

  function invalidate() {
    if (visible && !document.hidden && !pending) pending = requestAnimationFrame(tick);
  }

  function visibility() {
    previous = 0;
    invalidate();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visibility();
  });
  const size = new ResizeObserver(resize);
  // As in the first scene: the page and the picture change theme in the same frame, also out of view.
  const theme = new MutationObserver(() => {
    const night = isNight();
    if (night === look.night) return;
    try {
      const { uFree, uUnsure } = look.uniforms;
      close();
      look = open(night);
      look.uniforms.uFree.value.set(uFree.value);
      look.uniforms.uUnsure.value.set(uUnsure.value);
    } catch {
      fail();
      return;
    }
    previous = 0;
    slowFrames = settled = 0;
    resize();
    draw();
  });
  resize();
  observer.observe(canvas);
  size.observe(canvas);
  theme.observe(document.documentElement, { attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change", invalidate);

  let lastX = 0;
  let lastY = 0;
  function press(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    lastX = event.clientX;
    lastY = event.clientY;
  }
  function move(event: PointerEvent) {
    if (!event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return;
    goal.azimuth -= (event.clientX - lastX) * 180 / canvas.clientWidth;
    // A finger moving up or down scrolls the page, so only a mouse or a pen changes the height of the view.
    if (event.pointerType !== "touch") {
      goal.elevation = MathUtils.clamp(goal.elevation + (event.clientY - lastY) * 0.16, 9, 68);
    }
    lastX = event.clientX;
    lastY = event.clientY;
    invalidate();
  }
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointermove", move);

  return {
    hang(along: number, height: number) {
      goal.along = along;
      goal.height = height;
      invalidate();
    },
    /** Lets things move although the visitor's system asks for less motion: only after they press play. */
    allow(motion: boolean) {
      asked = motion;
      invalidate();
    },
    measure(on: boolean) {
      goal.wave = on ? 1 : 0;
      invalidate();
    },
    travel(toOutside: boolean) {
      goal.trip = toOutside ? 1 : 0;
      invalidate();
    },
    turn(degrees: number) {
      goal.azimuth += degrees;
      invalidate();
    },
    reset() {
      goal.azimuth = now.azimuth + MathUtils.euclideanModulo(outside.azimuth - now.azimuth + 180, 360) - 180;
      goal.elevation = outside.elevation;
      invalidate();
    },
    dispose() {
      cancelAnimationFrame(pending);
      size.disconnect();
      observer.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", invalidate);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", move);
      close();
      renderer.dispose();
    },
  };
}
