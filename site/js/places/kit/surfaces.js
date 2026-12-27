// What makes a picture look like asphalt, ground or a house front: tyre tracks, stains, water, lit windows.
import * as THREE from '../../../lib/three.module.js';

// ---- surfaces
export function surface(view, o, name, uv, k = 1) { const c = view.tx[name].clone(), n = view.tx[name + '_n'].clone(); c.repeat.setScalar(uv); n.repeat.setScalar(uv); c.needsUpdate = n.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: c, normalMap: n, normalScale: new THREE.Vector2(k, k), roughness: 0.95, ...o }); }
// House fronts. The picture's alpha marks glass, which mirrors the street. Vertex colour: paint, and in alpha how many
// lights are on. At night the street lamps reach the lower floors.
export function facade(view, m, bays = 0) { // bays: rooms across the picture (4 floors high); 0 for shops
  m.onBeforeCompile = (s) => { s.uniforms.uTown = view.fx.uTown; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uTown; float gPane=0.;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); gPane=1.-tx.a; diffuseColor.rgb*=tx.rgb;').replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),gPane); diffuseColor.a=1.;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.07,smoothstep(.3,.8,gPane));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=vColor.a; ' + (bays ? `{ vec2 g=vMapUv*vec2(${bays}.,4.), c=floor(g), f=fract(g); vec3 h=fract(sin(vec3(dot(c,vec2(12.9,78.2)),dot(c,vec2(39.3,11.1)),dot(c,vec2(73.1,52.2)))+floor(vColor.a*64.+.5))*43758.5); float e=dot(emissive,vec3(.333));
      vec3 t=h.x<.55?vec3(1.,.66,.33):h.x<.8?vec3(1.,.84,.6):vec3(.8,.93,1.); float drawn=step(.5,h.z), lamp=exp(-dot((f-vec2(.5,.66))*vec2(1.5,2.),(f-vec2(.5,.66))*vec2(1.5,2.))*3.);
      totalEmissiveRadiance=pow(dot(texture2D(emissiveMap,vMapUv).rgb,vec3(.333)),1.6)*e*(.55+.45*vColor.a)*t*(h.y<.12?.04:.4+1.4*h.y*h.y)*mix(.35+1.1*lamp,.62+.2*sin(f.x*95.)*sin(f.x*23.),drawn); }` : '') + ` totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uTown*exp(-max(0.,vAt.y-2.)*.1);`); }; m.customProgramCacheKey = () => 'facade' + bays; return m;
}
export function dull(m) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= .3; reflectedLight.indirectSpecular *= .15;'); }; m.customProgramCacheKey = () => 'dull'; return m; } // grass has no sheen when seen from low down
// Farmland: plots of 60 to 70 m with a different crop in each, rows of plants, bare soil here and there and a footpath of earth between them.
export function crops(m) { const own = m.onBeforeCompile; m.onBeforeCompile = (s) => { own(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat plotN(vec2 p){ return fract(sin(dot(p,vec2(41.7,289.3)))*43758.5); }').replace('#include <color_fragment>', `#include <color_fragment>
  { float x=vRoad.x+2., a=abs(x)-19., side=sign(x), row=a<31.?0.:a<78.?1.:a<150.?2.:3., x0=row<.5?0.:row<1.5?31.:row<2.5?78.:150., x1=row<.5?31.:row<1.5?78.:row<2.5?150.:400., len=60.+row*9., w=vRoad.y+side*(17.+row*23.), c=floor(w/len), px=max(fwidth(vRoad.x),fwidth(vRoad.y));
    float h=plotN(vec2(c,row*2.+side)), k=plotN(vec2(c+31.,row*2.+side)), z=w-c*len, on=smoothstep(-.4,.4,a), edge=min(min(z,len-z),min(a-x0,x1-a)), path=(1.-smoothstep(.45,.75+px,edge))*on, lines=sin((k<.5?z*4.6:a*4.6))*(1.-smoothstep(.12,.6,px));
    vec3 t=h<.3?vec3(.78,1.06,.95):h<.5?vec3(.6,.82,.8):h<.66?vec3(1.25,1.32,1.):h<.8?vec3(1.95,1.62,1.5):vec3(1.); if(h>.88) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.105,.065)*(.75+dot(diffuseColor.rgb,vec3(3.))),on); // young rice, maize, vegetables, ripe wheat, grass; ploughed
    diffuseColor.rgb*=mix(vec3(1.),t*(.92+.16*k)*(1.+.13*lines),on); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.135,.085),path*.75*min(1.,.9/max(px,.9))); }`); }; m.customProgramCacheKey = () => 'crops'; return m; }
export function roadFx(view, m, lanes, w, patch = 0.975) { // tyre-polished tracks, large-scale stains, and a water film that mirrors the scene
  m.defines = { ...(m.defines || {}), ROAD_FX: 1 }; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, view.fx); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRaw; varying vec3 vBent; uniform float uWet,uTime,uReflOn; uniform sampler2D uRefl; uniform mat4 uRMat; float gPud=0.;
      float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 rp=vec2(vRaw.x,mod(vRaw.z,2100.)); float big=vn(rp*vec2(.31,.07))*.6+vn(rp*vec2(1.1,.23)+7.)*.4, far=distance(vBent,cameraPosition); diffuseColor.rgb*=(.9+.2*big)*(.95+.1*vn(rp*vec2(7.,.035)+40.))*(1.+.4*smoothstep(12.,140.,far));
      float lx=abs(fract((vRaw.x-(${lanes.toFixed(2)}))/${w.toFixed(2)}+.5)-.5)*${w.toFixed(2)}; float tr=exp(-pow((lx-.8)/.34,2.)); diffuseColor.rgb*=1.-.1*tr-.13*exp(-lx*lx*7.)*(.5+vn(rp*vec2(.4,.02)));
      float seam=smoothstep(.016,.004,abs(lx-${(w / 2).toFixed(2)}+.14+.02*vn(rp*vec2(0.,.6)))); diffuseColor.rgb*=1.-.3*seam*smoothstep(90.,30.,far);
      float cr=abs(vn(rp*vec2(.55,.16)+3.)-.5); float crk=smoothstep(.009,.002,cr)*step(.84,vn(rp*.05+9.)); diffuseColor.rgb*=1.-.3*crk;
      { vec2 pc=vec2(floor((vRaw.x-(${lanes.toFixed(2)}))/${w.toFixed(2)}+.5),floor(rp.y/19.)); float q=hh(pc+3.7); if(q>${patch}){ vec2 pq=vec2(lx/${w.toFixed(2)}*2.,abs(fract(rp.y/19.)-.5)*2.); float pe=smoothstep(.93,.925,pq.x)*smoothstep(.3+q*.4,.297+q*.4,pq.y); diffuseColor.rgb*=1.-.17*pe; } } // a mended stretch of one lane now and then
      gPud=uWet*smoothstep(.42,.74,vn(rp*vec2(.5,.13)+21.)*.62+vn(rp*vec2(2.1,.6))*.2+tr*.24); diffuseColor.rgb*=mix(1.,.42,uWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor-.12*tr, mix(.42,.07,gPud), min(1.,uWet*1.2));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal, nonPerturbedNormal, clamp(gPud*1.1+uWet*.35+smoothstep(6.,45.,length(vViewPosition))*.9,0.,.97)));')
      .replace('#include <opaque_fragment>', `if(uWet*uReflOn>.02){ vec4 rc=uRMat*vec4(vBent,1.); vec2 ru=rc.xy/rc.w*.5+.5; vec2 jig=(normal.xy)*.02*(1.-gPud)+ (vn(rp*9.+vec2(0.,uTime*7.))-.5)*.006*gPud; vec3 vd=normalize(cameraPosition-vBent); float fr=.03+.97*pow(1.-clamp(vd.y,0.,1.),5.); vec3 rf=vec3(0.); float lod=mix(4.2,1.2,gPud); for(int i=-4;i<=4;i++) rf+=textureLod(uRefl,clamp(ru+jig+vec2(0.,float(i)*.017*(1.4-gPud)),.002,.998),lod).rgb*(.111); outgoingLight=mix(outgoingLight,rf,clamp(fr*uWet*(.42+.58*gPud),0.,.92)); }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'road' + lanes + w + patch; return m;
}
