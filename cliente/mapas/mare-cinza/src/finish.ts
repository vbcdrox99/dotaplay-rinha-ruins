import {finishA,softFar,anchorB} from './direction'
import {mineralWash} from './glaze'
import {shale,marble} from './pigment'
import {fractures} from './geology'
import {envShaderTime,advanced,wind,tip,strength,dustShader,sealShader,atmosphere} from './atmosphere'
import * as T from 'three'
import {mulberry32} from './utils/noise'

export function finish(scene:T.Scene,key:T.DirectionalLight,sky:T.HemisphereLight,
 map:T.Texture,bronze:T.MeshStandardMaterial,slate:T.MeshStandardMaterial[],cyan:T.MeshBasicMaterial,bedMaterial:T.MeshStandardMaterial){
 const layers=atmosphere(scene)
 const art={value:0},canvasSize={value:new T.Vector2()}
 const values=new Uint8Array(256*4)
 for(let i=0;i<256;i++){
  const a=i/255,v=a*(.93+.16*a)
  for(let j=0;j<3;j++)values[4*i+j]=Math.min(255,255*(v*[1,.99,.94][j]+[.009,.026,.054][j]*(1-a)))
  values[4*i+3]=255
 }
 const lut=new T.DataTexture(values,256,1)
 lut.magFilter=lut.minFilter=T.LinearFilter;lut.needsUpdate=true
 const horizonTone={value:new T.Color()}
 const washMap={value:mineralWash()},climate={value:0}
 const field={value:fractures()},wear={value:0}

 const rand=mulberry32(821)
 const original=key.position.clone()
 const base=scene.background, mist=new T.FogExp2(0x9eb2be,.011)
 const materials=new Set<T.MeshStandardMaterial>([bedMaterial])
 scene.traverse(o=>{
  if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m instanceof T.MeshStandardMaterial&&m.map===map)materials.add(m)
  }
 })
 // Verniz irregular, pigmento mineral e manchas de oxidação.
 function surface(metal:boolean){
  const c=document.createElement('canvas')
  c.width=c.height=512
  const brush=c.getContext('2d')!
  brush.drawImage(map.image as HTMLCanvasElement,0,0)
  const data=brush.getImageData(0,0,512,512)
  for(let i=0;i<data.data.length;i+=4){
   const x=i/4%512/512*Math.PI*2,y=Math.floor(i/2048)/512*Math.PI*2
   const v=data.data[i+1]/255
   const mask=Math.min(1,Math.max(0,(Math.sin(2*x+Math.cos(y*3))+Math.cos(y*2-x)+v*4-3)*.78))
   const a=metal?[182,101,49]:[132,157,171],b=metal?[53,145,135]:[86,103,79]
   for(let j=0;j<3;j++)data.data[i+j]=(a[j]+(b[j]-a[j])*mask)*(.52+v*.83)
  }
  brush.putImageData(data,0,0)
  const result=new T.CanvasTexture(c)
  result.colorSpace=T.SRGBColorSpace
  result.wrapS=result.wrapT=T.RepeatWrapping
  result.repeat.setScalar(metal?1:.145)
  result.anisotropy=8
  return result
 }
 const oxide=surface(true),wet=surface(false)
 const bump=map.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true
 const metalColor=bronze.color.clone()
 // Integra a densidade em oito amostras ao longo do raio de visão.
 let samples=8
 for(const material of materials){
  const blade=!!material.userData.blade,bed=!!material.userData.bed
  material.customProgramCacheKey=()=>"mare"+samples+blade+bed
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{art,finishA,softFar,anchorB,horizonTone,washMap,climate,canvasSize,grade:{value:lut},envShaderTime,advanced,wind,tip,strength})
   if(bed){
    Object.assign(shader.uniforms,{field,wear})
    shader.fragmentShader='uniform sampler2D field; uniform float wear;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(wear>.5){
      vec2 m=mistWorld.xz*vec2(.03125,-.03125)+.5;
      float mask=texture2D(field,m).g;
      diffuseColor.rgb*=mix(vec3(.98,.91,.78),vec3(1.),mask)*mask;
     }
    `)
   }
   if(blade){
    shader.vertexShader='uniform float envShaderTime,wind;attribute float blade;varying float topMask;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 transformed=position;
     topMask=blade*blade*wind;
     transformed.x+=sin(envShaderTime*1.9+position.x*1.1+position.z*.8)*.052*topMask;
     transformed.z+=cos(envShaderTime*1.37+position.z)*.034*topMask;
    `)
    shader.fragmentShader='varying float topMask;uniform vec3 tip;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     diffuseColor.rgb=mix(diffuseColor.rgb,tip,.74*topMask);
    `)
   }
   shader.vertexShader='varying vec3 mistWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 vertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
    vertex=instanceMatrix*vertex;
    #endif
    mistWorld=(modelMatrix*vertex).xyz;
   `)
   shader.fragmentShader='uniform float finishA,softFar,anchorB;uniform vec3 horizonTone;uniform sampler2D washMap;uniform float climate;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
     float backgroundBias=softFar*1.85*smoothstep(12.8,23.,length(mistWorld.xz));
     diffuseColor*=texture2D(map,vMapUv,backgroundBias);
    #endif
    if(art>9.5){
     vec2 coord=${bed?'mistWorld.xz':'vec2(mistWorld.x+.52*mistWorld.z,-mistWorld.y+.18*mistWorld.z)'};
     vec3 glaze=texture2D(washMap,coord*vec2(.03125,-.03125)+.5).rgb;
     vec3 grain=mix(diffuseColor.rgb,vec3(.29,.345,.40),${bed?'.32':'.07'});
     diffuseColor.rgb=grain*mix(vec3(1.),glaze*1.94,${bed?'1.12':'.53'});
    }
   `)
   const fogIntegral=`
     vec3 ray=mistWorld-cameraPosition;
     float amount=0.;
     for(int i=0;i<${samples};i++){
      vec3 p=cameraPosition+ray*((float(i)+.5)/${samples}.);
      float haze=.76+.24*sin(.49*p.x+.34*p.z);
      float banks=smoothstep(7.,19.,length(p.xz));
      amount+=exp(-.29*max(p.y,0.))*haze*(.009+.095*banks)+.068*smoothstep(10.,20.,-p.z);
     }
     float depthIntegral=length(ray)*amount/${samples}.;
   `
   if(bed){
    shader.vertexShader='varying float depthIntegral;\n'+shader.vertexShader.replace('mistWorld=(modelMatrix*vertex).xyz;',match=>match+fogIntegral.replace('float depthIntegral','depthIntegral'))
    shader.fragmentShader='varying float depthIntegral;\n'+shader.fragmentShader
   }
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    if(art>4.5){
     float pool=sin(mistWorld.x*1.8+mistWorld.z)+cos(mistWorld.z*2.7+mistWorld.y);
     roughnessFactor=clamp(roughnessFactor-.38*smoothstep(.55,1.85,pool)*(1.-smoothstep(.05,1.4,mistWorld.y)),.31,1.);
    }`).replace('#include <opaque_fragment>',`
    if(art>5.5){
     vec2 q=mistWorld.xz;
     float cloud=sin(q.x*.51+q.y*.31+envShaderTime*.092+sin(q.y*.7));
     float shadow=smoothstep(-.55,.82,cloud);
     float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight*=mix(vec3(.66,.77,.91),vec3(1.14,1.08,1.),shadow);
     outgoingLight+=vec3(.115,.14,.15)*rim*smoothstep(.25,2.,mistWorld.y);
     outgoingLight+=vec3(.028,.022,.019)*diffuseColor.rgb*max(0.,-normal.y);
    }
    if(art>9.5){
     vec2 stonePos=vec2(abs(mistWorld.x),mistWorld.z);
     float nearBase=min(min(length(stonePos-vec2(5.55,-8.4)),length(stonePos-vec2(6.97,-1.1))),min(length(stonePos-vec2(5.95,5.55)),length(stonePos-vec2(2.03,-6.8))));
     float chip=sin(3.7*stonePos.x+2.*stonePos.y+sin(5.*stonePos.y));
     float contact=(1.-smoothstep(.72,2.9,nearBase+.23*chip))*(1.-smoothstep(.0,1.27,mistWorld.y));
     float basin=1.-smoothstep(4.,12.,length(stonePos));
     float upFace=max(0.,inverseTransformDirection(normal,viewMatrix).y);
     vec3 bounce=climate>1.5?vec3(.054,.093,.15):climate>.5?vec3(.29,.145,.064):vec3(.17,.152,.116);
     outgoingLight+=diffuseColor.rgb*bounce*(1.-upFace*.87)*basin*(1.-smoothstep(.25,5.,mistWorld.y));
     outgoingLight*=1.-.24*(1.-basin)*upFace;
     float shade=1.-smoothstep(.025,.39,dot(outgoingLight,vec3(.21,.72,.07)));
     outgoingLight+=finishA*shade*diffuseColor.rgb*vec3(.014,.041,.066);
     float ringDist=length(vec2(mistWorld.x,mistWorld.y-1.56));
     float crescent=1.-smoothstep(.06,.65,abs(ringDist-1.69))*smoothstep(.23,.84,mistWorld.y);
     float rimMask=crescent*(1.-smoothstep(.45,1.46,abs(mistWorld.z+7.)))*smoothstep(-.1,1.5,mistWorld.x);
     outgoingLight+=anchorB*rimMask*vec3(.079,.032,.007)*(.78+.12*sin(envShaderTime*.72));
     outgoingLight*=mix(vec3(1.),vec3(.46,.54,.57),contact);
     if(art>10.5){
      float salt=smoothstep(.18,.87,upFace)*smoothstep(.35,2.8,mistWorld.y);
      float tide=1.-smoothstep(.06,.68,mistWorld.y+.09*sin(stonePos.y*4.+stonePos.x));
      outgoingLight*=mix(vec3(1.),vec3(.73,.76,.81),tide);
      outgoingLight+=diffuseColor.rgb*vec3(.14,.15,.18)*basin*upFace*shade*(climate>1.5?.38:1.);
      outgoingLight+=diffuseColor.rgb*salt*vec3(.21,.16,.09)*(climate>1.5?.16:1.);
     }
     outgoingLight+=vec3(.011,.009,.006)*contact*max(0.,chip);
    }
    #include <opaque_fragment>`)
   shader.fragmentShader='uniform sampler2D grade;uniform float art;uniform vec2 canvasSize;uniform float advanced,envShaderTime,wind,strength;varying vec3 mistWorld;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
    #ifdef USE_FOG
     ${bed?"":fogIntegral}
     float optical=depthIntegral+pow(max(vFogDepth-28.,0.)*.022,2.)+smoothstep(12.,24.,length(mistWorld.xz))*.74;
     float blend=1.-exp(-optical);
     if(advanced>.5){
      vec2 p=mistWorld.xz;
      float noise=.48*sin(p.x*.75+sin(p.y))+.52*cos(p.y*.64+p.x*.4);
      float edge=smoothstep(13.2,25.,length(p)+noise*1.15);
      float vertical=smoothstep(.3,6.,mistWorld.y);
      blend=max(blend*(1.-.24*vertical),edge*(1.-.38*vertical));
      float seal=exp(-.25*dot(p+vec2(0.,1.),p+vec2(0.,1.)))*exp(-2.*abs(mistWorld.y));
      gl_FragColor.rgb+=wind*strength*seal*(.052+.05*sin(1.76*envShaderTime))*vec3(.14,1.,1.);
     }
     if(art>5.5){
      float zone=smoothstep(6.,15.,length(mistWorld.xz));
      blend=mix(.52*blend,max(blend,zone*.68),zone);
     }
     if(art>8.5){
      float bank=sin(mistWorld.x*.86+envShaderTime*.28+sin(mistWorld.z));
      blend+=.095*(1.-blend)*smoothstep(4.,10.,length(mistWorld.xz))*(1.-smoothstep(.1,1.5,mistWorld.y))*(.55+.45*bank);
     }
     if(art>9.5){
      float rangeMask=smoothstep(11.,19.,length(mistWorld.xz));
      float relief=smoothstep(-1.,5.,mistWorld.y);
      blend=mix(blend,mix(.96-.28*relief,1.,smoothstep(23.,38.,length(mistWorld.xz))),rangeMask);
     }
     vec3 air=fogColor;
     if(art>9.5){
      float high=smoothstep(.2,9.,mistWorld.y);
      float cloud=.5+.5*sin(mistWorld.x*.49+mistWorld.z*.3+sin(mistWorld.z*.64));
      air*=mix(vec3(.79,.88,.96),vec3(1.04,1.,.94),high*.68+cloud*.22);
      blend*=1.-.15*smoothstep(8.,13.,length(mistWorld.xz))*(1.-smoothstep(14.,22.,length(mistWorld.xz)));
      blend=mix(blend,1.,smoothstep(25.,34.,length(mistWorld.xz)));
      if(art>10.5){
       float opening=exp(-.013*mistWorld.x*mistWorld.x)*smoothstep(5.,16.,-mistWorld.z);
       air*=mix(vec3(.78,.75,.84),vec3(1.16,1.06,.96),high);
       air+=opening*(climate>1.5?vec3(.04,.05,.08):vec3(.23,.18,.11));
       blend*=.82+.18*smoothstep(12.,26.,length(mistWorld.xz));
      }
     }
     gl_FragColor.rgb=mix(gl_FragColor.rgb,air,blend);
     if(art>9.5){
      vec3 c=gl_FragColor.rgb;
      vec2 uv=gl_FragCoord.xy/canvasSize-.5;
      vec3 graded=vec3(texture2D(grade,vec2(c.r,.5)).r,texture2D(grade,vec2(c.g,.5)).g,texture2D(grade,vec2(c.b,.5)).b);
      float contour=length(fwidth(c));
      float value=dot(graded,vec3(.213,.715,.072));
      vec3 tint=mix(vec3(.83,.96,1.06),vec3(1.085,1.018,.93),smoothstep(.21,.83,value));
      vec3 film=graded*tint+(smoothstep(.03,.99,value)-value)*.14;
      film=mix(film,vec3(value),.07)+vec3(.008,.009,.014)*(1.-value);
      graded=mix(graded,film,finishA*(climate>1.5?.47:.82));
      graded*=1.-.12*smoothstep(.08,.58,contour);
      if(art>10.5){
       float luma=dot(graded,vec3(.213,.715,.072));
       float slate=smoothstep(.01,.17,graded.b-graded.r);
       graded=mix(graded,vec3(luma),.12+.31*slate);
       graded*=mix(vec3(.98,.91,.99),vec3(1.07,1.01,.89),smoothstep(.18,.79,luma));
      }
      gl_FragColor.rgb=graded*(1.-.29*smoothstep(.06,.49,dot(uv,uv)));
      float beyond=smoothstep(23.,34.,length(mistWorld.xz))*(1.-smoothstep(1.,6.,mistWorld.y));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,horizonTone,beyond);
     }
    #endif
   `)
  }
 }
 const movement=new T.Group()
 scene.add(movement)
 const dust=new T.BufferGeometry(),coords=new Float32Array(180*3)
 const seeds=Array.from(coords,()=>rand())
 dust.setAttribute('position',new T.BufferAttribute(coords,3))
 const motes=new T.Points(dust,new T.PointsMaterial({size:.046,color:0xffe3b2,transparent:true,opacity:.62,depthWrite:false}))
 motes.frustumCulled=false
 movement.add(motes)
 const light=new T.PointLight(0x59edff,4,4)
 light.position.set(0,.84,-1);scene.add(light)
 const halo=new T.Mesh(new T.RingGeometry(.91,.944,72),new T.MeshBasicMaterial({
  color:0x87faff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 halo.rotation.x=-Math.PI/2;halo.position.set(0,.15,-1);movement.add(halo)
 const gpuDust=dustShader(seeds)
 movement.add(gpuDust)
 sealShader(cyan,halo.material)
 let gpu=false,clay=false
 function stage(n:number,quality=0,night=false,sunset=false,neutral=false,revision=0){
  climate.value=night?2:sunset?1:0
  art.value=neutral?0:revision
  wear.value=revision>=3&&!neutral?1:0
  gpu=n>=9
  clay=neutral
  layers(n,climate.value,art.value>10)
  motes.visible=!gpu;gpuDust.visible=gpu
  gpuDust.geometry.setDrawRange(0,[180,115,65][quality])
  halo.scale.setScalar(1);halo.material.opacity=1
  samples=[8,5,3][quality]
  dust.setDrawRange(0,[180,115,65][quality])
  const dusk=n>=3,pbr=n>=4
  scene.fog=dusk?mist:null
  scene.background=dusk?new T.Color(0xc1bcb0):base
  key.position.copy(original)
  if(dusk)key.position.set(-19,11,3)
  key.color.setHex(dusk?0xffd5a2:0xffefd5)
  key.intensity=dusk?3.12:2.1
  sky.intensity=dusk?1.38:1.65
  sky.color.setHex(dusk?0xb4d4fa:0xddeeff)
  mist.color.setHex(night?0x263d56:0x9eb2be)
  if(night){
   scene.background=new T.Color(0x101e33)
   key.position.set(13,17,-9)
   key.intensity=2.15
   key.color.setHex(0x92baff)
   sky.color.setHex(0x95bcf5)
   sky.intensity=.84
  }
  if(sunset){
   key.position.set(-17,7,-5);key.color.setHex(0xffac66);key.intensity=4.3
   sky.color.setHex(0xd1b3c5);sky.intensity=1.33
   mist.color.setHex(0xb49a91)
   scene.background=mist.color
  }
  if(n>=8){
   if(!night&&!sunset)mist.color.setHex(0xb6c4c6)
   scene.background=mist.color
  }
  if(revision>=6&&!neutral){
   key.position.set(night?12:-15,night?16:sunset?9:14,-8)
   key.intensity=night?2.15:sunset?5.45:4.25
   key.color.setHex(night?0x9fcfff:sunset?0xffbd7a:0xffecc9)
   sky.color.setHex(night?0x9bbef5:0xadcfff);sky.intensity=night?1.04:1.31
   mist.color.setHex(night?0x284258:sunset?0xc6ada0:0xc1d0ce)
  }
  if(art.value>10){
   key.color.setHex(night?0xb2bfdc:sunset?0xffab70:0xffe5b4)
   key.intensity=night?2.26:sunset?4.46:3.66
   sky.color.setHex(night?0xb5b4da:sunset?0xd1aec2:0xc8c5dc)
   sky.intensity=night?1.09:sunset?.98:.94
   mist.color.setHex(night?0x39384f:sunset?0xa27972:0x969299)
   scene.background=mist.color
  }
  horizonTone.value.copy(mist.color).convertLinearToSRGB()
  light.visible=dusk&&!clay
  light.intensity=5*strength.value
  movement.visible=n>=5
  cyan.color.setHex(0x8de5e9)
  for(const m of materials){
   const paving=slate.includes(m),metal=m===bronze
   m.bumpMap=pbr&&(quality<2||metal)?bump:null
   m.bumpScale=paving?.046:.025
   m.map=pbr&&metal?oxide:pbr&&paving?wet:map
   m.roughness=pbr?(metal?.48:paving?.57:.91):.92
   m.metalness=pbr&&metal?.51:0
   if(!m.userData.originalTint)m.userData.originalTint=m.color.clone()
   if(m.userData.originalVertex===undefined)m.userData.originalVertex=m.vertexColors
   m.vertexColors=clay?false:m.userData.originalVertex
   if(clay){m.map=null;m.bumpMap=null;m.roughness=.89;m.metalness=0;m.color.setHex(0xbbb5a6)}
   else m.color.copy(m.userData.originalTint)
   m.normalMap=null
   if(!clay&&revision>=1&&m.userData.bed){
    m.color.setScalar(revision===1?.62:1.06)
    m.roughness=.88
   }
   if(!clay&&revision>=2&&!metal&&!m.userData.blade&&!paving){
    const surface=m.userData.bed?shale:marble
    m.map=surface.albedo;m.bumpMap=null
    if(quality!==2)m.normalMap=surface.normals
    m.normalScale.setScalar(revision>=10&&m.userData.bed?.46:m.userData.bed?.78:.67)
    if(!m.userData.bed)m.color.multiplyScalar(1.28)
   }
   m.needsUpdate=true
  }
  movement.visible=n>=5&&!clay
  if(clay)return
  bronze.color.copy(metalColor)
  if(pbr)bronze.color.setHex(0xffffff)
 }
 function animate(t:number){
  envShaderTime.value=t
  if(!movement.visible||gpu)return
  const wave=.5+.5*Math.sin(1.76*t)
  light.intensity=(3+wave*5)*strength.value
  cyan.color.setRGB(.19+.23*wave,.61+.36*wave,.69+.31*wave)
  const pulse=(t*.37)%1
  halo.scale.setScalar(.38+pulse*1.36)
  halo.material.opacity=Math.sin(pulse*Math.PI)*.64
  for(let i=0;i<coords.length;i+=3){
   coords[i]=seeds[i]*19-9.5+Math.sin(t*.45+seeds[i+1]*11)*.61
   coords[i+1]=.16+((seeds[i+1]+t*.048)%1)*5
   coords[i+2]=seeds[i+2]*18-11+Math.cos(t*.37+seeds[i]*6)*.43
  }
  dust.attributes.position.needsUpdate=true
 }
 function emission(){light.intensity=5*strength.value}
 return {stage,animate,emission,canvasSize}
}

