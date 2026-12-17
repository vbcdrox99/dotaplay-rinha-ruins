import * as T from './three.module.js';

const pi=Math.PI, V=(...p)=>new T.Vector3(...p), eixo=V(0,1,0), baixo=V(0,-1,0);
function junta(p,x=0,y=0,z=0){
  const g=new T.Bone();
  g.position.set(x,y,z);
  p.add(g);
  return g;
}
function peca(p,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);
  m.position.set(x,y,z);
  p.add(m);
  return m;
}
const esfera=new T.SphereGeometry(1,12,8);
const miuda=new T.SphereGeometry(1,8,5);
const cubo=new T.BoxGeometry();
function oval(p,m,x,y,z,a,b,c){
  const o=peca(p,Math.max(a,b,c)<.09?miuda:esfera,m,x,y,z);
  o.scale.set(a,b,c);
  return o;
}
function placa(p,m,y,h,base,topo,prof=1){
  const o=peca(p,new T.CylinderGeometry(topo,base,h,Math.max(base,topo)<.052?7:16),m,0,y);
  o.scale.z=prof;
  return o;
}
function caixa(p,m,x,y,z,a,b,c){
  const o=peca(p,cubo,m,x,y,z);
  o.scale.set(a,b,c);
  return o;
}
function liga(p,m,a,b,r){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a));
  const o=placa(p,m,0,v.length(),r,r);
  o.position.set(...a).addScaledVector(v,.5);
  o.quaternion.setFromUnitVectors(eixo,v.normalize());
  return o;
}
function material(cor,metalness,roughness){
  return new T.MeshStandardMaterial({color:cor,metalness,roughness});
}
const ferro=material(0x394755,.61,.4), ouro=material(0xbc8b49,.76,.31);
const clamp01=x=>Math.max(0,Math.min(1,x));
const faixa=(a,b,x)=>clamp01((x-a)/(b-a));
const sairCubico=x=>1-(1-x)**3;
const sairQuinto=x=>1-(1-x)**5;
const suaveCubico=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2;

// Envelope dinâmico de ataque: antecipação tensa, golpe explosivo, desaceleração e retorno suave.
function dinamicaGolpe(t,atraso=0){
  if(t<=0) return {peso:0,u:0,armar:0,avanco:0,agachar:0,passoAr:0,vel:0};
  const inicio=.26+atraso, fim=.49+atraso, pausa=.67+atraso*.35;
  const entrada=sairCubico(faixa(0,.16,t));
  const saida=1-suaveCubico(faixa(pausa,1,t));
  const peso=entrada*saida;
  const armar=sairCubico(faixa(0,inicio,t))*(1-sairCubico(faixa(inicio,inicio+.11,t)));
  const corteRapido=sairQuinto(faixa(inicio,fim,t));
  const embalo=.065*sairCubico(faixa(fim-.04,pausa,t));
  const u=corteRapido+embalo;
  const vel=t>inicio&&t<fim?Math.sin(faixa(inicio,fim,t)*pi):0;
  const impulso=sairCubico(faixa(inicio-.03,fim+.04,t));
  const avanco=(-.16*armar+.38*impulso)*saida;
  const agachar=(.12*armar+.22*impulso)*saida;
  const passoAr=Math.sin(faixa(inicio-.08,fim-.04,t)*pi);
  return {peso,u,armar,avanco,agachar,passoAr,vel};
}

