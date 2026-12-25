import {clamp,rad,deg,localPoint,contains,footprint,overlap,corners} from './math.js';
import {profiles} from './catalog.js';
export function initialState(pose){return {...pose,speed:0,steer:0,vx:0,vy:0,gear:'P',parkingBrake:true,damage:0};}
export function surfaceAt(s,surfaces){return surfaces.filter(x=>contains(x.rect,s)).sort((a,b)=>b.priority-a.priority)[0]||{profile:'dry-asphalt',gradeX:0,gradeY:0,elevationM:0,rect:{x:0,y:0}};}
export function groundHeight(p,surfaces){const q=surfaceAt(p,surfaces);return q.elevationM+q.gradeX*(p.x-q.rect.x)+q.gradeY*(p.y-q.rect.y);}
export function shift(s,gear){if(Math.abs(s.speed)>.15)return false;s.gear=gear;return true;}
export function stepVehicle(s,v,input,dt,surfaces){
  const sf=surfaceAt(s,surfaces),mu=(profiles[sf.profile]||.95)*v.tractionScale;
  const steerInput=clamp(input.steer||0,-1,1);
  if(input.analogSteer)s.steer+=clamp(steerInput*rad(v.maxSteerDeg)-s.steer,-rad(v.steeringRateDegPerSec)*dt,rad(v.steeringRateDegPerSec)*dt);
  else if(steerInput)s.steer+=steerInput*rad(v.steeringRateDegPerSec)*dt;
  else if(s.speed>1.5)s.steer*=Math.exp(-.22*s.speed*dt);
  s.steer=clamp(s.steer,-rad(v.maxSteerDeg),rad(v.maxSteerDeg));
  if(s.gear==='P'||s.parkingBrake){s.speed=0;s.vx=0;s.vy=0;return;}
  const dir=s.gear==='R'?-1:1,throttle=clamp(input.throttle||0,0,1),brake=clamp(input.brake||0,0,1);
  let accel=throttle*v.accelMps2*dir;
  if(!throttle&&!brake&&Math.abs(s.speed)<v.creepMps)accel+=(dir*v.creepMps-s.speed)*1.3;
  const a=rad(s.headingDeg);accel-=9.81*(sf.gradeX*Math.sin(a)+sf.gradeY*Math.cos(a));
  const drag=.11*Math.abs(s.speed);
  const brakeDelta=(brake*Math.min(v.brakeMps2,mu*9.81)+drag)*dt;
  s.speed=clamp(s.speed+accel*dt,-v.maxReverseMps,v.maxForwardMps);
  s.speed=Math.sign(s.speed)*Math.max(0,Math.abs(s.speed)-brakeDelta);
  if(brake>.1&&Math.abs(s.speed)<.001){s.vx=0;s.vy=0;}
  const rearOffset=v.lengthM/2-v.rearOverhangM;
  let rear=localPoint(s,0,-rearOffset);
  const desiredYaw=s.speed*Math.tan(s.steer)/v.wheelbaseM;
  const yaw=clamp(desiredYaw,-mu*9.81/Math.max(Math.abs(s.speed),.5),mu*9.81/Math.max(Math.abs(s.speed),.5));
  const nextA=a+yaw*dt;
  const response=clamp(mu*12*dt,0,1);
  s.vx+=(s.speed*Math.sin((a+nextA)/2)-s.vx)*response;
  s.vy+=(s.speed*Math.cos((a+nextA)/2)-s.vy)*response;
  rear.x+=s.vx*dt;rear.y+=s.vy*dt;
  s.headingDeg=(deg(nextA)+360)%360;s.x=rear.x+rearOffset*Math.sin(nextA);s.y=rear.y+rearOffset*Math.cos(nextA);
  s.z=groundHeight(s,surfaces);
}
export function hits(s,v,objects){return objects.find(o=>o.solid&&overlap(footprint(s,v),{...o.pose,width:o.widthM,length:o.lengthM}));}
export function parked(s,v,space,objective){return Math.abs(s.speed)<=objective.maxSpeedMps && (!objective.requireSecured||(s.gear==='P'&&s.parkingBrake)) && corners(footprint(s,v)).every(p=>contains(space.rect,p,objective.marginM)) && space.acceptedHeadingsDeg.some(h=>Math.abs(((s.headingDeg-h+540)%360)-180)<=Math.min(space.headingToleranceDeg,objective.headingToleranceDeg));}
export function predictPath(s,v,surfaces,seconds=5){const ghost={...s,gear:s.gear==='R'?'R':'D',parkingBrake:false,speed:s.gear==='R'?-1.2:1.2},out=[];for(let i=0;i<seconds*30;i++){stepVehicle(ghost,v,{throttle:0},1/30,surfaces);if(i%5===0)out.push({...ghost});}return out;}
