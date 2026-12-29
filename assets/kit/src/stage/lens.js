import { GLSL } from './brand';
import { ROOM, VIEW } from './glsl';

const DISC = /* glsl */`
/* What the lens blurs: how wide a spot at this distance becomes, in parts of the picture's height. */
uniform float uFocus; uniform float uWide;
float spread(float d){ return clamp(uWide*(d-uFocus)/max(d,.02),-.030,.030); }`;

/** Dust in the sunlight, walked along every line of sight at half the size. */
export const RAYS = { vertexShader: VIEW, fragmentShader: `${ROOM}
  varying vec2 vUv; uniform sampler2D uScene; uniform mat4 uBack; uniform float uDust;
  void main(){ float d=min(texture2D(uScene,vUv).a,24.); vec4 q=uBack*vec4(vUv*2.-1.,1.,1.); vec3 dir=normalize(q.xyz/q.w-uEye); float a=0.; float jitter=hash(gl_FragCoord.xy+fract(uTime)*61.);
    for(int i=0;i<44;i++){ float t=(float(i)+jitter)/44.*d; vec3 p=uEye+dir*t; if(p.x<LEFT+.1||p.x>RIGHT||abs(p.z)>DEEP) continue; a+=beam(p,.05)*(.55+.9*noise(p.xy*.9+p.z*.7+uTime*.05)); }
    float mu=dot(dir,uSun); float phase=.35+1.6*pow(max(-mu,0.),5.)+.35*mu*mu; gl_FragColor=vec4(uSunInk*a*d/44.*phase*uDust*uDay,1.); }` };

/** Depth of field, and the scan: before its front reaches a spot there is next to nothing to see there. */
export const FOCUS = { vertexShader: VIEW, fragmentShader: `${ROOM}${DISC}
  varying vec2 vUv; uniform sampler2D uScene; uniform sampler2D uRays; uniform vec2 uPixel; uniform mat4 uBack; uniform float uScan; uniform vec3 uFrom; uniform sampler2D uSigns;
  vec4 seen(vec2 at){ vec4 c=texture2D(uScene,at); c.rgb=min(c.rgb,vec3(14.)); return c; }
  void main(){
    vec4 here=seen(vUv); float mine=abs(spread(here.a)); vec3 sum=here.rgb; float n=1.; float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831; float most=max(mine,uWide>0.?.012:0.);
    if(uWide>0.) for(int i=1;i<56;i++){ float r=sqrt(float(i)/56.)*most; float a=float(i)*2.39996+turn; vec2 at=vUv+vec2(cos(a)*uPixel.x/uPixel.y,sin(a))*r; vec4 q=seen(at); float c=abs(spread(q.a)); if(q.a>here.a) c=min(c,mine*1.5); float w=smoothstep(r-.0016,r+.0016,c); sum+=q.rgb*w; n+=w; }
    vec3 c=sum/n+texture2D(uRays,vUv).rgb;
    if(uScan<90.){
      vec4 q=uBack*vec4(vUv*2.-1.,1.,1.); vec3 ray=normalize(q.xyz/q.w-uEye); float d=min(here.a,ray.x<-.01?(LEFT-uEye.x)/ray.x:26.); vec3 p=uEye+ray*d; float r=length(p-uFrom);
      /* The scan measures the hall in cubes: each one switches on at its own moment as the front goes by. */
      vec3 cube=floor(p/.22+.013); float dice=hash3(cube); float relief=(noise(p.xz*.42+vec2(0.,uTime*.5))-.5)*2.3+(noise(p.xy*.55+7.)-.5)*1.3; float k=uScan-r+(dice-.5)*.75+relief;
      float l=dot(c,vec3(.3,.59,.11)); vec2 e=uPixel*1.2; float edge=abs(seen(vUv+vec2(e.x,0.)).a-seen(vUv-vec2(e.x,0.)).a)+abs(seen(vUv+vec2(0.,e.y)).a-seen(vUv-vec2(0.,e.y)).a); edge=smoothstep(.02,.16,edge/here.a);
      float thin=.0011*d+.0012; vec3 g=abs(fract((p+vec3(.05,.02,0.))/.55)-.5)*.55; float lines=1.-smoothstep(thin,thin*2.2,min(g.x,min(g.y,g.z)));
      float rings=1.-smoothstep(thin*.8,thin*2.4,abs(fract(r/.45-uTime*.35)-.5)*.45);
      vec2 px=vUv/uPixel*(1080.*uPixel.y); vec2 cell=floor(px/15.); vec2 at=fract(px/15.); float which=floor(hash(cell+floor(uTime*11.))*8.); float sign=texture2D(uSigns,vec2((which+at.x)/8.,at.y)).r*step(.42,hash(cell*1.7+3.));
      vec3 ink=SCAN; float front=uScan-r+relief; float near=exp(-pow(front/.34,2.)); float trail=smoothstep(2.6,.0,front)*smoothstep(-.15,.1,front);
      vec3 dark=vec3(.0014,.0022,.0014)+ink*(edge*(.050+.12*smoothstep(-4.,-.2,front))+lines*.006)*smoothstep(0.,1.1,uTime)*step(front,0.)+ink*rings*.030*smoothstep(-3.2,-.2,front)*step(front,0.);
      vec3 split=c+(vec3(seen(vUv+vec2(.004,0.)).r,here.g,seen(vUv-vec2(.004,0.)).b)-here.rgb)*near; split*=mix(vec3(.16,.20,.17),vec3(1.),smoothstep(.6,8.,front)); float on=smoothstep(.0,.10,k-.15); vec3 cold=ink*(l*.45+.02); vec3 real=mix(cold,split,smoothstep(.35,1.7,k));
      c=mix(dark,real,on)+ink*(lines*.55*trail+edge*.9*trail+sign*(.35+l)*near*1.1)+mix(SCAN,vec3(1.),.6)*exp(-pow(front/.035,2.))*.9*(1.-.92*smoothstep(14.,17.,uScan));
    }
    gl_FragColor=vec4(c,here.a);
  }` };