const noite=material(0x251935,.46,.38), tinta=material(0x382150,.47,.31);
const ametista=material(0x80359d,.29,.39), seda=material(0x581952,.05,.69);
const orquidea=material(0xc93385,.12,.64), obi=material(0xd782a5,.13,.58);
const prata=material(0xbfc1d6,.68,.27), bronze=material(0xd09a63,.7,.29);
const neve=material(0xfff2ff,.09,.56), lilas=material(0xc8aedb,.13,.61);
const pele=material(0xe69b61,.02,.62), sombra=material(0x28162b,.1,.6);
const flor=material(0xff96d9,.06,.49);
flor.emissive.setRGB(.55,.075,.23);
function luzRosa(r,g,b){
  return new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide});
}
const rosa=luzRosa(2.35,.052,.93), brilho=luzRosa(3.7,.75,2.35);
const violeta=luzRosa(.68,.012,.49), cristal=luzRosa(1.25,.035,.64);
function curva(p,m,pontos,r){
  const caminho=new T.CatmullRomCurve3(pontos.map(a=>V(...a)));
  return peca(p,new T.TubeGeometry(caminho,Math.max(6,pontos.length*2),r,5,false),m);
}
// Perfil em anéis elípticos. Cada linha contém altura, dois raios e deslocamento Z.
function perfil(p,m,linhas,n=20){
  const pos=[],idx=[];
  for(const [j,[y,rx,rz,z=0]] of linhas.entries()){
    for(let i=0;i<n;i++){
      const a=i*2*pi/n;
      pos.push(Math.sin(a)*rx,y,Math.cos(a)*rz+z);
      if(!j) continue;
      const k=(j-1)*n+i,l=(j-1)*n+(i+1)%n;
      idx.push(k,l,k+n,k+n,l,l+n);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return peca(p,geo,m);
}
function cerejeira(p,x,y,z,r){
  const g=junta(p,x,y,z);
  for(let i=0;i<5;i++){
    const a=i*pi*.4;
    const f=oval(g,flor,r*.52*Math.sin(a),r*.52*Math.cos(a),0,r*.32,r*.57,r*.22);
    f.rotation.z=-a;
  }
  oval(g,brilho,0,0,0,r*.28,r*.28,r*.29);
  return g;
}
function lamina(p,s){
  const g=junta(p);
  g.name=s>0?'Lâmina dianteira':'Lâmina traseira';
  const forma=junta(g);
  forma.scale.x=s;
  placa(forma,noite,0,.325,.032,.036);
  for(let j=-2;j<3;j++) placa(forma,bronze,j*.051,.012,.036,.036);
  oval(forma,bronze,0,-.171,0,.048,.053,.047);
  placa(forma,ametista,-.32,.212,.049,.019);
  for(let i=0;i<7;i++){
    const a=i*2*pi/7;
    liga(forma,lilas,[.019*Math.cos(a),-.224,.019*Math.sin(a)],[.049*Math.cos(a),-.426,.049*Math.sin(a)],.003);
  }
  placa(forma,ouro,-.205,.043,.025,.032);
  curva(forma,bronze,[[0,-.15,0],[.105,-.075,0],[.158,.154,0],[.25,.294,0],[.21,.39,0]],.022);
  curva(forma,prata,[[-.144,.245,0],[-.097,.17,0],[0,.129,0],[.11,.17,0],[.15,.25,0]],.028);
  oval(forma,tinta,.002,.162,0,.067,.073,.054);
  oval(forma,cristal,.002,.162,0,.041,.052,.062);
  // Canal central facetado, entalhes internos e um único fio contínuo.
  const bordas=[ [.175,.0,.04],[.29,.046,.085],[.46,.079,.108],
    [.485,.105,.067],[.59,.104,.105],[.616,.129,.065],[.735,.127,.094],
    [.77,.151,.056],[.91,.135,.073],[1.07,.119,.047],[1.20,.082,.019],[1.28,.044,.001] ];
  const pontos=[],faces=[[],[],[]],fioExterno=[];
  for(const [i,[y,x,w]] of bordas.entries()){
    const fundo=Math.min(.047,w*.68);
    pontos.push(x-w,y,0,x+.2*w,y,-fundo,x+w,y,0,x+.2*w,y,fundo);
    fioExterno.push([x+w,y,0]);
    if(!i) continue;
    for(let j=0;j<4;j++){
      const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4;
      const mat=j===1||j===2?1:i%2?0:2;
      faces[mat].push(a,b,a+4,a+4,b,b+4);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pontos,3));
  geo.setIndex(faces.flat());
  let inicio=0;
  faces.forEach((f,i)=>{geo.addGroup(inicio,f.length,i);inicio+=f.length;});
  peca(forma,geo,[violeta,rosa,cristal]);
  curva(forma,brilho,fioExterno,.008);
  for(const j of [-1,1]){
    for(let k=0;k<5;k++){
      const y=.31+.159*k,x=.056+.08*Math.sin(k*.57);
      const runa=petala(forma,brilho,[[x,y,j*.051,.001,0],[x+.013,y+.052,j*.048,.016,j*.004],
        [x-.005,y+.108,j*.044,.001,0]]);
      runa.userData.miniatura=true;
    }
    cerejeira(forma,.138,.154,j*.039,.059);
    cerejeira(forma,.192,.218,j*.024,.044);
  }
  return g;
}

function rosto(p){
  const cabeca=junta(p,0,.763,-.041);
  // Queixo, maçãs do rosto, nariz e olhos sob a aba.
  perfil(cabeca,pele,[[-.143,.014,.026,-.071],[-.124,.066,.063,-.055],
    [-.077,.107,.105,-.024],[-.012,.128,.129,-.009],[.079,.127,.135],[.167,.034,.046]]);
  oval(cabeca,pele,0,-.055,-.138,.014,.028,.015);
  oval(cabeca,seda,0,-.087,-.127,.026,.005,.008);
  for(const s of [-1,1]){
    oval(cabeca,sombra,.056*s,-.023,-.13,.031,.008,.009).rotation.z=.16*s;
    oval(cabeca,cristal,.053*s,-.024,-.137,.008,.004,.004);
    liga(cabeca,sombra,[.025*s,-.008,-.139],[.089*s,.009,-.116],.006);
    curva(cabeca,neve,[[.1*s,.081,-.04],[.126*s,-.028,-.099],[.143*s,-.172,-.094],[.178*s,-.263,-.119]],.024);
    curva(cabeca,lilas,[[.13*s,.074,.026],[.143*s,-.102,.018],[.163*s,-.201,.052]],.033);
    liga(cabeca,bronze,[s*.143,-.026,.012],[s*.157,-.13,.018],.009);
    oval(cabeca,flor,s*.157,-.14,.018,.015,.031,.015);
  }
  for(const s of [-1,1]){
    bordar(cabeca,tinta,[[s*.021,-.051,-.138],[s*.047,-.059,-.132],[s*.085,-.044,-.111]],.004);
    bordar(cabeca,prata,[[s*.135,-.036,-.044],[s*.153,-.114,-.068],[s*.162,-.175,-.039]],.006);
  }
  const chapeu=junta(cabeca,0,.012);
  chapeu.rotation.x=.035;
  perfil(chapeu,noite,[[0,.015,.015],[.007,.43,.409],[.038,.416,.395],
    [.118,.262,.243],[.176,.16,.15],[.222,.071,.072],[.23,.01,.01]],40);
  placa(chapeu,prata,.022,.018,.438,.427,.95);
  placa(chapeu,ametista,.142,.048,.227,.152,.95);
  placa(chapeu,bronze,.176,.013,.155,.148,.95);
  for(let i=0;i<8;i++){
    const a=junta(chapeu);a.rotation.y=i*pi/4;
    curva(a,prata,[[0,.228,.072],[-.03,.163,.19],[-.019,.122,.26],[.046,.018,.433]],i%2?.012:.018);
    liga(a,prata,[-.03,.148,.18],[-.056,.257,.187],.013);
    const gema=oval(a,i%2?cristal:ametista,.067,.121,.234,.049,.019,.087);
    gema.rotation.x=.56;
  }
  for(let i=0;i<16;i++){
    const g=junta(chapeu);g.rotation.y=i*pi/8;
    bordar(g,bronze,[[-.078,.045,.382],[0,.058,.372],[.078,.045,.382]],.006);
    if(i%2){
      petala(g,orquidea,[[0,.041,.411,.003,0],[0,.086,.326,.044,.016],[0,.164,.204,.006,0]]);
    }
  }
  petala(chapeu,prata,[[0,-.052,-.419,.001,0],[0,.067,-.367,.061,-.047],
    [0,.177,-.185,.044,-.055],[0,.326,-.13,.003,0]]);
  oval(chapeu,cristal,0,.071,-.409,.022,.045,.014).rotation.x=1;
  perfil(chapeu,prata,[[.166,.072,.068],[.251,.044,.046],[.364,.002,.002,.032]],8);
  for(let i=0;i<3;i++){
    const f=cerejeira(chapeu,.159+i*.051,.212-.036*i,-.061,.058-.008*i);
    f.rotation.y=-.74;
  }
  // Mechas com espessura variável, presas acima do chapéu.
  const rabo=junta(cabeca,0,.196,.119);
  placa(rabo,orquidea,.068,.124,.089,.093);
  placa(rabo,bronze,.122,.026,.099,.093);
  const mechas=[];
  for(let i=-4;i<=4;i++){
    const lateral=i*.032;
    const h=.48-.009*i*i;
    const traj=new T.CatmullRomCurve3([
      V(0,.12,.014),V(lateral*.6,h-.114,.123),V(lateral,h-.117,.306),
      V(lateral*1.18,.063,.468),V(lateral*1.08,-.34,.53),
      V(lateral*.56,-.77+.022*i*i,.62),V(lateral*.35-.072,-.92+.023*i*i,.73)
    ]);
    const geo=new T.TubeGeometry(traj,25,1,7,false);
    const pos=geo.attributes.position;
    for(let j=0;j<pos.count;j++){
      const u=Math.floor(j/8)/25;
      const q=traj.getPointAt(u);
      const pt=V().fromBufferAttribute(pos,j).sub(q)
        .multiplyScalar((.035+.02*Math.sin(u*pi))*(1-u**4)+.002).add(q);
      pos.setXYZ(j,pt.x,pt.y,pt.z);
    }
    const raizMecha=junta(rabo),ponta=junta(raizMecha,lateral,-.09,.49);
    const m=peca(raizMecha,geo,i%3===0?lilas:neve);
    const peso=[],tom=[];
    for(let j=0;j<pos.count;j++){
      const u=Math.floor(j/8)/25;
      peso.push(T.MathUtils.smoothstep(u,.35,.89));
      tom.push((.7+.28*Math.cos((j%8)*1.795))*(1-.34*u)+.12);
    }
    m.userData.flexao=ponta;
    geo.setAttribute('peso',new T.Float32BufferAttribute(peso,1));
    geo.setAttribute('tom',new T.Float32BufferAttribute(tom,1));
    geo.computeVertexNormals();
    mechas.push({raizMecha,ponta});
  }
  return {cabeca,rabo,mechas};
}
function tunica(p){
  perfil(p,tinta,[[-.075,.19,.143],[.037,.221,.16],[.213,.152,.113],
    [.32,.188,.129],[.461,.246,.185,-.021],[.526,.254,.15],[.584,.129,.106]]);
  placa(p,pele,.627,.16,.084,.078);
  placa(p,noite,.571,.109,.126,.177).rotation.x=-.36;
  placa(p,prata,.622,.015,.181,.178).rotation.x=-.36;
  // Faixas cruzadas e placas assimétricas.
  for(const s of [-1,1]){
    const faixa=oval(p,s>0?ametista:tinta,.066*s,.443,-.117,.11,.168,.077);
    faixa.rotation.z=-s*.61;
    curva(p,prata,[[s*.19,.544,-.119],[s*.085,.425,-.205],[-s*.077,.315,-.164]],.011);
    curva(p,orquidea,[[s*.193,.524,.086],[s*.125,.43,.149],[-s*.107,.252,.119]],.021);
  }
  placa(p,obi,.158,.181,.222,.184,.815);
  for(let i=-3;i<=3;i++){
    const g=junta(p);
    g.rotation.y=pi+i*.435;
    for(const s of [-1,1]) liga(g,bronze,[0,.168,.172],[s*.039,.224,.168],.006);
  }
  for(const y of [.069,.233]) placa(p,bronze,y,.017,.22-y*.12,.224-y*.12,.86);
  for(let i=0;i<4;i++){
    const cordao=peca(p,new T.TorusGeometry(.216,.016,5,22),orquidea,0,.104+i*.016);
    cordao.rotation.x=pi/2;
    cordao.scale.y=.84;
    cordao.rotation.y=(i%2?.057:-.057);
  }
  for(const s of [-1,1]){
    const no=peca(p,new T.TorusGeometry(.047,.019,6,16),orquidea,.044*s,.113,-.189);
    no.scale.y=.72;
  }
  const abas=[];
  for(const s of [-1,1]){
    const a=junta(p,0,.065,.103*s);
    const pos=[],faces=[];
    for(const [j,[y,w,z]] of [[0,.18,.05],[-.18,.148,.118],[-.48,.123,.164],[-.68,.01,.225]].entries()){
      pos.push(-w,y,z*s,0,y,(z+.066)*s,w,y,z*s);
      if(j) for(const i of [0,1]){
        const k=3*j+i;
        faces.push(k-3,k,k+1,k-3,k+1,k-2);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    const mat=material(s>0?0x811259:0x402050,.13,.58);
    mat.side=T.DoubleSide;
    peca(a,geo,mat);
    if(s<0){
      for(const l of [-1,1]){
        curva(a,orquidea,[[.025*l,.041,-.107],[.061*l,-.085,-.177],[.046*l,-.212,-.195]],.016);
        oval(a,prata,l*.046,-.215,-.198,.022,.03,.026);
        curva(a,prata,[[l*.109,-.246,-.15],[l*.064,-.313,-.191],[0,-.368,-.223]],.011);
        liga(a,bronze,[l*.078,-.394,-.215],[0,-.55,-.257],.008);
      }
      oval(a,cristal,0,-.381,-.228,.022,.046,.017);
    }
    for(const l of [-1,1]) curva(a,bronze,[[l*.18,0,.05*s],[l*.148,-.18,.118*s],[l*.12,-.48,.164*s],[0,-.68,.225*s]],.007);
    abas.push(a);
  }
  return abas;
}
function pernaNinja(p,s){
  const coxa=junta(p,.121*s),joelho=junta(coxa,0,-.45),pe=junta(joelho,0,-.45);
  perfil(coxa,s<0?pele:noite,[[-.46,.074,.071],[-.33,.086,.102],[-.154,.116,.12],[-.01,.118,.124]]);
  placa(coxa,noite,-.046,.152,.127,.122);
  placa(coxa,bronze,-.119,.018,.131,.13);
  placa(coxa,s<0?orquidea:ametista,-.19,.046,.115,.119,1.05).rotation.z=s*.17;
  oval(joelho,noite,0,.003,0,.084,.096,.089);
  perfil(joelho,noite,[[-.418,.061,.069],[-.272,.071,.083],[-.122,.093,.096],[.014,.087,.091]]);
  for(const l of [-1,1]){
    curva(joelho,prata,[[0,-.163,-.106],[l*.059,-.058,-.091],[l*.087,.029,-.027]],.012);
    curva(joelho,ametista,[[0,-.222,-.097],[l*.068,-.132,-.087],[l*.082,-.069,-.04]],.013);
  }
  petala(joelho,ametista,[[0,-.33,-.083,.003,0],[0,-.14,-.105,.051,-.023],
    [0,-.037,-.098,.082,-.034],[0,.078,-.077,.009,-.01]]);
  bordar(joelho,bronze,[[0,-.31,-.088],[0,-.13,-.131],[0,.066,-.09]]);
  placa(joelho,prata,-.396,.028,.073,.071,1.08);
  oval(pe,noite,0,-.004,-.042,.081,.101,.147);
  oval(pe,ametista,0,-.051,-.122,.086,.054,.105);
  oval(pe,noite,0,-.081,-.075,.091,.031,.172);
  return {coxa,joelho,pe,s};
}
function bracoNinja(p,s){
  // A mão tem orientação independente do cotovelo para preservar a guarda.
  const superior=junta(p), inferior=junta(p), mao=junta(p);
  const ombreira=junta(superior);
  ombreira.scale.set(.9,1,.88);
  placa(superior,noite,-.162,.331,.061,.084);
  for(let i=0;i<3;i++){
    const r=.152-i*.021;
    placa(ombreira,i===0?ametista:noite,.033-i*.062,.078,r*.85,r,1.11);
    placa(ombreira,prata,.068-i*.062,.017,r+.005,r,1.12);
  }
  for(let i=0;i<3;i++){
    const pena=junta(ombreira,s*.079,.024-i*.059,-.106);
    pena.rotation.set(-.32,s*-.43,s*-.31);
    const largura=.105-i*.012;
    petala(pena,i===0?ametista:noite,[[0,-.092,0,.012,0],[s*.02,.008,-.049,largura,-.028],
      [s*.072,.102,-.036,largura*.72,-.043],[s*.16,.214,.022,.002,0]]);
    curva(pena,prata,[[s*-.064,-.026,-.034],[s*.032,.078,-.079],[s*.16,.214,.022]],.009);
    bordar(pena,bronze,[[s*.047,-.051,-.031],[s*.117,.043,-.045],[s*.16,.214,.022]]);
  }
  oval(ombreira,tinta,0,.065,0,.145,.054,.161);
  oval(ombreira,cristal,s*.14,.03,0,.021,.044,.06);
  oval(inferior,noite,0,0,0,.071,.076,.078);
  placa(inferior,ametista,-.151,.308,.054,.072);
  for(let i=0;i<5;i++) placa(inferior,tinta,-.052-i*.044,.018,.077-i*.004,.077-i*.004);
  const bracelete=oval(inferior,ferro,s*.054,-.163,0,.04,.154,.09);
  bracelete.rotation.z=-.16*s;
  placa(inferior,prata,-.268,.035,.081,.065);
  oval(mao,noite,0,0,0,.06,.077,.056);
  for(let j=0;j<4;j++) oval(mao,pele,0,.039-.026*j,-.035,.046,.014,.024);
  // O polegar fecha por cima da guarda e as pontas dos dedos envolvem o punho.
  oval(mao,pele,s*.044,.032,-.041,.019,.038,.022).rotation.z=-.53*s;
  for(let j=0;j<4;j++) oval(mao,pele,-s*.04,.039-.026*j,-.021,.014,.012,.024);
  const arma=lamina(mao,s);
  return {superior,inferior,mao,arma,s};
}
function apontar(osso,a,b,tamanho){
  osso.position.copy(a);
  const v=b.clone().sub(a);
  osso.scale.y=v.length()/tamanho;
  osso.quaternion.setFromUnitVectors(baixo,v.normalize());
}
export function corte(t,s,combo=0){
  const c=combo%3;
  const atraso=c===2&&s<0?.035:0;
  const g=dinamicaGolpe(t,atraso);
  const ativa=(c===0?s>0:c===1?s<0:true);
  let angulo, altura;
  if(c===0){
    angulo=1.88-3.36*g.u;
    altura=.54-.96*g.u;
  }else if(c===1){
    angulo=-1.86+3.34*g.u;
    altura=-.36+.86*g.u;
  }else{
    angulo=s*(1.92-3.08*g.u);
    altura=.46-.84*g.u;
  }
  return {...g,ativa,angulo,altura,dir:V(Math.sin(angulo),altura,-Math.cos(angulo)).normalize()};
}
function guarda(braco,torso,marcha,corrida,ritmo,t,ataque,combo){
  const {superior,inferior,mao,arma,s}=braco;
  const ombro=V(.258*s,.504,0).applyQuaternion(torso.quaternion).add(torso.position);
  const pulso=V(.454*s,.00+.021*Math.sin(t*2.1+s),-.088);
  // A direita avança em estocada e a esquerda abre a guarda para trás.
  const postura=V(s*(.475+.062*corrida),s>0?.282:.205,-s*(.524+.066*corrida));
  postura.y+=ritmo*.059*s;
  pulso.lerp(postura,marcha);
  const golpe=corte(ataque,s,combo);
  const c=combo%3;
  const polo=V(.48*s,-.82,.56);
  let pontaAlvo=null, normalAlvo=null;
  if(golpe.peso>0){
    if(golpe.ativa){
      // Arco externo amplo com extensão do braço no auge do corte.
      const raio=.62+.12*golpe.vel;
      const centroX=c===2?s*.08:0;
      const alvoPulso=V(
        centroX+Math.sin(golpe.angulo)*raio,
        .34+golpe.altura*.42,
        -.12-Math.cos(golpe.angulo)*raio
      );
      pulso.lerp(alvoPulso,golpe.peso);
      polo.lerp(V(.78*s,-.24,.45),golpe.peso);
      const avancoPonta=c===1?.24:c===2?-s*.22:-.24;
      pontaAlvo=V(Math.sin(golpe.angulo+avancoPonta),golpe.altura*.88,-Math.cos(golpe.angulo+avancoPonta)).normalize();
      normalAlvo=V(c===2?s*.36:(c===1?-.28:.28),1,.14).normalize();
    }else{
      // Mão de apoio recolhe em guarda equilibrada e contra-balança o giro.
      const apoio=V(
        s*(.42+.18*golpe.u),
        .24+.14*(1-golpe.u),
        -.26+.62*golpe.u
      );
      pulso.lerp(apoio,golpe.peso);
      polo.lerp(V(.68*s,-.62,.42),golpe.peso);
      pontaAlvo=V(s*.45,.18,.88).normalize();
      normalAlvo=V(0,1,.2).normalize();
    }
  }
  const dir=pulso.clone().sub(ombro);
  const d=Math.max(.08,Math.min(.628,dir.length()));
  dir.normalize();
  pulso.copy(ombro).addScaledVector(dir,d);
  polo.addScaledVector(dir,-polo.dot(dir));
  if(polo.lengthSq()<1e-5) polo.set(0,0,1);
  polo.normalize();
  const cotovelo=ombro.clone().lerp(pulso,.5).addScaledVector(polo,Math.sqrt(Math.max(0,.315**2-d*d*.25)));
  apontar(superior,ombro,cotovelo,.315);
  apontar(inferior,cotovelo,pulso,.315);
  mao.position.copy(pulso);
  const ponta=V(s*.165,1,-.17).lerp(V(.24*s,s>0?.04+.11*ritmo:.28,-s),marcha).normalize();
  if(pontaAlvo) ponta.lerp(pontaAlvo,golpe.peso).normalize();
  // A seção larga das adagas acompanha o plano de cada golpe.
  const normal=V(s*.22,0,1).lerp(V(0,1,.19),marcha);
  if(normalAlvo) normal.lerp(normalAlvo,golpe.peso);
  const x=ponta.clone().cross(normal).normalize();
  const z=x.clone().cross(ponta).normalize();
  mao.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,ponta,z));
}
export function criarDuelista(){
  const raiz=new T.Group();
  raiz.name='Duelista da Cerejeira';
  raiz.scale.setScalar(1.105);
  const quadril=junta(raiz);
  const tronco=junta(quadril);
  const abas=tunica(tronco),fitas=caudas(tronco);
  const {cabeca,rabo,mechas}=rosto(tronco);
  const pernas=[-1,1].map(s=>pernaNinja(quadril,s));
  const bracos=[-1,1].map(s=>bracoNinja(quadril,s));
  function pose(t,fase,marcha,corrida,curva,ataque=0,soArmas=false,combo=0){
    const ar=Math.sin(t*2.65), ritmo=Math.sin(fase);
    const g=dinamicaGolpe(ataque,0);
    const c=combo%3;
    quadril.position.y=.956-.126*marcha-.062*corrida+.024*Math.cos(2*fase)*marcha-g.agachar*.84;
    quadril.position.x=.025*ritmo*marcha;
    quadril.position.z=-g.avanco*1.12;
    tronco.position.y=.012*ar;
    const inclinacao=.052+.32*marcha+.18*corrida;
    let giroY=0, inclX=0, inclZ=0;
    if(g.peso>0){
      if(c===0){
        giroY=-.88+1.74*g.u;
        inclX=.12-.42*g.u;
        inclZ=.12-.28*g.u;
      }else if(c===1){
        giroY=.92-1.78*g.u;
        inclX=.06-.34*g.u;
        inclZ=-.14+.28*g.u;
      }else{
        giroY=0;
        inclX=.24-.64*g.u;
        inclZ=0;
      }
    }
    tronco.rotation.set(
      -inclinacao+.013*ar+inclX*g.peso,
      (.072+.42*marcha+.085*marcha*ritmo)*(1-g.peso)+giroY*g.peso,
      -.14*curva+inclZ*g.peso,
      'YXZ'
    );
    for(const b of bracos) guarda(b,tronco,marcha,corrida,ritmo,t,ataque,combo);
    if(soArmas) return;
    cabeca.rotation.set(
      inclinacao+.035-inclX*g.peso*.55,
      -tronco.rotation.y+.054*Math.sin(1.6*t),
      .09*curva-inclZ*g.peso*.45
    );
    const chicote=(c===0?1:c===1?-1:0)*g.vel;
    rabo.rotation.set(
      -.048-.41*marcha-.26*corrida+.052*Math.sin(t*3+ritmo)-.58*g.vel-.22*g.armar,
      .12*Math.sin(t*2.5)+.45*curva-.82*chicote,
      .075*Math.sin(t*3.1)+.36*chicote
    );
    mechas.forEach(({raizMecha:m,ponta},i)=>{
      ponta.rotation.x=.12*Math.sin(t*3.1+ritmo*.7+i*.14)-.19*marcha-.22*g.vel;
      ponta.rotation.z=.18*Math.sin(t*2.48+i*.17)+.31*curva+.28*chicote;
      m.rotation.z=.052*Math.sin(t*3.53+i*.52+ritmo)+.14*chicote*(1+Math.abs(i-4)*.15);
    });
    abas[0].rotation.x=inclinacao+.1+.19*marcha+.34*g.vel;
    abas[1].rotation.x=-.11-.34*marcha-.44*g.vel;
    for(const a of abas) a.rotation.z=.08*Math.sin(t*2.4)+.16*ritmo*marcha+.32*chicote;
    for(const {base,meio,s} of fitas){
      base.rotation.set(-.08-.8*marcha-.21*corrida-.53*g.vel,s*.21,.13*s+.25*curva+.19*chicote);
      meio.rotation.set(.21*Math.sin(t*3.72+s+ritmo)-.19*marcha,s*.14,.19*Math.sin(t*2.6+s)+.28*curva);
    }
    const frente=c===1?-1:1;
    for(const {coxa,joelho,pe,s} of pernas){
      const ang=fase+(s>0?0:pi);
      let avanco=Math.sin(ang)*(.322+.126*corrida)*marcha+.133*s*(1-marcha);
      let altura=Math.max(0,Math.cos(ang))*(.17+.105*corrida)*marcha;
      let abertura=s*(.079-.058*marcha);
      if(g.peso>0){
        const passoFrente=s===frente?(.38*g.u-.08*g.armar):(-.36*g.u-.12*g.armar);
        const erguer=s===frente?.14*g.passoAr:0;
        avanco=T.MathUtils.lerp(avanco,passoFrente,g.peso);
        altura=T.MathUtils.lerp(altura,erguer,g.peso);
        abertura=T.MathUtils.lerp(abertura,s*.11,g.peso);
      }
      const queda=Math.max(.22,quadril.position.y-.108-altura);
      const flexao=Math.acos(Math.min(1,Math.hypot(queda,avanco)/.9));
      coxa.rotation.set(Math.atan2(avanco,queda)+flexao,0,abertura);
      joelho.rotation.x=-2*flexao;
      pe.rotation.x=2*flexao-coxa.rotation.x-.74*altura;
      pe.rotation.y=-s*(.092+.14*g.peso);
    }
  }
  pose(0,0,0,0,0);
  const rig=vestir(raiz,[quadril,tronco,cabeca,rabo,...abas,
    ...mechas.flatMap(m=>[m.raizMecha,m.ponta]),...fitas.flatMap(f=>[f.base,f.meio]),
    ...pernas.flatMap(p=>[p.coxa,p.joelho,p.pe]),
    ...bracos.flatMap(b=>[b.superior,b.inferior,b.mao,b.arma])]);
  return {raiz,pose,armas:bracos.map(b=>b.arma),...rig};
}

// Uma única pele indexada. Osso e acabamento são atributos por vértice,
// inclusive nas peças espelhadas e nas três faces de cada adaga.
function vestir(raiz,articulacoes){
  const ossos=[...new Set(articulacoes)];
  const pos=[],normais=[],cores=[],pbr=[],indices=[],pesos=[],faces=[],detalhes=[];
  const vert=V(),normal=V(),matriz=new T.Matrix4(),rot=new T.Matrix3();
  raiz.updateMatrixWorld(true);
  const inversa=raiz.matrixWorld.clone().invert();
  const partes=[];
  raiz.traverse(o=>{if(o.isMesh) partes.push(o);});
  for(const m of partes){
    let pai=m.parent;
    while(!ossos.includes(pai)) pai=pai.parent;
    const osso=ossos.indexOf(pai);
    matriz.multiplyMatrices(inversa,m.matrixWorld);
    rot.getNormalMatrix(matriz);
    const espelho=matriz.determinant()<0;
    const geo=m.geometry,attr=geo.attributes;
    if(!attr.normal) geo.computeVertexNormals();
    const grupos=Array.isArray(m.material)?geo.groups:[{start:0,count:geo.index?.count??attr.position.count}];
    for(const g of grupos){
      const mat=Array.isArray(m.material)?m.material[g.materialIndex]:m.material;
      const remap=new Map();
      const destino=m.userData.miniatura?detalhes:faces;
      function inserir(i){
        const k=geo.index?geo.index.getX(i):i;
        if(remap.has(k)) return remap.get(k);
        const id=pos.length/3;
        remap.set(k,id);
        vert.fromBufferAttribute(attr.position,k).applyMatrix4(matriz);
        normal.fromBufferAttribute(attr.normal,k).applyNormalMatrix(rot);
        pos.push(vert.x,vert.y,vert.z);
        normais.push(normal.x,normal.y,normal.z);
        const cor=mat.color;
        const tom=attr.tom?.getX(k)??1;
        cores.push(cor.r*tom,cor.g*tom,cor.b*tom);
        pbr.push(mat.metalness??0,mat.roughness??1,mat.isMeshBasicMaterial?1:0);
        const elo=m.userData.flexao;
        const peso=elo?attr.peso.getX(k):0;
        indices.push(osso,elo?ossos.indexOf(elo):osso,0,0);
        pesos.push(1-peso,peso,0,0);
        return id;
      }
      for(let i=g.start;i<g.start+g.count;i+=3)
        destino.push(inserir(i),inserir(i+(espelho?2:1)),inserir(i+(espelho?1:2)));
    }
    m.removeFromParent();
  }
  const geo=new T.BufferGeometry();
  for(const [nome,dados] of Object.entries({position:pos,normal:normais,color:cores,acabamento:pbr}))
    geo.setAttribute(nome,new T.Float32BufferAttribute(dados,3));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(pesos,4));
  geo.setIndex(faces.concat(detalhes));
  const tecido=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
  tecido.onBeforeCompile=s=>{
    s.vertexShader='attribute vec3 acabamento; varying vec3 vPbr; varying vec3 vLocal;\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPbr=acabamento; vLocal=position;');
    s.fragmentShader='varying vec3 vPbr; varying vec3 vLocal;\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        float fibra=sin(vLocal.y*185.+vLocal.z*37.)*sin(vLocal.x*110.);
        float roughnessFactor=clamp(vPbr.y+.046*fibra,.18,1.);
      `)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vPbr.x;')
      .replace('#include <opaque_fragment>',`
        vec3 raio=reflect(-normalize(vViewPosition),normal);
        float borda=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        float faixa=pow(max(0.,dot(raio,normalize(vec3(-.45,.8,.42)))),13.);
        vec3 ceu=mix(vec3(.14,.056,.05),vec3(.34,.5,.76),smoothstep(-.2,.2,raio.y));
        outgoingLight+=diffuseColor.rgb*(ceu+faixa*1.5+.24*borda)*metalnessFactor;
        outgoingLight=mix(outgoingLight,diffuseColor.rgb,vPbr.z);
        #include <opaque_fragment>
      `);
  };
  const pele=new T.SkinnedMesh(geo,tecido);
  pele.name='Duelista • pele e equipamento';
  pele.frustumCulled=false;
  raiz.add(pele);
  pele.bind(new T.Skeleton(ossos));
  const simples=faces.length,completo=geo.index.count;
  return {pele,detalhar:alto=>geo.setDrawRange(0,alto?completo:simples)};
}

// Uma folha de metal com nervura central e dois biséis laterais.
function petala(p,m,linhas){
  const pos=[],idx=[],tom=[];
  for(const [j,[x,y,z,w,h]] of linhas.entries()){
    for(const u of [-1,-.76,0,.76,1]){
      pos.push(x+w*u,y,z+h*(1-Math.abs(u)));
      tom.push(Math.abs(u)===1?.45:u===0?1.36:1);
    }
    if(j) for(let i=0;i<4;i++){
      const k=5*j+i;
      idx.push(k-5,k,k+1,k-5,k+1,k-4);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('tom',new T.Float32BufferAttribute(tom,1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return peca(p,geo,m);
}
function bordar(p,m,pontos,r=.005){
  const fita=curva(p,m,pontos,r);
  fita.userData.miniatura=true;
  return fita;
}
function caudas(p){
  return [-1,1].map(s=>{
    const base=junta(p,s*.137,.149,.148);
    const meio=junta(base,s*.13,-.35,.14);
    const linhas=[[0,0,0,.042,.01],[s*.055,-.12,.058,.077,.023],[s*.13,-.35,.14,.09,.029],
      [s*.158,-.53,.215,.068,.022],[s*.135,-.72,.27,.049,.014],[s*.074,-.81,.34,.002,0]];
    const fita=petala(base,seda,linhas);
    const pesos=[];
    for(let j=0;j<linhas.length;j++) for(let k=0;k<5;k++) pesos.push([0,0,.34,.86,1,1][j]);
    fita.userData.flexao=meio;
    fita.geometry.setAttribute('peso',new T.Float32BufferAttribute(pesos,1));
    for(const lado of [-1,1]){
      const bainha=curva(base,bronze,linhas.map(([x,y,z,w])=>[x+lado*w*.93,y,z+.003]),.006);
      const a=bainha.geometry.attributes.position;
      const pesosBorda=[];
      for(let i=0;i<a.count;i++) pesosBorda.push(T.MathUtils.smoothstep(-a.getY(i),.18,.63));
      bainha.userData.flexao=meio;
      bainha.geometry.setAttribute('peso',new T.Float32BufferAttribute(pesosBorda,1));
    }
    return {base,meio,s};
  });
}
