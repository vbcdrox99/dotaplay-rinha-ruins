import * as T from 'three'

// Cavidades na seção da coluna. As paredes são geradas junto com o fuste.
// O fundo de cada rebaixo fecha a cavidade em dois planos de profundidade.
export function recesses(s:T.Shape,h:number,broken:boolean,ornate:boolean){
 const cuts:T.Shape[]=[]
 function cut(points:number[][]){
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  cuts.push(path)
  s.holes.push(path)
 }
 const y=h-.68
 const top=broken?h-1.43:y-.84
 cut([[-.075,.22],[.068,.47],[.078,top-.18],[0,top],[-.079,top-.18]])
 if(broken)return cuts
 function arc(r:number,a:number,b:number,n=24){
  return Array.from({length:n+1},(_,i)=>{
   const t=a+(b-a)*i/n
   return [r*Math.cos(t),r*Math.sin(t)]
  })
 }
 function mirror(points:number[][],dir:number){
  cut(points.map(([x,z])=>[x*dir,z+y]))
 }
 // Mandorla central, duas arquivoltas e friso lateral.
 mirror([[0,-.55],[.19,-.28],[.24,-.08],[.24,.1],[.15,.29],[0,.53],[-.17,.28],[-.24,.07],[-.22,-.16]],1)
 for(const d of [-1,1]){
  const angle=1.28
  mirror([...arc(.57,-angle,angle),[.14,.85],[.34,.64],...arc(.75,1.1,-1.1),[.13,-.94]],d)
  mirror([[.86,-.19],[1.23,-.2],[1.32,-.1],[1.28,.11],[1.15,.19],[.87,.17],[.98,.02]],d)
  mirror([[1.83,-.21],[2.16,-.17],[2.25,.09],[2.09,.17],[1.83,.15],[1.96,-.01]],d)
  mirror([[.22,-1.01],[.34,-.84],[.75,-.58],[.87,-.87],[.57,-1.15],[.27,-1.81]],d)
  if(ornate)mirror([[.16,.98],[.44,.74],[.67,.68],[.59,.98],[.33,1.04]],d)
 }
 return cuts
}
export function insetGeometry(cuts:T.Shape[],index:number){
 const shapes=cuts.map(s=>{
  const pts=s.getPoints()
  const center=new T.Box2().setFromPoints(pts).getCenter(new T.Vector2())
  return new T.Shape(pts.map(p=>p.clone().lerp(center,index===0?0:.27)))
 })
 return new T.ExtrudeGeometry(shapes,{depth:index===0?.89:.996,bevelSegments:2,
  bevelSize:index===0?.055:.018,bevelThickness:.023,curveSegments:12})
}


