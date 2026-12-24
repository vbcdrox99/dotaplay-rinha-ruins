import * as T from 'three'
import {createCageAnimator} from './cageAnimator'
import {createCageRig} from './paintedCage'
import {synthetic} from './synthetic'
export async function alchemist(scene:T.Scene){
 const rig=createCageRig(),actor=new T.Group()
 actor.name='Sentinela';actor.add(rig.root);scene.add(actor)
 const mat=new T.MeshStandardMaterial({vertexColors:true})
 const lift={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.lift=lift
  s.fragmentShader='uniform float lift;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.);
   float sideLight=.34+.66*max(0.,dot(normal,normalize(vec3(-.7,.7,.3))));
   outgoingLight+=diffuseColor.rgb*(.13+.23*edge)+vec3(.19,.23,.29)*edge*cageProps.y;
   outgoingLight+=lift*(edge*sideLight*vec3(.44,.58,.4)+.075*sqrt(diffuseColor.rgb)+cageProps.z*vec3(.07,.2,.03));
   #include <opaque_fragment>`).replace('#include <fog_fragment>',`
   vec3 clearTone=gl_FragColor.rgb;
   #include <fog_fragment>
   gl_FragColor.rgb=mix(gl_FragColor.rgb,clearTone,.73*lift);
  `)
  const varyings = 'varying vec3 cageProps; varying vec3 localPoint;\n'
  s.vertexShader='attribute vec3 aMatProps;'+varyings+s.vertexShader.replace(
   '#include <begin_vertex>', '#include <begin_vertex>\ncageProps=aMatProps;localPoint=position;')
  s.fragmentShader=varyings+s.fragmentShader
   .replace('#include <roughnessmap_fragment>', `
    float stroke=sin(dot(localPoint,vec3(230.,57.,136.))+3.*sin(localPoint.y*47.));
    vec3 cell=floor(localPoint*340.);
    float grain=fract(52.982*fract(dot(cell,vec3(.06711,.00583,.01347))));
    float fade=1.-smoothstep(.002,.008,length(fwidth(localPoint)));
    float wear=fade*(grain-.5);
    float roughnessFactor=clamp(cageProps.x+.047*stroke+.17*wear,.2,1.);
    diffuseColor.rgb*=1.+fade*.036*stroke+.16*wear;
   `)
   .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cageProps.y;')
   .replace('#include <emissivemap_fragment>', `
    totalEmissiveRadiance=diffuseColor.rgb*cageProps.z*.56+
      sqrt(max(diffuseColor.rgb,vec3(0.)))*vec3(.065,.076,.1);
   `)
 }
 mat.side=T.DoubleSide
 const parts=await synthetic(rig,mat)
 
 const triangles=parts.reduce((v,m)=>v+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)
 const green=new T.MeshBasicMaterial({color:0x69ff86})
 rig.handFlask.position.set(0,-.32,.055)
 rig.handOrb.position.copy(rig.handFlask.position).add(new T.Vector3(.02,-.02,.14))
 rig.handFlask.visible=rig.handOrb.visible=false
 const neck=new T.Mesh(new T.CylinderGeometry(.022,.03,.072,7),new T.MeshStandardMaterial({color:0x815338}))
 neck.position.y=.075
 rig.handFlask.add(neck,new T.Mesh(new T.SphereGeometry(.074,10,7),green))
 rig.handOrb.add(new T.Mesh(new T.IcosahedronGeometry(.08,1),green))
 for(let i=0;i<2;i++){
  const ring=new T.Mesh(new T.TorusGeometry(.14,.008,4,20),green)
  ring.rotation.x=i*1.56;rig.handOrb.add(ring)
 }
 const animator=createCageAnimator(rig)
 return {lift,actor,triangles,animator,rig}
}
