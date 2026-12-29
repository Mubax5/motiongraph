import * as THREE from 'three';
import { ROOM } from './glsl';
import content from '../../content.json';

/** What each material of the room is made of: colour, roughness, how much it reflects straight on, and which grain. */
const MATERIALS = {
  wall: [[0.78, 0.77, 0.73], 0.9, 0.02, 1], carpet: [[0.115, 0.125, 0.12], 0.95, 0.015, 7], floor: [[0.46, 0.33, 0.20], 0.22, 0.045, 3], ceiling: [[0.80, 0.80, 0.78], 0.9, 0.02, 0], wood: [[0.40, 0.235, 0.12], 0.36, 0.045, 2], desk: [[0.70, 0.525, 0.345], 0.36, 0.045, 2], panel: [[0.62, 0.46, 0.30], 0.42, 0.04, 2],
  metal: [[0.20, 0.21, 0.21], 0.34, 0.12, 0], dark: [[0.045, 0.047, 0.045], 0.42, 0.04, 0], white: [[0.86, 0.87, 0.86], 0.18, 0.05, 9], screen: [[0.016, 0.020, 0.019], 0.34, 0.045, 10], baffle: [[0.62, 0.61, 0.57], 0.95, 0.01, 6], steel: [[0.62, 0.63, 0.63], 0.24, 0.42, 11], lamp: [[0.9, 0.9, 0.88], 0.6, 0.03, 8], seat: [content.colours.seats, 0.85, 0.03, 5],
};

