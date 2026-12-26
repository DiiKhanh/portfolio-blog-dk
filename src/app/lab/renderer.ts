import {
  ACESFilmicToneMapping, Color, DirectionalLight, Fog, Group, HemisphereLight,
  InstancedMesh, MathUtils, Mesh, PCFShadowMap, PerspectiveCamera, Plane,
  PointLight, Scene, ShaderMaterial, Sprite, Texture, Vector3, WebGLRenderer,
} from "three";
import { car } from "./car";
import { bayPosition, sensor, streetside } from "./lot";
import { place, radial } from "./model";
import { lightingMap, pavement } from "./pavement";
import { parking } from "./scenarios";

const quarter = Math.PI / 2;
const radius = 3.2;
const arc = radius * quarter;
const straight = 5.35 - radius;
const edge = 12.5;
const arrival = 1;
const departure = 7;

// A line, a tangent quarter-circle and a line keep steering continuous at the joins.
function drive(vehicle: Group, arriving: boolean, fraction: number) {
  const { x, z } = bayPosition(arriving ? arrival : departure);
  const approach = arriving ? edge + x - radius : straight;
  const length = approach + arc + (arriving ? straight : edge - x - radius);
  const distance = fraction * length;
  const bend = MathUtils.clamp((distance - approach) / radius, 0, quarter);
  const run = Math.max(0, distance - approach - arc);
  if (arriving) {
    vehicle.position.x = -edge + Math.min(distance, approach) + radius * Math.sin(bend);
    vehicle.position.z = radius * (Math.cos(bend) - 1) - run;
    vehicle.rotation.y = quarter + bend;
  } else {
    vehicle.position.x = x + radius * (1 - Math.cos(bend)) + run;
    vehicle.position.z = z - Math.min(distance, approach) - radius * Math.sin(bend);
    vehicle.rotation.y = Math.PI - bend;
  }
  vehicle.visible = arriving ? fraction > 0 : fraction < 1;
}

function build(scene: Scene, night: boolean) {
  const fade = radial();
  scene.background = new Color(night ? "#101427" : "#efe2ce");
  scene.environment = lightingMap(night);
  scene.environmentIntensity = night ? 1.08 : 0.32;
  if (night) scene.fog = new Fog("#121631", 27, 51);
  const sky = new HemisphereLight(night ? "#a5caff" : "#fff7ee", night ? "#753370" : "#efaf88", night ? 0.75 : 0.79);
  const sun = place(scene, new DirectionalLight(night ? "#a5cdff" : "#ffe7c5", night ? 0.78 : 3.25), -9, 12, 5);
  sun.castShadow = !night;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 });
  sun.shadow.radius = 8;
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0003;
  if (night) {
    place(scene, new PointLight("#1fcfff", 85, 22), -4, 4, -6);
    place(scene, new PointLight("#ff6124", 105, 23), 5, 3.5, -5);
    place(scene, new PointLight("#5e8bff", 110, 25), -2, 6, 6);
  }
  const ground = new Group();
  const mirror = pavement(ground, night);
  const { group, walls } = streetside(night, fade);
  scene.add(ground, sky, group);
  const markers = Array.from({ length: 8 }, (_, i) => sensor(i, night, fade));
  scene.add(...markers);
  const colors = ["#ffc03a", "#d6f4ef", "#e85029", "", "", "#4199b6", "", "#f5ead7"];
  const cars = colors.map((color, i) => {
    if (!color) return;
    const { x, z } = bayPosition(i);
    const vehicle = place(scene, car(color, night, fade, i === 0 || i === 5), x, 0, z);
    vehicle.rotation.y = z > 0 ? Math.PI : 0;
    if (i === departure || i === arrival) {
      const cut = new Plane(new Vector3(i === arrival ? 1 : -1, 0, 0), night ? 11.8 : 10);
      vehicle.traverse(item => {
        if (item instanceof Mesh || item instanceof Sprite) {
          item.material.clippingPlanes = [cut];
          item.material.clipShadows = true;
        }
      });
    }
    return vehicle;
  });
  return {
    mirror, sun,
    position(time: number, azimuth: number) {
      drive(cars[arrival]!, true, Math.min(time, 1));
      drive(cars[departure]!, false, Math.max(time - 1, 0));
      const step = time < 0.75 ? 0 : time < 1.44 ? 1 : 2;
      // Lower the near wall as in an architectural cutaway, leaving every bay readable.
      for (const wall of walls) {
        const facing = Math.cos(azimuth - wall.direction);
        wall.group.position.y = -8 * MathUtils.smoothstep(facing, 0.48, 0.89);
      }
      markers.forEach((marker, i) => {
        marker.visible = parking[step].bays[i] === "0";
        marker.rotation.y = azimuth;
      });
      return step;
    },
  };
}

const heading = [25, -17, 27];
const eventDuration = 2200;
const turnDuration = 500;

const isNight = () => document.documentElement.classList.contains("dark");

