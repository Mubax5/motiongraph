import * as THREE from 'three';
import { ROOM } from './glsl';

/* A sheet bends the way paper does: along one direction only, never like cloth, with a curl that runs through it as it flies. */
const sheet = {
  vertexShader: `${ROOM} uniform mat4 uPose; uniform vec4 uBend; uniform vec3 uWave; uniform vec2 uSheet; varying vec3 vAt; varying vec3 vN; varying vec2 vUv;
  vec3 shape(vec2 q){ vec2 a=vec2(cos(uBend.x),sin(uBend.x)); float u=dot(q,a); float v=dot(q,vec2(-a.y,a.x)); float x=0.,z=0.; float s=u/14.; for(int i=0;i<14;i++){ float w=(float(i)+.5)*s; float t=uBend.y*w+uBend.z*w*w+uWave.x*sin(w*uWave.y-uWave.z)+uBend.w*v*w*6.; x+=cos(t)*s; z+=sin(t)*s; } return vec3(a*x+vec2(-a.y,a.x)*v,z); }
  void main(){ vUv=uv; vec2 q=position.xy*uSheet; vec3 p=shape(q),b=shape(q+vec2(.002,0.)),c=shape(q+vec2(0.,.002)); vN=normalize(mat3(uPose)*cross(b-p,c-p)); vec4 w=uPose*vec4(p,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${ROOM} uniform sampler2D uPage; varying vec3 vAt; varying vec3 vN; varying vec2 vUv; uniform float uStudio;
  void main(){ vec3 v=normalize(uEye-vAt); vec3 n=normalize(vN); bool back=dot(n,v)<0.; if(back) n=-n; vec3 ink=texture2D(uPage,vUv).rgb; ink*=ink; vec3 page=back?mix(vec3(.88),ink,.10)*vec3(.99,.985,.96):ink*vec3(.97,.965,.94); page*=.97+.05*noise(vUv*260.);
    float open=beam(vAt,.02); if(open>.01) open*=shade(vAt+n*.004); float front=max(dot(n,-uSun),0.); float through=max(dot(-n,-uSun),0.); vec3 c=page*(soft(vAt,n)*1.25*uDay+uSunInk*open*(front*.62+through*.34*vec3(1.,.93,.80)));
    c+=shine(vAt,n,v,.55,.03)*.35; if(uStudio>0.) c=page*(.62+.42*max(dot(n,normalize(vec3(-.4,.8,.5))),0.)); gl_FragColor=put(c,vAt); }`,
};

const shape = new THREE.PlaneGeometry(1, 1, 26, 36);
export const A4 = [0.21, 0.297];

export class Sheet {
  constructor(world, page, size = 1, studio = 0) {
    this.pose = new THREE.Matrix4(); this.bend = new THREE.Vector4(); this.wave = new THREE.Vector3(0, 20, 0); this.size = size;
    this.mesh = world.add(shape, sheet, { uPage: { value: page }, uPose: { value: this.pose }, uBend: { value: this.bend }, uWave: { value: this.wave }, uSheet: { value: new THREE.Vector2(A4[0] * size, A4[1] * size) }, uStudio: { value: studio } }, { shade: true });
  }

  /** `turn` is a quaternion. `bend`: direction, curve, tighter towards one end, twist. */
  place(at, turn, [direction = 0, curve = 0, end = 0, twist = 0] = [], [height = 0, tight = 20, run = 0] = []) {
    const k = 1 / this.size;
    this.pose.compose(new THREE.Vector3(...at), turn, new THREE.Vector3(1, 1, 1)); this.bend.set(direction, curve * k, end * k * k, twist * k * k); this.wave.set(height, tight * k, run);
  }
}

const X = new THREE.Vector3(1, 0, 0); const Y = new THREE.Vector3(0, 1, 0);
export const FLAT = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);
export const turned = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

/** The lowest a sheet may fly at this depth, so that it clears the seats and desks of every row. */
export const clear = (z) => (z < -2.6 ? 0.35 : Math.min(1.92, 0.256 * (z + 2.6) + 0.32) + 1.22);

/** The higher of the two, without the kink where one takes over from the other. */
const above = (y, floor, soft) => (y + floor + Math.hypot(y - floor, soft)) / 2;