/** The points of the scan. Each one flies in, settles on its spot, and takes on the colour that is really there. */
export const SPLATS = { vertexShader: `${ROOM}
  attribute vec4 dice; uniform float uScan; uniform vec3 uFrom; uniform sampler2D uScene; uniform float uTall; varying vec4 vInk; varying float vSoft;
  void main(){
    float k=uScan-length(position-uFrom)+(dice.x-.5)*.9+(noise(position.xz*.42+vec2(0.,uTime*.5))-.5)*2.3+(noise(position.xy*.55+7.)-.5)*1.3; float come=smoothstep(-2.2,.35,k); float gone=smoothstep(1.1,2.3,k);
    vec3 off=(vec3(dice.y,dice.z,dice.w)-.5); float far=1.-come; vec3 p=position+vec3(0.,.34*exp(-pow((k-.1)/.55,2.))*(.3+dice.y),0.)+off*vec3(1.1,1.5,1.1)*far*far*(.35+dice.x)+vec3(sin(uTime*1.3+dice.y*40.),cos(uTime*1.1+dice.z*40.),sin(uTime+dice.w*40.))*.035*far;
    p=mix(floor(p/.07+.5)*.07,p,smoothstep(.55,.95,come)); vec4 home=projectionMatrix*viewMatrix*vec4(position,1.); vec4 at=projectionMatrix*viewMatrix*vec4(p,1.); vec4 real=texture2D(uScene,home.xy/home.w*.5+.5);
    float hidden=step(real.a+.10+far*2.,length(p-uEye)); float seen=home.w>0.?1.:0.; vec3 ink=min(real.rgb,vec3(5.));
    vec3 bright=mix(SCAN*.94,vec3(1.,1.,.95),dice.y); ink=mix(bright*(.35+.9*dice.z),ink*1.05+bright*.05,smoothstep(-.1,1.1,k));
    float a=smoothstep(-2.6,-1.9,k)*(1.-gone)*(1.-hidden)*seen; a*=mix(.45+.55*step(.7,dice.w),1.,come);
    float size=mix(.0070,.021+.020*dice.x,smoothstep(-.6,1.1,k)); vInk=vec4(ink,a); vSoft=come; gl_Position=at; gl_PointSize=a<=0.?0.:clamp(size*uTall/at.w,1.3,uTall*.045); if(a<=0.) gl_Position=vec4(2.,2.,2.,1.);
  }`, fragmentShader: `varying vec4 vInk; varying float vSoft; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); float block=step(max(abs(q.x),abs(q.y)),.72); float dot1=r>1.?0.:exp(-r*2.6); gl_FragColor=vec4(vInk.rgb,vInk.a*mix(block,dot1,smoothstep(.5,.95,vSoft))); }` };

