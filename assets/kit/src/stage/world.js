import * as THREE from 'three';
import { ADD, FOCUS, HALVE, PRINT, RAYS, SHOW, SPLATS } from './lens';
import { VIEW } from './glsl';
import content from '../../content.json';

export const SUN = new THREE.Vector3(0.80, -0.50, 0.30).normalize();
/** Numbers that are the same every time, so every frame shows the same world. */
export function dice(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const KEEP = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/** The camera and everything between it and the finished picture. One for the whole film; each set brings its own world. */
export class Lens {
  constructor(canvas, width, height, sharp = 1) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1); this.renderer.setSize(width, height, false); this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; this.renderer.autoClear = true;
    const [w, h] = [Math.round(width * sharp), Math.round(height * sharp)];
    const target = (x, y, rest) => new THREE.WebGLRenderTarget(Math.ceil(x), Math.ceil(y), { type: THREE.HalfFloatType, depthBuffer: false, ...rest });
    this.scene = target(w, h, { samples: 4, depthBuffer: true, minFilter: THREE.LinearFilter });
    this.rays = target(w / 3, h / 3); this.raysSoft = target(w / 3, h / 3); this.picture = target(w, h);
    this.glow = [4, 12, 36].map((by) => target(w / by, h / by));
    this.next = target(width, height, { type: THREE.UnsignedByteType }); this.done = target(width, height, { type: THREE.UnsignedByteType }); this.sum = target(width, height);
    this.shadow = new THREE.WebGLRenderTarget(3072, 3072, { depthTexture: new THREE.DepthTexture(3072, 3072, THREE.FloatType) });
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.02, 120);
    this.sunEye = new THREE.OrthographicCamera(-13, 13, 11, -11, 1, 46); this.sunEye.position.copy(SUN).multiplyScalar(-22).add(new THREE.Vector3(0, 2, 0)); this.sunEye.lookAt(0, 2, 0); this.sunEye.updateMatrixWorld();
    const value = (v) => ({ value: v });
    this.common = { uEye: value(this.camera.position), uSun: value(SUN), uSunInk: value(new THREE.Color(1, 0.76, 0.47).multiplyScalar(5.6)), uSky: value(new THREE.Color(0.72, 0.88, 1.06)), uDay: value(1), uShow: value(0), uTime: value(0), uShade: value(this.shadow.depthTexture), uShadeAt: value(new THREE.Matrix4().multiplyMatrices(this.sunEye.projectionMatrix, this.sunEye.matrixWorldInverse)) };
    const lens = { uScene: value(this.scene.texture), uBack: value(new THREE.Matrix4()), uFocus: value(3), uWide: value(0.01), uScan: value(99), uFrom: value(new THREE.Vector3()), uPixel: value(new THREE.Vector2(1 / w, 1 / h)), uRays: value(this.raysSoft.texture), uDust: value(0.05), uTall: value(h), uSigns: value(signs()), uNext: value(this.next.texture) };
    this.look = { ...this.common, ...lens };
    this.passes = Object.fromEntries(Object.entries({ RAYS, FOCUS, HALVE, PRINT, ADD, SHOW }).map(([name, shader]) => [name, new THREE.ShaderMaterial({ ...shader, uniforms: name === 'ADD' ? { uDone: value(this.done.texture), uShare: value(1) } : name === 'SHOW' ? { uSum: value(this.sum.texture) } : name === 'HALVE' ? { uFrom2: value(null), uStep: value(new THREE.Vector2()), uOver: value(0) } : name === 'PRINT' ? { uPicture: value(this.picture.texture), uGlow1: value(this.glow[0].texture), uGlow2: value(this.glow[1].texture), uGlow3: value(this.glow[2].texture), uGlow: value(0.35), uExpose: value(1), uGrade: value(1), uSeed: value(0), uFade: value(1), uSize: value(new THREE.Vector2(width, height)), uSigns: this.look.uSigns, uDots: value(-1), uDotInk: value(new THREE.Color(0.984, 0.984, 0.965)), uDotFrom: value(new THREE.Vector2(960, 540)), uDotCell: value(24), uDotNext: value(0), uNext: value(this.next.texture) } : this.look, depthTest: false, depthWrite: false, ...(name === 'ADD' ? { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : {}) })]));
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.sheet.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.sheet);
  }

  world(options) { return new World(this, options); }

  pass(name, target) { this.sheet.material = this.passes[name]; this.renderer.setRenderTarget(target); this.renderer.render(this.flat, this.camera); }

  shrink(from, to, over = 0) { const u = this.passes.HALVE.uniforms; u.uFrom2.value = from.texture; u.uStep.value.set(1 / from.width * Math.max(1, from.width / to.width / 4), 1 / from.height * Math.max(1, from.height / to.height / 4)); u.uOver.value = over; this.pass('HALVE', to); }

  /** One frame of film: the shutter stays open while `draw` is asked for several moments, so fast things leave a trace. */
  frame(draw, t, { samples = 4, open = 1 / 60 } = {}) {
    const { renderer } = this; renderer.setRenderTarget(this.sum); renderer.setClearColor(0, 0); renderer.clear(); this.passes.ADD.uniforms.uShare.value = 1 / samples;
    for (let n = 0; n < samples; n += 1) { draw(t + (samples > 1 ? (n / (samples - 1) - 0.5) * open : 0)); renderer.autoClear = false; this.pass('ADD', this.sum); renderer.autoClear = true; }
    this.pass('SHOW', null);
  }

  /** Takes one picture of a world. `eye` looks at `at`; `roll` leans the camera; `fov` is how wide it sees. */
  shoot(world, { eye, at, roll = 0, fov = 40, focus, wide = 0.006, time = 0, day = 1, dust = 0.05, scan = 99, from = [0, 1, 5], glow = 0.35, warm = 0, show = 0, expose = 1, grade = 1, fade = 1, dots = -1, dotFrom = [960, 540], dotCell = 24, dotNext = 0, into = null }) {
    const { camera, renderer, look } = this;
    camera.position.set(...eye); camera.up.set(0, 1, 0); camera.lookAt(...at); camera.rotateZ(roll); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    look.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    look.uTime.value = time; look.uSunInk.value.setRGB(5.6, 5.6 * (0.76 - warm * 0.16), 5.6 * (0.47 - warm * 0.21)); look.uDay.value = day; look.uShow.value = show; look.uDust.value = dust; look.uScan.value = scan; look.uFrom.value.set(...from); look.uWide.value = wide;
    look.uFocus.value = focus ?? camera.position.distanceTo(new THREE.Vector3(...at));
    if (world.shaded) { renderer.setRenderTarget(this.shadow); world.casting(true); renderer.render(world.scene, this.sunEye); world.casting(false); }
    renderer.setRenderTarget(this.scene); renderer.render(world.scene, camera);
    if (dust > 0) { this.pass('RAYS', this.rays); this.shrink(this.rays, this.raysSoft); } else { renderer.setRenderTarget(this.raysSoft); renderer.setClearColor(0, 1); renderer.clear(); }
    this.pass('FOCUS', this.picture);
    renderer.autoClear = false; renderer.setRenderTarget(this.picture); if (scan < 90 && world.splats) renderer.render(world.splats, camera); if (world.over.children.length) renderer.render(world.over, camera); renderer.autoClear = true;
    this.shrink(this.picture, this.glow[0], 0.8); this.shrink(this.glow[0], this.glow[1]); this.shrink(this.glow[1], this.glow[2]);
    const print = this.passes.PRINT.uniforms;
    Object.entries({ uGlow: glow, uExpose: expose, uGrade: grade, uFade: fade, uDots: dots, uSeed: (time * 7.31) % 1, uDotCell: dotCell }).forEach(([key, v]) => { print[key].value = v; });
    print.uDotFrom.value.set(dotFrom[0], 1080 - dotFrom[1]); print.uDotNext.value = dotNext; print.uNext.value = into ? this.done.texture : this.next.texture; this.pass('PRINT', into || this.done);
  }
}

