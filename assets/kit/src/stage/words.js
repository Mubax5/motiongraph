import * as THREE from 'three';
import { ROOM } from './glsl';
import { OUT, run } from '../film/time';
import content from '../../content.json';

const FONT = `"${content.font}"`;
const letter = {
  vertexShader: `${ROOM} uniform mat4 uPose; varying vec2 vUv; varying vec3 vAt; void main(){ vUv=uv; vec4 w=uPose*vec4(position,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${ROOM} uniform sampler2D uLetter; uniform sampler2D uScene; uniform vec2 uPixel; uniform float uSeen; uniform float uBlur; uniform vec3 uInk; uniform float uHide; varying vec2 vUv; varying vec3 vAt;
  void main(){ float a=0.; if(uBlur<.01) a=texture2D(uLetter,vUv,-.6).a; else { float n=0.; for(int x=-3;x<=3;x++) for(int y=-3;y<=3;y++){ float w=exp(-float(x*x+y*y)*.16); a+=texture2D(uLetter,vUv+vec2(float(x),float(y))*uBlur*.022).a*w; n+=w; } a/=n; }
    float there=texture2D(uScene,gl_FragCoord.xy*uPixel).a; float d=length(vAt-uEye); a*=mix(1.,smoothstep(d-.04,d+.04,there),uHide); gl_FragColor=vec4(uInk,a*uSeen); }`,
};
/** A soft shade behind a line, so white letters hold up in front of a bright window. */
const shade = { vertexShader: letter.vertexShader, fragmentShader: `${ROOM} uniform sampler2D uScene; uniform vec2 uPixel; uniform float uSeen; varying vec2 vUv; varying vec3 vAt; void main(){ vec2 q=abs(vUv-.5)*2.; float a=smoothstep(1.,.25,q.x)*smoothstep(1.,.1,q.y); float d=length(vAt-uEye); a*=smoothstep(d-.04,d+.04,texture2D(uScene,gl_FragCoord.xy*uPixel).a); gl_FragColor=vec4(.012,.016,.012,a*uSeen); }` };
const HIGH = 256; const PAD = 60;

/** A line of large letters standing in the world. Things nearer to the camera pass in front of them. */
export class Words {
  /** The size at which this line is so many metres wide. */
  static size(text, wide, weight = 600, tight = -0.045) { const ruler = document.createElement('canvas').getContext('2d'); ruler.font = `${weight} ${HIGH}px ${FONT}`; ruler.letterSpacing = `${tight * HIGH}px`; return wide / ((ruler.measureText(text).width - tight * HIGH) / HIGH); }

  /** `size`, or smaller if the line would otherwise become wider than `like` is: the camera has been set for a line of that length. */
  static fit(text, size, like, weight = 600, tight = -0.045) { return Math.min(size, size * 1.06 * Words.size(text, 1, weight, tight) / Words.size(like, 1, weight, tight)); }

  constructor(world, text, { size = 1, ink = [1, 1, 1], weight = 600, hide = 1, tight = -0.045, veil = 0 } = {}) {
    const ruler = document.createElement('canvas').getContext('2d'); ruler.font = `${weight} ${HIGH}px ${FONT}`; ruler.letterSpacing = `${tight * HIGH}px`;
    const wide = ruler.measureText(text).width - tight * HIGH; this.width = wide / HIGH * size;
    if (veil) { this.veil = { value: 0 }; this.veilPose = { value: new THREE.Matrix4() }; this.dark = veil; world.add(new THREE.PlaneGeometry(this.width * 1.55, size * 2.5), shade, { uPose: this.veilPose, uSeen: this.veil }, { over: true }); }
    this.letters = [...text].map((sign, index) => {
      const x = ruler.measureText(text.slice(0, index + 1)).width - ruler.measureText(sign).width; const w = ruler.measureText(sign).width;
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(w) + PAD * 2, height: HIGH * 1.5 }); const c = canvas.getContext('2d');
      c.font = ruler.font; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.fillText(sign, PAD, HIGH * 1.05);
      const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 8; texture.premultiplyAlpha = false;
      const uniforms = { uLetter: { value: texture }, uPose: { value: new THREE.Matrix4() }, uSeen: { value: 0 }, uBlur: { value: 0 }, uInk: { value: new THREE.Color(...ink) }, uHide: { value: hide } };
      const mesh = world.add(new THREE.PlaneGeometry(canvas.width / HIGH * size, 1.5 * size), letter, uniforms, { over: true });
      return { mesh, uniforms, x: (x + w / 2 - wide / 2) / HIGH * size, sign };
    });
    this.size = size;
  }

  /** `each(index, count)` gives a letter's own { x, y, z, scale, tip, seen, blur, ink } on top of where the line stands. */
  place(at, turn, each) {
    const base = new THREE.Matrix4().compose(new THREE.Vector3(...at), turn || new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    let most = 0;
    this.letters.forEach(({ mesh, uniforms, x }, index) => {
      const { x: dx = 0, y = 0, z = 0, scale = 1, tip = 0, seen = 1, blur = 0, ink } = each(index, this.letters.length);
      uniforms.uPose.value.copy(base).multiply(new THREE.Matrix4().compose(new THREE.Vector3(x + dx, y + this.size * 0.30, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, 0, 0)), new THREE.Vector3(scale, scale, scale)));
      uniforms.uSeen.value = seen; uniforms.uBlur.value = blur; if (ink) uniforms.uInk.value.set(...ink); mesh.visible = seen > 0.002; most += seen / this.letters.length;
    });
    if (this.veil) { this.veil.value = most * this.dark; this.veilPose.value.copy(base).multiply(new THREE.Matrix4().makeTranslation(0, this.size * 0.3, -0.06)); }
  }
}
/** Each letter comes up from below and from close by, out of focus, a moment after the one before. It leaves upwards. */
export const rise = (t, at, until = 1e9, { step = 0.045, takes = 1.1, size = 1 } = {}) => (index, count) => { const k = run(t, at + index * step, at + index * step + takes, OUT); const g = run(t, until + index * 0.018, until + index * 0.018 + 0.42, (v) => v * v * v); return { y: ((1 - k) * -0.55 + g * 0.5) * size, z: ((1 - k) * 0.9 - g * 0.4) * size, x: (1 - k) * (index - count / 2) * 0.10 * size, tip: (1 - k) * 0.9 - g * 0.8, scale: 1 - g * 0.25, seen: Math.min(1, k * 1.5) * (1 - g), blur: (1 - k) * 1.5 + g * 1.2 }; };
