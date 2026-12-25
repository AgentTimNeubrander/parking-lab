const definitions = [
  ['family-sedan','Silverline','Family sedan','sedan','#b7c7cb',4.88,1.84,1.45,2.82,1,1.02],
  ['family-suv','Evergreen','Three-row SUV','large-suv','#315f50',4.98,1.98,1.78,2.90,1.25,1.12],
  ['sedan-alt','Sunbeam','Everyday sedan','sedan','#dbac60',4.65,1.80,1.46,2.70,.85,1.0],
  ['midsize-suv','Trailhead','Midsize SUV','midsize-suv','#a1b09b',4.65,1.90,1.72,2.75,1.1,1.06],
  ['large-truck','Long Haul','Long-bed pickup','large-truck','#e5c572',6.05,2.12,1.91,3.75,1.2,1.30],
  ['microcar','Pocket Rocket','Small car, big personality','micro','#e76f50',3.15,1.62,1.51,2.12,.8,.96],
  ['offroader','Weekend','Boxy trail companion','offroad','#a5b64d',4.25,1.90,1.85,2.45,1.15,1.06],
  ['supercar','Stratos','Wide, low, very expensive','supercar','#ffb431',4.65,2.08,1.14,2.70,3,1.18],
  ['angular-pickup','Polygon','Angular electric pickup','large-truck','#8c9eaa',5.70,2.15,1.79,3.63,2.1,1.25],
  ['hatchback','Little Sprout','Friendly city hatch','hatchback','#71a7a3',3.85,1.73,1.48,2.48,.75,1],
  ['van','Parcel','Delivery van','van','#e5dfcd',5.95,2.07,2.54,3.67,1.2,1.25],
  ['minivan','Field Trip','Room for everyone','minivan','#8c83b8',5.12,1.99,1.78,3.00,1.1,1.15],
  ['sports','Sunday','Classic sports coupe','sports','#bd584a',4.42,1.83,1.28,2.57,1.8,1.08],
  ['limousine','The Occasion','A very long entrance','limousine','#292e38',7.2,1.92,1.5,4.9,2.4,1.30],
  ['pickup','Day Job','Short-bed pickup','pickup','#7393a0',5.30,2,1.82,3.2,1.05,1.17],
  ['luxury','Executive','Luxury SUV','large-suv','#403b49',5.2,2.08,1.87,3.10,2.6,1.20],
  ['ians-whip',"Ian's Whip",'Red Civic-inspired sport hatch','hatchback','#c92332',4.52,1.80,1.43,2.70,1.05,1.04]
];
export const vehicles=definitions.map(([slug,name,subtitle,cls,color,lengthM,widthM,heightM,wheelbaseM,repairCostFactor,challenge])=>({
  id:`builtin:${slug}`,name,subtitle,class:cls,color,lengthM,widthM,heightM,wheelbaseM,trackM:widthM-.24,
  frontOverhangM:(lengthM-wheelbaseM)*.53,rearOverhangM:(lengthM-wheelbaseM)*.47,
  massKg:cls==='micro'?1000:lengthM*370,maxSteerDeg:35,steeringRateDegPerSec:40,maxForwardMps:9,maxReverseMps:3.5,creepMps:1,accelMps2:2.4,brakeMps2:6,tractionScale:1,
  repairCostFactor,challenge,equipment:{backupCamera:true,parkingSensors:true},
  appearance:{style:slug==='angular-pickup'?'angular':cls==='micro'?'hatch':cls==='offroad'?'offroad':['pickup','large-truck'].includes(cls)?'pickup':cls==='van'?'van':['sports','supercar'].includes(cls)?'sport':cls==='limousine'?'limousine':cls.includes('suv')||cls==='minivan'?'suv':cls==='hatchback'?'hatch':'sedan',twoTone:['microcar','offroader'].includes(slug),wheelRadius:cls==='offroad'?.42:cls.includes('truck')||cls==='pickup'?.40:['sports','supercar'].includes(cls)?.32:.35,roofRack:['offroader','family-suv'].includes(slug),spoiler:cls==='supercar'}
}));
export const getVehicle=id=>vehicles.find(v=>v.id===id)||vehicles[0];
Object.assign(getVehicle('builtin:ians-whip').appearance,{style:'fastback',blackWheels:true,roofSpoiler:true,boomerangLights:true});
export const profiles={'dry-asphalt':.95,'wet-asphalt':.65,'packed-snow':.32,ice:.12,gravel:.55};
export const environment=(weather='clear',lighting='day')=>({weather,lighting,intensity:weather==='clear'?0:.65,windMps:weather==='storm'?18:0,windHeadingDeg:70,visibilityM:weather==='fog'?30:weather==='storm'?45:180});
export const pose=(x,y,headingDeg=0)=>({x,y,z:0,headingDeg});
export const rect=(x,y,width,length,headingDeg=0)=>({x,y,width,length,headingDeg});
const obj=(id,prefab,x,y,width,length,heading=0)=>{const v=prefab.startsWith('builtin:')?getVehicle(prefab):null;return {id,prefab,pose:pose(x,y,heading),widthM:v?.widthM||width,lengthM:v?.lengthM||length,heightM:v?.heightM||(prefab==='pillar'?3:prefab==='cone'?.65:1.5),solid:true};};
const space=(id,x,y,width=3.3,length=7,heading=0,kind='perpendicular')=>({id,rect:rect(x,y,width,length,heading),kind,acceptedHeadingsDeg:[heading,(heading+180)%360],headingToleranceDeg:12});
const park=(ids)=>({id:'park',type:'park',label:'Park in a highlighted space',spaceIds:ids,headingToleranceDeg:12,marginM:.08,maxSpeedMps:.08,holdSeconds:1.2,requireSecured:true});
function makeScenario(id,title,briefing,type='bay',variant=0){
  const s={id,title,briefing,tags:[type],bounds:{minX:-28,minY:-25,maxX:28,maxY:29},spawn:{pose:pose(-9,-10,0),defaultVehicleId:'builtin:family-sedan'},environment:environment(),surfaces:[{id:'ground',rect:rect(0,2,56,54),elevationM:0,gradeX:0,gradeY:0,profile:'dry-asphalt',priority:0}],objects:[],spaces:[],routes:[],actors:[],objectives:[],triggers:[]};
  if(type==='driveway'){
    s.spawn.pose=pose(0,-10);s.spaces=[space('target',0,7,4.4,9,0,'driveway')];
    s.objects=[{...obj('home','building',0,21,15,8),heightM:5,color:'#c6b39b'},obj('planter-l','box',-5,5,1.2,3),obj('planter-r','box',5,5,1.2,3)];
  }else if(type==='parallel'){
    s.spawn.pose=pose(-1,4,0);s.spaces=[space('target',5,3,3.7,10,0,'parallel')];
    s.objects=[obj('front','builtin:sedan-alt',5,12,1.8,4.65),obj('back','builtin:family-suv',5,-6,1.98,4.98),{...obj('curb','curb',7.5,2,0.25,35),heightM:.15}];
  }else{
    const goal=variant%3;
    for(let i=0;i<7;i++){
      const x=(i-3)*4.2;
      const sp=space('bay-'+i,x,8,3.7,8.4,type==='angled'?25:0,type==='angled'?'angled':'perpendicular');s.spaces.push(sp);
      if(i!==goal+2 && !(type==='choice'&&i===5))s.objects.push(obj('parked-'+i,'builtin:'+['microcar','van','sports','family-suv','angular-pickup','sedan-alt','offroader'][(i+variant)%7],x,8,1.9,4.9,type==='angled'?25:0));
    }
    s.spawn.pose=pose(-12,-7,90);
    if(type==='reverse'){s.spaces[goal+2].acceptedHeadingsDeg=[180];}
    if(type==='pillar')s.objects.push({...obj('column','pillar',s.spaces[goal+2].rect.x+2.45,4,0.65,.65),heightM:3});
    if(type==='crowded'){
      // Keep the entry fully between traffic lanes, including long garage vehicles.
      s.spaces.push(space('too-small',20,8,2.5,4.8));s.spawn.pose=pose(-15,-10,90);
      for(let i=0;i<5;i++)s.objects.push(obj('south-'+i,'builtin:sedan-alt',(i-2)*5,-18,1.8,4.65));
    }
  }
  const occupied=s.objects.filter(o=>o.prefab.startsWith('builtin:')).map(o=>o.pose);
  const targets=s.spaces.filter(sp=>!occupied.some(p=>Math.hypot(p.x-sp.rect.x,p.y-sp.rect.y)<1)&&sp.id!=='too-small').map(x=>x.id);
  s.objectives=[park(targets)];
  s.hints=[{id:'approach',objectiveId:'park',text:type==='parallel'?'Try pulling alongside the front car, then reverse. Watch where your rear wheels travel.':'Give yourself room to turn. Small corrections are part of a good park.',minIdleSeconds:18,minFailedAttempts:0,overlay:'wheels'}];
  return s;
}
function traffic(s,{pedestrians=0,drivers=0,reverse=false}={}){
  for(let i=0;i<pedestrians;i++){
    const id='shopper-'+i,routeId='walk-'+i;
    s.routes.push({id:routeId,loop:true,waypoints:[{pose:pose(-18,-1-i*3,90),targetSpeedMps:1.1,gear:'D',waitSeconds:3},{pose:pose(18,-1-i*3,270),targetSpeedMps:1.1,gear:'D',waitSeconds:5}]});
    s.actors.push({id,kind:'pedestrian',prefab:i%2?'pedestrian-cart':'pedestrian',pose:pose(-18,-1-i*3,90),routeId,initialState:'following-route',behavior:'crossing'});
  }
  for(let i=0;i<drivers;i++){
    const id='driver-'+i,routeId='drive-'+i;
    const x=24+i*14,y=-13.5;
    // Through traffic uses a separate one-way lane; backing cars have room to merge.
    s.routes.push({id:routeId,loop:false,waypoints:[{pose:pose(x,y,270),targetSpeedMps:0,gear:'D',waitSeconds:1},{pose:pose(-35,y,270),targetSpeedMps:1.6,gear:'D',waitSeconds:0}]});
    s.actors.push({id,kind:'driver',prefab:'builtin:sedan-alt',pose:pose(x,y,270),routeId,initialState:'following-route',behavior:'courteous'});
    s.triggers.push({id:id+'-exit',when:{type:'actor-route-complete',actorId:id},actions:[{type:'despawn',actorId:id,exitZone:rect(-36,y,12,8)}],once:true});
  }
  if(reverse){
    s.routes.push({id:'opposite-exit',loop:false,waypoints:[{pose:pose(3,-15,180),targetSpeedMps:0,gear:'R',waitSeconds:4},{pose:pose(3,-5,180),targetSpeedMps:1.1,gear:'R',waitSeconds:3},{pose:pose(16,-5,90),targetSpeedMps:1.6,gear:'D',waitSeconds:0}]});
    s.actors.push({id:'opposite-driver',kind:'driver',prefab:'builtin:family-suv',pose:pose(3,-15,180),routeId:'opposite-exit',initialState:'following-route',behavior:'distracted-reverse'});
  }
  return s;
}
const briefs=[
 ['home','Home Sweet Driveway','A little space to get comfortable. Pull in, stop, select P and set the parking brake.','driveway'],
 ['pick','Pick Your Spot','Take the space that gives you room. There is more than one good answer.','choice'],
 ['expensive','Between Two Expensive Things','A quiet street. A generous gap. Find the arc, then straighten up.','parallel'],
 ['errand','Just One Quick Errand','Follow the angle of the bays and ease into a free space.','angled'],
 ['back','Back It Up','Set up your approach, then reverse into the highlighted bay.','reverse'],
 ['cart','Cart Before the Car','The shoppers have right of way. Let the aisle clear before your turn.','bay'],
 ['opposite','The Other Reverse Gear','Someone opposite is backing out. Leave them room and wait for your opening.','bay'],
 ['school','School-Run Shuffle','Slow down, look around, and find a space among the pickup traffic.','choice'],
 ['rain','Rain Check','A rainy evening calls for a lighter touch. Your camera is there to help.','bay'],
 ['last-stop','One Last Stop','Find a suitable space, secure the car, then leave through the marked exit.','crowded'],
 ['truck','Big Truck, Small Favor','Get to know your longer wheelbase. Leave room for the front to swing.','bay'],
 ['last-spot','The Last Spot','Choose a gap your whole truck can use, not just its wheels.','choice'],
 ['costco','Costco Parking Lot Survival','The tiny car got a tiny space. Your truck needs a bigger opening. Stay patient.','crowded'],
 ['parallel','Parallel Universe','A longer vehicle needs a different setup. Take your time and correct as needed.','parallel'],
 ['pillar','Mind the Pillar','The column is closer than it looks. Use your mirrors and reverse camera.','pillar'],
 ['slope','Uphill Battle','Control your speed on the slope and secure the vehicle before you finish.','driveway'],
 ['night','Midnight Snack Run','Use the light you have. Watch for people crossing the aisle.','bay'],
 ['fog','Foggy Bottom Lot','You cannot see far, so leave yourself time to react.','bay'],
 ['snow','Snow Place Like Home','Snow changes how quickly you stop. Keep your inputs gentle.','choice'],
 ['ice','Ice to Meet You','The pale patch is slippery. Brake early and turn smoothly.','bay'],
 ['leaving','Everybody’s Leaving','The lot is waking up. Let reversing drivers clear your path.','crowded'],
 ['hurricane','Hurricane? I Hardly Parked Her','A closed-course storm challenge. Find shelter, avoid the debris, and park.','bay']
];
export const scenarios=briefs.map(([id,title,briefing,type],i)=>makeScenario(id,title,briefing,type,i));
for(const id of ['cart','school','last-stop','costco','night','leaving'])traffic(scenarios.find(s=>s.id===id),{pedestrians:id==='costco'?3:1,drivers:['costco','leaving','last-stop'].includes(id)?2:0});
traffic(scenarios.find(s=>s.id==='opposite'),{reverse:true});
traffic(scenarios.find(s=>s.id==='leaving'),{reverse:true});
for(const id of ['rain','night','fog','snow','ice','hurricane']){
 const s=scenarios.find(s=>s.id===id);s.environment=environment(id==='hurricane'?'storm':id==='night'?'clear':id,id==='night'?'night':id==='rain'?'dusk':'day');
 if(id==='rain'||id==='hurricane')s.surfaces[0].profile='wet-asphalt';if(id==='snow')s.surfaces[0].profile='packed-snow';
 if(id==='ice')s.surfaces.push({id:'ice-patch',rect:rect(0,-2,14,5),elevationM:0,gradeX:0,gradeY:0,profile:'ice',priority:1});
}
scenarios.find(s=>s.id==='slope').surfaces[0].gradeY=.06;
scenarios.find(s=>s.id==='last-stop').objectives.push({id:'depart',type:'reach-zone',label:'Leave through the marked exit',zone:rect(20,-9,7,9),maxSpeedMps:3,holdSeconds:.3});
scenarios.find(s=>s.id==='hurricane').objects.push(obj('debris','barrier',-3,-3,2,1.1,25),obj('debris2','cone',12,-1,.7,.7));
// A small, reactive hazard: these squirrels wait until the player approaches the aisle.
for(const sceneId of ['pick','snow']){
 const s=scenarios.find(s=>s.id===sceneId),id='aisle-squirrel',routeId='squirrel-dash';
 s.actors.push({id,kind:'animal',prefab:'squirrel',pose:pose(-3,-1,180),routeId,initialState:'waiting',behavior:'darting'});
 s.routes.push({id:routeId,loop:false,waypoints:[{pose:pose(-3,-1,180),targetSpeedMps:0,gear:'D',waitSeconds:.15},{pose:pose(-3,-8,180),targetSpeedMps:3.6,gear:'D',waitSeconds:.2},{pose:pose(-1,-15,165),targetSpeedMps:4,gear:'D',waitSeconds:0}]});
 s.triggers.push({id:'squirrel-approach',when:{type:'player-entered',zone:rect(-8,-7,6,5)},actions:[{type:'start-route',actorId:id,routeId}],once:true});
}
// The small opening appears first; the pickup-sized bay becomes available later.
{
 const s=scenarios.find(s=>s.id==='costco'),large=s.spaces.find(sp=>sp.id===s.objectives[0].spaceIds[0]);
 for(const [id,sp,vehicle,delay]of[['tiny-departure',s.spaces.find(sp=>sp.id==='too-small'),'builtin:sports',4],['suitable-departure',large,'builtin:family-suv',30]]){
  const routeId=id+'-route';
  s.actors.push({id,kind:'driver',prefab:vehicle,pose:pose(sp.rect.x,sp.rect.y,0),routeId,initialState:'waiting',behavior:'courteous',initialSpaceId:sp.id});sp.initialOccupantActorId=id;
  s.routes.push({id:routeId,loop:false,waypoints:[{pose:pose(sp.rect.x,sp.rect.y,0),targetSpeedMps:0,gear:'R',waitSeconds:0},{pose:pose(sp.rect.x,-11,0),targetSpeedMps:1.15,gear:'R',waitSeconds:2},{pose:pose(35,-8,90),targetSpeedMps:1.6,gear:'D',waitSeconds:0}]});
  s.triggers.push({id:id+'-start',when:{type:'elapsed',seconds:delay},actions:[{type:'start-route',actorId:id,routeId}],once:true});
  s.triggers.push({id:id+'-exit',when:{type:'actor-route-complete',actorId:id},actions:[{type:'despawn',actorId:id,exitZone:rect(36,-8,14,20)}],once:true});
 }
}
export const campaigns=[
 {id:'around-the-block',title:'Around the Block',subtitle:'Small steps. Big confidence.',description:'A driveway, a choice, and your first parallel park.',icon:'01',color:'#d2b55b',defaultVehicleId:'builtin:family-sedan',stages:scenarios.slice(0,3).map(s=>({id:s.id,scenarioId:s.id}))},
 {id:'everyday-errands',title:'Everyday Errands',subtitle:'Life happens in parking lots.',description:'Seven stops through the wonderfully ordinary.',icon:'02',color:'#9db7a3',defaultVehicleId:'builtin:family-suv',stages:scenarios.slice(3,10).map(s=>({id:s.id,scenarioId:s.id}))},
 {id:'parking-adventure',title:'Parking Adventure',subtitle:'A bigger car. A bigger adventure.',description:'Busy lots, wild weather, and a very long pickup.',icon:'03',color:'#c59075',defaultVehicleId:'builtin:large-truck',stages:scenarios.slice(10).map(s=>({id:s.id,scenarioId:s.id}))}
].map(c=>({...c,progressionRevision:1,alternativeVehicles:[{vehicleId:'builtin:sedan-alt'},{vehicleId:'builtin:midsize-suv'},{vehicleId:c.defaultVehicleId==='builtin:large-truck'?'builtin:angular-pickup':'builtin:large-truck'}],specialtyPool:['builtin:microcar','builtin:offroader','builtin:supercar','builtin:limousine'],cardPool:[]}));
export const builtinPack={format:'parking-lab-content',schemaVersion:'1.0.0',packId:'parking-lab.builtin',contentVersion:'1.1.0',title:'Parking Lab',vehicles:[],cards:[],scenarios,campaigns};
