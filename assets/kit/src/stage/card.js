import * as THREE from 'three';
import { ROOM } from './glsl';

const cache = new Map();
/** A photograph of the app. */
export function photo(name) {
  if (!cache.has(name)) cache.set(name, new THREE.TextureLoader().loadAsync(`/shots/${name}.png`).then((texture) => { texture.anisotropy = 16; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; return texture; }));
  return cache.get(name);
}

const slab = {
  vertexShader: `${ROOM} uniform mat4 uPose; uniform vec2 uSize; uniform float uGrow; varying vec3 vAt; varying vec3 vN; varying vec2 vUv; varying float vFace; void main(){ vec3 own=position; own.y+=step(0.,position.y)*uGrow; vUv=own.xy/uSize+.5; vFace=step(.9,normal.z); vN=normalize(mat3(uPose)*normal); vec4 w=uPose*vec4(own,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${ROOM} uniform vec4 uEmpty[3]; uniform vec3 uEmptied; uniform sampler2D uA; uniform sampler2D uB; uniform float uMix; uniform vec4 uWipe; uniform vec4 uBlank; uniform vec3 uBlankInk; uniform vec3 uEdge; uniform float uBright; uniform float uGloss; uniform vec2 uSize; uniform vec4 uApart; varying vec3 vAt; varying vec3 vN; varying vec2 vUv; varying float vFace;
  vec3 light(vec3 c){ return pow(c,vec3(2.2)); }
  void main(){
    if(uApart.w>0.){ vec2 q=(vUv-.5)*uSize; vec2 cell=floor(q/.018); vec2 mid=(cell+.5)*.018; float k=uApart.w*uApart.z-length(mid-uApart.xy)+(hash(cell)-.5)*.10; if(length(q-mid)/.018<smoothstep(0.,.30,k)*.78) discard; }
    vec3 n=normalize(vN); vec3 v=normalize(uEye-vAt); vec3 a=light(texture2D(uA,vUv,-.45).rgb); vec3 b=light(texture2D(uB,vUv,-.45).rgb); vec3 c=mix(a,b,uMix);
    /* Words that are being typed: what is already there, and a run of colour where the writing is. */
    if(uWipe.w>0.&&vUv.y>uWipe.x&&vUv.y<uWipe.y){ float x=vUv.x-uWipe.z; vec3 bare=light(uBlankInk); c=mix(a,bare,smoothstep(-.004,.004,x)); float ink=clamp(length(bare-a)*1.3,0.,1.); vec3 run=mix(vec3(.30,.72,.04),mix(vec3(1.,.52,.16),vec3(1.,.30,.42),smoothstep(-.06,0.,x)),smoothstep(-.16,-.04,x)); c=mix(c,mix(bare,run,ink),smoothstep(-.26,-.05,x)*step(x,.0)*min(1.,uWipe.w)); }
    if(uBlank.z>0.){ vec2 q=abs(vUv-uBlank.xy)-uBlank.zw; if(q.x<0.&&q.y<0.) c=light(uBlankInk); }
    for(int i=0;i<3;i++){ vec2 q=abs(vUv-uEmpty[i].xy)-uEmpty[i].zw; if(uEmpty[i].z>0.&&q.x<0.&&q.y<0.) c=mix(c,light(uBlankInk),uEmptied[i]); }
    vec3 r=reflect(-v,n); float sheen=smoothstep(.25,1.,r.y*.75+r.x*.35+.18*sin(vAt.x*1.4+uTime*.4)); float fres=pow(1.-max(dot(n,v),0.),4.);
    c=mix(uEdge*(.55+.75*max(n.y*.8-n.x*.4+.35,0.)),c*uBright,vFace)+uGloss*(sheen*.055+fres*.32)*vec3(1.,.985,.95);
    gl_FragColor=put(c,vAt);
  }`,
};
const under = {
  vertexShader: `${ROOM} uniform mat4 uPose; uniform vec2 uSize; varying vec2 vQ; varying vec3 vAt; void main(){ vQ=position.xy*(uSize+vec2(1.6)); vec4 w=uPose*vec4(vQ,0.,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${ROOM} uniform vec2 uSize; uniform float uGrow; uniform float uSpread; uniform vec4 uTint; varying vec2 vQ; varying vec3 vAt; void main(){ vec2 q=abs(vQ-vec2(0.,uGrow*.5))-(uSize+vec2(0.,uGrow))*.5+.04; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.04; float a=1.-smoothstep(-uSpread,uSpread,d); gl_FragColor=vec4(uTint.rgb,a*a*uTint.a); }`,
};

