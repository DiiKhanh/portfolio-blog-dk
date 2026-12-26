import {
  AdditiveBlending, AlwaysDepth, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, GLSL3, LineSegments, Matrix4,
  Mesh, NormalBlending, PlaneGeometry, Points, ShaderMaterial, Vector2, Vector3, type Texture,
} from "three";
import { surface } from "../model";
import { film } from "./finish";
import { bays, boxes, columns, pitch } from "./lot";

/** How bright the solid street is shown, and the points that take their tone from it. */
const exposure = { night: "1.15", day: "0.95" };

export const count = bays.length;
/** Farther than anything in the street, so a wave of this radius has passed everything. */
export const reach = 46;

// The day palette prints ink on paper; the night palette is light on black.
const looks = {
  day: { back: "#f3f1ea", dim: "#5a7ed0", mid: "#2f55b4", car: "#16307c", leaf: "#5f86c8", free: "#00a372", unsure: "#f2543d", crest: "#f2543d" },
  night: { back: "#03060d", dim: "#18305f", mid: "#4d7fd0", car: "#dbe9ff", leaf: "#2b7f8c", free: "#c9f25a", unsure: "#ff5f45", crest: "#d8f3ff" },
};

export function palette(night: boolean) {
  const look = night ? looks.night : looks.day;
  return Object.fromEntries(Object.entries(look).map(([name, hex]) => [name, new Color(hex)])) as Record<keyof typeof looks.day, Color>;
}

/** Uniforms shared by everything that is drawn from the camera's depth picture. */
export function measurements(night: boolean, photo: Texture, depth: Texture) {
  const ink = palette(night);
  return {
    tPhoto: { value: photo }, tDepth: { value: depth },
    uNight: { value: night ? 1 : 0 },
    uSee: { value: new Matrix4() }, uUnsee: { value: new Matrix4() }, uEye: { value: new Vector3() },
    uWave: { value: 0 }, uPulse: { value: -9 }, uOut: { value: 0 },
    uSpread: { value: 0 }, uFocal: { value: 1 }, uSmallest: { value: 1 },
    uFree: { value: new Float32Array(count) }, uUnsure: { value: new Float32Array(count) },
    uDim: { value: ink.dim }, uMid: { value: ink.mid }, uCar: { value: ink.car }, uLeaf: { value: ink.leaf },
    uFreeInk: { value: ink.free }, uUnsureInk: { value: ink.unsure }, uCrest: { value: ink.crest },
    uSize: { value: new Vector2() },
  };
}

const shared = /* glsl */ `
  uniform highp sampler2D tDepth;
  uniform sampler2D tPhoto;
  uniform mat4 uSee, uUnsee;
  uniform vec3 uEye, uDim, uMid, uCar, uLeaf, uFreeInk, uUnsureInk, uCrest;
  uniform vec2 uSize;
  uniform float uNight, uWave, uPulse, uOut, uSpread, uFocal, uSmallest;
  uniform float uFree[${count}], uUnsure[${count}];

  // A low-discrepancy sequence: any first part of it covers the whole picture evenly.
  // Integer arithmetic keeps it exact where a float would run out of digits.
  ivec2 spot(uint i) {
    vec2 at = vec2(float(i * 3242174889u), float(i * 2447445414u)) / 4294967296.;
    return ivec2(at * uSize);
  }
  float measured(ivec2 at) { return texelFetch(tDepth, at, 0).r; }
  vec3 located(ivec2 at) {
    vec4 p = uUnsee * vec4((vec2(at) + .5) / uSize * 2. - 1., measured(at) * 2. - 1., 1.);
    return p.xyz / p.w;
  }
  int bayAt(vec2 p) {
    float column = floor(p.x / ${pitch.toFixed(2)} + ${(columns / 2).toFixed(1)});
    if (column < 0. || column >= ${columns}.) return -1;
    if (abs(p.y + 7.2) < 2.6) return int(column);
    if (abs(p.y - 4.) < 2.6) return int(column) + ${columns};
    return -1;
  }
`;

