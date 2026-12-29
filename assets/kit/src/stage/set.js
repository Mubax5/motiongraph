import * as THREE from 'three';
import { ROOM } from './glsl';

const backdrop = {
  vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*20.,1.); gl_Position.z=gl_Position.w*.99999; }`,
  fragmentShader: `${ROOM} uniform vec3 uInks[4]; uniform float uSoft; varying vec3 vDir;
  void main(){ vec3 d=normalize(vDir); vec2 p=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*1.15; float t=uTime*.10; vec2 w=vec2(fbm(p*.9+t),fbm(p*.9+7.-t))*1.6; float a=fbm(p*.75+w*.9+vec2(t,0.)); float b=fbm(p*.6+w.yx*.8+vec2(4.,-t)); vec3 c=mix(uInks[0],uInks[1],smoothstep(.30,.68,a)); c=mix(c,uInks[2],smoothstep(.42,.74,b)*uSoft); c=mix(c,uInks[3],smoothstep(.62,-.55,p.y+.5*(a-.5))*.75); gl_FragColor=vec4(pow(c,vec3(2.2)),40.); }`,
};
/** What stands behind a scene: four colours that drift into one another. */
export class Backdrop { constructor(world, inks, soft = 1) { this.sets = inks[0].map ? inks : [inks]; [inks] = this.sets; this.mesh = world.add(new THREE.SphereGeometry(1, 48, 32), backdrop, { uInks: { value: inks.map((ink) => new THREE.Color().setStyle(ink, THREE.LinearSRGBColorSpace)) }, uSoft: { value: soft } }, { depthWrite: false }); this.mesh.renderOrder = -1; this.inks = this.mesh.userData.material.uniforms.uInks.value; this.tones = this.sets.map((set) => set.map((ink) => new THREE.Color().setStyle(ink, THREE.LinearSRGBColorSpace))); }
  /** From one set of colours to another. */
  turn(from, to, k) { this.inks.forEach((ink, index) => ink.lerpColors(this.tones[from][index], this.tones[to][index], k)); } }

const dots = {
  vertexShader: `${ROOM} attribute vec2 cell; uniform mat4 uPose; uniform vec2 uHit; uniform float uWave; uniform float uGrow; uniform float uCalm; uniform float uStep; varying vec3 vAt; varying vec2 vQ; varying float vK; varying float vSeed;
  void main(){ float d=length(cell-uHit); float k=exp(-pow((d-uWave)/.20,2.))*smoothstep(0.,.12,uWave)+.55*exp(-pow((d-uWave+.42)/.16,2.))*smoothstep(.42,.5,uWave); float rest=uCalm*(.55+.45*sin(cell.x*2.1+uTime*.9)*sin(cell.y*2.7-uTime*.7)); float full=smoothstep(0.,1.,(uGrow*4.2-d)/1.2); float r=uStep*(.085*rest+.33*k+.95*full); vK=max(k,full); vSeed=hash(cell*31.7); vQ=position.xy; vec4 w=uPose*vec4(cell+position.xy*r*2.,.16*k+uStep*.42*rest*sin(cell.x*3.+cell.y*2.+uTime),1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${ROOM} uniform vec3 uCalmInk; uniform vec3 uHot; uniform vec3 uRim; uniform vec3 uFull; uniform float uGrow; varying vec3 vAt; varying vec2 vQ; varying float vK; varying float vSeed; void main(){ float r=length(vQ)*2.; if(r>1.) discard; vec3 c=mix(uCalmInk,mix(uHot,uRim,vSeed*vSeed),smoothstep(.02,.35,vK)); c=mix(c,uFull,smoothstep(.02,.26,uGrow*1.1-vSeed*.05)); gl_FragColor=put(c,vAt); }`,
};
/** A field of dots that a press sends a wave through. The wave lifts them; at the end they grow until nothing is left between them. */
export class DotField {
  constructor(world, { wide = 5.2, high = 3.2, step = 0.036, calm = '#d9b48c', hot = '#7fd01a', full = '#0c1626', rim = hot } = {}) {
    const shape = new THREE.CircleGeometry(0.5, 14); const geometry = new THREE.InstancedBufferGeometry(); geometry.index = shape.index; geometry.setAttribute('position', shape.attributes.position); const cells = [];
    for (let y = -high / 2, row = 0; y <= high / 2; y += step * 0.866, row += 1) for (let x = -wide / 2 + (row % 2) * step / 2; x <= wide / 2; x += step) cells.push(x, y);
    geometry.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(cells), 2)); geometry.instanceCount = cells.length / 2; this.pose = new THREE.Matrix4(); const ink = (value) => ({ value: new THREE.Color(value) });
    this.mesh = world.add(geometry, dots, { uPose: { value: this.pose }, uHit: { value: new THREE.Vector2() }, uWave: { value: 0 }, uGrow: { value: 0 }, uCalm: { value: 1 }, uStep: { value: step }, uCalmInk: ink(calm), uHot: ink(hot), uRim: ink(rim), uFull: ink(full) }); this.uniforms = this.mesh.userData.material.uniforms;
  }
  set({ z = -0.2, y = 0, tilt = 0, hit, wave = 0, grow = 0, calm = 1 }) { this.pose.makeRotationX(tilt).setPosition(0, y, z); this.uniforms.uHit.value.set(...hit); this.uniforms.uWave.value = wave; this.uniforms.uGrow.value = grow; this.uniforms.uCalm.value = calm; }
}
