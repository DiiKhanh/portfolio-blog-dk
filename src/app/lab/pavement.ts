import {
  EquirectangularReflectionMapping, Group, MeshStandardMaterial,
  PlaneGeometry, ShaderMaterial,
} from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { floor, surface, texture } from "./model";

export function lightingMap(night: boolean) {
  const ctx = surface(512, 256);
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, night ? "#889bd9" : "#fff7ed");
  sky.addColorStop(0.48, night ? "#23284d" : "#cadfeb");
  sky.addColorStop(0.53, night ? "#140e2a" : "#d6ae8f");
  sky.addColorStop(1, night ? "#070818" : "#887f82");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = night ? ["#ff6b48", "#a3f9ff", "#ffffff"][i % 3] : "#ffffff";
    ctx.fillRect(i * 43, 42 + (i % 3) * 23, 9 + (i % 4) * 6, 67);
  }
  const map = texture(ctx);
  map.mapping = EquirectangularReflectionMapping;
  return map;
}

function markings(night: boolean) {
  const ctx = surface(1536, 1536);
  ctx.scale(64, 64);
  ctx.translate(12, 12);
  ctx.fillStyle = night ? "#242e48" : "#817f85";
  ctx.fillRect(-12, -12, 24, 24);
  ctx.fillStyle = night ? "#a4b9d3" : "#fff5d9";
  for (const side of [-1, 1]) {
    for (let x = -6; x <= 6; x += 3) {
      ctx.fillRect(x - 0.05, side < 0 ? -8 : 2.65, 0.1, 5.35);
      ctx.fillRect(x - 0.24, side < 0 ? -2.75 : 2.65, 0.48, 0.1);
    }
    ctx.fillRect(-6, side * 8, 12, 0.1);
    for (let z = -2.1; z < 2.3; z += 0.65) ctx.fillRect(side * 7.85 - 0.8, z, 1.6, 0.33);
    for (let j = 0; j < 8; j++) ctx.fillRect(6.38 + j * 0.34, side * 5.3, 0.14, 0.08);
    ctx.save();
    ctx.translate(side * 4.4, 0);
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(0.08, -0.6);
    ctx.lineTo(0.08, -0.19);
    ctx.lineTo(-1, -0.19);
    ctx.lineTo(-1, 0.19);
    ctx.lineTo(0.08, 0.19);
    ctx.lineTo(0.08, 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#ffb836";
  for (const z of [-2.28, 2.28]) ctx.fillRect(-6.1, z, 12.2, 0.065);

  const pixels = ctx.getImageData(0, 0, 1536, 1536);
  let seed = 83;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = Math.imul(seed, 16807) >>> 0;
    const noise = (seed / 4294967296 - 0.5) * (night ? 19 : 25);
    for (let c = 0; c < 3; c++) pixels.data[i + c] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = texture(ctx);
  map.anisotropy = 4;
  return map;
}

export function pavement(parent: Group, night: boolean) {
  const map = markings(night);
  if (!night) {
    floor(parent, new MeshStandardMaterial({ map, roughness: 0.92 }), 0, 0, 0, 20, 17.4);
    map.repeat.set(20 / 24, 17.4 / 24);
    map.offset.set(2 / 24, 3.3 / 24);
    return;
  }
  const mirror = new Reflector(new PlaneGeometry(76, 76), {
    textureWidth: 768, textureHeight: 512, multisample: 0, clipBias: 0.001,
  });
  mirror.rotation.x = -Math.PI / 2;
  parent.add(mirror);
  const shader = mirror.material as ShaderMaterial;
  shader.uniforms.road = { value: map };
  shader.vertexShader = `
    uniform mat4 textureMatrix;
    varying vec4 projection;
    varying vec2 point;
    void main() {
      point = position.xy;
      projection = textureMatrix * vec4(position, 1.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`;
  shader.fragmentShader = `
    uniform sampler2D road, tDiffuse;
    varying vec4 projection;
    varying vec2 point;
    float hash(vec2 p) {
      vec3 q = fract(p.xyx * .1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = smoothstep(vec2(0.), vec2(1.), fract(p));
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                 mix(hash(i+vec2(0,1)), hash(i+vec2(1)), f.x), f.y);
    }
    void main() {
      vec2 uv = projection.xy / projection.w;
      float grain = noise(point * vec2(27., 65.));
      float rain = noise(point * vec2(5., 20.));
      float wet = smoothstep(.18,.85,noise(point*.5) * .75 + noise(point*2.)*.25);
      vec2 ripple = vec2(grain-.5, rain+grain-1.) * vec2(.006,.019) * (1.3-wet);
      vec3 reflection = texture2D(tDiffuse, uv + ripple).rgb * .46;
      for (int i = 1; i <= 3; i++) {
        vec2 delta = vec2(0., float(i)*.004*(1.2-wet));
        reflection += (texture2D(tDiffuse,uv+ripple+delta).rgb +
                       texture2D(tDiffuse,uv+ripple-delta).rgb) * .09;
      }
      vec3 asphalt = texture2D(road, point/24.+.5).rgb;
      vec3 color = asphalt*(.55+.45*grain) + reflection*(.15+.52*wet)*(.68+grain*.48);
      float vignette = smoothstep(5., 15., length(point));
      gl_FragColor = vec4(color*(1.-.46*vignette),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  return mirror;
}
