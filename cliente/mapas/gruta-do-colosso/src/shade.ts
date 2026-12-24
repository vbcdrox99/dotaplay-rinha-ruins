import * as T from 'three'
import {surface,brush,grain,rockMap} from './pigment'
import {scene} from './form'
export function shade(bounce:{value:T.Color}){
 scene.traverse(m=>{
 if(!(m instanceof T.Mesh)||m.name==='folhas'||m.name==='samambaias')return
 const mat=m.material as T.MeshStandardMaterial
 if(m.name==='queda'){mat.emissive.set(0xbdd6df);mat.opacity=.55;return}
 const kind=surface(m)
 mat.onBeforeCompile=s=>{
 s.uniforms.rockMap={value:rockMap};s.uniforms.grain={value:grain};s.uniforms.kind={value:kind}
 s.uniforms.bounce=bounce
 s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;')
 s.fragmentShader='varying vec3 wp;uniform vec3 bounce;uniform sampler2D grain,rockMap;uniform int kind;\n'+s.fragmentShader.replace('#include <lights_physical_fragment>',brush+'\n#include <lights_physical_fragment>').replace('#include <opaque_fragment>',`
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 float aperture=1.-smoothstep(3.5,14.,length((wp.xz-vec2(0.,-4.))*vec2(1.12,.78)));
 float bank=1.-smoothstep(.05,3.,abs(wp.y));
 outgoingLight*=mix(.186,.94,aperture)*mix(1.,.35,smoothstep(11.,15.,wp.y));
 outgoingLight+=bounce*diffuseColor.rgb*.25*bank*(1.-max(0.,wn.y))*aperture;
 outgoingLight+=bounce*diffuseColor.rgb*.29*bank*max(0.,wn.y)*aperture;
 float apertureTop=smoothstep(7.,11.,wp.y)*(1.-smoothstep(1.,6.3,length(wp.xz-vec2(.65,-6.6))));
 outgoingLight+=diffuseColor.rgb*vec3(.63,.56,.4)*apertureTop;
 float soak=exp(-abs(wp.y)*3.9);
 outgoingLight*=1.-.37*soak;
 float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
 outgoingLight*=1.-.42*smoothstep(.57,.96,grazing);
 outgoingLight*=1.-.54*smoothstep(4.,10.,wp.z);
 outgoingLight=mix(outgoingLight,bounce*vec3(.47,.58,.68),.108*smoothstep(3.,15.,-wp.z)*(1.-smoothstep(.4,5.5,wp.y)));\n #include <opaque_fragment>`).replace('#include <fog_fragment>',`
 #include <fog_fragment>
 float edgeDistance=max(max(abs(wp.x)-12.,wp.z-8.),-wp.z-19.);
 float cut=smoothstep(.0,13.,edgeDistance);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.004,.009,.012),cut*.965);`)
 }
 })
}
