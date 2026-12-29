import * as THREE from 'three';
import { ROOM } from './glsl';

const letters = {
  vertexShader: `${ROOM} attribute vec4 rect; attribute float order; uniform mat4 uPose; uniform vec2 uSize; uniform float uPen; uniform float uRise; varying vec2 vUv; varying float vK; varying vec3 vAt; varying vec2 vOwn;
  void main(){ float k=clamp((uPen-order)/uRise,0.,1.); vK=k; float e=1.-pow(1.-k,3.6); vec2 mid=(rect.xy+rect.zw)*.5; vec2 half2=(rect.zw-rect.xy)*.5; vOwn=position.xy*2.; vUv=mid+position.xy*2.*half2; float s=mix(.35,1.,e)+.10*sin(k*3.1416); vec2 q=(mid-.5+position.xy*2.*half2*s)*uSize; float side=mod(order,2.)*2.-1.;
    vec3 p=vec3(q+vec2((1.-e)*.012,-(1.-e)*.022+.004*sin(k*3.1416)),.0016+(1.-e)*.045); p.x+=(1.-e)*.006*side; vec4 w=uPose*vec4(p,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; if(k<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: `${ROOM} uniform sampler2D uText; varying vec2 vUv; varying float vK; varying vec3 vAt; varying vec2 vOwn; void main(){ vec3 c=texture2D(uText,vUv,(1.-smoothstep(0.,.5,vK))*3.2-.5).rgb; float dark=clamp((1.-dot(c,vec3(.333)))*1.12,0.,1.); vec3 hot=mix(SWEEP1,SWEEP2,smoothstep(.05,.30,vK)); hot=mix(hot,ACCENT*.74,smoothstep(.28,.60,vK)); vec3 ink=mix(hot,vec3(.012),smoothstep(.62,1.,vK)); gl_FragColor=vec4(ink,dark*smoothstep(0.,.22,vK)); }`,
};
const caret = { vertexShader: letters.vertexShader.replace(/void main[\s\S]*/, 'uniform float uX; uniform float uY; void main(){ vUv=uv; vec4 w=uPose*vec4(position.xy*vec2(.0022,.026)+vec2(uX,uY),.0018,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }'), fragmentShader: `${ROOM} varying vec3 vAt; uniform float uOn; void main(){ if(uOn<.5) discard; gl_FragColor=vec4(ACCENT*.66,1.); }` };
const BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/** The words in the app's message box, taken letter by letter from its photograph so that each one can arrive by itself. */
export class Typed {
  /** `row` is where the line stands in the piece, from its top, in pixels. */
  constructor(world, card, image, row, from = 12, to = 420) {
    const { width, height } = card.box; const scale = image.image.width / width; const [top, low] = row;
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round((to - from) * scale), height: Math.round((low - top) * scale) }); const c = canvas.getContext('2d', { willReadFrequently: true });
    c.drawImage(image.image, -from * scale, -top * scale); const { data } = c.getImageData(0, 0, canvas.width, canvas.height); const ink = Array.from({ length: canvas.width }, (_, x) => { for (let y = 0; y < canvas.height; y += 1) if (data[(y * canvas.width + x) * 4] < 150) return true; return false; });
    const spans = []; for (let x = 0, open = -1; x <= ink.length; x += 1) { if (ink[x] && open < 0) open = x; if (!ink[x] && open >= 0) { spans.push([open, x]); open = -1; } }
    this.spans = spans.map(([a, b]) => [from + a / scale, from + b / scale]); const count = spans.length;
    const geometry = new THREE.InstancedBufferGeometry(); const plane = new THREE.PlaneGeometry(1, 1); geometry.index = plane.index; geometry.setAttribute('position', plane.attributes.position); geometry.instanceCount = count;
    geometry.setAttribute('rect', new THREE.InstancedBufferAttribute(Float32Array.from(this.spans.flatMap(([a, b]) => [(a - 0.5) / width, 1 - low / height, (b + 0.5) / width, 1 - top / height])), 4)); geometry.setAttribute('order', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1));
    const size = { value: new THREE.Vector2(...card.size) }; this.pen = { value: 0 }; this.count = count; this.card = card; this.width = width; this.height = height; this.middle = (top + low) / 2;
    this.mesh = world.add(geometry, letters, { uPose: { value: card.pose }, uSize: size, uText: { value: image }, uPen: this.pen, uRise: { value: 7.5 } }, BLEND);
    this.x = { value: 0 }; this.on = { value: 1 }; this.caret = world.add(new THREE.PlaneGeometry(1, 1), caret, { uPose: { value: card.pose }, uX: this.x, uY: { value: (0.5 - this.middle / height) * card.size[1] }, uOn: this.on });
  }

  /** `k` from 0 (nothing yet) to 1 (all of it there). Returns where the pen is, across the piece. */
  write(k, t) {
    this.pen.value = k * (this.count + 7.5); const at = Math.max(0, Math.min(this.count - 1, this.pen.value)); const i = Math.floor(at); const edge = (n) => this.spans[Math.max(0, Math.min(this.count - 1, n))][1];
    const x = (this.pen.value <= 0 ? this.spans[0][0] : edge(i - 1 < 0 ? 0 : i - 1) + (edge(i) - edge(i - 1 < 0 ? 0 : i - 1)) * (at - i)) + 2.2; this.x.value = (x / this.width - 0.5) * this.card.size[0];
    this.on.value = k >= 1 || k <= 0 ? Number(Math.floor(t * 2.2) % 2 === 0) : 1; return this.x.value;
  }

  show(on) { this.mesh.visible = on; this.caret.visible = on; }
}