/** A draught through the hall. Sheets ride it one after another: the same way, each at its own height and with its own sway. */
export class Stream {
  /** `points` is the way it takes. `size` is how wide the draught is; `takes` how long a sheet needs from one end to the other. */
  constructor(random, points, { size = 0.6, takes = 5, first = 0, every = 0.12, count = 10, ease = (k) => k, rest = null, exact = false } = {}) {
    this.rest = rest;
    this.curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, 'centripetal'); this.ease = ease;
    this.riders = Array.from({ length: count }, (_, index) => ({ start: first + index * every + (random() - 0.5) * every * (exact ? 0.2 : 0.9), takes: takes * (exact ? 1 : 0.88 + random() * 0.30), out: Math.sqrt(random()) * size, round: random() * 6.283, turn: (random() - 0.5) * 0.9, sway: random() * 6.283, roll: (random() - 0.5) * 1.5, lean: (random() - 0.5) * 0.9, bend: 2.2 + random() * 2.6 }));
  }

  /** Where rider number `index` is, how it lies in the wind and how it is bent. Null before it comes in and after it has gone. */
  at(index, t) {
    const own = this.riders[index]; const k = (t - own.start) / own.takes; if (k <= 0 || (k >= 1 && !this.rest)) return null; if (k >= 1) return this.lying(index);
    const u = this.ease(k); const s = t - own.start; const spot = this.curve.getPointAt(u); const ahead = this.curve.getTangentAt(u);
    const side = new THREE.Vector3().crossVectors(ahead, Y).normalize(); const up = new THREE.Vector3().crossVectors(side, ahead); const a = own.round + own.turn * s;
    const settle = this.rest ? Math.max(0, Math.min(1, (k - 0.60) / 0.40)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, (k - 0.60) / 0.40))) : 0; const free = 1 - settle;
    // It never holds still: it slides, stalls a little and slides back, always along with the draught.
    spot.addScaledVector(side, (Math.cos(a) * own.out + Math.sin(s * 1.35 + own.sway) * 0.10) * free).addScaledVector(up, (Math.sin(a) * own.out * 0.62 + Math.sin(s * 1.9 + own.sway * 2) * 0.055) * free);
    if (!this.rest) spot.y = above(spot.y, clear(spot.z), 0.10); else spot.lerp(new THREE.Vector3(...this.lying(index)[0]), settle * settle);
    const basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side.clone().negate(), ahead, up));
    const roll = own.roll + Math.sin(s * 1.15 + own.sway) * 0.75 + Math.sin(s * 0.47 + own.round) * 0.5; const pitch = 0.22 + Math.sin(s * 1.9 + own.sway * 2) * 0.34;
    const turn = basis.multiply(new THREE.Quaternion().setFromAxisAngle(Y, roll)).multiply(new THREE.Quaternion().setFromAxisAngle(X, pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), own.lean + Math.sin(s * 0.8 + own.sway) * 0.22));
    if (this.rest) turn.slerp(this.lying(index)[1], settle);
    // It comes down on the pile and not through it: as long as it is tilted, its lowest corner decides how high it has to be.
    if (this.rest) { const top = this.lying(index)[0][1]; const flat = Math.abs(new THREE.Vector3(0, 0, 1).applyQuaternion(turn).y); const tilt = Math.sqrt(Math.max(0, 1 - flat * flat)); const off = Math.hypot(spot.x - this.rest.at[0], spot.z - this.rest.at[2]); const near = Math.max(0, Math.min(1, (1.5 - off) / 1.1)); spot.y += (above(spot.y, top + 0.185 * tilt + 0.045 * free, 0.16 * free) - spot.y) * near * near * (3 - 2 * near); }
    return [spot.toArray(), turn, [Math.PI / 2 + own.lean * 0.5, (own.bend * Math.sin(s * 1.9 + own.sway * 2 + 0.7) + 1.1) * free, 9 * Math.sin(s * 1.2 + own.round) * free, 0.8 * Math.sin(s * 0.9 + own.sway) * free], [0.15 * free, 21, s * 6.2 + own.sway]];
  }

  /** On the pile: each sheet a hair above the last and not quite straight. */
  lying(index) { const { at, turn, spread } = this.rest; const lie = Math.sin(index * 5.3) * spread; return [[at[0] + Math.sin(index * 3.1) * 0.004, at[1] + index * 0.0012, at[2] + Math.cos(index * 2.3) * 0.004], turned(0, turn + lie, 0).multiply(FLAT), [Math.PI / 2, 0, 0, 0], [0, 21, 0]]; }
}
