import { GLSL } from './brand';

/* What every surface of the film shares: where the windows are, how the sun comes through them, and how light is turned into colour.
   Three.js axes: x from the windows (left) to the slatted wall, y up, z from the screen (-9) to the last row (+9). */
export const ROOM = /* glsl */`${GLSL}
uniform vec3 uEye; uniform vec3 uSun; uniform vec3 uSunInk; uniform vec3 uSky; uniform float uDay; uniform float uShow; uniform float uTime;
uniform sampler2D uShade; uniform mat4 uShadeAt;
const float LEFT=-9.58; const float RIGHT=9.5; const float DEEP=9.;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float hash3(vec3 p){ return hash(p.xy+p.z*17.13); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return v; }
float band(float v,float a,float b,float s){ return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v)); }
/* How much of a window, bars left out, is at this spot of the left wall. */
float pane(vec2 zy,float s){
  float z=abs(zy.x); float w=band(z,.38,3.82,s)+band(z,4.58,8.02,s);
  float mid=min(abs(z-2.1),abs(z-6.3)); w*=mix(1.,smoothstep(.03-s,.03+s,mid),clamp(1.-s*4.,0.,1.));
  float y=band(zy.y,3.05,7.35,s);
  return clamp(w,0.,1.)*y;
}
/* Sunlight at a point, as far as the windows go. */
float beam(vec3 p,float s){ float t=(LEFT-p.x)/-uSun.x; vec3 q=p-uSun*t; return pane(vec2(q.z,q.y),s)*step(p.x,9.6); }
float shade(vec3 p){
  vec4 c=uShadeAt*vec4(p,1.); vec3 q=c.xyz/c.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.;
  float a=hash(p.xz*917.3+p.y*31.)*6.2831; float sum=0.; for(int i=0;i<12;i++){ float f=float(i)+.5; float r=sqrt(f/12.)*2.4/3072.; vec2 o=vec2(cos(f*2.39996+a),sin(f*2.39996+a))*r; sum+=step(q.z-.0009,texture2D(uShade,q.xy+o).r); } return sum/12.;
}
/* The bright windows as they show in something that shines a little. */
vec3 shine(vec3 p,vec3 n,vec3 v,float rough,float f0){
  vec3 r=reflect(-v,n); float fres=f0+(1.-f0)*pow(1.-max(dot(n,v),0.),5.);
  vec3 c=vec3(0.); if(r.x<-.001){ float t=(LEFT-p.x)/r.x; vec3 q=p+r*t; c=uSky*2.6*pane(vec2(q.z,q.y),.02+rough*t*.75)*(1./(1.+rough*t*.5)); }
  vec3 h=normalize(v-uSun); float e=2./max(rough*rough*rough*rough,1e-4); c+=uSunInk*pow(max(dot(n,h),0.),e)*(e+2.)*.02*beam(p,.05);
  return c*fres*uDay;
}
/* Daylight for things that move and so are not in the baked light. */
vec3 soft(vec3 p,vec3 n){ float near=1./(1.+.055*pow(max(p.x+9.5,0.)*.7,1.5)); vec3 c=mix(uSky,vec3(1.,.95,.86),.62)*(.14+.42*max(-n.x*.85+n.y*.30+.35,0.)*near); return c+vec3(1.,.74,.48)*.13*(.6-.4*n.y); }
vec4 put(vec3 c,vec3 p){ return vec4(c,length(p-uEye)); }
`;

/** How things look once the lens has seen them. Colour is stored as light; alpha is the distance in metres. */
export const VIEW = /* glsl */`varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