const taken = `const bool taken[${count}] = bool[${count}](${bays.map(bay => bay.kind !== "-").join(", ")});`;

function material(uniforms: ReturnType<typeof measurements>, vertexShader: string, fragmentShader: string, glow: boolean) {
  return new ShaderMaterial({
    uniforms, vertexShader: shared + vertexShader, fragmentShader, glslVersion: GLSL3,
    transparent: true, depthWrite: false, blending: glow ? AdditiveBlending : NormalBlending,
  });
}

/** One point for each measurement. It has no vertex data: the shader looks every point up in the depth picture. */
export function cloud(uniforms: ReturnType<typeof measurements>) {
  const points = new Points(new BufferGeometry(), new ShaderMaterial({
    uniforms, glslVersion: GLSL3,
    vertexShader: shared + taken + /* glsl */ `
      out vec3 vInk;
      out float vRound;
      void main() {
        ivec2 at = spot(uint(gl_VertexID));
        gl_Position = vec4(2., 2., 2., 1.);
        gl_PointSize = 1.;
        if (measured(at) >= 1.) return;
        vec3 p = located(at);
        ivec2 far = ivec2(uSize) - 1;
        vec3 a = located(min(at + ivec2(1, 0), far)) - p;
        vec3 b = located(min(at + ivec2(0, 1), far)) - p;
        vec3 toEye = uEye - p;
        float range = length(toEye);
        if (range > uWave + .4) return;
        vec3 normal = normalize(cross(a, b));
        float facing = clamp(dot(normal, toEye / range), 0., 1.);

        vec3 photo = 1. - exp(-texelFetch(tPhoto, at, 0).rgb * (uNight > .5 ? ${exposure.night} : ${exposure.day}));
        float tone = sqrt(dot(photo, vec3(.25, .6, .15))) * mix(.92, 1.12, uNight);
        int bay = bayAt(p.xz);
        bool ground = p.y < .06;
        bool isCar = bay >= 0 && !ground && p.y < 2.5 && taken[bay];
        float chance = fract(float(uint(gl_VertexID) * 2654435761u) / 4294967296.);
        // Trees and houses that come between the viewer and the lot step aside, as the solid ones do.
        if (p.z < -10.6 || abs(p.x) > 11.6) {
          float between = dot(normalize(p.xz), normalize(cameraPosition.xz));
          if (p.y > .3 && chance > 1. - smoothstep(.1, .5, between) * uOut) return;
        }
        // Contour lines, one for each metre from the lens.
        float ring = 1. - smoothstep(.02, .07, abs(fract(range) - .5));
        vec3 ink;
        float grow = 1.;
        float behind = step(dot(normal, cameraPosition - p), 0.) * uOut;
        if (uNight > .5) {
          float shade = (.35 + .65 * facing) * (.42 + 1.1 * tone);
          ink = ground ? mix(uDim, uMid, tone * .8) * (.25 + 1.1 * tone) + uMid * ring * .55
              : isCar ? mix(uMid, uCar, clamp(shade * 1.1, 0., 1.)) * (.08 + shade * shade * 1.05) * vec3(.80, .95, 1.16) * .45 + photo * (.25 + shade) * .85
              : mix(uLeaf, uMid, step(.0, 11.2 + p.z) * .5 + .15) * (.1 + shade);
          ink *= mix(1., .5, behind);
          ink *= 1.25 - .75 * smoothstep(8., 34., range);
          // Lit windows and lamps keep a spark of their own.
          if (!ground && !isCar) ink += uCrest * smoothstep(.72, 1., tone) * .55;
          grow = ground ? .55 + ring * .5 : isCar ? .95 : .68;
          if (isCar) ink = mix(ink, uUnsureInk * (.06 + shade * .75), uUnsure[bay] * .85);
        } else {
          float dark = 1. - tone;
          // A painted car prints in its own colour, a white one in blue ink.
          float hue = max(photo.r, max(photo.g, photo.b)) - min(photo.r, min(photo.g, photo.b));
          ink = ground ? mix(uDim, uMid, dark * .7 + ring * .6)
              : isCar ? mix(mix(uDim, uCar, dark * 1.15), pow(photo, vec3(1.35)) * .95, smoothstep(.06, .3, hue))
              : mix(uLeaf, uMid, dark);
          ink = mix(ink, uDim, behind * .7);
          ink = mix(ink, vec3(dot(ink, vec3(.33))) * .5 + ink * .5 + .12, smoothstep(16., 36., range) * .6);
          grow = ground ? mix(.2, .62, dark) + ring * .42 : isCar ? mix(.5, 1.1, dark) : mix(.3, .8, dark);
          // Stipple: ink dots thin out where the picture is light and near the lens, where measurements crowd together.
          float keep = pow(range / 24., 1.7) * (ground ? mix(.10, 1.05, dark * dark) + ring * .9 : isCar ? mix(.35, 4., max(dark, smoothstep(.06, .3, hue) * .6)) : mix(.25, 1.6, dark));
          if (uOut > .4 && chance > mix(1., keep, smoothstep(.4, .9, uOut))) return;
          if (isCar) ink = mix(ink, uUnsureInk * (.55 + .5 * tone), uUnsure[bay] * .85);
        }
        float crest = exp(-pow((range - uWave) * .9, 2.)) * step(uWave, ${reach - 1}.) + exp(-pow((range - uPulse) * .8, 2.)) * .55;
        vInk = mix(ink, uCrest * (uNight > .5 ? 1.7 : 1.), clamp(crest, 0., 1.) * .85);
        grow += crest * .5;

        vec4 seen = viewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * seen;
        // Large enough to join into a surface when seen from the lens.
        gl_PointSize = clamp(range * uSpread * uFocal / -seen.z * mix(1.9, 1.45, uOut) * grow, uSmallest, 40.);
        vRound = uOut;
      }`,
    fragmentShader: /* glsl */ `
      in vec3 vInk;
      in float vRound;
      out vec4 color;
      void main() {
        vec2 at = gl_PointCoord * 2. - 1.;
        if (vRound > .02 && dot(at, at) > 1.) discard;
        color = vec4(vInk, 1.);
      }`,
  }));
  points.frustumCulled = false;
  return points;
}

