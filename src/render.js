import * as THREE from 'three';
import {getVehicle} from './catalog.js';
import {groundHeight,predictPath} from './physics.js';
import {rad,localPoint} from './math.js';
const materials=new Map();
function mat(color,roughness=.8){const k=color+':'+roughness;if(!materials.has(k))materials.set(k,new THREE.MeshStandardMaterial({color,roughness}));return materials.get(k);}
function box(w,h,l,color,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}
function label(text,color='#edeada',background='#2e3d34',w=512,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,w,h);ctx.font='bold 64px Arial';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2,w-30);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.repeat.x=-1;tex.offset.x=1;return new THREE.MeshBasicMaterial({map:tex});}
export function carModel(v){
 const g=new THREE.Group(),w=v.widthM,l=v.lengthM,h=v.heightM,a=v.appearance||{},style=a.style||'sedan';g.userData.wheels=[];g.userData.panels=[];
 const panel=m=>{m.material=m.material.clone();g.add(m);g.userData.panels.push(m);return m;};
 // Each profile is a side silhouette (longitudinal position, height); extrude across the track.
 const profile=(points,width,color)=>{const shape=new THREE.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(z*l,y*h):shape.moveTo(z*l,y*h));shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,steps:1});geo.rotateY(-Math.PI/2);geo.translate(width/2,0,0);const m=new THREE.Mesh(geo,mat(color));m.castShadow=true;m.receiveShadow=true;return m;};
 const truck=['pickup','angular'].includes(style),van=style==='van',sport=style==='sport',hatch=style==='hatch'||style==='fastback',offroad=style==='offroad',suv=style==='suv';
 const belt=sport?.45:truck?.55:.51;
 panel(profile([[-.5,.22],[-.5,belt*.88],[-.38,belt],[.30,belt],[.5,sport?.33:belt*.88],[.5,.22]],w,v.color));
 g.add(box(w*.95,.11,l*.96,'#26332e',0,.25,0));
 const configs={
  sedan:{base:[-.32,.29],roof:[-.19,.14],height:.93},limousine:{base:[-.37,.33],roof:[-.29,.21],height:.93},
  fastback:{base:[-.44,.30],roof:[-.15,.11],height:.96},hatch:{base:[-.44,.28],roof:[-.34,.13],height:.96},suv:{base:[-.42,.29],roof:[-.33,.19],height:.97},
  van:{base:[-.46,.43],roof:[-.44,.30],height:.99},pickup:{base:[-.04,.34],roof:[0,.23],height:.98},
  angular:{base:[-.43,.38],roof:[-.09,-.08],height:.98},sport:{base:[-.30,.24],roof:[-.14,.06],height:.88},offroad:{base:[-.40,.27],roof:[-.37,.21],height:.98}
 };
 const c=configs[style]||configs.sedan;
 panel(profile([[c.base[0],belt],[c.roof[0],c.height],[c.roof[1],c.height],[c.base[1],belt]],w*.84,'#2f4b50'));
 if(style!=='angular')panel(profile([[c.roof[0]-.015,c.height-.02],[c.roof[0],c.height+.035],[c.roof[1],c.height+.035],[c.roof[1]+.015,c.height-.02]],w*.88,a.twoTone?'#dedfce':v.color));
 else {panel(profile([[-.45,belt],[-.09,.995],[.39,belt],[-.09,.94]],w*.92,v.color));g.add(box(w*.8,.04,.07,'#f1eee0',0,h*.47,l*.48));}
 const beam=(x,z1,y1,z2,y2,color)=>{const d=Math.hypot((z2-z1)*l,(y2-y1)*h),m=box(.065,d,.065,color);m.position.set(x,(y1+y2)*h/2,(z1+z2)*l/2);m.rotation.x=Math.atan2((z2-z1)*l,(y2-y1)*h);g.add(m);};
 for(const side of [-1,1]){
  if(style!=='angular'){beam(side*w*.425,c.base[1],belt,c.roof[1],c.height,v.color);beam(side*w*.425,c.base[0],belt,c.roof[0],c.height,v.color);if(!sport)beam(side*w*.425,(c.roof[0]+c.roof[1])*.5,belt,(c.roof[0]+c.roof[1])*.5,c.height,v.color);}
  g.add(box(.17,.13,.28,v.color,side*(w*.53),h*.67,l*c.base[1]*.8));
  if(offroad||hatch){const light=new THREE.Mesh(new THREE.CylinderGeometry(offroad?.12:.10,offroad?.12:.10,.055,12),mat('#fff0bb'));light.rotation.x=Math.PI/2;light.position.set(side*w*.30,h*.45,l*.505);g.add(light);}
  else g.add(box(w*(sport?.30:.24),sport?.065:.13,.055,'#f6edcb',side*w*.32,h*(sport?.35:.42),l*.5));
  g.add(box(sport?w*.34:w*.15,.10,.06,'#b74634',side*w*.32,h*.38,-l*.505));
  g.add(box(.05,.05,.18,'#d8dcce',side*w*.506,h*.48,-l*.05));
 }
 if(truck&&style!=='angular'){g.add(box(w*.83,.09,l*.36,'#324139',0,h*.49,-l*.30));for(const side of [-1,1])panel(box(.13,h*.20,l*.39,v.color,side*w*.46,h*.58,-l*.30));panel(box(w,h*.22,.10,v.color,0,h*.57,-l*.49));}
 if(a.roofRack){for(const side of [-1,1])g.add(box(.05,.09,l*.50,'#293b31',side*w*.33,h*1.03,-l*.08));for(const z of [-.25,.10])g.add(box(w*.7,.06,.06,'#293b31',0,h*1.07,l*z));}
 if(offroad){const spare=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.22,14),mat('#26312d'));spare.rotation.x=Math.PI/2;spare.position.set(0,h*.54,-l*.52);g.add(spare);for(let i=-2;i<=2;i++)g.add(box(.07,.26,.035,'#25362c',i*.13,h*.43,l*.51));}
 if(sport){g.add(box(w*.64,.13,.03,'#263830',0,h*.26,l*.51));for(const side of [-1,1])g.add(box(.025,.17,.46,'#263830',side*w*.503,h*.36,-l*.20));}
 if(a.roofSpoiler){g.add(box(w*.8,.05,l*.08,v.color,0,h*.95,-l*.22));g.add(box(w*.85,.07,l*.05,'#1e2d2b',0,h*.61,-l*.45));g.add(box(w*.94,.10,l*.04,'#25332e',0,h*.22,-l*.49));}
 if(a.boomerangLights){for(const side of [-1,1]){const lamp=box(.075,h*.23,.05,'#f26359',side*w*.43,h*.54,-l*.49);lamp.rotation.z=side*.35;g.add(lamp);g.add(box(w*.18,.055,.05,'#f26359',side*w*.35,h*.66,-l*.46));}}
 if(a.spoiler){g.add(box(w*.88,.05,.28,'#25362c',0,h*.92,-l*.42));for(const side of [-1,1])g.add(box(.06,.22,.06,'#25362c',side*w*.28,h*.82,-l*.42));}
 g.add(box(w*.26,.12,.035,'#e5e2ca',0,h*.26,-l*.51));
 const rear=-l/2+v.rearOverhangM,front=rear+v.wheelbaseM,r=a.wheelRadius||.35;
 for(const z of [rear,front])for(const side of [-1,1]){
  const pivot=new THREE.Group();pivot.position.set(side*v.trackM/2,r,z);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(r,r,offroad?.32:.24,16),mat('#202c25'));tire.rotation.z=Math.PI/2;tire.castShadow=true;pivot.add(tire);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*.57,r*.57,.26,12),mat(a.blackWheels?'#333b3e':sport?'#c1b58d':'#a9b6aa'));hub.rotation.z=Math.PI/2;pivot.add(hub);g.add(pivot);if(z===front)g.userData.wheels.push(pivot);
 }
 return g;
}
function cockpitModel(v){
 const g=new THREE.Group(),w=v.widthM,l=v.lengthM,h=v.heightM;
 g.add(box(w*.94,h*.20,l*.20,'#283730',0,h*.52,l*.18));
 g.add(box(w*.90,.04,l*.22,'#3b493e',0,h*.63,l*.18));
 for(const side of [-1,1]){
  g.add(box(.08,h*.34,l*.64,'#304238',side*w*.47,h*.41,-l*.03));
  const rise=h*.48,run=-l*.19;
  const pillar=box(.075,Math.hypot(rise,run),.08,'#344639',side*w*.43,h*.76,l*.175);pillar.rotation.x=Math.atan2(run,rise);g.add(pillar);
  g.add(box(.075,h*.47,.075,'#344639',side*w*.45,h*.71,-l*.13));
  g.add(box(w*.35,.12,l*.15,'#35483b',side*w*.23,h*.34,-l*.14));
  g.add(box(w*.35,h*.30,.13,'#35483b',side*w*.23,h*.52,-l*.23));
  g.add(box(w*.23,.17,.10,'#35483b',side*w*.23,h*.74,-l*.23));
 }
 g.add(box(w*.96,.09,l*.44,'#485648',0,h*1.00,-l*.14));
 g.add(box(w*.92,h*.18,.1,'#35483b',0,h*.47,-l*.38));
 const wheel=new THREE.Group();wheel.position.set(-w*.23,h*.59,-l*.025);wheel.rotation.x=-.3;
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.19,.025,8,24),mat('#17291e'));wheel.add(rim,box(.32,.025,.025,'#657664'),box(.025,.18,.025,'#657664',0,-.08,0));g.add(wheel);g.userData.wheel=wheel;
 g.add(box(.31,.13,.02,'#182d23',-w*.23,h*.62,l*.19));g.add(box(.27,.16,.02,'#182d23',.18,h*.61,l*.17));
 return g;
}
function squirrelModel(){
 const g=new THREE.Group();
 const ellipsoid=(radius,color,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(radius,1),mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);return m;};
 ellipsoid(.23,'#8c6240',0,.22,0,.65,.8,1.1);ellipsoid(.14,'#a8794e',0,.34,.20,.85,1,1);
 for(const side of [-1,1]){ellipsoid(.06,'#8c6240',side*.09,.47,.20,.6,1.3,.5);ellipsoid(.027,'#1d2822',side*.10,.37,.28,1,1,1);g.add(box(.065,.055,.12,'#62442e',side*.12,.065,.10));}
 const tail=ellipsoid(.22,'#9d774e',0,.44,-.29,.85,1.7,.85);tail.rotation.x=-.5;
 ellipsoid(.04,'#513f30',0,.32,.34,1,.7,.8);return g;
}
function tree(x,z,size=1){const g=new THREE.Group();g.position.set(x,0,z);g.add(box(.32,2.4,.32,'#82735a',0,1.2,0));for(const [dx,dy,dz,r]of[[0,3,0,1.35],[-.65,2.7,.2,.9],[.6,3.1,.25,1]]){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat('#6d815d'));m.position.set(dx,dy,dz);m.castShadow=true;g.add(m);}g.scale.setScalar(size);return g;}
export class View {
 constructor(container){
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.setClearColor('#cad3c6');container.append(this.renderer.domElement);
  this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(43,1,.1,300);this.top=new THREE.OrthographicCamera(-25,25,25,-25,.1,200);this.mirror=new THREE.PerspectiveCamera(72,2,.1,120);this.mode='overview';this.look=0;this.pitch=0;this.zoom=1;this.world=new THREE.Group();this.world.scale.z=-1;this.scene.add(this.world);
  this.scene.add(new THREE.HemisphereLight('#fff7dd','#49624b',2.3));this.sun=new THREE.DirectionalLight('#fff1d0',3.1);this.sun.position.set(-25,40,-15);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);Object.assign(this.sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:120});this.sun.shadow.bias=-.0008;this.scene.add(this.sun);
  this.path=new THREE.Group();this.path.scale.z=-1;this.scene.add(this.path);this.activeMeshes=new Map();this.paused=true;this.lastWeather='';this.frame=0;this.resize();window.addEventListener('resize',()=>this.resize());
  this.headlights=[-1,1].map(side=>{const light=new THREE.SpotLight('#fff2cf',20,25,.5,.5,1.2);light.userData.side=side;this.scene.add(light,light.target);return light;});
  this.mirrorScene=new THREE.Scene();this.mirrorQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial());this.mirrorQuad.scale.x=-1;this.mirrorScene.add(this.mirrorQuad);this.mirrorScreenCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.mirrorTargets=Array.from({length:4},()=>new THREE.WebGLRenderTarget(384,192));
  this.guidelines=new THREE.Group();this.guidelines.scale.z=-1;this.scene.add(this.guidelines);
 }
 resize(){const w=innerWidth,h=innerHeight;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();const span=27*this.zoom;this.top.left=-span*w/h;this.top.right=span*w/h;this.top.top=span;this.top.bottom=-span;this.top.updateProjectionMatrix();}
 setQuality(q){const low=q==='low'||(q==='auto'&&navigator.maxTouchPoints>1);this.renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.7));this.sun.shadow.mapSize.set(low?1024:2048,low?1024:2048);this.low=low;this.resize();}
 clear(){const shared=new Set(materials.values());for(const group of [this.world,this.path,this.guidelines]){group.traverse(o=>{o.geometry?.dispose();if(o.material&&!shared.has(o.material)){o.material.map?.dispose();o.material.dispose();}});group.clear();}this.activeMeshes.clear();}
 load(sim){
  this.clear();this.sim=sim;const s=sim.scene;this.lastWeather='';
  const island=box(58,.8,58,'#a4ac88',0,-.55,2);this.world.add(island);
  for(const sf of s.surfaces){const g=box(sf.rect.width,.12,sf.rect.length,sf.profile==='ice'?'#98bfc3':sf.profile==='packed-snow'?'#d6dbd2':'#626d66',sf.rect.x,sf.elevationM-.08,sf.rect.y);g.rotation.y=rad(sf.rect.headingDeg);g.rotation.x=Math.atan(sf.gradeY);g.rotation.z=-Math.atan(sf.gradeX);this.world.add(g);}
  for(const sp of s.spaces){
   const g=new THREE.Group();g.position.set(sp.rect.x,groundHeight(sp.rect,s.surfaces)+.035,sp.rect.y);g.rotation.y=rad(sp.rect.headingDeg);
   const target=s.objectives.some(o=>o.spaceIds?.includes(sp.id)),color=target?'#d3dba5':'#c8ccbd';
   for(const side of [-1,1])g.add(box(.065,.018,sp.rect.length,color,side*sp.rect.width/2,.02,0));g.add(box(sp.rect.width,.018,.065,color,0,.02,sp.rect.length/2));
   if(target){const m=new THREE.Mesh(new THREE.PlaneGeometry(sp.rect.width-.2,sp.rect.length-.1),new THREE.MeshBasicMaterial({color:'#d1df9c',transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=.012;g.add(m);const text=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.25),label('P','#e3ecc5','#66795e',128,128));text.rotation.x=-Math.PI/2;text.rotation.z=Math.PI;text.position.set(0,.04,0);g.add(text);}
   this.world.add(g);
  }
  for(const o of s.objects){let mesh;
   if(o.prefab.startsWith('builtin:')||sim.resolveVehicle(o.prefab)?.id===o.prefab){const v=sim.resolveVehicle(o.prefab);mesh=carModel(v);mesh.scale.set(o.widthM/v.widthM,1,o.lengthM/v.lengthM);}
   else if(o.prefab==='tree')mesh=tree(0,0);
   else if(o.prefab==='cone'){mesh=new THREE.Group();const cone=new THREE.Mesh(new THREE.ConeGeometry(.27,.7,10),mat('#df8955'));cone.position.y=.35;mesh.add(cone,box(.6,.07,.6,'#e0d8b8',0,.035,0));}
   else {mesh=new THREE.Group();const color=o.color||(o.prefab==='curb'?'#bfc4af':o.prefab==='pillar'?'#bec8b9':o.prefab==='building'?'#c6b599':'#9cae83');mesh.add(box(o.widthM,o.heightM,o.lengthM,color,0,o.heightM/2,0));if(o.prefab==='building'){mesh.add(box(o.widthM+.4,.25,o.lengthM+.4,'#526753',0,o.heightM+.1,0));const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(7,o.widthM-.2),1.3),label('PARKING LAB'));sign.rotation.y=Math.PI;sign.position.set(0,o.heightM*.7,-o.lengthM/2-.03);mesh.add(sign);}}
   mesh.position.set(o.pose.x,groundHeight(o.pose,s.surfaces),o.pose.y);mesh.rotation.y=rad(o.pose.headingDeg);this.world.add(mesh);
  }
  // Scenery outside the drivable boundary is decorative and consistent with collisions.
  for(let i=0;i<9;i++){this.world.add(tree(-30, -23+i*6,.85+(i%3)*.12));this.world.add(tree(30,-22+i*6,.9));}
  const signpost=new THREE.Group();signpost.add(box(.12,3,.12,'#687763',0,1.5,0));const sign=new THREE.Mesh(new THREE.PlaneGeometry(2,2),label('P','#f2edcc','#42634c',128,128));sign.position.set(0,2.8,0);sign.rotation.y=Math.PI;signpost.add(sign);signpost.position.set(23,0,20);this.world.add(signpost);
  for(let i=0;i<12;i++){const line=box(.12,.015,1.7,'#d5d0ad',-21+i*4,.025,-12);line.rotation.y=Math.PI/2;this.world.add(line);}
  this.player=carModel(sim.vehicle);this.world.add(this.player);
  this.hood=box(sim.vehicle.widthM*.93,sim.vehicle.heightM*.13,sim.vehicle.lengthM*.30,sim.vehicle.color);this.world.add(this.hood);
  this.cockpit=cockpitModel(sim.vehicle);this.world.add(this.cockpit);
  for(const a of sim.actors){let mesh;if(a.kind==='driver')mesh=carModel(sim.resolveVehicle(a.prefab));else if(a.kind==='animal')mesh=squirrelModel();else{mesh=new THREE.Group();mesh.add(box(.45,.72,.3,'#d4a36f',0,.85,0));const head=new THREE.Mesh(new THREE.SphereGeometry(.19,8,6),mat('#d7b59b'));head.position.y=1.4;mesh.add(head);for(const side of [-1,1])mesh.add(box(.14,.48,.18,'#374d47',side*.12,.3,0));if(a.prefab==='pedestrian-cart')mesh.add(box(.6,.45,.8,'#8d9e9a',0,.5,.6));}this.activeMeshes.set(a.id,mesh);this.world.add(mesh);}
  const particles=new Float32Array(240*3);for(let i=0;i<particles.length;i+=3){particles[i]=(Math.random()-.5)*60;particles[i+1]=Math.random()*18;particles[i+2]=(Math.random()-.5)*60;}this.precip=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(particles,3)),new THREE.PointsMaterial({color:'#dce4dd',size:.07,transparent:true,opacity:.65}));this.world.add(this.precip);
 }
 updateWeather(env){
  const key=env.weather+env.lighting;if(key===this.lastWeather)return;this.lastWeather=key;
  const dark=env.lighting==='night',storm=env.weather==='storm';this.renderer.setClearColor(dark?'#293e43':storm?'#8fa29c':'#c4cdbb');this.scene.fog=new THREE.Fog(dark?'#293e43':env.weather==='fog'?'#bdc6b7':'#aebeb1',env.weather==='fog'?15:45,env.weather==='fog'?55:130);this.sun.intensity=dark?.65:storm?1.1:3;this.precip.visible=['rain','snow','storm'].includes(env.weather);this.precip.material.size=env.weather==='snow'?.13:.06;
 }
 updatePath(show){
  this.path.clear();if(!show)return;const s=this.sim.car,v=this.sim.vehicle,points=predictPath(s,v,this.sim.scene.surfaces,5);
  for(const offset of [-v.widthM/2,v.widthM/2]){const ps=points.map(p=>{const q=localPoint(p,offset,v.lengthM/2);return new THREE.Vector3(q.x,groundHeight(q,this.sim.scene.surfaces)+.07,q.y);});const g=new THREE.BufferGeometry().setFromPoints(ps);const line=new THREE.Line(g,new THREE.LineDashedMaterial({color:'#e9e1a4',dashSize:.35,gapSize:.25,transparent:true,opacity:.85}));line.computeLineDistances();this.path.add(line);}
 }
 render(dt,{mode='overview',prediction=false,xray=false,menu=false,look=0,pitch=0}={}){
  const sim=this.sim;if(!sim)return;this.frame++;this.updateWeather(sim.scene.environment);const c=sim.car;
  this.player.position.set(c.x,c.z||0,c.y);this.player.rotation.y=rad(c.headingDeg);for(const wheel of this.player.userData.wheels)wheel.rotation.y=c.steer;
  for(const p of this.player.userData.panels){p.material.transparent=xray;p.material.opacity=xray?.22:1;}
  for(const a of sim.actors){const m=this.activeMeshes.get(a.id);if(!m)continue;m.visible=!a.removed;m.position.set(a.car.x,(a.car.z||0)+(a.kind==='animal'&&a.car.speed>.1?Math.abs(Math.sin(sim.time*22))*.065:0),a.car.y);m.rotation.y=rad(a.car.headingDeg);for(const w of m.userData.wheels||[])w.rotation.y=a.car.steer||0;}
  if(this.frame%8===0){this.path.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});this.updatePath(prediction&&mode!=='first');
   this.guidelines.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});this.guidelines.clear();
   if(mode==='first'&&c.gear==='R'){for(const side of [-1,1]){const ps=[0,1,2,3,4,5].map(d=>{const q=localPoint(c,side*sim.vehicle.widthM*.5,-sim.vehicle.lengthM*.5-d);return new THREE.Vector3(q.x,groundHeight(q,sim.scene.surfaces)+.05,q.y);});this.guidelines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ps),new THREE.LineBasicMaterial({color:'#eadc72'})));}}
  }
  this.path.visible=prediction&&mode!=='first'&&!menu;this.guidelines.visible=false;
  const p=this.precip.geometry.attributes.position;if(this.precip.visible){for(let i=0;i<p.count;i++){p.array[i*3+1]-=dt*(sim.scene.environment.weather==='snow'?1.5:13);p.array[i*3]+=dt*sim.scene.environment.windMps*.08;if(p.array[i*3]>30)p.array[i*3]=-30;if(p.array[i*3+1]<0)p.array[i*3+1]=18;}p.needsUpdate=true;}
  for(const light of this.headlights){light.visible=sim.scene.environment.lighting!=='day';const p=localPoint(c,light.userData.side*sim.vehicle.widthM*.35,sim.vehicle.lengthM*.5),to=localPoint(c,light.userData.side*1.5,sim.vehicle.lengthM*.5+17);light.position.set(p.x,(c.z||0)+.65,-p.y);light.target.position.set(to.x,(c.z||0)-.25,-to.y);}
  let camera=this.camera;const a=rad(c.headingDeg),forward=new THREE.Vector3(Math.sin(a),0,-Math.cos(a));
  if(menu){const t=performance.now()*.000018;this.camera.position.set(-28+Math.sin(t)*3,34,33);this.camera.up.set(0,1,0);this.camera.lookAt(2,0,-4);this.camera.fov=43;}
  else if(mode==='top'){camera=this.top;this.top.position.set(c.x,70,-c.y+.001);this.top.up.set(0,0,-1);this.top.lookAt(c.x,0,-c.y);}
  else if(mode==='first'){
    const eye=localPoint(c,-sim.vehicle.widthM*.22,-sim.vehicle.lengthM*.15);this.camera.position.set(eye.x,(c.z||0)+sim.vehicle.heightM*.77,-eye.y);this.camera.up.set(0,1,0);const facing=a+look;this.camera.lookAt(eye.x+Math.sin(facing)*10,this.camera.position.y+Math.sin(pitch)*10,-eye.y-Math.cos(facing)*10);this.camera.fov=70;
  }else{const follow=mode==='chase';const desired=new THREE.Vector3(c.x+(follow?-forward.x*11:-16),(c.z||0)+(follow?6:23),-c.y+(follow?-forward.z*11:20));this.camera.position.lerp(desired,1-Math.exp(-dt*6));this.camera.up.set(0,1,0);this.camera.lookAt(c.x,0,-c.y-1);this.camera.fov=follow?52:43;}
  const hp=localPoint(c,0,sim.vehicle.lengthM*.33);this.hood.position.set(hp.x,(c.z||0)+sim.vehicle.heightM*.48,hp.y);this.hood.rotation.y=rad(c.headingDeg);this.hood.visible=mode==='first'&&!menu;
  this.cockpit.position.set(c.x,c.z||0,c.y);this.cockpit.rotation.y=rad(c.headingDeg);this.cockpit.visible=mode==='first'&&!menu;this.cockpit.userData.wheel.rotation.z=-c.steer*3;
  this.camera.updateProjectionMatrix();const w=innerWidth,h=innerHeight;this.renderer.setViewport(0,0,w,h);this.renderer.setScissorTest(false);this.player.visible=mode!=='first'||menu;this.renderer.render(this.scene,camera);
  if(!menu&&mode==='first'){
    this.player.visible=false;this.path.visible=false;this.hood.visible=false;this.cockpit.visible=false;
    const compact=h<500,sideWidth=Math.min(compact?140:170,w*.25),centerWidth=Math.min(210,w*.32);
    const views=[{x:16,y:h-(compact?72:145),w:sideWidth,h:compact?46:70,side:-1,angle:-2.65},{x:w-sideWidth-16,y:h-(compact?72:145),w:sideWidth,h:compact?46:70,side:1,angle:2.65},{x:w/2-centerWidth/2,y:h-(compact?50:95),w:centerWidth,h:compact?34:58,side:0,angle:Math.PI}];
    if(c.gear==='R'&&sim.vehicle.equipment.backupCamera)views.push({x:w/2-(compact?100:140),y:compact?82:154,w:compact?200:280,h:compact?100:150,side:0,angle:Math.PI,backup:true});
    this.renderer.setScissorTest(true);
    for(const [i,v] of views.entries()){const pos=localPoint(c,v.side*sim.vehicle.widthM*.5,v.backup?-sim.vehicle.lengthM*.5:0);this.mirror.position.set(pos.x,(c.z||0)+(v.backup?.7:1.3),-pos.y);this.mirror.aspect=v.w/v.h;this.mirror.lookAt(pos.x+Math.sin(a+v.angle)*10,this.mirror.position.y-(v.backup?3:.7),-pos.y-Math.cos(a+v.angle)*10);this.mirror.updateProjectionMatrix();this.guidelines.visible=!!v.backup;this.renderer.setScissorTest(false);this.renderer.setRenderTarget(this.mirrorTargets[i]);this.renderer.render(this.scene,this.mirror);this.renderer.setRenderTarget(null);this.mirrorQuad.material.map=this.mirrorTargets[i].texture;this.mirrorQuad.material.needsUpdate=true;this.renderer.setViewport(v.x,v.y,v.w,v.h);this.renderer.setScissor(v.x,v.y,v.w,v.h);this.renderer.setScissorTest(true);this.renderer.clearDepth();this.renderer.render(this.mirrorScene,this.mirrorScreenCamera);}
    this.guidelines.visible=false;
    this.renderer.setScissorTest(false);this.path.visible=true;this.player.visible=true;
  }
 }
 groundPoint(clientX,clientY){const mouse=new THREE.Vector2(clientX/innerWidth*2-1,-clientY/innerHeight*2+1);const ray=new THREE.Raycaster();ray.setFromCamera(mouse,this.mode==='top'?this.top:this.camera);const hit=new THREE.Vector3();return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),hit)?{x:hit.x,y:-hit.z}:null;}
}
