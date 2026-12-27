from ed import W
w=W()
w.rep("diffuseColor.a*=1.+.3*max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); }\\n#endif","diffuseColor.a*=1.+.3*max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.32,.58,.1)))*vec3(1.04,1.,.9),diffuseColor.rgb,.72); }\\n#endif")
w.rep("/ max(diffuseColor.rgb, vec3(.02)) * .3 +","/ max(diffuseColor.rgb, vec3(.02)) * .5 +")
w.save()
c=W('/home/user/drive-safe/site/js/cabin.js')
c.rep("smoothstep(.93,.90,abs(p.x))*smoothstep(-.5+.12*u*u,-.48+.12*u*u,p.z)","smoothstep(.93,.5,abs(p.x))*smoothstep(-.5+.12*u*u,-.36+.12*u*u,p.z)")
c.save()
