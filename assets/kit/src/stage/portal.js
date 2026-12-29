import * as THREE from 'three';
import { ROOM } from './glsl';

const opening = {
  vertexShader: `${ROOM} uniform mat4 uPose; varying vec2 vOwn; void main(){ vOwn=position.xy; gl_Position=projectionMatrix*viewMatrix*uPose*vec4(position,1.); }`,
  fragmentShader: `${ROOM} uniform sampler2D uNext; uniform vec2 uPixel; uniform float uFocus; uniform float uOpen; uniform float uReach; varying vec2 vOwn; void main(){ float k=uOpen*2.2-length(vOwn)/uReach*1.2; float a=smoothstep(0.,1.,k); gl_FragColor=vec4(pow(texture2D(uNext,gl_FragCoord.xy*uPixel).rgb,vec3(2.2)),a); }`,
};
/** An opening through which the next scene can be seen, already going on. It clears from the middle outwards. */
export class Portal {
  /** `reach` is how far it is from its middle to its edge. */
  constructor(world, geometry, reach = 1) {
    this.pose = new THREE.Matrix4(); this.open = { value: 1 };
    this.mesh = world.add(geometry, opening, { uPose: { value: this.pose }, uOpen: this.open, uReach: { value: reach } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); this.mesh.visible = false; this.mesh.renderOrder = 2;
  }
}
