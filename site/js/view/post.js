// The final picture: rain on the windscreen, wiper, glow around lights, film response.
import * as THREE from '../../lib/three.module.js';

// ---- final image: water on the windscreen, wiper, glow around lights, film response
export function buildPost(view) {
  view.rt = new THREE.WebGLRenderTarget(16, 16, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); view.postU = { src: { value: view.rt.texture }, rain: { value: 0 }, t: { value: 0 }, w: { value: 0 }, asp: { value: 1.7 }, bloom: { value: 0.1 }, vel: { value: 0 }, dip: { value: 0 }, sd: { value: 1 }, turn: { value: 0 } };
  view.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: view.postU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 uvv; void main(){ uvv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 uvv; uniform sampler2D src; uniform float rain,t,w,asp,bloom,vel,dip,sd,turn;
    vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
    // seconds since the blade last passed this point
    float age(vec2 p,out float blade){ vec2 c=vec2(-.12*asp,-1.05); vec2 d=p-c; float r=length(d),a=atan(d.y,d.x); const float A0=2.72,A1=.34; float f=clamp((A0-a)/(A0-A1),0.,1.); float cyc=fract(w)*2.; float pos=cyc<1.?smoothstep(0.,1.,cyc):1.-smoothstep(0.,1.,cyc-1.); float ab=mix(A0,A1,pos); float inr=step(.55,r)*step(r,1.98); blade=inr*smoothstep(.016,.007,abs(a-ab)*r); float u=acos(1.-2.*f)/3.14159; float t1=u,t2=2.-u; float g1=cyc-t1; if(g1<0.)g1+=2.; float g2=cyc-t2; if(g2<0.)g2+=2.; float g=min(g1,g2); return inr>.5&&a<A0&&a>A1?g*.72:9.; }
    vec3 drops(vec2 p,float s,float ag,float dens){ vec2 g=p*s,id=floor(g); vec3 o=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(x,y); vec3 h=h3(c+s); float born=h.z*1.9; float life=ag>8.?1.:smoothstep(born,born+.05,ag); if(h.x*1.0>dens) continue; vec2 q=g-c-(h.xy*.7+.15); q.y*=.86+.2*h.z; float r=.10+.24*h.y*h.y; r*=life; float d=length(q); if(d<r){ float z=sqrt(max(0.,1.-d*d/(r*r))); o=vec3(q/r*(1.-z*.35),1.); } } return o; }
    void main(){ vec2 uv0=uvv,p=(uvv*2.-1.)*vec2(asp,1.); vec2 of=vec2(0.); float bl=0.,cov=0.;
      // Water sits on the glass: the cabin and the mirrors (alpha 0) stay clear. Turning the head leaves the wiped screen behind; the side window has a few drops of its own and no wiper.
      float glass=smoothstep(.3,.8,textureLod(src,uvv,0.).a), front=1.-smoothstep(.08,.4,turn), wet=rain*glass*max(front,smoothstep(.65,1.,turn)*.4); if(wet>.01){ float ag=age(vec2(p.x*sd,p.y),bl); if(front<.5) ag=9.; bl*=front; vec3 a=drops(p,21.,ag,.20*wet),b=drops(p+3.7,40.,ag,.42*wet); vec2 rp=p; rp.y+=t*.22+sin(p.x*19.+t)*.012; vec3 c=drops(vec2(rp.x,rp.y),9.,ag,.045*wet); of=a.xy*a.z*.045+b.xy*b.z*.022+c.xy*c.z*.06; cov=max(max(a.z,b.z),c.z); float film=(ag>8.?1.:smoothstep(0.,1.4,ag))*wet; uv0+=vec2(sin(p.y*42.+t*3.)*.0007,cos(p.x*37.-t*4.)*.0009)*film; }
      vec2 q=clamp(uv0-of*vec2(1./asp,1.)*3.2,.001,.999); vec3 c=cov>.5?textureLod(src,q,1.6).rgb*1.04:textureLod(src,q,0.).rgb;
      vec3 g=vec3(0.); g+=max(textureLod(src,uv0,3.).rgb-1.,0.)*.5; g+=max(textureLod(src,uv0,4.5).rgb-.8,0.)*.8; g+=max(textureLod(src,uv0,6.).rgb-.6,0.); c+=min(g,vec3(6.))*bloom*(1.+rain*1.2);
      c=mix(c,vec3(.006),bl*wet*.96); vec2 vv=uvv-.5; c*=1.-dot(vv,vv)*.42; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,.93); c.g-=max(0.,c.g-max(c.r,c.b))*.55*rain; c*=1.-dip; // green goes dull in the rain
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h3(gl_FragCoord.xy+fract(t)*61.).x-.5)*.012; }` })); view.quad.frustumCulled = false; view.pscene = new THREE.Scene(); view.pscene.add(view.quad); view.pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