export const HALVE = { vertexShader: VIEW, fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D uFrom2; uniform vec2 uStep; uniform float uOver; void main(){ vec3 c=vec3(0.); float n=0.; for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){ float w=exp(-float(x*x+y*y)*.22); vec3 q=min(texture2D(uFrom2,vUv+vec2(float(x),float(y))*uStep).rgb,vec3(12.)); if(uOver>0.) q*=smoothstep(uOver*.6,uOver*1.6,max(q.r,max(q.g,q.b))); c+=q*w; n+=w; } gl_FragColor=vec4(c/n,1.); }` };

/** From light to a picture: bloom, film, grain, and the dots that carry one scene into the next. */
export const PRINT = { vertexShader: VIEW, fragmentShader: `precision highp float; ${GLSL} varying vec2 vUv; uniform sampler2D uPicture; uniform sampler2D uGlow1; uniform sampler2D uGlow2; uniform sampler2D uGlow3; uniform float uGlow; uniform float uExpose; uniform float uGrade; uniform float uSeed; uniform float uFade; uniform vec2 uSize;
  uniform sampler2D uSigns; uniform float uDots; uniform vec3 uDotInk; uniform vec2 uDotFrom; uniform float uDotCell; uniform float uDotNext; uniform sampler2D uNext;
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){
    vec3 c=texture2D(uPicture,vUv).rgb+uGlow*(texture2D(uGlow1,vUv).rgb*.42+texture2D(uGlow2,vUv).rgb*.34+texture2D(uGlow3,vUv).rgb*.32);
    vec3 real=pow(film(c*uExpose),vec3(1./2.2)); float l=dot(real,vec3(.3,.59,.11)); real=mix(real,mix(vec3(l),real,1.10)*mix(vec3(.95,1.,.985),vec3(1.025,1.,.955),l),uGrade);
    vec3 plain=clamp(c,0.,1.); plain=pow(plain,vec3(1./2.2)); c=mix(plain,real,uGrade);
    float v=length((vUv-.5)*vec2(1.05,.9)); c*=1.-.34*uGrade*pow(v,2.2); c*=uFade; c+=(hash(vUv*913.+uSeed)-.5)*mix(.008,.026,uGrade);
    if(uDots>-.5){
      vec2 px=vUv*uSize*(1080./uSize.y); vec2 cell=floor(px/uDotCell); vec2 mid=(cell+.5)*uDotCell; vec2 q=(px-mid)/uDotCell; float ring=length(mid-uDotFrom)/1100.; float wave=uDots*2.1-ring+(hash(cell)-.5)*.16;
      float grow=smoothstep(0.,.62,wave); float sign=smoothstep(-.42,-.02,wave)*(1.-smoothstep(.02,.16,wave)); float which=floor(hash(cell+floor(uDots*14.))*8.); float glyph=texture2D(uSigns,vec2((which+clamp(q.x+.5,0.,1.))/8.,q.y+.5)).r;
      float r=grow*.80; float dot1=1.-smoothstep(r-.035,r+.035,length(q)); if(grow>=.995) dot1=1.; if(grow<=0.) dot1=0.; vec3 full=mix(uDotInk,texture2D(uNext,vUv).rgb,uDotNext); vec3 edge=mix(RIM,full,smoothstep(.10,.55,grow));
      c=mix(c,mix(RIM,vec3(1.),.75),glyph*sign*.95); c=mix(c,edge,dot1);
    }
    gl_FragColor=vec4(c,1.);
  }` };

export const ADD = { vertexShader: VIEW, fragmentShader: `varying vec2 vUv; uniform sampler2D uDone; uniform float uShare; void main(){ gl_FragColor=vec4(pow(texture2D(uDone,vUv).rgb,vec3(2.2))*uShare,uShare); }` };
export const SHOW = { vertexShader: VIEW, fragmentShader: `varying vec2 vUv; uniform sampler2D uSum; float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } void main(){ gl_FragColor=vec4(pow(texture2D(uSum,vUv).rgb,vec3(1./2.2))+(hash(vUv*777.)-.5)/255.,1.); }` };