/** Lines of sight from the lens to some of the measured points. */
export function threads(uniforms: ReturnType<typeof measurements>, night: boolean) {
  const lines = new LineSegments(new BufferGeometry(), material(uniforms, /* glsl */ `
    out float vAlpha;
    out vec3 vInk;
    void main() {
      uint id = uint(gl_VertexID);
      ivec2 at = spot((id >> 1u) + 7u);
      gl_Position = vec4(2., 2., 2., 1.);
      if (measured(at) >= 1.) return;
      vec3 p = located(at);
      float range = distance(p, uEye);
      bool end = (id & 1u) == 1u;
      float shown = mix(.45, 1., smoothstep(0., 2., uWave - range)) * smoothstep(.35, .95, uOut);
      float pulse = exp(-pow((uPulse - range) * .18, 2.));
      vAlpha = (end ? .05 : .34) * shown * (1. + pulse * 1.6) * (uNight > .5 ? .55 : .62);
      vInk = mix(uMid, uCrest, uNight * (end ? .1 : .6));
      gl_Position = projectionMatrix * viewMatrix * vec4(end ? p : uEye, 1.);
    }`, /* glsl */ `
    in float vAlpha;
    in vec3 vInk;
    out vec4 color;
    void main() { color = vec4(vInk, vAlpha); }`, night));
  lines.geometry.setDrawRange(0, 1500);
  lines.frustumCulled = false;
  return lines;
}