function rounded(w, h, r) { const s = new THREE.Shape(); const [x, y] = [-w / 2, -h / 2]; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }

/** A piece of the app as a thing: a slab with the photograph on its face. One unit is 1000 pixels of the app. */
export class Card {
  /** `box` is where the piece was on the page, in pixels. `radius` is its corner, also in pixels. */
  constructor(world, a, { b = a, box, radius = 18, thick = 0.018, edge = [0.9, 0.9, 0.88], shadow = [0.10, 0.10, 0.06, 0.30], spread = 0.16, gloss = 1, bright = 1, inset = 1 } = {}) {
    const width = (box?.width ?? a.image.width / 3) / 1000; const height = (box?.height ?? a.image.height / 3) / 1000; this.size = [width, height]; this.box = box;
    const trim = inset / 1000; const shape = rounded(width - trim * 2, height - trim * 2, Math.max(0.0005, radius / 1000 - trim));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0014, bevelOffset: -0.0014, bevelSegments: 3, curveSegments: 14 }); geometry.translate(0, 0, -thick - 0.0022);
    this.pose = new THREE.Matrix4(); this.lower = new THREE.Matrix4(); const size = { value: new THREE.Vector2(width, height) };
    const grow = this.grow = { value: 0 };
    if (shadow) this.shadow = world.add(new THREE.PlaneGeometry(1, 1), under, { uPose: { value: this.lower }, uSize: size, uGrow: grow, uSpread: { value: spread }, uTint: { value: new THREE.Vector4(...shadow) } }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.mesh = world.add(geometry, slab, { uA: { value: a }, uB: { value: b }, uMix: { value: 0 }, uWipe: { value: new THREE.Vector4() }, uBlank: { value: new THREE.Vector4() }, uBlankInk: { value: new THREE.Color(1, 1, 1) }, uPose: { value: this.pose }, uSize: size, uEdge: { value: new THREE.Color(...edge) }, uBright: { value: bright }, uGloss: { value: gloss }, uApart: { value: new THREE.Vector4() }, uGrow: grow, uEmpty: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uEmptied: { value: new THREE.Vector3() } });
    this.uniforms = this.mesh.userData.material.uniforms; this.dark = shadow?.[3] ?? 0;
  }

  /** Where it is, how it is turned and how large. `lift` is how far it floats above what its shadow falls on. */
  place(at, turn = [0, 0, 0], scale = 1, lift = 0.12) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')); this.pose.compose(new THREE.Vector3(...at), q, new THREE.Vector3(scale, scale, scale));
    const back = new THREE.Vector3(0.012, -lift * 0.42, -lift).applyQuaternion(q).add(new THREE.Vector3(...at)); this.lower.compose(back, q, new THREE.Vector3(scale, scale, scale));
    this.show(scale > 0.01); return this;
  }

  /** On another card, at the very place it had on the page, raised by `up` and moved by `shift`. */
  on(card, up = 0.0005, scale = 1, shift = [0, 0], tip = [0, 0, 0], lift = up) {
    const x = (this.box.x + this.box.width / 2 - card.box.x - card.box.width / 2) / 1000 + shift[0]; const y = -(this.box.y + this.box.height / 2 - card.box.y - card.box.height / 2) / 1000 + shift[1];
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, up), new THREE.Quaternion().setFromEuler(new THREE.Euler(...tip)), new THREE.Vector3(scale, scale, scale)); this.pose.multiplyMatrices(card.pose, local);
    this.lower.multiplyMatrices(card.pose, new THREE.Matrix4().compose(new THREE.Vector3(x, y - lift * 0.35, up - lift + 0.0012), new THREE.Quaternion(), new THREE.Vector3(scale, scale, scale))); this.show(scale > 0.01); return this;
  }

  /** Leaves place number `n` on the card empty, by `k`. The place is given in pixels of the piece: left, top, width, height. */
  empty(n, [x, y, w, h], k) { const { width, height } = this.box; this.uniforms.uEmpty.value[n].set((x + w / 2) / width, 1 - (y + h / 2) / height, w / 2 / width, h / 2 / height); this.uniforms.uEmptied.value.setComponent(n, k); }

  show(on) { this.mesh.visible = on; if (this.shadow) this.shadow.visible = on; }

  fade(k) { if (this.shadow) this.shadow.userData.material.uniforms.uTint.value.w = this.dark * k; }
}
