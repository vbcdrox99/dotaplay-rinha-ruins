import * as T from './three.module.js';

const V=(...v)=>new T.Vector3(...v), {sin,cos,PI,abs,sqrt}=Math, tau=PI*2;
const ouro=0xd69744, bronze=0x986039, claro=0xffd589,aco=0x424673,ferro=0x22213c,
  borda=0x8889b4, madeira=0x954322, couro=0x602919, agua=0x24cba3;

// Um único programa para o casco, elementos cunhados e água. O atributo tipo
// seleciona o acabamento sem trocar de material a cada peça.
function acabamento(tempo){
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tempo},vertexShader:`
    attribute vec3 tom;
    attribute float tipo;
    varying vec3 base, n, local, vista;
    varying vec2 st;
    varying float estilo;
    uniform float tempo;
    void main(){
      vec3 p=position;
      if(tipo==4.0){
        float a=tempo*2.7+p.y*8.+p.z*2.;
        p.xz+=vec2(sin(a),cos(a*1.2))*.024;
      }
      if(tipo==10.0){
        p.x+=.088*sin(p.y*6.+tempo*2.7+p.z*3.);
        p.z+=.063*cos(p.y*5.+tempo*2.2);
      }
      if(tipo==6.0) p.z+=uv.x*(.11*sin(4.*tempo-7.*uv.x)+.035*sin(10.*uv.y+tempo*3.));
      base=tom; n=normalMatrix*normal;local=position;st=uv;estilo=tipo;
      vec4 mv=modelViewMatrix*vec4(p,1.);vista=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,fragmentShader:`
    varying vec3 base,n,local,vista;
    varying float estilo;
    varying vec2 st;
    uniform float tempo;
    float hash(vec3 p){
      p=fract(p*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float ruido(vec3 p){
      vec3 f=fract(p); f=f*f*(3.-2.*f);p=floor(p);
      vec3 a=vec3(1,0,0),b=a.yxz,c=a.yzx;
      return mix(mix(mix(hash(p),hash(p+a),f.x),mix(hash(p+b),hash(p+a+b),f.x),f.y),
        mix(mix(hash(p+c),hash(p+c+a),f.x),mix(hash(p+c+b),hash(p+c+a+b),f.x),f.y),f.z);
    }
    void main(){
      vec3 N=normalize(n+vec3(0.,.00001,0.)),V=normalize(vista);
      if(dot(V,N)<0.) N=-N;
      float rim=pow(1.-clamp(dot(V,N),0.,1.),2.);
      vec3 c=base;
      float metal=.79,shine=49.;
      float gran=ruido(local*66.)-.5;
      float patina=ruido(local*9.)+.45*gran;
      c*=.75+.42*patina+.24*gran;
      if(estilo==1.){
        float v=local.y-abs(local.x)*.52+.043*sin(local.x*6.)+.03*patina;
        c*=.86+.26*sin(v*146.+sin(local.z*8.)+patina*.8)+.12*sin(v*314.);
        metal=.16;
      }
      if(estilo==2. || estilo==6.)metal=.12;
      if(estilo==3.){
        vec2 q=st*2.-1.;float r=length(q);
        metal=.34; c*=.72; float cut=min(abs(r-.77),abs(abs(q.x)+abs(q.y)-.46));
        c*=.53+.61*smoothstep(.01,.1,cut)+.3*smoothstep(.86,.93,r);
        c+=vec3(.32,.135,.028)*(1.-smoothstep(.018,.068,abs(cut-.068)));
      }
      if(estilo==6.){
        vec2 q=(st-vec2(.32,.51))*vec2(1.8,1.);
        float skull=min(length(q)-.155,max(abs(q.x)-.088,abs(q.y+.124)-.09));
        float sockets=min(length(vec2(abs(q.x)-.064,q.y-.005))-.045,length(vec2(q.x,q.y+.067))-.022);
        if((skull<0.&&sockets>0.)||(length(q)>.17&&length(q)<.30&&abs(abs(q.y)-abs(q.x)*.73)<.025))c=vec3(.8,.61,.43);
        if(st.x>.47 && st.y<.17*sin(26.*st.x)+.14)discard;
        if(length((st-vec2(.46,.26))*vec2(2.,1.))<.081)discard;
        c*=1.35+.34*sin(st.x*10.);
      }
      vec3 L=normalize(vec3(-.46,.78,.52)),R=reflect(-V,N);
      float diff=max(0.,dot(N,L));
      vec3 sky=mix(vec3(.10,.055,.062),vec3(.33,.42,.74),.5+.5*N.y);
      float spec=pow(max(0.,dot(R,L)),shine);
      float glint=pow(max(0.,dot(R,normalize(vec3(.68,.65,-.32)))),13.);
      vec3 color=c*(sky+diff*vec3(.96,.77,.55)+.092);
      color+=metal*(spec*vec3(1.,.82,.48)+glint*vec3(.4,.56,1.)+vec3(.18,.22,.54)*rim)*(.37+1.25*c);
      if(estilo==4.||estilo==5.){
        vec3 p=local*vec3(2.8,7.5,2.8)+vec3(tempo*.6,-tempo*2.3,tempo*.7);
        float wave=ruido(p+.9*ruido(p*.85))+.055*gran;
        float filamento=sin(4.*p.y+3.*p.x+9.*wave);
        wave+=.07*filamento;
        float foam=pow(max(0.,wave),4.);
        float fundo=mix(.21,.83,wave)+.28*diff;
        color=c*fundo+vec3(.09,.32,.28)*(rim*.55+foam);
        if(estilo==4.){
          color+=vec3(.08,.24,.17)*pow(max(.0,filamento),8.)*wave;
          color+=vec3(.012,.16,.14)*smoothstep(.25,.82,wave);
          color+=vec3(.015,.093,.21)*(.47+glint);
          float reflexo=abs(ruido(p*vec3(1.9,.92,1.9)+wave)-.53);
          color+=vec3(.26,.5,.31)*(1.-smoothstep(.0,.041,reflexo))*pow(wave,1.7);
        }
        color+=vec3(.18,.88,1.)*(glint+spec)*.65;
      }
      if(estilo==7.) color=base*2.;
      if(estilo==8.){
        float barbas=sin(125.*st.x+17.*abs(st.y-.5)+patina);
        float faixa=1.-smoothstep(0.,.035,abs(st.y-.5));
        color=c*(.81+diff*1.08+.18*barbas+.55*faixa)+vec3(.011,.018,.027)*(.54+diff+.28*barbas);
        color+=vec3(.105,.185,.29)*(.28*rim+.48*glint+.08*faixa+.055*spec);
      }
      if(estilo==9.){
        color=base*(vec3(.33,.29,.32)+vec3(.92,.83,.74)*diff+.044*gran)
          +vec3(.125,.13,.18)*rim+.085*spec;
      }
      if(estilo==10.){
        float vapor=ruido(local*5.+vec3(0.,tempo*.67,0.));
        color=vec3(.009,.008,.021)+vec3(.035,.049,.07)*(vapor+rim*.43)*(.4+diff);
      }
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}

// Agrega as peças rígidas no espaço de cada articulação. Os microdetalhes
// ficam no fim dos índices para serem omitidos de longe.
function lote(pai,mat,nome){
  const pos=[],nor=[],uv=[],cores=[],tipos=[],faces=[],finos=[];
  const p=V(),n=V(),cor=new T.Color(),eixo=V(0,1,0);
  function add(g,hex,t=0,fino=false){
    const a=g.attributes,k=pos.length/3,f=fino?finos:faces;
    cor.setHex(hex);
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i);n.fromBufferAttribute(a.normal,i);
      pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);cores.push(cor.r,cor.g,cor.b);
      uv.push(a.uv?.getX(i)??0,a.uv?.getY(i)??0);tipos.push(t);
    }
    if(g.index)for(const i of g.index.array)f.push(k+i);
    else for(let i=0;i<a.position.count;i++)f.push(k+i);
  }
  function volume(c,x,y,z,w,h,d,t=0,rz=0,seg=14){
    add(new T.SphereGeometry(1,seg,Math.max(5,seg*.6|0)).scale(w,h,d).rotateZ(rz).translate(x,y,z),c,t);
  }
  function haste(c,a,b,r,r2=r,t=0,seg=10,fino=false){
    const dir=V(...b).sub(V(...a)),centro=V(...a).lerp(V(...b),.5);
    const g=new T.CylinderGeometry(r2,r,dir.length(),seg);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(eixo,dir.normalize()));
    add(g.translate(...centro.toArray()),c,t,fino);
  }
  function aro(c,x,y,z,r,w,ry=0,rx=0,sy=1,fino=false){
    add(new T.TorusGeometry(r,w,5,16).scale(1,sy,1).rotateX(rx).rotateY(ry).translate(x,y,z),c,0,fino);
  }
  function tubo(c,pts,r,t=0,fino=false){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),pts.length*2,r,5,false),c,t,fino);
  }
  function placa(c,pontos,z,d,t=0,chanfro=.018){
    const shape=new T.Shape(pontos.map(a=>new T.Vector2(...a)));
    const g=new T.ExtrudeGeometry(shape,{depth:d,bevelSize:chanfro,bevelThickness:chanfro,bevelSegments:1});
    add(g.translate(0,0,z),c,t);
  }
  // Faixa esculpida com nervura central, largura variável e seção facetada.
  function crista(c,pts,t=0){
    const g=new T.BufferGeometry(),v=[],i=[];
    for(let j=0;j<pts.length;j++){
      const [x,y,z,w,d]=pts[j],a=pts[Math.max(0,j-1)],b=pts[Math.min(j+1,pts.length-1)];
      const rot=Math.atan2(b[1]-a[1],b[0]-a[0]);
      for(let k=0;k<8;k++){
        let u=cos(tau*k/8)*w;
        v.push(x-sin(rot)*u,y+cos(rot)*u,z+sin(tau*k/8)*d);
        if(j){let l=8*j+k,h=8*j+(k+1)%8;i.push(l-8,h-8,l,l,h-8,h)}
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(i);g.computeVertexNormals();add(g,c,t);
  }
  function fechar(){
    const geo=new T.BufferGeometry();
    for(const [key,data,size] of [['position',pos,3],['normal',nor,3],['tom',cores,3],['tipo',tipos,1],['uv',uv,2]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
    geo.setIndex(faces.concat(finos));geo.userData.simples=faces.length;
    const mesh=new T.Mesh(geo,mat);mesh.name=nome;pai.add(mesh);return mesh;
  }
  return {add,volume,haste,aro,tubo,placa,crista,fechar};
}

function grupo(p,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;
}

export function criarChefe(){
  const raiz=new T.Group(),tempo={value:0},mat=acabamento(tempo);
  const tronco=grupo(raiz,0,2.2,0),casco=grupo(tronco,0,-2.2,0);
  const B=lote(casco,mat,'Galeão e tesouro');
  let seed=98541;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const metais=[0xf7b442,0xd2882b,0xa55d23,0xec9632,0xffc652,0xca7628];
  const moedaBase=new T.CircleGeometry(1,10),Z=V(0,0,1);
  function moeda(L,p,n,r,fina=false){
    const q=new T.Quaternion().setFromUnitVectors(Z,n.normalize());
    const g=moedaBase.clone().scale(r,r,r).rotateZ(rand()*tau).applyQuaternion(q).translate(p.x,p.y,p.z);
    L.add(g,metais[rand()*metais.length|0],3,fina);
  }
  function tesouro(L,centro,raios,qtd,raio){
    const [w,h,d]=raios;
    for(let i=0;i<qtd;i++){
      const a=i*2.399963,y=rand()*2-1,k=sqrt(1-y*y),x=k*cos(a),z=k*sin(a);
      if(y<-.2&&rand()>.47) continue;
      const n=V(x/w,y/h,z/d).normalize();
      const p=V(w*x,h*y,d*z).add(centro).addScaledVector(n,.004+rand()*.027);
      moeda(L,p,n.add(V(rand()*.64-.32,rand()*.64-.32,rand()*.64-.32)),raio*(.63+rand()*.71),i%3!==0);
    }
  }
  B.volume(0x0b715e,0,2.29,0,1.36,.824,.76,5,0,34);
  B.volume(0x8a431c,0,2.55,0,1.13,.58,.68,0,0,28);
  tesouro(B,V(0,2.55,0),[1.145,.6,.695],1430,.05);
  tesouro(B,V(0,2.29,0),[1.366,.839,.776],1110,.057);
  for(const s of [-1,1]){
    const A=pts=>pts.map(([x,...r])=>[s*x,...r]);
    const ponto=(x,y,z)=>[s*x,y,z];
    B.volume(0x178774,s*1.25,1.92,0,.56,.39,.41,5,-s*.62);
    tesouro(B,V(s*1.34,1.87,0),[.4,.33,.406],235,.054);
    // Proas em carvalho com quatro portinholas e aros de canhão.
    const linha=[[.81,1.68],[1.1,1.72],[1.48,1.89],[1.78,2.15],[1.92,2.77]];
    const topo=[[.73,2.09],[1.08,2.28],[1.47,2.57],[1.72,2.76],[1.96,2.9]];
    const interp=(k,f)=>[s*(linha[k][0]*(1-f)+topo[k][0]*f),linha[k][1]*(1-f)+topo[k][1]*f];
    for(let j=0;j<4;j++){
      const t=j/4;
      B.placa([0x783016,0x9e491e,0xb96126,0x84341b][j],
        [0,1,2,3,4].map(k=>interp(k,t)).concat([4,3,2,1,0].map(k=>interp(k,t+.232))),-.49,1,1,.008);
    }
    for(const z of [.54,-.54]){
      B.tubo(bronze,A(linha.map(([x,y])=>[x,y,z])),.039);
      B.tubo(ferro,A(topo.map(([x,y])=>[x,y,z])),.105);
      B.tubo(borda,A(topo.map(([x,y])=>[x,y+.047,z*1.12])),.024);
      B.tubo(aco,A(topo.map(([x,y])=>[x,y-.038,z*1.13])),.046);
      for(let j=0;j<7;j++)B.volume(0xb3a490,s*(.83+j*.165),2.075+j*.112,z*1.22,.021,.021,.016,0,0,7);
      for(const [x,y] of [[1.18,1.99],[1.59,2.25]]){
        const dir=Math.sign(z);
        B.haste(ferro,ponto(x,y,z*.87),ponto(x,y,z+dir*.162),.125,.084);
        B.aro(bronze,s*x,y,z+dir*.046,.113,.022);
        B.aro(borda,s*x,y,z+dir*.16,.081,.015);
        B.aro(aco,s*x,y,z+dir*.173,.056,.016);
        B.haste(0x080718,ponto(x,y,z+dir*.162),ponto(x,y,z+dir*.17),.046);
      }
    }
    B.tubo(ferro,[ponto(1.76,2.32,-.514),ponto(1.83,2.35,-.18),ponto(1.83,2.35,.18),ponto(1.76,2.32,.514)],.038);
    B.haste(bronze,ponto(1.79,2.17,0),ponto(1.97,2.91,0),.115,.075,1);
    B.tubo(aco,[ponto(1.94,2.88,-.56),ponto(2,2.97,0),ponto(1.94,2.88,.56)],.072);
    if(s===1){
      B.tubo(ouro,A([[1.53,2.62,.65],[1.48,2.5,.69],[1.62,2.44,.7],[1.75,2.55,.68],[1.82,2.83,.68],[1.98,2.91,.64],[2.02,2.83,.59]]),.034);
      B.tubo(ouro,A([[1.74,2.54,.69],[1.79,2.74,.7],[1.69,2.82,.69],[1.64,2.74,.7]]),.025);
      B.haste(ferro,[1.81,2.79,.46],[2.36,3.43,.39],.075,.003);
    }
    if(s<0){
      B.placa(0x461923,[[-1.52,1.91],[-1.13,1.8],[-1.1,1.23],[-1.23,1.35],[-1.32,1.06],[-1.44,1.44]],.43,.022,2);
      B.tubo(bronze,[[-1.46,1.85,.49],[-1.42,1.65,.49],[-1.344,1.22,.49]],.015,0,true);
    }
    B.tubo(ouro,A([[1.07,1.68,.47],[1.28,1.77,.51],[1.63,1.977,.49]]),.019);
    // Aletas de aço azul saindo da máscara.
    for(let j=0;j<2;j++){
      const pts=j?[[.39,2.14,.83,.005,.01],[.55,2.21,.82,.064,.071],[.78,2.24,.76,.109,.108],[.98,2.46,.67,.107,.097],[1.12,2.72,.55,.12,.084],[1.27,2.8,.51,.01,.01]]:
        [[.25,2.28,.84,.004,.01],[.36,2.4,.83,.063,.06],[.6,2.52,.74,.098,.09],[.73,2.76,.64,.117,.09],[.76,2.98,.56,.074,.058],[.61,2.88,.57,.003,.006]];
      B.crista(aco,A(pts));
      B.tubo(0x8581af,A(pts.map(([x,y,z,w,d])=>[x-w*.28,y+w*.25,z+d])),.012,0,true);
      B.tubo(ferro,A(pts.map(([x,y,z,w,d])=>[x+w*.35,y-w*.43,z+d*.8])),.012,0,true);
    }
    // Correntes sobre o tesouro.
    for(let i=0;i<10;i++){
      const u=i/9;
      B.aro(i%2?ferro:aco,s*(.12+.24*u),3.13-.65*u,.23+.55*Math.sqrt(u),.044,.014,i%2?1.22:.15,.39,1.58);
    }
    B.tubo(ferro,A([[.01,1.63,.82],[.17,1.67,.86],[.32,1.76,.83],[.45,1.89,.77]]),.074);
    B.tubo(borda,A([[0,1.57,.87],[.22,1.63,.9],[.42,1.78,.84]]),.016);
    B.crista(ferro,A([[.21,1.76,.82,.08,.04],[.31,1.92,.83,.058,.046],[.35,2.19,.82,.004,.01]]));
  }
  // Rosto de água, elmo e olhos luminosos.
  B.volume(0x2ac89e,0,2.09,.786,.275,.344,.225,5,0,26);
  B.crista(aco,[[0,2.3,.945,.01,.01],[0,2.46,.887,.096,.091],[0,2.63,.79,.001,.01]]);
  B.volume(0x3bd9b2,0,2.17,.954,.163,.192,.055,5);
  B.crista(0x2ca888,[[0,2.15,1.005,.023,.014],[0,2.029,1.024,.041,.035],[0,1.982,.99,.019,.01]],5);
  B.placa(bronze,[[-.108,1.95],[0,2.05],[.108,1.95],[.05,1.81],[-.05,1.81]],.933,.06);
  B.tubo(claro,[[0,1.82,1.015],[0,2.035,1.02]],.011);
  for(const s of [-1,1]){
    B.volume(0x06635e,s*.102,2.106,.996,.088,.036,.018,2,s*.32);
    B.volume(0x65ffe8,s*.099,2.106,1.018,.065,.017,.018,7,s*.32);
    B.crista(0x29ad8a,[[s*.028,2.13,1.008,.018,.03],[s*.15,2.195,.988,.04,.024],[s*.236,2.21,.932,.002,.01]],5);
    B.tubo(0xe6b768,[[s*.023,1.835,1.014],[s*.077,1.936,1.016],[0,2.037,1.012]],.009);
    B.tubo(0x644125,[[s*.011,1.85,1.017],[s*.034,1.947,1.017],[0,2.018,1.018]],.008);
    B.volume(ouro,s*.155,1.744,.9,.024,.024,.017);
  }
  B.aro(ouro,0,2.89,.586,.082,.019,0,-.45);
  B.volume(0xa61940,0,2.89,.6,.07,.064,.041);
  // Bocal vermelho, timão e objetos fincados no topo.
  for(let j=0;j<4;j++)B.haste(j%2?0x972411:0xb73721,[0,3.06+j*.085,0],[0,3.15+j*.085,0],.218-j*.023,.18-j*.022,2,14);
  B.aro(ouro,0,3.39,0,.164,.028,0,PI/2);
  B.aro(aco,0,3.43,-.12,.297,.035);
  B.aro(borda,0,3.43,-.12,.121,.023);
  for(let i=0;i<8;i++){
    const x=sin(i*PI/4),y=cos(i*PI/4);
    B.haste(aco,[0,3.43,-.12],[x*.32,3.43+y*.32,-.12],.018,.027);
    B.haste(borda,[x*.3,3.43+y*.3,-.12],[x*.445,3.43+y*.445,-.12],.036,.002);
  }
  for(const [x,y,z,dx] of [[-.36,3.46,.18,-.11],[.52,3.27,.22,.14],[-.48,3.21,-.36,-.15]]){
    B.haste(bronze,[x-dx,y-.6,z],[x+dx,y,z],.018);
    B.haste(claro,[x+dx-.065,y-.086,z],[x+dx+.065,y-.086,z],.016);
    B.haste(borda,[x+dx,y,z],[x+dx*1.2,y+.082,z],.032,.002);
  }
  B.haste(madeira,[.61,2.58,-.31],[.93,3.87,-.31],.056,.013,1);
  B.haste(madeira,[.84,3.48,-.31],[.89,3.68,-.31],.086,.136,1);
  B.haste(ouro,[.89,3.66,-.31],[.896,3.69,-.31],.142);
  B.aro(bronze,0,1.29,0,.588,.049,0,PI/2);
  B.aro(ferro,0,1.115,0,.536,.034,0,PI/2);
  for(let i=0;i<12;i++){
    let x=sin(i*PI/6),z=cos(i*PI/6);
    B.haste(bronze,[x*.575,1.3,z*.575],[x*.48,.9+rand()*.12,z*.48],.032,.004);
  }
  for(const s of [-1,1]){
    B.haste(0x7b2c16,[s*.046,3.083,.23],[s*.26,3.094,.19],.05,.058,1);
    B.aro(ouro,s*.243,3.095,.197,.057,.013,PI/2);
    B.haste(ouro,[s*.37,2.891,-.04],[s*.418,3.09,-.034],.09,.052);
    B.aro(claro,s*.42,3.086,-.034,.05,.016,0,PI/2);
    B.tubo(ferro,[[s*.23,2.17,.939],[s*.3,2.08,.917],[s*.283,1.902,.91],[s*.16,1.827,.933]],.03);
  }
  // Junções metálicas e cavilhas. O convés também é visível pela câmera alta.
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(1.15+.193*i),y=2.27+.15*i;
      B.haste(0x69311f,[x,y,-.53],[x,y,.53],.076,.076,1,7);
      B.haste(bronze,[x,y+.045,-.54],[x,y+.045,.54],.024,.024,0,7,true);
    }
    for(let i=0;i<3;i++){
      const x=s*(1.06+i*.31),y=1.91+i*.18;
      B.tubo(0x71311a,[[x,y,.511],[x+.075*s,y+.039,.516],[x+.154*s,y+.052,.513]],.008,1,true);
    }
    // Ganchos na parte inferior das ombreiras.
    B.crista(bronze,[[s*.881,1.862,.37,.046,.036],[s*.942,1.637,.427,.052,.038],[s*.87,1.527,.461,.005,.005]]);
    for(let i=0;i<7;i++) B.aro(i%2?aco:ferro,s*(.19+i*.116),3.03-.039*i-.009*i*i,-.45-.033*i,.059,.016,i%2?1.16:.22,0,1.13,true);
  }
  // Fecho de bronze no dorso e cintas de carga.
  B.aro(ferro,0,2.3,-.76,.275,.047);
  B.aro(ouro,0,2.3,-.81,.24,.015);
  B.volume(0x311c29,0,2.3,-.78,.245,.245,.047);
  for(let i=0;i<8;i++){
    const x=sin(i*PI/4),y=cos(i*PI/4),r=i%2?.15:.235;
    B.crista(ouro,[[0,2.3,-.835,.013,.012],[.079*x,2.3+.079*y,-.859,.036,.028],[r*x,2.3+r*y,-.834,.004,.006]]);
  }
  B.volume(0xc31731,0,2.3,-.88,.05,.05,.043);
  for(const s of [-1,1]){
    B.tubo(couro,[[s*.21,2.47,-.78],[s*.46,2.7,-.681],[s*.68,2.86,-.44],[s*.81,2.98,-.33]],.042);
    B.tubo(ferro,[[s*.2,2.15,-.79],[s*.52,1.99,-.687],[s*.77,1.96,-.593],[s*.97,2.01,-.535]],.044);
  }
  B.fechar();

  const flag=lote(casco,mat,'Bandeira');
  const pano=new T.PlaneGeometry(1,1,26,10),v=pano.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i)+.5,y=v.getY(i);
    v.setXYZ(i,.88+x*1.38+.045*y,3.28+.26*x+.12*sin(PI*x)+y*(.56-.49*x),-.31+.14*sin(6*x));
  }
  pano.computeVertexNormals();flag.add(pano,0x543549,6);flag.fechar();
  const pendulo=grupo(casco,0,1.65,.86),A=lote(pendulo,mat,'Âncora');
  for(let j=0;j<5;j++)A.aro(j===4?ouro:aco,0,-.063-j*.149,0,.089,.028,j%2?1.28:0,0,1.38);
  A.placa(aco,[[-.058,-.69],[.058,-.69],[.058,-1.13],[.124,-1.13],[.124,-1.2],[-.095,-1.2],[-.095,-1.13],[-.058,-1.13]],-.036,.083);
  A.tubo(ouro,[[-.064,-.84,.08],[-.018,-.8,.08],[.046,-.84,.08],[-.037,-.918,.08],[.015,-.969,.08],[.067,-.931,.08]],.018);
  for(const s of [-1,1]){
    A.crista(aco,[[0,-.72,0,.084,.085],[s*.19,-.69,0,.064,.06],[s*.33,-.625,0,.057,.05],[s*.416,-.47,0,.006,.005]]);
  }
  A.aro(ouro,0,-.655,.091,.114,.031);A.fechar();

  function redemoinho(g,perfil){
    const L=lote(g,mat,'Correnteza');
    L.add(new T.LatheGeometry(perfil.map(([x,y])=>new T.Vector2(x,y)),24),0x0eb898,4);
    for(let j=0;j<4;j++){
      const p=[],ind=[],q=new T.BufferGeometry();
      for(let i=0;i<=24;i++){
        const u=i/24,a=u*4.97+j*3.8;
        const v=.012+(g===cauda?.193:.22)*j+.1*u;
        const h=perfil[perfil.length-1][1]*v;
        const k=Math.max(1,perfil.findIndex(x=>x[1]>=h));
        const [r0,h0]=perfil[k-1],[r1,h1]=perfil[k];
        const r=T.MathUtils.lerp(r0,r1,(h-h0)/(h1-h0));
        for(let b=0;b<3;b++){
          const f=sin(PI*u)*b*.5,dist=r-.048+f*(.133+.03*sin(a*4))+.156*u**9*b*.5;
          p.push(sin(a)*dist,h+f*.126+.18*u**9*b*.5,cos(a)*dist);
          const l=p.length/3-1;
          if(i&&b)ind.push(l-4,l-3,l,l-4,l,l-1);
        }
      }
      q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setIndex(ind);q.computeVertexNormals();
      L.add(q,j%2?0x81e598:0x46d7be,4);
    }
    return L;
  }
  const cauda=grupo(raiz),C=redemoinho(cauda,[[.56,0],[.47,.09],[.28,.34],[.32,.72],[.44,1.03],[.54,1.31],[.62,1.64],[.595,1.83]]);
  for(let i=0;i<42;i++){
    let a=i*2.4,y=rand()*1.5+.15,r=.33+.4*(y-.54)**2;
    moeda(C,V(sin(a)*r,y,cos(a)*r),V(sin(a),.3,cos(a)),.045,i%2);
  }
  C.fechar();
  const maos=[];
  for(const s of [-1,1]){
    const mao=grupo(raiz),M=lote(mao,mat,'Manopla');
    M.volume(couro,0,.34,0,.55,.289,.43,2);
    M.volume(0x86411b,0,.46,-.05,.48,.244,.39,1);
    M.aro(bronze,0,.58,-.047,.404,.053,0,PI/2);
    M.aro(ouro,0,.63,-.04,.378,.018,0,PI/2);
    for(let i=0;i<4;i++){
      const x=s*(i-1.5)*.261,z=.354-.086*abs(i-1.4),w=.128-(i===3?.019:0);
      const base=[x*.85,.41,.103],no=[x,.311,z],ponta=[x*1.16,.152,z+.183];
      M.haste(madeira,base,no,.145,w,1,9);
      M.haste(couro,no,ponta,w*1.1,w,2,9);
      M.volume(bronze,...no,w*1.14,.142,.124,0,0,9);
      M.aro(ouro,x,.235,z+.116,w,.02,0,.7);
      M.volume(0x0c9179,x*1.19,.134,z+.21,w*.9,.134,.147,5,-.24*x);
      M.haste(0x6d371a,[x,.25,z+.113],[x*1.16,.168,z+.199],w*1.075,w,1,9);
      M.aro(bronze,x*1.13,.188,z+.185,w*.994,.016,0,.54);
      M.tubo(0x2c201d,[[x-.075,.4,z-.19],[x-.09,.409,z-.09],[x-.081,.39,z+.057]],.011,2,true);
      M.volume(ouro,x,.39,z+.087,.039,.039,.023,0,0,8);
      moeda(M,V(x,.342,z+.117),V(0,.2,1),.048);
    }
    M.haste(couro,[-s*.33,.36,-.13],[-s*.58,.23,.26],.163,.113,2);
    M.volume(0x10937e,-s*.601,.145,.32,.105,.14,.184,5);
    tesouro(M,V(0,.49,.012),[.447,.23,.379],112,.055);
    M.fechar();
    const ante=grupo(raiz),F=redemoinho(ante,[[.35,0],[.39,.13],[.32,.32],[.46,.67],[.422,.84],[.23,1]]);
    F.volume(0x27c0aa,0,.84,0,.419,.25,.377,5);
    for(let j=0;j<6;j++){
      const a=j*2.39,x=sin(a),z=cos(a);
      F.haste(0x45e0bc,[x*.33,.66,z*.33],[x*(.52+rand()*.17),1.04+rand()*.32,z*.63],.164,.004,4,6);
    }
    for(let i=0;i<54;i++){
      let a=i*2.4,y=i%2?.72+rand()*.27:rand()*.28;
      moeda(F,V(sin(a)*.409,y,cos(a)*.409),V(sin(a),.2,cos(a)),rand()*.032+.025,i%3);
    }
    F.fechar();
    const braco=grupo(raiz),U=lote(braco,mat,'Braço');
    U.haste(0x149985,[0,0,0],[0,1,0],.305,.365,5,16);
    for(let i=0;i<160;i++){
      const a=i*2.4,y=rand(),r=.317+.063*y;
      moeda(U,V(sin(a)*r,y,cos(a)*r),V(sin(a),.25,cos(a)),.053,i%2);
    }
    U.fechar();
    maos.push({s,mao,braco,ante});
  }
  const dispersas=grupo(raiz),D=lote(dispersas,mat,'Moedas à deriva');
  for(let i=0;i<32;i++){
    let x=(i%2?1:-1)*(1.89+rand()*.54);
    moeda(D,V(x,.79+rand()*1.22,rand()*.89-.19),V(rand()-.5,rand()-.5,rand()-.5),.026+rand()*.027,true);
  }
  D.fechar();

  const espuma=criarEsteira(tempo);
  const salpicos=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0x74eada}),48);
  salpicos.frustumCulled=false;salpicos.name='Respingos';
  const gota=new T.Matrix4();
  function respingos(t){
    let n=0;
    for(const l of maos){
      const u=(t-l.impacto)/.46;
      if(!(u>=0&&u<1))continue;
      for(let j=0;j<24;j++){
        const ang=j*2.4,r=.37+(.4+.2*cos(j*56))*u;
        const x=l.x+r*sin(ang),z=l.z+r*cos(ang);
        const h=.035+u*(1-u)*(1.22+.7*sin(j*74));
        const tam=(1-u)*(.023+.013*cos(j*38));
        gota.makeScale(tam,tam*(1.6+abs(cos(PI*u))),tam).setPosition(x,h+altura(x,z),z);
        salpicos.setMatrixAt(n++,gota);
      }
    }
    salpicos.count=n;salpicos.instanceMatrix.needsUpdate=true;
  }
  // A raiz mantém o espaço do pátio para a esteira. Só o corpo vira.
  const corpo=grupo(raiz);
  for(const parte of [...raiz.children]) if(parte!==corpo) corpo.add(parte);
  raiz.add(espuma.malha,salpicos);
  const altura=(x,z)=>.048*(1-T.MathUtils.smoothstep(Math.hypot(x,z),3.43,3.63));
  function alvo(s,x,z,a){
    return V(x+s*1.64*cos(a)+.52*sin(a),0,z-s*1.64*sin(a)+.52*cos(a));
  }
  function segmento(obj,a,b){
    const dir=b.clone().sub(a);
    obj.position.copy(a);obj.scale.y=dir.length();
    obj.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());
  }
  let ant=-1,ax,az,aa,vez=0,passo=null;
  function posar(c,t){
    tempo.value=t;
    const a=c.giro+PI,piso=altura(c.x,c.z);
    corpo.position.set(c.x,piso,c.z);corpo.rotation.y=a;
    if(t<ant||ant<0||t-ant>.5||t===0){
      for(const l of maos){l.contato=alvo(l.s,c.x,c.z,a);l.impacto=-1}
      ant=t;ax=c.x;az=c.z;aa=a;vez=0;passo=null;espuma.limpar();
    }
    const dt=t-ant;
    if(dt>0){
      const vx=(c.x-ax)/dt,vz=(c.z-az)/dt,va=Math.atan2(sin(a-aa),cos(a-aa))/dt;
      const virando=abs(va)>.09;
      const movendo=virando||Math.hypot(vx,vz)>.025;
      const erros=maos.map(l=>l.contato.distanceTo(alvo(l.s,c.x,c.z,a)));
      if(!passo&&(movendo||Math.max(...erros)>.07)){
        if(!movendo) vez=erros[0]>erros[1]?0:1;
        passo={inicio:t,alto:virando?.26:.54,duracao:virando?.74:1.03,de:maos[vez].contato.clone()};
      }
      if(passo){
        const u=Math.min(1,(t-passo.inicio)/passo.duracao),l=maos[vez];
        if(!passo.fim||u<.76){
          const h=(1.46-u)*passo.duracao;
          const fim=alvo(l.s,c.x+h*vx,c.z+h*vz,a+va*h);
          if(!passo.fim) passo.fim=fim;
          else passo.fim.lerp(fim,1-Math.exp(-dt*11));
        }
        l.contato.lerpVectors(passo.de,passo.fim,u*u*(3-2*u));
        l.contato.y=passo.alto*sin(PI*u)**2;
        l.contato.x+=.39*sin(a)*l.contato.y;
        l.contato.z+=.39*cos(a)*l.contato.y;
        if(u>=1){
          l.impacto=t;l.x=l.contato.x;l.z=l.contato.z;
          l.contato.y=0;espuma.emitir(l.contato.x,l.contato.z,t,.72,1);
          passo=null;vez=1-vez;
        }
      }
      if(Math.hypot(c.x-ax,c.z-az)>.0001) espuma.seguir(c.x,c.z,t);
    }
    ant=t;ax=c.x;az=c.z;aa=a;
    const resp=sin(1.46*t),elev=maos[vez].contato.y,peso=-maos[vez].s*elev;
    tronco.position.set(.39*peso,2.2+.053*resp-.155*elev,.06*c.passo);
    tronco.rotation.set(.042*resp+.14*c.passo,-.22*peso,-.197*peso);
    cauda.position.x=.103*peso;cauda.rotation.y=t*1.36;
    cauda.rotation.z=-.142*peso;cauda.scale.y=1+.037*resp-.079*elev;
    cauda.rotation.x=.06*c.passo;
    pendulo.rotation.z=.13*sin(t*1.63)+.45*peso;
    pendulo.rotation.x=-.21-.12*cos(t*1.65)-.15*c.passo;
    dispersas.position.y=.18*sin(2.7*t);
    for(const l of maos){
      const {s,mao,contato}=l;
      const dx=contato.x-c.x,dz=contato.z-c.z;
      mao.position.set(dx*cos(a)-dz*sin(a),contato.y+altura(contato.x,contato.z)-piso,dz*cos(a)+dx*sin(a));
      mao.rotation.set(-.59*contato.y,-s*.22,s*.16*contato.y);
      const pulso=V(0,.51,-.08).applyQuaternion(mao.quaternion).add(mao.position);
      const ombro=V(1.27*s,-.23,0).applyQuaternion(tronco.quaternion).add(tronco.position);
      const cotovelo=V().lerpVectors(pulso,ombro,.57);
      cotovelo.x+=s*(.185+.21*contato.y);cotovelo.z-=.254+.22*contato.y;
      cotovelo.y+=.037+contato.y*.31;
      segmento(l.ante,pulso,cotovelo);segmento(l.braco,cotovelo,ombro);
    }
    espuma.atualizar(t,altura);respingos(t);
  }
  const partes=[];
  corpo.traverse(o=>{if(o.isMesh)partes.push(o)});
  function detalhar(alto){
    for(const p of partes){
      const g=p.geometry;
      g.setDrawRange(0,alto?g.index.count:g.userData.simples);
      p.visible=g.drawRange.count>0;
    }
  }
  posar({x:0,z:0,giro:-PI,passo:0},0);
  raiz.updateMatrixWorld(true);
  sombrear(partes);
  return {raiz,corpo,posar,maos,detalhar,espuma,visibilidadeEfeitos:v=>{espuma.malha.visible=salpicos.visible=v}};
}