function names() {
  const cell = 128;
  const ctx = surface(cell * columns, cell * 3);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "700 76px system-ui, sans-serif";
  bays.forEach(({ name }, i) => ctx.fillText(name, (i % columns + 0.5) * cell, (Math.floor(i / columns) + 0.72) * cell));
  ctx.font = "700 118px system-ui, sans-serif";
  ctx.fillText("?", cell / 2, 2.83 * cell);
  const map = new CanvasTexture(ctx.canvas);
  map.anisotropy = 8;
  return map;
}

/** The known floor plan: bay outlines, names, and a hatch wherever the camera has no line to the ground. */
export function chart(uniforms: ReturnType<typeof measurements>) {
  const own = { ...uniforms, tNames: { value: names() } };
  const mesh = new Mesh(new PlaneGeometry(27, 23).rotateX(-Math.PI / 2).translate(0, 0.03, -1.6), material(own, /* glsl */ `
    out vec2 vAt;
    void main() {
      vAt = position.xz;
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
    }`, shared + /* glsl */ `
    uniform sampler2D tNames;
    in vec2 vAt;
    out vec4 color;
    // Lays a colour over what is already there, both with their own transparency.
    vec4 over(vec4 under, vec3 tint, float a) {
      float whole = a + under.a * (1. - a);
      return vec4(mix(under.rgb, tint, a / max(whole, 1e-4)), whole);
    }
    float metres(float z) { return 1. / (uUnsee[2][3] * (z * 2. - 1.) + uUnsee[3][3]); }
    float blind(vec2 at) {
      vec4 clip = uSee * vec4(at.x, .02, at.y, 1.);
      vec2 uv = clip.xy / clip.w * .5 + .5;
      if (clip.w <= 0. || uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 0.;
      float hidden = 0.;
      for (int i = 0; i < 4; i++) {
        vec2 step = (vec2(i & 1, i >> 1) - .5) * 2.2 / uSize;
        hidden += (metres(texture(tDepth, uv + step).r) < clip.w - .22 ? .25 : 0.);
      }
      return hidden;
    }
    void main() {
      float range = distance(vec3(vAt.x, 0., vAt.y), uEye);
      float arrived = smoothstep(0., 2.5, uWave - range) * smoothstep(.05, .4, uOut);
      float px = max(fwidth(vAt.x), fwidth(vAt.y));
      vec2 edge = smoothstep(vec2(12.8, 9.4), vec2(10.4, 8.2), abs(vAt - vec2(0., -1.6)));
      float hidden = blind(vAt);

      float across = (vAt.x + vAt.y) / .36;
      float line = abs(fract(across) - .5) * .36 / 1.414;
      float hatch = mix(1. - smoothstep(.022, .022 + px, line), .22, smoothstep(.06, .16, px));
      int bay = bayAt(vAt);
      // Strongest inside a bay it makes unreadable, a trace elsewhere.
      float weight = bay >= 0 ? mix(.1, 1., uUnsure[bay]) : .34;
      vec4 ink = vec4(uUnsureInk, hidden * weight * (hatch * .62 + .03) * edge.x * edge.y);
      if (bay >= 0) {
        float free = uFree[bay], unsure = uUnsure[bay];
        vec2 middle = vec2((float(bay % ${columns}) - ${(columns - 1) / 2}.) * ${pitch}, bay < ${columns} ? -7.2 : 4.);
        vec2 local = vAt - middle;
        vec2 inset = vec2(${(pitch / 2 - 0.13).toFixed(3)}, 2.45) - abs(local);
        float border = min(inset.x, inset.y);
        float width = max(.035, px * .8);
        float outline = smoothstep(width + px, width, abs(border - width));
        float dash = smoothstep(.4, .5, abs(fract((local.x + local.y) * .9) - .5) * 2.);
        float glow = step(0., border) * (.16 + .5 * exp(-border * 3.2));
        vec3 tint = mix(mix(uMid, uFreeInk, free), uUnsureInk, unsure);
        float strong = mix(mix(.35, 1., free), dash, unsure);
        ink = over(ink, tint, clamp(outline * strong, 0., 1.));
        ink = over(ink, uFreeInk, glow * free * (uNight > .5 ? .35 : .55));
        vec2 mark = local / 2.1 + .5;
        if (all(greaterThan(mark, vec2(0.))) && all(lessThan(mark, vec2(1.)))) {
          float letter = texture(tNames, vec2(mark.x / ${columns}., (1. - mark.y) / 3.)).a;
          ink = over(ink, uUnsureInk, letter * unsure);
        }
      }
      // Names stand in the lane, where no car covers them.
      float row = vAt.y < -2. ? 0. : 1.;
      vec2 place = vec2(vAt.x / ${pitch} + ${(columns / 2).toFixed(1)}, (vAt.y - (row < .5 ? -4.05 : .85)) / ${pitch / 2} + .5);
      if (place.x > 0. && place.x < ${columns}. && place.y > 0. && place.y < 1.) {
        vec2 local = vec2((fract(place.x) - .5) * 2. + .5, place.y);
        int named = int(place.x) + int(row) * ${columns};
        if (local.x > 0. && local.x < 1.) {
          float letter = texture(tNames, vec2((floor(place.x) + local.x) / ${columns}., (2. - row + 1. - local.y) / 3.)).a;
          vec3 tint = mix(mix(uCar, uFreeInk, uFree[named]), uUnsureInk, uUnsure[named]);
          // The names are painted on the ground, so they are there before any measurement.
          ink.a *= arrived;
          color = over(ink, mix(vec3(.92), tint, arrived), letter * .95 * uOut);
          if (color.a < .004) discard;
          return;
        }
      }
      color = vec4(ink.rgb, ink.a * arrived);
      if (color.a < .004) discard;
    }`, false));
  mesh.renderOrder = 1;
  return mesh;
}