function release(scene: Scene) {
  scene.environment?.dispose();
  const maps = new Set<Texture>();
  scene.traverse(item => {
    if (item instanceof DirectionalLight) item.shadow.dispose();
    if (item instanceof InstancedMesh) item.dispose();
    if (!(item instanceof Mesh || item instanceof Sprite)) return;
    if (item instanceof Mesh) item.geometry.dispose();
    const material = item.material;
    if (material.map) maps.add(material.map);
    if (material instanceof ShaderMaterial) maps.add(material.uniforms.road.value);
    material.dispose();
  });
  for (const map of maps) map.dispose();
}

export function mount(canvas: HTMLCanvasElement, initial: number, ready: () => void, fail: () => void, report: (step: number) => void) {
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) throw new Error("WebGL 2 is unavailable");
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.localClippingEnabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  const camera = new PerspectiveCamera(32, 1, 0.2, 140);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;
  let initialized = false;
  let quality = 1;
  let slowFrames = 0;
  let previous = 0;
  let time = initial;
  let target = initial;
  let current = initial;
  let angle = heading[initial];
  let goal = angle;
  let startAngle = angle;
  let startTime = initial;
  let elapsed = 0;
  let duration = 0;

  function soften({ mirror, sun }: ReturnType<typeof build>) {
    mirror?.getRenderTarget().setSize(384, 256);
    sun.shadow.mapSize.set(768, 768);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }

  function open(night: boolean) {
    // The wet road renders its reflection into a floating-point target.
    if (night && !context!.getExtension("EXT_color_buffer_float")) throw new Error("Reflections are unavailable");
    renderer.shadowMap.enabled = !night;
    renderer.toneMappingExposure = night ? 1.08 : 0.96;
    const scene = new Scene();
    const world = build(scene, night);
    if (quality < 1) soften(world);
    return { night, scene, world };
  }

  let look = open(isNight());

  function close() {
    look.world.mirror?.dispose();
    release(look.scene);
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
  }

  function draw() {
    const azimuth = MathUtils.degToRad(angle);
    const step = look.world.position(time, azimuth);
    if (current !== step) {
      current = step;
      report(step);
    }
    const elevation = MathUtils.degToRad(look.night ? 33 : 36);
    const distance = Math.max(look.night ? 31.3 : 38.8, (look.night ? 40 : 52) / camera.aspect);
    camera.position.setFromSphericalCoords(distance, quarter - elevation, azimuth);
    const center = look.night ? 0 : -1.05;
    camera.position.y += center;
    camera.lookAt(0, center, 0);
    try {
      renderer.render(look.scene, camera);
    } catch {
      fail();
      return;
    }
    if (!initialized) {
      initialized = true;
      ready();
    }
  }

  function tick(stamp: number) {
    frame = 0;
    if (!visible || document.hidden) return;
    const delta = previous ? stamp - previous : 0;
    previous = stamp;
    // Ignore the initial shader compilation. Downsample sustained frames slower than 30 fps.
    if (quality === 1 && delta > 0 && delta < 200) {
      slowFrames = delta > 1000 / 30 ? slowFrames + 1 : 0;
      if (slowFrames >= 5) {
        quality = 0.68;
        soften(look.world);
        resize();
      }
    }
    elapsed += Math.min(80, delta);
    const t = duration && !reduced.matches ? Math.min(elapsed / duration, 1) : 1;
    const progress = MathUtils.smootherstep(t, 0, 1);
    time = MathUtils.lerp(startTime, target, progress);
    angle = MathUtils.lerp(startAngle, goal, progress);
    draw();
    if (t < 1) invalidate();
    else previous = 0;
  }

  function invalidate() {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick);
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
  // Mutation callbacks run before the next paint, so the page and the scene change in the same frame.
  // The scene is redrawn even out of view: scrolling back must not show the previous look.
  const theme = new MutationObserver(() => {
    const night = isNight();
    if (night === look.night) return;
    try {
      close();
      look = open(night);
    } catch {
      fail();
      return;
    }
    previous = 0;
    slowFrames = 0;
    draw();
    invalidate();
  });
  resize();
  observer.observe(canvas);
  size.observe(canvas);
  theme.observe(document.documentElement, { attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change", invalidate);

  function aim(degrees: number, index = target) {
    elapsed = 0;
    duration = index === time ? turnDuration : eventDuration * Math.abs(index - time);
    startTime = time;
    target = index;
    startAngle = angle;
    goal = angle + MathUtils.euclideanModulo(degrees - angle + 180, 360) - 180;
    invalidate();
  }
  let lastX = 0;
  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    lastX = event.clientX;
  }
  function move(event: PointerEvent) {
    if (!event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return;
    angle -= (event.clientX - lastX) * 180 / canvas.clientWidth;
    goal = startAngle = angle;
    lastX = event.clientX;
    invalidate();
  }
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", move);

  return {
    update(index: number) {
      if (target !== index) aim(heading[index], index);
    },
    turn(degrees: number) { aim(goal + degrees); },
    reset() { aim(heading[target]); },
    dispose() {
      cancelAnimationFrame(frame);
      size.disconnect();
      observer.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", invalidate);
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", move);
      close();
      renderer.dispose();
    },
  };
}