// Pegadas e correnteza compartilham uma única chamada. Recicla as manchas
// depois de quatro segundos, sem acumular objetos durante a patrulha.
function criarEsteira(tempo){
  const geo=new T.PlaneGeometry(2,2).rotateX(-PI/2);
  const estado=new T.InstancedBufferAttribute(new Float32Array(48*2),2);
  geo.setAttribute('nascimento',estado);
  const mat=new T.ShaderMaterial({uniforms:{tempo},transparent:true,depthWrite:true,
    vertexShader:`
    attribute vec2 nascimento;
    varying vec2 q,info;
    void main(){
      q=uv*2.-1.;info=nascimento;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec2 q,info;
    uniform float tempo;
    void main(){
      float t=tempo-info.x;
      float r=length(q)+.057*sin(q.x*15.+q.y*8.+t*2.)+.031*sin(q.y*34.-t);
      float onda=sin(25.*r-7.*t);
      float fade=1.-smoothstep(.55,info.y>.5?1.55:4.,t);
      float borda=.84-.23*(1.-fade);
      float espuma=smoothstep(borda-.14,borda,r);
      float alfa=(1.-smoothstep(borda-.03,borda+.06,r))*fade;
      if(alfa<.03)discard;
      vec3 cor=mix(vec3(.009,.25,.235),vec3(.22,.78,.67),espuma*.82+.24*pow(.5+.5*onda,6.));
      gl_FragColor=vec4(cor,alfa*(.27+.28*espuma));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const malha=new T.InstancedMesh(geo,mat,48);
  malha.name='Esteira';malha.frustumCulled=false;
  const gotas=[],m=new T.Matrix4();
  let x0=Infinity,z0=Infinity;
  function limpar(){gotas.length=malha.count=0;x0=z0=Infinity}
  function emitir(x,z,t,r,mao){
    if(gotas.length===48)gotas.shift();
    gotas.push({x,z,t,r,mao});
  }
  function seguir(x,z,t){
    if(Math.hypot(x-x0,z-z0)<.16)return;
    emitir(x,z,t,.81,0);x0=x;z0=z;
  }
  function atualizar(t,piso){
    let j=0;
    for(const g of gotas){
      const idade=t-g.t;
      if(idade>=(g.mao?1.55:4)) continue;
      gotas[j]=g;
      const r=g.r*(.77+.24*Math.min(1,idade*3));
      m.makeScale(r,1,r).setPosition(g.x,piso(g.x,g.z)+.026+j*.0008,g.z);
      malha.setMatrixAt(j,m);estado.setXY(j,g.t,g.mao);j++;
    }
    gotas.length=malha.count=j;
    if(j){malha.instanceMatrix.needsUpdate=true;estado.needsUpdate=true}
  }
  return {malha,limpar,emitir,seguir,atualizar};
}


// Estima a oclusão da pose de repouso uma única vez, projetando os vértices
// em mapas de profundidade pequenos. Nenhuma textura ou passe extra em jogo.
function sombrear(partes){
  const total=partes.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
  const xyz=new Float32Array(total*3),luz=new Float32Array(total);
  const p=V(),mapa=new Float32Array(144*144),indices=new Int32Array(total),z=new Float32Array(total);
  let i=0;
  for(const o of partes){
    const a=o.geometry.attributes.position;
    for(let k=0;k<a.count;k++){
      p.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld);
      xyz[3*i]=p.x;xyz[3*i+1]=p.y-2;xyz[3*i+2]=p.z;i++;
    }
  }
  for(let j=0;j<18;j++){
    const az=j*2.399963,cy=(j+.5)/18,sy=sqrt(1-cy*cy),ca=cos(az),sa=sin(az);
    mapa.fill(-10);
    for(i=0;i<total;i++){
      const x=xyz[i*3],y=xyz[i*3+1],d=xyz[i*3+2],h=x*sa+d*ca;
      const k=indices[i]=(72+19*(x*ca-d*sa)|0)+144*(72+19*(h*cy-y*sy)|0);
      z[i]=h*sy+y*cy;mapa[k]=Math.max(mapa[k],z[i]);
    }
    for(i=0;i<total;i++){
      const k=indices[i],delta=mapa[k]-z[i];
      luz[i]+=delta<.072?1:delta<.165?.48:.06;
    }
  }
  i=0;
  for(const o of partes){
    const {tom,tipo}=o.geometry.attributes;
    for(let k=0;k<tom.count;k++,i++){
      const tipoLocal=tipo.getX(k);
      const ao=tipoLocal===7?1:.17+.88*Math.min(1,luz[i]/13);
      tom.setXYZ(k,tom.getX(k)*ao,tom.getY(k)*ao,tom.getZ(k)*ao);
    }
  }
}

// Rainha do Véu. Perfis em anéis para o rosto, torso e couraça.
// A coordenada vertical é medida a partir do chão, a frente aponta para +Z.
function superficie(l,c,t,n,m,ponto,fino=false){
  const p=[],uv=[],idx=[],g=new T.BufferGeometry();
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    p.push(...ponto(i/n,j/m,j));uv.push(i/n,j/m);
    if(i&&j){
      const k=j*(n+1)+i;
      idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();l.add(g,c,t,fino);
}
function perfil(l,cor,t,aneis,n=24){
  superficie(l,cor,t,n,aneis.length-1,(u,v,j)=>{
    const [y,x,z,f=0]=aneis[j];
    return [x*sin(u*tau),y,f+z*cos(u*tau)];
  });
}

const obsidiana=0x161320,brunido=0xa76c3c,prata=0xd9c392,peleFria=0xc99d85;
const plumas=[0x131120,0x232238,0x29293a,0x1a1c2b,0x393948,0x141825];
function pena(L,p0,p1,p2,w,cor,fina=false){
  // Haste curva, duas lâminas estriadas com pequenos recortes nas bordas.
  const a=V(...p0),b=V(...p1),c=V(...p2);
  const dir=c.clone().sub(a);
  const lat=V(-dir.y,dir.x,0).normalize();
  superficie(L,cor,8,fina?6:11,4,(u,v)=>{
    const p=a.clone().multiplyScalar((1-u)**2).addScaledVector(b,2*u*(1-u)).addScaledVector(c,u*u);
    const d=2*v-1;
    const r=w*(.56+.8*sin(PI*u))*(1-u**1.5);
    p.addScaledVector(lat,d*r*(1+.1*sin(37*u+v)));
    p.z+=r*(.46-.63*abs(d))+.025*sin(u*PI);
    return p.toArray();
  },fina);
}
function criarPlumagem(L,s){
  const P=(x,y,z)=>[x*s,y,z];
  const lag=s===1?.135:-.07;
  // Três leques de penas em cada lado, em alturas e inclinações diferentes.
  L.crista(obsidiana,[P(.054,.01,0),P(.282,.18,-.06),P(.353,.44+lag,-.12),P(.415,.58+lag,-.13)]
    .map((p,i)=>[...p,[.045,.072,.079,.011][i],[.065,.077,.081,.012][i]]),2);
  for(let k=0;k<9;k++){
    const f=k/8;
    pena(L,P(.26,.13,.063-.11*f),P(.38+.12*f,.48+lag,-.013),P(.49+.18*f,.69+lag-.085*f,.036-.16*f),.066,plumas[k%6],k%3===2);
    pena(L,P(.14,.05,-.035),P(.375+.068*f,.246+lag*.55,-.168),P(.46+.11*f,.605+lag,-.165),.059,plumas[(k+4)%6],k%2===1);
  }
  for(let j=0;j<11;j++){
    const f=j/10;
    const y=.56+lag+.525*f+.14*sin(j*8.4);
    const x=.91+f*.73+.18*sin(j*7.2);
    pena(L,P(.34,.532+lag+.08*f,-.14+.018*j),
      P(.67+.52*f,.398+.275*f+lag,-.25+.02*j),
      P(x,y+(s<0?.365*f**3:0),-.57+.05*j),
      .14-.067*f,plumas[(j+1)%6],j%3===1);
    if(j%2===0){
      pena(L,P(.38,.58+lag,-.06),P(.68+.28*f,.61+lag+.21*f,.04),P(.93+.44*f,.75+lag+.45*f,-.22),.059,plumas[(j+3)%6]);
    }
    pena(L,P(.108,.035,-.036+.014*j),P(.45,.24+lag*.6,-.17+.02*j),
      P(.23+j*.042,.52+.018*j+lag,-.084+.01*j),.052,plumas[j%6],j%2===0);
  }
  for(let j=0;j<8;j++){
    const f=j/7;
    const x=.61+.69*f;
    const y=s>0?(-.11+.075*sin(j*2)):(-.22-.5*f);
    pena(L,P(.04,-.015,-.065),P(.35,.06+lag*.59,-.16),P(.48+.2*f,.09+.11*f+lag*.5,-.11+.018*j),.065,plumas[j%6],j%2===1);
    pena(L,P(.41,.06+.061*f+lag*.58,-.115+.018*j),P(.69,-.065-.119*f,-.2),P(x,y,-.35+.037*j),.073,plumas[(j+2)%6],j%2===1);
  }
}
function rostoRegente(L){
  perfil(L,peleFria,9,[
    [3.106,.014,.023,.224],[3.122,.044,.059,.2],[3.165,.068,.085,.18],
    [3.21,.09,.103,.166],[3.258,.101,.113,.16],[3.299,.092,.104,.164],
    [3.34,.105,.114,.158],[3.411,.107,.105,.151],[3.47,.084,.089,.14],[3.504,.002,.002,.14]
  ],32);
  L.volume(obsidiana,0,3.368,.099,.134,.181,.16,8,0,22);
  L.crista(0xd8ad8c,[[0,3.31,.268,.009,.007],[0,3.245,.279,.014,.015],[0,3.212,.294,.02,.015],[0,3.202,.28,.018,.007]],9);
  L.volume(0x662e34,0,3.18,.267,.034,.005,.009,9,0,10);
  L.volume(0x9c5651,0,3.171,.269,.026,.007,.008,9,0,10);
  for(const s of [-1,1]){
    const P=(x,y,z)=>[s*x,y,z];
    L.volume(0x23182b,s*.051,3.274,.26,.042,.02,.012,2,s*.26);
    L.volume(0x1384e8,s*.049,3.275,.271,.026,.008,.005,7,s*.21,10);
    L.volume(0x86dcff,s*.048,3.275,.275,.007,.006,.004,7,0,9);
    L.crista(0x151323,[[.008*s,3.293,.274,.004,.004],[.073*s,3.316,.254,.012,.014],[.135*s,3.354,.2,.002,.001]]);
    L.crista(0x322030,[[s*.044,3.263,.271,.003,.003],[s*.081,3.253,.249,.006,.006],[s*.105,3.218,.223,.001,.001]],2);
    L.crista(0x252538,[[0,3.296,.28,.008,.01],[s*.056,3.39,.262,.04,.023],[s*.135,3.448,.149,.011,.005]]);
    L.volume(claro,s*.045,3.389,.284,.009,.022,.009,0,-s*.62,9);
    for(let j=0;j<8;j++){
      const f=j/7;
      pena(L,P(.124*f,3.36-.078*f,.274-.077*f),P(.048+.082*f,3.534,.219-f*.066),P(.066+.102*f,3.49-f*.05,-.062),.034,plumas[j%6],j%2===1);
      pena(L,P(.076,3.345,.214),P(.12+.039*f,3.228,.09),P(.144+.16*f,2.97-.37*f,-.17),.033,plumas[(j+1)%6],true);
    }
  }
  L.crista(0x393749,[[0,3.292,.288,.003,.005],[0,3.356,.282,.027,.018],[0,3.4,.262,.006,.01]]);
}
function peitoRegente(L){
  perfil(L,peleFria,9,[
    [2.404,.199,.146],[2.56,.148,.118,.024],[2.689,.155,.123,.04],
    [2.785,.218,.151,.055],[2.873,.245,.162,.061],[2.97,.243,.128,.068],
    [3.018,.204,.108,.073],[3.065,.074,.078,.095],[3.18,.063,.069,.133]
  ]);
  perfil(L,obsidiana,2,[[2.357,.239,.18],[2.482,.164,.16,.02],[2.613,.162,.127,.046],[2.735,.182,.116,.059]]);
  for(let i=0;i<7;i++){
    const y=2.58+i*.067;
    const z=-.139+.025*sin(i*.49);
    for(const s of [-1,1]){
      L.crista(0x392632,[[0,y,z,.034,.022],[s*(.108+.011*i),y+.079,z+.052,.024,.015],[s*(.14+.012*i),y+.115,z+.125,.004,.004]]);
    }
    L.volume(brunido,0,y,z-.006,.028,.031,.022,0,0,8);
  }
  L.volume(0x282138,0,2.546,.189,.123,.136,.072);
  L.volume(0x4c2338,0,2.56,.254,.019,.036,.011);
  for(const s of [-1,1]){
    const P=(x,y,z)=>[s*x,y,z];
    L.volume(0x472628,s*.112,2.853,.167,.136,.12,.121,2,s*.12,20);
    for(let j=0;j<4;j++){
      const y=2.741+.055*j;
      L.crista(j%2?0x71412e:0x855138,[
        [s*.011,y+.054,.242,.009,.008],[s*.119,y+.012,.288-.012*abs(j-1.6),.046,.026],
        [s*.215,y+.014,.225,.043,.022],[s*.251,y+.09,.101,.006,.009]]);
      L.tubo(j===3?prata:brunido,[P(.015,y+.051,.247),P(.12,y+.018,.303-.011*abs(j-1.6)),P(.223,y+.042,.225)],.006,0,true);
    }
    L.tubo(obsidiana,[P(.087,3.06,.122),P(.092,3.025,.175),P(.065,2.995,.202),P(0,2.97,.214)],.008);
    for(let j=0;j<4;j++){
      const x=.04*j;
      L.crista(0x221a2c,[[s*x,2.5,.22-x*.49,.022,.018],[s*(x+.034),2.68,.187-x*.26,.026,.019],[s*(x+.012),2.769-.043*cos(j),.201-x*.25,.002,.003]],2);
      pena(L,P(.166,2.998,.06),P(.341,3.119-j*.018,-.038),P(.671+j*.091,3.032-j*.046,-.26),.037,plumas[j]);
    }
  }
  L.volume(0x49addd,0,2.967,.226,.011,.021,.012,7);
}

function saiaRegente(L){
  perfil(L,obsidiana,2,[[.78,.12,.147],[1.46,.364,.31],[1.98,.498,.378],[2.164,.436,.297],[2.378,.31,.235],[2.5,.175,.175]]);
  for(const s of [-1,1]){
    const P=(x,y,z)=>[s*x,y,z];
    function placa(u,v){
      const r=.041+.47*Math.pow(v,.73);
      const a=u*1.55;
      return P(.009+r*sin(a),.61+1.505*v+.185*u*v,.44-.10*v+r*(cos(a)-.47)*.68+.06*sin(v*PI));
    }
    for(let k=0;k<6;k++){
      const lo=k/6;
      superficie(L,[0x643729,0x884837,0x5d3528,0x82543a,0x694135,0x38232a][k],0,4,12,(u,v)=>placa(lo+u/6,v));
      if(k===0||k===2||k===4||k===5){
        L.tubo(k===0?0x341d1b:brunido,Array.from({length:8},(_,i)=>placa(lo,i/7)),k===0?.023:.014);
      }
    }
    for(let k=0;k<3;k++){
      const v=1-k*.067;
      const pontos=Array.from({length:9},(_,i)=>placa(i/8,v+.027*sin(i*.58)));
      L.tubo(k===1?0x482521:brunido,pontos,k===0?.036:.017);
      for(let j=1;j<8;j+=2) L.volume(prata,...pontos[j],.021,.023,.02,0,0,8);
    }
    L.crista(0x492934,[[0,2.048,.445,.006,.014],[.115*s,2.246,.342,.132,.062],[.286*s,2.435,.159,.087,.053],[.39*s,2.53,.04,.009,.007]]);
    for(let j=0;j<4;j++){
      L.tubo(j===0?prata:brunido,[P(.008,2.078+j*.089,.456-j*.051),P(.223,2.266+j*.049,.314-j*.021),P(.388-j*.058,2.527,.073+j*.06)],.018-j*.0025);
    }
    L.crista(ouro,[[s*.134,1.192,.441,.004,.003],[s*.155,1.335,.47,.019,.014],[s*.177,1.4,.482,.002,.004]]);
    for(let j=0;j<6;j++)pena(L,P(.181,2.42,-.04*j),P(.55,2.18,-.24),P(.47+j*.069,1.46-.099*j,-.26-.067*j),.109,plumas[j],j%2===1);
  }
}
function bracoRegente(p,s,mat){
  const ombro=grupo(p,s*.236,2.979,.049),l=lote(ombro,mat,'Braço');
  const P=(x,y,z)=>[s*x,y,z];
  l.volume(peleFria,0,0,0,.089,.087,.088,9);
  l.haste(peleFria,[0,0,0],P(.304,-.342,.004),.077,.048,9,15);
  l.volume(peleFria,...P(.158,-.176,.006),.071,.189,.066,9,s*.72);
  l.volume(0x402433,...P(.015,.023,-.017),.108,.073,.093,0,s*.41);
  for(let k=0;k<4;k++)pena(l,P(.01,.054,.063-k*.034),P(.156,.117,.068-k*.041),P(.28+.04*k,.013,-k*.07),.046,plumas[k]);
  l.haste(0x5b3525,P(.087,-.099,0),P(.12,-.131,0),.082,.081);
  l.haste(prata,P(.114,-.127,0),P(.122,-.137,0),.083,.083);
  l.fechar();
  const cotovelo=grupo(ombro,s*.304,-.342,.004),F=lote(cotovelo,mat,'Garra');
  F.volume(brunido,0,0,0,.07,.072,.066);
  const a=V(),b=V(...P(.327,-.61,.236));
  for(let j=0;j<9;j++){
    const f=j/9,r=.081+.031*sin(f*5);
    F.haste(j%2?0xb8793c:0x8e502d,a.clone().lerp(b,f).toArray(),a.clone().lerp(b,f+.128).toArray(),r,r+.012,0,10);
    const v=a.clone().lerp(b,f+.076);
    F.volume(j%2?prata:ouro,v.x,v.y,v.z+r*.97,.013,.012,.009,0,0,8);
  }
  for(let j=0;j<4;j++){
    const v=a.clone().lerp(b,.43+j*.121);
    pena(F,v.toArray(),P(.363+j*.048,-.17,.066),P(.187+j*.145,.317-j*.12,.02),.048,plumas[j]);
    F.crista(j%2?0xaf9574:prata,[
      [s*.09,-.293-.039*j,.208,.003,.004],[s*.281,-.323-.039*j,.244,.031,.018],
      [s*.432,-.394-.042*j,.207,.04,.037],[s*.463,-.506-.041*j,.149,.007,.01]]);
  }
  F.crista(prata,[[s*.433,-.555,.142,.036,.037],[s*.481,-.486,.127,.033,.033],[s*.49,-.368,.138,.002,.003]]);
  F.volume(0x965324,b.x,b.y,b.z,.087,.128,.076,0,s*.39);
  F.fechar();
  const mao=grupo(cotovelo,b.x,b.y-.058,b.z),M=lote(mao,mat,'Unhas');
  for(let j=0;j<4;j++){
    const u=j/3,x=-.106+.362*u,y=-.053-.072*sin(u*PI),z=.116-.163*u;
    const ponta=P(x,y,z);
    M.haste(brunido,P(.044*u,0,.002),ponta,.041,.033,0,9);
    M.volume(ouro,...ponta,.039,.04,.036,0,0,9);
    const falange=P(x+.03*(u-.4),y-.074,z+.044);
    M.haste(0x76462e,ponta,falange,.035,.029);
    M.crista(0x1d1928,[[...falange,.035,.032],[s*(x+.022),y-.134,z+.064,.025,.024],[s*(x-.021),y-.191,z+.109,.015,.017],[s*(x-.072),y-.182,z+.133,.001,.001]]);
    M.tubo(ouro,[ponta,P(x+.009,y-.023,z+.02),falange],.011,0,true);
  }
  M.fechar();
  return {ombro,cotovelo,mao,s};
}

// Camadas de névoa de borda irregular. O centro sobe enquanto a fumaça
// periférica é expelida para trás e perde densidade rente ao chão.
function criarNevoaRegente(tempo,marcha){
  const geo=new T.PlaneGeometry(2,2);
  const mat=new T.ShaderMaterial({uniforms:{tempo,marcha},transparent:true,depthWrite:true,
    vertexShader:`
    uniform float tempo,marcha;
    varying vec2 q;
    varying float ciclo,numero;
    void main(){
      float id=float(gl_InstanceID);
      numero=id;
      ciclo=fract(id*.6180339+tempo*(.198+.045*sin(id*7.)));
      float a=id*1.755+tempo*.39+1.72*ciclo;
      float aberto=pow(ciclo,1.52);
      float r=.22+.16*sin(2.7*id)+aberto*(1.04+.38*cos(id*11.));
      vec3 p=vec3(r*cos(a),.16+1.83*pow(1.-ciclo,2.)+.12*sin(4.*a),r*sin(a)-.21-marcha*aberto*2.38);
      float escala=(.63+.15*sin(id*9.)+.23*ciclo);
      vec4 v=modelViewMatrix*vec4(p,1.);
      q=position.xy;
      v.xy+=q*escala*vec2(1.,.94-.46*ciclo);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`
      varying vec2 q;
      varying float ciclo,numero;
      uniform float tempo;
      float h(vec2 p){vec3 x=fract(p.xyx*vec3(.1031,.11369,.13787));x+=dot(x,x.yzx+19.19);return fract((x.x+x.y)*x.z);}
      float f(vec2 p){
        vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
        return mix(mix(h(i),h(i+vec2(1,0)),a.x),mix(h(i+vec2(0,1)),h(i+1.),a.x),a.y);
      }
      void main(){
        float r=length(q);
        if(r>1.)discard;
        float a=1.88*r-.34*tempo+numero;
        vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*q*2.8+numero;
        p+=1.01*f(p+tempo*.25);
        float n=.56*f(p)+.29*f(2.5*p)+.15*f(5.5*p);
        float density=smoothstep(.05,.82,n*1.63-r*.68)*(1.-smoothstep(.58,1.,r));
        float alpha=density*smoothstep(0.,.23,ciclo)*(1.-smoothstep(.67,1.,ciclo))*.93;
        if(alpha<.056)discard;
        vec3 col=mix(vec3(.004,.003,.012),vec3(.148,.192,.284),smoothstep(.32,.94,n)*(.8+.25*q.y));
        gl_FragColor=vec4(col,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const fuma=new T.InstancedMesh(geo,mat,48);
  fuma.name='Manto de fumaça';fuma.frustumCulled=false;
  return fuma;
}

export function criarRainha(){
  const raiz=new T.Group(),tempo={value:0},marcha={value:0},mat=acabamento(tempo);
  const flutua=grupo(raiz),tronco=grupo(flutua,0,2.42,0),busto=grupo(tronco,0,-2.42,0);
  const corpo=lote(busto,mat,'Corpete');
  peitoRegente(corpo);corpo.fechar();
  const saia=lote(flutua,mat,'Couraça de bronze');
  saiaRegente(saia);saia.fechar();
  const cabeca=grupo(busto,0,3.192,.11);
  const rosto=lote(grupo(cabeca,0,-3.192,-.11),mat,'Máscara de corvo');
  rostoRegente(rosto);const face=rosto.fechar();face.scale.setScalar(1.09);face.position.set(0,-.28728,-.0099);
  const asas=[],bracos=[],esferas=[];
  for(const s of [-1,1]){
    const asa=grupo(cabeca,0,.14,-.034),L=lote(asa,mat,'Coroa de penas');
    criarPlumagem(L,s);L.fechar();asas.push({asa,s});
    bracos.push(bracoRegente(busto,s,mat));
    for(let j=0;j<3;j++){
      const elo=grupo(cabeca,s*.087,.076,-.12),E=lote(elo,mat,'Orbe');
      const x=s*(1.62-j*.223),y=-.74-j*.391;
      E.tubo(0x50466e,[[0,0,0],[x*.31,y*.49,-.314],[x*.64,y*.76,-.41],[x,y,-.42]],.0065,2);
      E.volume(0x1e142f,x,y,-.42,.051,.051,.051,0,0,11);
      E.volume(0xc3c4eb,x-.016,y+.021,-.379,.01,.01,.009,7,0,7);
      E.fechar();esferas.push({elo,s,j});
    }
  }
  return animarRegente({raiz,tempo,marcha,mat,flutua,tronco,cabeca,asas,bracos,esferas});
}

// O modelo esculpido e o procedural compartilham o ciclo e os mesmos efeitos.
export { acabamento, lote, pena };
export function animarRegente({raiz,tempo,marcha,mat,flutua,tronco,cabeca,asas,bracos,esferas}){
  const manto=grupo(raiz),M=lote(manto,mat,'Véus inferiores');
  for(let j=0;j<26;j++){
    const a=j*2.4,r=.67+.38*sin(j*8.);
    const curva=new T.CatmullRomCurve3([[.11,1.99-.23*sin(j),0],[.22,1.62,.29],[.341,1.18,.08],[.385,.84,.56],[r*.78,.31,.91],[r,.23,1.28],[r*1.41,.48,1.01]].map(([x,y,d])=>V(x*cos(a+d),y,x*sin(a+d)*.65-.2)));
    superficie(M,plumas[j%3],10,17,4,(u,v)=>{
      const p=curva.getPoint(u),w=(.059+.072*sin(u*PI))*(1-u**3);
      p.x+=w*cos(tau*v);p.z+=w*sin(tau*v);return p.toArray();
    },j%2===1);
  }
  M.fechar();
  const fumo=criarNevoaRegente(tempo,marcha);raiz.add(fumo);
  const pecas=[];
  raiz.traverse(o=>{if(o.isMesh&&o!==fumo)pecas.push(o)});
  raiz.updateMatrixWorld(true);sombrear(pecas);
  function detalhar(alto){
    for(const o of pecas){
      const g=o.geometry;
      g.setDrawRange(0,alto?g.index.count:(g.userData.simples??g.index.count));
    }
    fumo.count=alto?48:27;
  }
  function posar(c,t,heroi){
    const m=c.passo,ar=sin(t*1.42),fase=t*2.08;
    tempo.value=t;marcha.value=m;
    raiz.position.set(c.x,.048*(1-T.MathUtils.smoothstep(Math.hypot(c.x,c.z),3.43,3.63)),c.z);
    raiz.rotation.y=c.giro+PI;
    const ang=heroi?Math.atan2(heroi.x-c.x,heroi.z-c.z)-raiz.rotation.y:0;
    const foco=T.MathUtils.clamp(Math.atan2(sin(ang),cos(ang)),-.7,.7);
    flutua.position.set(.042*sin(fase)*m,.087*ar+.06*m,-.042*m);
    flutua.rotation.set(.061*m,.054*m*sin(fase),.019*sin(t*.87));
    tronco.rotation.set(.167*m+.027*ar,-.111*m*cos(fase),-.032*m*sin(fase));
    cabeca.rotation.set(-.135*m-.026*ar,.032*sin(t*1.16)+.43*foco,.02*sin(fase));
    for(const {asa,s} of asas){
      asa.rotation.set(-.08*m+.039*sin(t*1.25+s*.3),s*(.06+.096*m+.047*ar),s*(.055*sin(t*1.14+s*.35)-.044*m));
    }
    for(const {ombro,cotovelo,mao,s} of bracos){
      const av=s*sin(fase);
      ombro.rotation.set(-m*(.073+.48*av)+.065*sin(t*1.31+s),s*.105,-s*(.075+.086*m*av));
      cotovelo.rotation.set(-.104-.124*m*(1+sin(fase-.42)*s),-.09*s,s*.052*cos(fase));
      mao.rotation.set(.146*sin(fase-.68)*s+.23*m*av,s*.19,-s*.093*ar);
    }
    for(const {elo,s,j} of esferas){
      elo.rotation.set(.118*sin(t*1.14+j+s),.12*cos(t*.9+j)+s*.27*m,s*(.063*sin(t*1.18+j*.73)-.12*m));
    }
    manto.rotation.y=.29*sin(t*.87);manto.position.z=-.14*m;manto.position.y=.06*ar;
    manto.scale.set(1+.13*m,1+.04*ar,1+.14*m);
  }
  return {raiz,posar,detalhar,bracos,tronco,fumo,manto,visibilidadeEfeitos:v=>fumo.visible=v};
}