/** The signs that a dot starts as. */
function signs() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 64 }); const c = canvas.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#fff'; c.font = '600 50px "' + content.font + '"'; c.textAlign = 'center'; c.textBaseline = 'middle';
  content.signs.slice(0, 8).forEach((sign, index) => c.fillText(sign, index * 64 + 32, 34));
  return new THREE.CanvasTexture(canvas);
}

export class World {
  constructor(lens, { shaded = false } = {}) { this.lens = lens; this.shaded = shaded; this.scene = new THREE.Scene(); this.over = new THREE.Scene(); this.scene.background = new THREE.Color(0); this.parts = []; }

  /** `shade`: throws a shadow. `over`: drawn on the sharp picture, and hidden by hand where something stands in front. */
  add(geometry, shader, uniforms = {}, { shade = false, over = false, ...rest } = {}) {
    const material = new THREE.ShaderMaterial({ ...shader, uniforms: { ...this.lens.look, ...uniforms }, side: THREE.DoubleSide, ...(over ? { transparent: true, depthTest: false, depthWrite: false, ...KEEP } : {}), ...rest });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; mesh.userData.material = material;
    if (shade) mesh.userData.caster = new THREE.ShaderMaterial({ vertexShader: shader.vertexShader, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', uniforms: material.uniforms, side: THREE.DoubleSide });
    (over ? this.over : this.scene).add(mesh); if (!over) this.parts.push(mesh);
    return mesh;
  }

  casting(on) { for (const mesh of this.parts) { const { caster, material } = mesh.userData; if (on) { mesh.userData.was = mesh.visible; mesh.visible = mesh.visible && Boolean(caster); if (caster) mesh.material = caster; } else { mesh.visible = mesh.userData.was; mesh.material = material; } } }

  addSplats(points, random) {
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(points, 3)); geometry.setAttribute('dice', new THREE.BufferAttribute(Float32Array.from({ length: points.length / 3 * 4 }, random), 4));
    const cloud = new THREE.Points(geometry, new THREE.ShaderMaterial({ ...SPLATS, uniforms: this.lens.look, transparent: true, depthTest: false, depthWrite: false, ...KEEP })); cloud.frustumCulled = false;
    this.splats = new THREE.Scene(); this.splats.add(cloud);
  }
}
export { VIEW };