/** Corner brackets around cars the camera is sure about, and a curtain of light around free bays. */
export function marks(uniforms: ReturnType<typeof measurements>, night: boolean) {
  const corners: number[] = [];
  const owners: number[] = [];
  const walls: number[] = [];
  const homes: number[] = [];
  bays.forEach(({ kind, x, z }, bay) => {
    if (kind === "-") {
      const w = pitch / 2 - 0.13;
      const ring = [[-w, -2.45], [w, -2.45], [w, 2.45], [-w, 2.45], [-w, -2.45]];
      for (let i = 0; i < 4; i++) {
        const [a, b] = [ring[i], ring[i + 1]];
        for (const [[dx, dz], y] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]] as const) {
          walls.push(x + dx, y, z + dz);
          homes.push(bay);
        }
      }
      return;
    }
    const own = boxes.filter(box => box.bay === bay);
    const w = own[0].wide / 2 + 0.12;
    const l = own[0].long / 2 + 0.15;
    const top = Math.max(...own.map(box => box.to)) + 0.14;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.06, top]) {
      const inward = y < 1 ? 1 : -1;
      for (const [dx, dy, dz] of [[-sx * 0.42, 0, 0], [0, inward * 0.34, 0], [0, 0, -sz * 0.6]]) {
        corners.push(x + sx * w, y, z + sz * l, x + sx * w + dx, y + dy, z + sz * l + dz);
        owners.push(bay, bay);
      }
    }
  });
  const build = (at: number[], bay: number[]) => new BufferGeometry()
    .setAttribute("position", new BufferAttribute(new Float32Array(at), 3))
    .setAttribute("bay", new BufferAttribute(new Float32Array(bay), 1));
  const brackets = new LineSegments(build(corners, owners), material(uniforms, /* glsl */ `
    in float bay;
    out float vAlpha;
    void main() {
      float range = distance(position, uEye);
      vAlpha = (1. - uUnsure[int(bay)]) * smoothstep(0., 2., uWave - range) * smoothstep(.2, .7, uOut);
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
    }`, `
    uniform vec3 uCar;
    in float vAlpha;
    out vec4 color;
    void main() { color = vec4(uCar, vAlpha * .9); }`, false));
  const curtain = new Mesh(build(walls, homes), material(uniforms, /* glsl */ `
    in float bay;
    out float vAlpha;
    out float vUp;
    void main() {
      float on = uFree[int(bay)];
      vUp = position.y;
      vAlpha = on * smoothstep(0., 2., uWave - distance(position, uEye)) * smoothstep(.2, .7, uOut);
      gl_Position = projectionMatrix * viewMatrix * vec4(position.x, position.y * 1.5 * on, position.z, 1.);
    }`, `
    uniform vec3 uFreeInk;
    in float vAlpha;
    in float vUp;
    out vec4 color;
    void main() { color = vec4(uFreeInk, vAlpha * pow(1. - vUp, 2.2) * ${night ? ".5" : ".34"}); }`, night));
  curtain.material.side = DoubleSide;
  brackets.renderOrder = 2;
  curtain.renderOrder = 3;
  return [brackets, curtain];
}

