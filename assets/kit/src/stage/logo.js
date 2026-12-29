import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { ROOM } from './glsl';
import MARK from '../../mark.svg';

/* The mark of the product, from mark.svg, as a thing you can hold. It needs an opening: the camera leaves through it. */
const glass = {
  vertexShader: `${ROOM} uniform mat4 uPose; varying vec3 vAt; varying vec3 vN; varying vec3 vOwn; void main(){ vOwn=position; vN=normalize(mat3(uPose)*normal); vec4 w=uPose*vec4(position,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${ROOM} uniform float uShine; varying vec3 vAt; varying vec3 vN; varying vec3 vOwn;
  /* A small studio of soft boxes for it to mirror. */
  vec3 studio(vec3 r){ float top=smoothstep(.45,.95,r.y); float strip=smoothstep(.10,.0,abs(r.x*.8+r.y*.35-.38))*smoothstep(-.5,.3,r.y+.3); float side=smoothstep(.75,.98,-r.x); return vec3(1.,1.,.94)*(top*1.5+strip*2.4+side*1.7)+vec3(.05,.09,.02); }
  void main(){ vec3 v=normalize(uEye-vAt); vec3 n=normalize(vN); if(dot(n,v)<0.) n=-n; float f=.05+.95*pow(1.-max(dot(n,v),0.),4.); vec3 r=reflect(-v,n); vec3 b=refract(-v,n,.70);
    float deep=.5+.5*dot(normalize(b),normalize(vec3(-.4,.7,-.6))); vec3 body=mix(ACCENT*.13,mix(ACCENT,vec3(1.),.03),deep*.75+.25*max(n.y*.5+.5,0.)); body*=.50+.65*smoothstep(-.5,.5,vOwn.y); vec3 c=body+studio(r)*f*uShine+ACCENT*.9*pow(1.-max(dot(n,v),0.),2.)*.35; gl_FragColor=put(c,vAt); }`,
};

export class Logo {
  constructor(world, size = 1, { deep = 9, shine = 1, rest } = {}) {
    const shapes = new SVGLoader().parse(MARK).paths.flatMap((path) => path.toShapes());
    const box = new THREE.Box2().setFromPoints(shapes.flatMap((shape) => shape.getPoints(40))); const [wide, high] = [box.max.x - box.min.x, box.max.y - box.min.y]; const middle = box.getCenter(new THREE.Vector2()); const k = size / high; const unit = high / 47.2;
    const holes = shapes.flatMap((shape) => shape.holes).map((hole) => hole.getPoints(40)).sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
    if (!holes.length) throw new Error('mark.svg has no opening. Draw one (a ring, the counter of a letter), as one filled path with the hole cut out of it.');
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: deep * 0.35 * unit, bevelEnabled: true, bevelThickness: deep * 0.32 * unit, bevelSize: 2.3 * unit, bevelOffset: -2.3 * unit, bevelSegments: 10, curveSegments: 40 });
    geometry.translate(-middle.x, -middle.y, -deep * 0.175 * unit); geometry.scale(k, -k, k); geometry.computeVertexNormals(); this.aspect = wide / high;
    // The opening, as a shape of its own, where its middle is, and how far it reaches.
    this.hole = new THREE.ShapeGeometry(new THREE.Shape(holes[0])); this.hole.translate(-middle.x, -middle.y, 0); this.hole.scale(k, -k, k);
    const spots = holes[0].map(({ x, y }) => [(x - middle.x) * k, -(y - middle.y) * k]); const [xs, ys] = [0, 1].map((n) => spots.map((spot) => spot[n])); this.eye = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; this.reach = Math.max(...spots.map(([x, y]) => Math.hypot(x, y)));
    this.pose = new THREE.Matrix4(); this.mesh = world.add(geometry, glass, { uPose: { value: this.pose }, uShine: { value: shine } }, rest);
  }

  place(at, turn, scale = 1) { this.pose.compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')), new THREE.Vector3(scale, scale, scale)); this.mesh.visible = scale > 0.01; }
}
