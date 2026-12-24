import * as T from 'three'

export type P=[number,number,number]
export const V=(p:P)=>new T.Vector3(...p)
export const scene=new T.Scene(), roof=new T.Group(), giant=new T.Group()
scene.add(roof,giant)
export const steel=0x858585, rim=0xafafaf, core=0x424242, stone=0x777777
export function put(g:T.BufferGeometry,p:P,c:number,parent:T.Object3D=giant){
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,flatShading:true}))
 m.position.set(...p);m.castShadow=m.receiveShadow=true;parent.add(m);return m
}
export function lump(p:P,s:P,c=steel,parent:T.Object3D=giant,d=1){
 const m=put(new T.DodecahedronGeometry(1,d),p,c,parent);m.scale.set(...s);return m
}
export function rod(a:P,b:P,r:number,t=r,c=steel,parent:T.Object3D=giant,n=12){
 const axis=V(b).sub(V(a))
 const m=put(new T.CylinderGeometry(t,r,axis.length(),n),V(a).lerp(V(b),.5).toArray(),c,parent)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());return m
}
export const hip:P=[4,1.7,-10], chest:P=[4.4,6.35,-10.6],neck:P=[2.9,8,-9]
export const limbs:P[][]=[
 [[3,1.6,-10],[-2.13,4.35,-6],[-4.7,.6,-1.6],[-5.45,.12,-.35]],
 [[5,1.55,-9],[3.6,.82,-5.6],[1.9,.4,-2.65],[1.35,.04,-1.85]],
 [[1.55,6.98,-10.45],[.32,3.65,-9],[-.6,.5,-8.35],[-.96,.18,-7.6]],
 [[6.96,7.67,-9.5],[8.2,4.12,-8.3],[7.94,.69,-6.5],[7.47,.28,-5.7]]
]
export const skull=new T.Group()
skull.position.set(1.85,8.23,-7.25);skull.rotation.y=-.76;skull.rotation.z=.09;giant.add(skull)


