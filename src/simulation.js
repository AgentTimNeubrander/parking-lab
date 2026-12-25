import {initialState,stepVehicle,hits,shift,parked,groundHeight} from './physics.js';
import {getVehicle,environment} from './catalog.js';
import {footprint,overlap,contains,clone,clamp,rad,deg,angleDiff} from './math.js';
export class Simulation {
 constructor(scenario,vehicle,difficulty='relaxed',checkpoint=null,vehicleResolver=getVehicle){
  this.resolveVehicle=vehicleResolver;
  this.scene=clone(scenario);this.vehicle=vehicle;this.difficulty=difficulty;this.car=initialState(scenario.spawn.pose);this.time=0;this.index=0;this.hold=0;this.finished=false;this.failure=null;this.events=[];this.fired=[];this.pendingActions=[];this.environmentTransition=null;this.contacts={};this.yielded=[];this.yieldTimes={};this.stats={damagePoints:0,violationPoints:0,yieldPoints:0,placement:.8,contacts:0};this.hint='';this.lastProgress=0;
  this.actors=scenario.actors.map(a=>({...clone(a),car:initialState(a.pose),wp:0,wait:0,done:false,removed:false}));
  for(const a of this.actors){a.car.gear='D';a.car.parkingBrake=false;}
  if(checkpoint){const cp=clone(checkpoint);Object.assign(this,cp);if(cp.sceneEnvironment)this.scene.environment=cp.sceneEnvironment;}
 }
 snapshot(){return clone({...Object.fromEntries(['car','time','index','hold','finished','failure','fired','pendingActions','environmentTransition','contacts','yielded','yieldTimes','stats','actors','lastProgress'].map(k=>[k,this[k]])),sceneEnvironment:this.scene.environment});}
 objective(){return this.scene.objectives[this.index];}
 event(text,type='info'){this.events.push({text,type});}
 condition(c){switch(c.type){case'elapsed':return this.time>=c.seconds;case'player-entered':return contains(c.zone,this.car);case'objective-complete':return this.scene.objectives.slice(0,this.index).some(o=>o.id===c.objectiveId);case'actor-route-complete':return !!this.actors.find(a=>a.id===c.actorId)?.done;case'all':return c.conditions.every(x=>this.condition(x));default:return false;}}
 triggers(){
  for(const t of this.scene.triggers){if(this.fired.includes(t.id)||!this.condition(t.when))continue;this.fired.push(t.id);this.pendingActions.push(...clone(t.actions));}
  this.pendingActions=this.pendingActions.filter(act=>{const a=this.actors.find(x=>x.id===act.actorId);if(act.type==='start-route'&&a){a.routeId=act.routeId;a.initialState='following-route';a.wp=0;a.wait=0;a.done=false;}if(act.type==='wait'&&a)a.initialState='waiting';if(act.type==='show-cue')this.event(act.text);if(act.type==='set-environment')this.environmentTransition={from:clone(this.scene.environment),to:clone(act.environment),start:this.time,duration:act.transitionSeconds};if(act.type==='despawn'&&a){if(contains(act.exitZone,a.car)&&Math.hypot(a.car.x-this.car.x,a.car.y-this.car.y)>12)a.removed=true;else return true;}return false;});
  const tr=this.environmentTransition;if(tr){const t=clamp((this.time-tr.start)/tr.duration,0,1);for(const key of Object.keys(tr.to)){this.scene.environment[key]=typeof tr.to[key]==='number'?tr.from[key]+(tr.to[key]-tr.from[key])*t:t>.5?tr.to[key]:tr.from[key];}if(t>=1)this.environmentTransition=null;}
 }
 potentialConflict(a){
  const ca=rad(this.car.headingDeg)+(this.car.gear==='R'?Math.PI:0),aa=rad(a.car.headingDeg)+(a.car.speed<0?Math.PI:0);
  const rx=Math.sin(ca)*9,ry=Math.cos(ca)*9,sx=Math.sin(aa)*9,sy=Math.cos(aa)*9,den=rx*sy-ry*sx;
  if(Math.abs(den)<.1)return false;const qx=a.car.x-this.car.x,qy=a.car.y-this.car.y,t=(qx*sy-qy*sx)/den,u=(qx*ry-qy*rx)/den;
  return t>.1&&t<1&&u>=0&&u<1;
 }
 updateActors(dt){
  for(const a of this.actors){
   if(a.removed||a.initialState!=='following-route'||a.done)continue;
   const route=this.scene.routes.find(r=>r.id===a.routeId);if(!route)continue;
   if(a.wait>0){a.wait-=dt;a.car.speed=0;continue;}
   const target=route.waypoints[a.wp];if(!target)continue;
   const dx=target.pose.x-a.car.x,dy=target.pose.y-a.car.y,dist=Math.hypot(dx,dy);
   if(dist<(a.kind==='driver'?1.7:.35)){
    a.wait=target.waitSeconds;a.wp++;if(a.wp>=route.waypoints.length){if(route.loop)a.wp=0;else{a.done=true;a.car.speed=0;}}continue;
   }
   const distPlayer=Math.hypot(a.car.x-this.car.x,a.car.y-this.car.y);
   if(a.kind!=='driver'){
    if(a.kind==='pedestrian'&&((this.difficulty==='relaxed'&&distPlayer<3)||(Math.abs(this.car.speed)<.15&&distPlayer<2.6))){a.car.speed=0;continue;}
    const speed=target.targetSpeedMps||1;a.car.x+=dx/dist*speed*dt;a.car.y+=dy/dist*speed*dt;a.car.headingDeg=(deg(Math.atan2(dx,dy))+360)%360;a.car.speed=speed;
    if(a.kind==='animal'&&distPlayer<2.5){const awayX=a.car.x-this.car.x,awayY=a.car.y-this.car.y,away=Math.hypot(awayX,awayY)||1;a.car.x+=awayX/away*speed*dt;a.car.y+=awayY/away*speed*dt;}
   }else{
    const v=this.resolveVehicle(a.prefab),goalAngle=Math.atan2(dx,dy)+(target.gear==='R'?Math.PI:0),err=angleDiff(goalAngle,rad(a.car.headingDeg));
    const direction=target.gear==='R'?-1:1;
    if(a.car.gear!==target.gear){a.car.speed=0;a.car.vx=0;a.car.vy=0;a.car.gear=target.gear;}
    const ahead=dx*(this.car.x-a.car.x)+dy*(this.car.y-a.car.y)>0;
    const cautious=a.behavior!=='distracted-reverse'&&distPlayer<6&&ahead;
    const targetSpeed=Math.min(target.targetSpeedMps||1.4,Math.abs(err)>1?1.2:2.3);
    const prev={...a.car};stepVehicle(a.car,v,{analogSteer:true,steer:clamp(err*direction*2,-1,1),throttle:Math.abs(a.car.speed)<targetSpeed?.4:0,brake:cautious?1:Math.abs(a.car.speed)>targetSpeed?.3:0},dt,this.scene.surfaces);
    const protectStoppedPlayer=Math.abs(this.car.speed)<.15||a.behavior!=='distracted-reverse';
    const playerBlocked=protectStoppedPlayer&&overlap(footprint(a.car,v),footprint(this.car,this.vehicle),.65);
    const trafficBlocked=this.actors.some(other=>other!==a&&!other.removed&&other.kind==='driver'&&overlap(footprint(a.car,v),footprint(other.car,this.resolveVehicle(other.prefab)),.18));
    if(hits(a.car,v,this.scene.objects)||playerBlocked||trafficBlocked){a.car={...prev,speed:0,vx:0,vy:0};}
   }
   a.car.z=groundHeight(a.car,this.scene.surfaces);
   if(distPlayer<12&&Math.abs(this.car.speed)<.2&&!this.yielded.includes(a.id)&&this.potentialConflict(a)){
    this.yieldTimes[a.id]=(this.yieldTimes[a.id]||0)+dt;
    if(this.yieldTimes[a.id]>(a.kind==='animal'?.5:2)&&a.car.speed>.1){const points=a.kind==='animal'?25:50;this.yielded.push(a.id);this.stats.yieldPoints+=points;this.event('Good call. You gave them room. +'+points+' patience','good');}
   }
  }
 }
 incident(id,speed,pedestrian=false){
  if(this.time-(this.contacts[id]??-100)<1.2)return;this.contacts[id]=this.time;this.stats.contacts++;
  const severity=20+speed*speed*12;this.stats.damagePoints+=severity;this.car.damage+=severity/10;
  this.lastProgress=this.time;
  if(pedestrian){if(this.difficulty==='relaxed'){this.event('Close call! The pedestrian moved clear. Stop and look around.','warning');}else{this.failure={kind:'run',title:'People first',text:'A pedestrian was struck. This run ends here. Try again with more room to react.'};}}
  else if(this.difficulty!=='relaxed'&&(speed>4||this.car.damage>100)){this.failure={kind:'run',title:'That was a hard stop',text:'The vehicle cannot continue. Start a fresh run and approach more slowly.'};}
  else if(this.difficulty!=='relaxed'&&(speed>2.3||this.car.damage>50)){this.failure={kind:'stage',title:'Time to reset',text:'The vehicle needs attention. Restart this stage; your previous stages are safe.'};}
  else this.event(this.difficulty==='relaxed'?'A little bump. Back up and try a new angle.':'Contact recorded. Repair cost will affect your score.','warning');
 }
 step(input,dt){
  if(this.finished||this.failure)return;
  this.time+=dt;this.triggers();this.updateActors(dt);
  const prev={...this.car};stepVehicle(this.car,this.vehicle,input,dt,this.scene.surfaces);
  if(!this.car.parkingBrake&&this.car.gear!=='P'&&this.scene.environment.weather==='storm'){const wind=this.scene.environment.windMps,wa=rad(this.scene.environment.windHeadingDeg);this.car.vx+=Math.sin(wa)*wind*wind*.0001*dt*1500/this.vehicle.massKg;}
  const b=this.scene.bounds,fp=footprint(this.car,this.vehicle);let collision=hits(this.car,this.vehicle,this.scene.objects),person=false;
  if(this.car.x<b.minX+2||this.car.x>b.maxX-2||this.car.y<b.minY+2||this.car.y>b.maxY-2)collision={id:'boundary'};
  for(const a of this.actors){if(a.removed)continue;const v=a.kind==='driver'?this.resolveVehicle(a.prefab):{widthM:.65,lengthM:.65};
   if(a.kind==='animal'){
    if(Math.abs(this.car.speed)>1.2&&overlap(fp,footprint(a.car,v),.8)&&!this.contacts['animal-'+a.id]){this.contacts['animal-'+a.id]=this.time;this.stats.violationPoints+=this.difficulty==='relaxed'?0:15;this.event('Squirrel! Slow down and leave it a way out.','warning');}
    continue;
   }
   if(overlap(fp,footprint(a.car,v))){collision={id:a.id};person=a.kind==='pedestrian';if(person&&this.difficulty==='relaxed'){const dx=a.car.x-this.car.x,dy=a.car.y-this.car.y,l=Math.hypot(dx,dy)||1;a.car.x+=dx/l*2;a.car.y+=dy/l*2;}break;}
   if(this.difficulty==='expert'&&Math.abs(this.car.speed)>1.2&&overlap(fp,footprint(a.car,v),.7)&&this.time-(this.contacts['near-'+a.id]??-100)>5){this.contacts['near-'+a.id]=this.time;this.stats.violationPoints+=30;this.event('Too close to a moving road user. −30','warning');}
  }
  if(collision){const speed=Math.max(Math.abs(prev.speed),Math.abs(this.car.speed));this.car={...prev,speed:0,vx:0,vy:0};this.incident(collision.id,speed,person);}
  const weather=this.scene.environment.weather,limit=['fog','ice','storm','snow'].includes(weather)?2.5:4.2;
  if(Math.abs(this.car.speed)>limit&&this.time-(this.lastSpeedPenalty||0)>4){this.lastSpeedPenalty=this.time;this.stats.violationPoints+=15;this.event('Slow down for these conditions. −15','warning');}
  const o=this.objective();if(!o)return;
  let success=false;
  if(o.type==='park'){
    for(const id of o.spaceIds){const sp=this.scene.spaces.find(x=>x.id===id);if(!sp)continue;
      const tolerance=this.difficulty==='relaxed'?Math.max(o.headingToleranceDeg,15):this.difficulty==='expert'?Math.max(4,o.headingToleranceDeg-3-(this.tier||0)):o.headingToleranceDeg;
      if(parked(this.car,this.vehicle,sp,{...o,headingToleranceDeg:tolerance})){success=true;this.stats.placement=clamp(1-Math.hypot(this.car.x-sp.rect.x,this.car.y-sp.rect.y)/3,0,1);break;}
    }
  }else if(o.type==='reach-zone')success=contains(o.zone,this.car)&&Math.abs(this.car.speed)<=o.maxSpeedMps;
  else if(o.type==='yield')success=this.yielded.includes(o.actorId);
  this.hold=success?this.hold+dt:0;
  if(this.hold>=(o.holdSeconds||o.minYieldSeconds||.1)){this.index++;this.hold=0;this.lastProgress=this.time;this.event('Nicely done.','good');if(this.index>=this.scene.objectives.length)this.finished=true;}
 }
}
