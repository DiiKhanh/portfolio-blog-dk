import {
  Color, DepthTexture, GLSL3, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial, Vector2,
  WebGLRenderTarget, type WebGLRenderer,
} from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/** How quickly the night picture runs into white. */
export const film = "1.35";

/** Draws the cloud to the screen: edges from depth, glow at night and paper by day. */
export function finish(night: boolean, back: Color, ink: Color) {
  const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthTexture: new DepthTexture(4, 4) });
  const bloom = night ? new UnrealBloomPass(new Vector2(4, 4), 0.32, 0.3, 1.0) : null;
  const uniforms = {
    tView: { value: target.texture }, tDepth: { value: target.depthTexture },
    uTexel: { value: new Vector2() }, uClip: { value: new Vector2() },
    uBack: { value: back }, uInk: { value: ink }, uMachine: { value: 0 }, uRadius: { value: 1 }, uOut: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms, glslVersion: GLSL3, depthTest: false, depthWrite: false,
    vertexShader: `out vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tView;
      uniform highp sampler2D tDepth;
      uniform vec2 uTexel, uClip;
      uniform vec3 uBack, uInk;
      uniform float uMachine, uRadius, uOut;
      in vec2 vAt;
      out vec4 color;
      float hash(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * .1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float far(vec2 at) {
        float z = texture(tDepth, at).r;
        return log2(uClip.x * uClip.y / (uClip.y - z * (uClip.y - uClip.x)));
      }
      void main() {
        vec3 view = texture(tView, vAt).rgb;
        // Eye-dome lighting: a point is shaded by how far it lies behind its neighbours on the screen.
        float here = far(vAt);
        float edge = 0.;
        for (int i = 0; i < 8; i++) {
          float turn = float(i) * .7854;
          vec2 way = vec2(cos(turn), sin(turn)) * uRadius * (i % 2 == 0 ? 1. : 1.9);
          edge += max(0., here - far(vAt + way * uTexel));
        }
        // The empty background is never shaded, or every outline would get a dark rim.
        float shade = texture(tDepth, vAt).r >= 1. ? 1. : exp(-edge * ${night ? "9." : "7."});
        vec2 middle = vAt - .5;
        float vignette = dot(middle, middle);
        ${night ? /* glsl */ `
        view *= mix(1., mix(.22, 1., shade), uMachine);
        view += vec3(.0022, .0060, .0170) * (1. - smoothstep(0., .42, vignette)) * uOut;
        view *= 1. - vignette * .75;
        view = 1. - exp(-view * ${film});
        ` : /* glsl */ `
        view = mix(uInk * .55, view, mix(1., mix(.30, 1., shade), uMachine));
        // Paper takes ink unevenly.
        float tooth = hash(floor(gl_FragCoord.xy / max(1., uRadius)));
        view = mix(view, uBack, tooth * .13 * uMachine);
        view *= 1. - (vignette * .10 + (tooth - .5) * .018 * uMachine) * uOut;
        `}
        color = linearToOutputTexel(vec4(view, 1.));
        color.rgb += (hash(gl_FragCoord.xy + 7.) - .5) / 255.;
      }`,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), material);
  sheet.frustumCulled = false;
  const camera = new OrthographicCamera();
  return {
    target, uniforms,
    resize(width: number, height: number, ratio: number) {
      target.setSize(width, height);
      bloom?.setSize(width / 2, height / 2);
      uniforms.uTexel.value.set(1 / width, 1 / height);
      uniforms.uRadius.value = ratio;
    },
    draw(renderer: WebGLRenderer) {
      // Its first argument is unused by this pass; it adds the glow to the second.
      bloom?.render(renderer, target, target, 0, false);
      renderer.setRenderTarget(null);
      renderer.render(sheet, camera);
    },
    dispose() {
      target.depthTexture?.dispose();
      target.dispose();
      bloom?.dispose();
      material.dispose();
      sheet.geometry.dispose();
    },
  };
}