const surface = {
  vertexShader: `${ROOM} attribute vec2 lightAt; varying vec3 vAt; varying vec3 vN; varying vec2 vLight; void main(){ vAt=position; vN=normal; vLight=lightAt; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader: `${ROOM}
  uniform sampler2D uLight; uniform vec3 uInk; uniform float uRough; uniform float uF0; uniform int uGrain;
  varying vec3 vAt; varying vec3 vN; varying vec2 vLight;
  /* Oak, in metres: x runs along the grain. Leaves of veneer side by side, growth rings that bend round one another, dark pores drawn out along them. Fine detail gives way to its average before it could flicker. */
  float lane(float v,float wide){ return clamp(1.-fwidth(v)*wide,0.,1.); }
  vec4 oak(vec2 p){
    float strip=floor(p.y/.21); float leaf=floor(p.x/1.37+.37*strip); float own=hash(vec2(leaf+3.,strip+11.)); vec2 q=vec2(p.x+own*23.,p.y+own*5.3);
    /* The heart of the board: rings stretched into long flames in the middle, close and straight towards its sides. */
    float side=(fract(p.y/.21)-.5)*.21+(own-.5)*.07; float wander=(fbm(vec2(q.x*.55,own*9.))-.5)*.085+(noise(vec2(q.x*2.3,q.y*5.))-.5)*.012; float across=side+wander; float along=q.x*.034+(noise(vec2(q.x*.8,3.))-.5)*.030;
    float r=(sqrt(across*across*1.25+.00035)+along*.55)*92.+(noise(vec2(q.x*3.,q.y*26.))-.5)*.55; float even=lane(r,1.2); float s=fract(r); float late=smoothstep(.10,.80,s)*(1.-smoothstep(.90,1.,s)); float strong=.35+.65*noise(vec2(floor(r)*3.7,q.x*.5)); float ring=mix(.36,late*strong,even);
    vec2 f=vec2(q.x*17.,q.y*980.+across*260.); float pore=smoothstep(.60,.90,noise(f)*.72+.28*noise(f*vec2(2.7,.41)+9.))*lane(f.y,.5); vec2 h=vec2(q.x*4.,q.y*300.); float hair=(noise(h)-.5)*lane(h.y,.6);
    float cloud=fbm(vec2(q.x*.9,q.y*5.))-.5; float tone=1.02+.13*(own-.5)+.12*cloud+hair*.085-ring*.125-pore*(.13+.15*ring); float seam=smoothstep(0.,.0008+fwidth(p.y)*.8,min(fract(p.y/.21),1.-fract(p.y/.21))*.21);
    return vec4(tone*mix(.90,1.,seam),pore,ring,seam);
  }
  float grain(vec2 p){ float w=fbm(vec2(p.x*1.2,p.y*16.))*.55+fbm(vec2(p.x*4.+9.,p.y*70.))*.30; float ring=sin((p.y*22.+fbm(vec2(p.x*1.6,p.y*5.))*7.)*3.14); return w+.12*ring; }
  void main(){
    vec3 n=normalize(vN); vec3 v=normalize(uEye-vAt); vec3 ink=uInk; float rough=uRough;
    vec2 flat2=abs(n.y)>.6?vAt.xz:abs(n.x)>.6?vAt.zy:vAt.xy;
    if(uGrain==1){ ink*=.95+.09*fbm(flat2*2.3)+.03*noise(flat2*90.); }
    if(uGrain==2){ vec4 o=oak(vAt.x>9.2?vec2(vAt.y+.3*floor(vAt.z*8.7),vAt.z*1.3+vAt.x*1.7+5.):abs(n.y)>.6?vec2(vAt.x,vAt.z+3.7*floor(vAt.y*2.)):abs(n.z)>.6?vec2(vAt.x,vAt.y+7.):vec2(vAt.y+vAt.z*.02,vAt.z*1.3+5.)); ink*=o.x*mix(vec3(1.),vec3(.97,.90,.80),o.z*.55); rough=rough+.10*o.y+.05*o.z; n=normalize(n+vec3(0.,0.,(o.y-.2)*.012)); }
    if(uGrain==3){ vec2 q=vAt.zx*vec2(1.,8.3); float row=floor(q.y); q.x+=hash(vec2(row,3.))*3.; float plank=floor(q.x/1.4); float tone=hash(vec2(row,plank)); vec2 e=vec2(fract(q.x/1.4)*1.4,fract(q.y));
      float gap=smoothstep(0.,.035,min(e.y,1.-e.y))*smoothstep(0.,.005,min(e.x,1.4-e.x)); float g=grain(vec2(q.x*.8+tone*30.,vAt.x*1.+tone*9.)); ink*=mix(.58,1.30,g)*mix(.72,1.22,tone)*mix(.35,1.,gap); rough=rough+.14*fbm(vAt.xz*3.)+.10*(1.-g)+(1.-gap)*.4; n=normalize(n+vec3((tone-.5)*.012,0.,(hash(vec2(plank,row))-.5)*.012)); }
    if(uGrain==4){ float dust=fbm(vAt.xy*vec2(1.3,2.4)); ink=mix(ink,vec3(.34,.42,.37),.10+.26*pow(dust,2.)*smoothstep(.2,.9,fbm(vAt.xy*vec2(9.,1.4)+4.))); }
    if(uGrain==5){ ink*=.72+.5*noise(flat2*260.)+.22*noise(flat2*31.); }
    if(uGrain==6){ ink*=.97+.03*noise(flat2*60.); }
    if(uGrain==7){ ink*=.55+.75*noise(flat2*210.)+.35*noise(flat2*83.)*noise(flat2*4.); }
    float sun=max(dot(n,-uSun),0.); vec3 lit=texture2D(uLight,vLight).rgb*1.9*uDay;
    /* The laptop stands on this desk, so the light under its edges is missing. */
    if(uGrain==2&&abs(vAt.y-2.351)<.004&&n.y>.6){ vec2 q=abs(vAt.xz-vec2(1.35,2.64))-vec2(.158,.110); float d=length(max(q,0.))+min(max(q.x,q.y),0.); lit*=1.-.62*exp(-max(d,0.)/.016)-.16*exp(-max(d,0.)/.07); }
    if(uGrain==9) lit=mix(lit,vec3(.92,.92,.89)*uDay,.88);
    if(sun>0.) lit+=uSunInk*sun*beam(vAt,.012)*shade(vAt+n*.006);
    /* Brushed steel has hardly any colour of its own: it shows the room, drawn out along the brushing. */
    if(uGrain==11){ vec3 along=abs(n.y)>.6?vec3(1.,0.,0.):vec3(0.,1.,0.); float brush=noise(vec2(dot(vAt,along)*3.,dot(vAt,cross(along,n))*900.))*lane(dot(vAt,cross(along,n))*900.,.5); vec3 r=reflect(-v,normalize(n+cross(along,n)*(brush-.5)*.22)); float up=r.y*.5+.5; vec3 around=mix(vec3(.20,.16,.12),vec3(.60,.59,.56),smoothstep(.15,.62,up)); around=mix(around,vec3(.34,.33,.31),smoothstep(.62,.98,up)); around+=vec3(1.10,1.16,1.20)*smoothstep(.60,1.,-r.x)*.40; float bar=smoothstep(.10,.0,abs(fract(r.x*2.3+.5)-.5))*smoothstep(.45,.9,up); ink*=.90+.12*brush; lit=lit*.10+around*uDay*(.42+.62*min(1.1,dot(lit,vec3(.33)))); lit+=vec3(1.,.95,.86)*bar*.55*uDay; }
    vec3 c=ink*lit; c+=shine(vAt,n,v,rough,uF0)*mix(1.,.6,float(uGrain==1));
    /* The large screen of the hall: when it is on, a slow deep glow, brightest at its foot, and a fine edge of light. */
    if(uGrain==10){ vec2 q=(vAt.xy-vec2(0.,4.35))/vec2(4.5,2.3); float a=smoothstep(1.7,0.,length((q-vec2(.45*sin(uTime*.35),-1.15))*vec2(.75,1.))); float b=smoothstep(1.3,0.,length((q-vec2(-.7+.2*sin(uTime*.27),1.2))*vec2(.8,1.))); vec3 g=vec3(.010,.016,.014)+SCAN*.060*a*a+mix(SCAN,vec3(.25,.80,1.),.6)*.036*b*b; float rim=smoothstep(.985,.997,max(abs(q.x),abs(q.y))); g+=SCAN*.70*rim*.30; c+=g*uShow; }
    if(uGrain==8) c=vec3(1.,.93,.80)*1.9*uDay;
    gl_FragColor=put(c,vAt);
  }`,
};

/** Outside: morning haze over trees, far too bright for the lens, as windows are. */
const outside = {
  vertexShader: `varying vec3 vAt; void main(){ vAt=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader: `${ROOM} varying vec3 vAt; void main(){ vec2 p=vec2(vAt.z,vAt.y)*.22; float tree=smoothstep(.15,-.15,(vAt.y-3.4-3.*fbm(vec2(vAt.z*.35,2.)))*.5); float leaf=fbm(p*5.); vec3 c=mix(uSky*3.1,mix(vec3(.55,.80,.30),vec3(1.5,1.65,.85),leaf)*1.15,tree*.82); gl_FragColor=vec4(c*uDay,60.); }`,
};

const bytes = (address) => fetch(address).then((response) => response.arrayBuffer());

/** The classroom that room/build.py made. */
export class Classroom {
  static async load(base) {
    const [about, body, ...lights] = await Promise.all([fetch(`${base}/room.json`).then((r) => r.json()), bytes(`${base}/room.bin`), bytes(`${base}/shell.light`), bytes(`${base}/furniture.light`)]);
    return new Classroom(about, body, lights);
  }

  constructor({ parts, size }, body, lights) {
    this.group = new THREE.Group();
    this.light = lights.map((data) => { const texture = new THREE.DataTexture(new Uint16Array(data), size, size, THREE.RGBAFormat, THREE.HalfFloatType); texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearFilter; texture.needsUpdate = true; return texture; });
    this.parts = parts.map(({ material, group, vertices: [at, count], indices: [from, length] }) => {
      const geometry = new THREE.BufferGeometry();
      const data = new THREE.InterleavedBuffer(new Float32Array(body, at, count * 8), 8);
      geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0));
      geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(data, 3, 3));
      geometry.setAttribute('lightAt', new THREE.InterleavedBufferAttribute(data, 2, 6));
      geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(body, from, length), 1));
      return { material, group, geometry };
    });
  }

  addTo(world) {
    for (const { material, group, geometry } of this.parts) {
      const [ink, rough, f0, grain] = MATERIALS[material];
      world.add(geometry, surface, { uLight: { value: this.light[group === 'shell' ? 0 : 1] }, uInk: { value: new THREE.Color(...ink) }, uRough: { value: rough }, uF0: { value: f0 }, uGrain: { value: grain } }, { shade: true });
    }
    const far = new THREE.PlaneGeometry(110, 40, 1, 1); far.rotateY(Math.PI / 2); far.translate(-26, 6, 0);
    world.add(far, outside);
  }

  /** Points spread evenly over everything in the room, always the same ones. */
  sample(count, random) {
    const triangles = [];
    let area = 0;
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const { geometry, group } of this.parts) { const { position } = geometry.attributes; const { array } = geometry.index; for (let i = 0; i < array.length; i += 3) { a.fromBufferAttribute(position, array[i]); b.fromBufferAttribute(position, array[i + 1]); c.fromBufferAttribute(position, array[i + 2]); area += b.clone().sub(a).cross(c.clone().sub(a)).length() * (group === 'shell' ? 1 : 3.2); triangles.push([area, a.toArray(), b.toArray(), c.toArray()]); } }
    const points = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const want = random() * area; let [low, high] = [0, triangles.length - 1];
      while (low < high) { const middle = (low + high) >> 1; if (triangles[middle][0] < want) low = middle + 1; else high = middle; }
      const [, p, q, r] = triangles[low]; let [u, w] = [random(), random()]; if (u + w > 1) { u = 1 - u; w = 1 - w; }
      for (let k = 0; k < 3; k += 1) points[i * 3 + k] = p[k] + (q[k] - p[k]) * u + (r[k] - p[k]) * w;
    }
    return points;
  }
}
