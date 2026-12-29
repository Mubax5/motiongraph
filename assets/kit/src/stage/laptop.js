import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOM } from './glsl';
import { Card } from './card';

const solid = {
  vertexShader: `${ROOM} uniform mat4 uPose; varying vec3 vAt; varying vec3 vN; varying vec3 vOwn; void main(){ vOwn=position; vN=normalize(mat3(uPose)*normal); vec4 w=uPose*vec4(position,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${ROOM} uniform vec3 uInk; uniform float uRough; uniform float uKeys; uniform vec4 uGlow; varying vec3 vAt; varying vec3 vN; varying vec3 vOwn;
  void main(){ vec3 v=normalize(uEye-vAt); vec3 n=normalize(vN); if(dot(n,v)<0.) n=-n; vec3 ink=uInk; float rough=uRough;
    if(uKeys>.5&&vOwn.y>.0){ vec2 p=vec2(vOwn.x/.272+.5,(vOwn.z+.098)/.104); if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){ vec2 g=p*vec2(14.,6.); float row=floor(g.y); g.x+=row*.28; vec2 q=abs(fract(g)-.5); float space=step(4.5,row)*step(3.2,p.x*14.)*step(p.x*14.,9.6); if(space>.5) q.x=0.; float key=smoothstep(.45,.41,max(q.x,q.y)); ink=mix(ink*.35,vec3(.016),key); rough=mix(.7,.42,key); } vec2 t=abs(vec2(vOwn.x,vOwn.z-.066))-vec2(.052,.034); float d=length(max(t,0.))+min(max(t.x,t.y),0.); ink*=mix(.90,1.,smoothstep(-.0006,.0008,abs(d)-.0002)); }
    vec3 c=ink*soft(vAt,n)*1.3*uDay; float sun=max(dot(n,-uSun),0.); if(sun>0.) c+=ink*uSunInk*sun*beam(vAt,.02)*shade(vAt+n*.003); vec3 g=uGlow.xyz-vAt; float gd=dot(g,g); c+=ink*uGlow.w*vec3(1.,1.,.95)*max(dot(n,normalize(g)),0.)/(gd*18.+.35);
    c+=shine(vAt,n,v,rough,.10); gl_FragColor=put(c,vAt); }`,
};

/** A plain laptop. `open` goes from 0 (shut) to 1. Its screen shows a photograph of the app. */
export class Laptop {
  constructor(world, screen, later = screen) {
    const part = (geometry, ink, rough, keys = 0) => { const pose = new THREE.Matrix4(); const mesh = world.add(geometry, solid, { uPose: { value: pose }, uInk: { value: new THREE.Color(...ink) }, uRough: { value: rough }, uKeys: { value: keys }, uGlow: this.glow }, { shade: true }); return { mesh, pose }; };
    this.glow = { value: new THREE.Vector4() };
    this.base = part(new RoundedBoxGeometry(0.32, 0.013, 0.224, 5, 0.006), [0.30, 0.31, 0.31], 0.34, 1);
    const lid = new RoundedBoxGeometry(0.32, 0.218, 0.0062, 5, 0.003); lid.translate(0, 0.109, 0); this.lid = part(lid, [0.30, 0.31, 0.31], 0.34);
    const rim = new RoundedBoxGeometry(0.314, 0.211, 0.0014, 3, 0.0007); rim.translate(0, 0.109, 0.0031); this.rim = part(rim, [0.012, 0.012, 0.012], 0.22);
    this.screen = new Card(world, screen, { b: later, box: { x: 0, y: 0, width: 1440, height: 900 }, radius: 14, thick: 0.001, shadow: null, gloss: 0.5, bright: 1 });
    this.scale = 0.302 / 1.44;
  }

  place(at, turn, open, light = 1) {
    const whole = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), new THREE.Vector3(1, 1, 1));
    this.base.pose.copy(whole).multiply(new THREE.Matrix4().makeTranslation(0, 0.0065, 0));
    const hinge = new THREE.Matrix4().makeRotationX((1 - open) * Math.PI / 2 - open * 0.30).setPosition(0, 0.0145, -0.108); this.lid.pose.copy(whole).multiply(hinge); this.rim.pose.copy(this.lid.pose);
    this.screen.pose.copy(this.lid.pose).multiply(new THREE.Matrix4().makeTranslation(0, 0.110, 0.0046)).scale(new THREE.Vector3(this.scale, this.scale, this.scale)); this.screen.uniforms.uBright.value = light;
    const middle = new THREE.Vector3(0, 0.109, 0.02).applyMatrix4(this.lid.pose); this.glow.value.set(middle.x, middle.y, middle.z, 0.5 * light * open);
    this.middle = new THREE.Vector3(0, 0.110, 0.005).applyMatrix4(this.lid.pose); this.facing = new THREE.Vector3(0, 0, 1).transformDirection(this.lid.pose); return this;
  }
}