/**
 * The solid street behind everything else. It is drawn in its own colours until the wave passes,
 * and stays as a faint trace afterwards, so the points always sit on the car park they came from.
 */
export function ground(uniforms: ReturnType<typeof measurements>, night: boolean, back: Color, real: Texture, depth: Texture) {
  const own = { ...uniforms, tReal: { value: real }, tFar: { value: depth }, uBehind: { value: new Matrix4() }, uBack: { value: back } };
  const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: own, glslVersion: GLSL3, depthFunc: AlwaysDepth,
    vertexShader: `out vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: shared + /* glsl */ `
      uniform sampler2D tReal;
      uniform highp sampler2D tFar;
      uniform mat4 uBehind, projectionMatrix;
      uniform vec3 uBack;
      in vec2 vAt;
      out vec4 color;
      void main() {
        float z = texture(tFar, vAt).r;
        vec4 p = uBehind * vec4(vAt * 2. - 1., z * 2. - 1., 1.);
        float away = 1. / p.w;
        p.xyz /= p.w;
        vec3 light = texture(tReal, vAt).rgb;
        vec3 real = 1. - exp(-light * ${night ? exposure.night : exposure.day});
        float tone = sqrt(dot(real, vec3(.25, .6, .15)));
        float range = distance(p.xyz, uEye);
        float arrived = z < 1. ? smoothstep(-.3, .5, uWave - range) : smoothstep(${reach - 8}., ${reach}., uWave);
        ${night
          ? `vec3 trace = mix(uDim, uMid, tone) * tone * .20 + real * .035;`
          : `vec3 trace = mix(uBack, uMid, pow(1. - tone, 1.3) * .34);`}
        vec3 shown = mix(${night ? `light * ${exposure.night} / ${film}` : "real"}, trace, arrived);
        float crest = exp(-pow((range - uWave) * 1.7, 2.)) * smoothstep(1., 7., uWave) * (z < 1. ? 1. : 0.);
        shown = mix(shown, uCrest * ${night ? "1.5" : "1."}, crest * .8);
        // From outside, the street runs out into the page's own ground instead of ending at an edge.
        vec2 from = (p.xz - vec2(0., -3.)) / vec2(1.12, 1.);
        float edge = smoothstep(22., mix(15., 9., arrived), length(from)) * (z < 1. ? 1. : 0.);
        shown = mix(shown, uBack, (1. - mix(edge, edge * edge, arrived)) * smoothstep(.0, .55, uOut));
        color = vec4(shown, 1.);
        // Set back a little, so that the points measured on a surface lie in front of it.
        float back = away * 1.003 + .07;
        gl_FragDepth = z >= 1. || (edge < .02 && uOut > .5) ? 1. : clamp((projectionMatrix[3][2] / back - projectionMatrix[2][2]) * .5 + .5, 0., 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, behind: own.uBehind.value };
}
