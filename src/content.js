import Ajv from 'ajv';
import {vehicles,getVehicle} from './catalog.js';
import {clone,overlap} from './math.js';
const str={type:'string',minLength:1,maxLength:2000},num={type:'number'},positive={type:'number',exclusiveMinimum:0},angle={type:'number',minimum:0,maximum:360};
const obj=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const arr=(items,maxItems=1000)=>({type:'array',items,maxItems});
const opt=(base,properties)=>({...base,properties:{...base.properties,...properties}});
const ext={extensions:{type:'object'}};
const pose=obj({x:num,y:num,z:num,headingDeg:angle});
const rect=obj({x:num,y:num,width:positive,length:positive,headingDeg:angle});
const env=obj({lighting:{enum:['day','dusk','night']},weather:{enum:['clear','rain','fog','snow','ice','storm']},intensity:{type:'number',minimum:0,maximum:1},windMps:{type:'number',minimum:0,maximum:30},windHeadingDeg:angle,visibilityM:positive});
const surface=opt(obj({id:str,rect,elevationM:num,gradeX:{type:'number',minimum:-.15,maximum:.15},gradeY:{type:'number',minimum:-.15,maximum:.15},profile:{enum:['dry-asphalt','wet-asphalt','packed-snow','ice','gravel']},priority:{type:'integer'}}),ext);
const object=opt(obj({id:str,prefab:str,pose,widthM:positive,lengthM:positive,heightM:positive,solid:{type:'boolean'}}),{color:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},...ext});
const space=opt(obj({id:str,rect,kind:{enum:['driveway','perpendicular','angled','parallel']},acceptedHeadingsDeg:{...arr(angle,8),minItems:1},headingToleranceDeg:positive}),{initialOccupantActorId:str,...ext});
const route=opt(obj({id:str,waypoints:{...arr(obj({pose,targetSpeedMps:{type:'number',minimum:0,maximum:12},gear:{enum:['D','R']},waitSeconds:{type:'number',minimum:0,maximum:300}}),2000),minItems:2},loop:{type:'boolean'}}),ext);
const actor=opt(obj({id:str,kind:{enum:['driver','pedestrian','animal']},prefab:str,pose,initialState:{enum:['parked','waiting','following-route']},behavior:{enum:['courteous','cautious','distracted-reverse','crossing','darting']}}),{routeId:str,initialSpaceId:str,...ext});
const objective={oneOf:[
 opt(obj({id:str,type:{const:'park'},label:str,spaceIds:{...arr(str),minItems:1},headingToleranceDeg:positive,marginM:{type:'number',minimum:0,maximum:1},maxSpeedMps:{type:'number',minimum:0,maximum:1},holdSeconds:positive,requireSecured:{type:'boolean'}}),ext),
 opt(obj({id:str,type:{const:'reach-zone'},label:str,zone:rect,maxSpeedMps:positive,holdSeconds:positive}),ext),
 opt(obj({id:str,type:{const:'yield'},label:str,eventId:str,actorId:str,zone:rect,maxPlayerSpeedMps:positive,minYieldSeconds:positive}),ext)
]};
const condition={oneOf:[obj({type:{const:'elapsed'},seconds:{type:'number',minimum:0}}),obj({type:{const:'player-entered'},zone:rect}),obj({type:{const:'objective-complete'},objectiveId:str}),obj({type:{const:'actor-route-complete'},actorId:str}),obj({type:{const:'all'},conditions:{...arr({$ref:'#/definitions/condition'},20),minItems:1}})]};
const action={oneOf:[obj({type:{const:'start-route'},actorId:str,routeId:str}),obj({type:{const:'wait'},actorId:str}),obj({type:{const:'despawn'},actorId:str,exitZone:rect}),obj({type:{const:'set-environment'},environment:env,transitionSeconds:positive}),obj({type:{const:'show-cue'},text:str})]};
const trigger=opt(obj({id:str,when:{$ref:'#/definitions/condition'},actions:arr(action,20),once:{const:true}}),ext);
const patch=obj({environment:env,spawnPose:pose,spaces:arr(space),actors:arr(actor,56),routes:arr(route),triggers:arr(trigger,200)},[]);
const overrides=keys=>obj(Object.fromEntries(keys.map(k=>[k,patch])),[]);
const scenario=opt(obj({id:str,title:str,briefing:str,bounds:obj({minX:num,minY:num,maxX:num,maxY:num}),spawn:obj({pose,defaultVehicleId:str}),environment:env,surfaces:arr(surface),objects:arr(object),spaces:arr(space),routes:arr(route),actors:arr(actor,56),objectives:{...arr(objective),minItems:1},triggers:arr(trigger,200)}),{description:str,tags:arr(str),requiredVehicleClass:str,difficultyOverrides:overrides(['relaxed','standard','expert']),prestigeOverrides:overrides(['1','2','3']),trafficVariants:overrides(['quiet','normal','busy']),scoring:obj({completionPoints:{type:'integer',minimum:100,maximum:2000},safetyCap:{type:'integer',minimum:0,maximum:500},placementCap:{type:'integer',minimum:0,maximum:250},conditionFactor:{type:'number',minimum:1,maximum:1.5}}),hints:arr(obj({id:str,objectiveId:str,text:str,minIdleSeconds:{type:'number',minimum:0},minFailedAttempts:{type:'integer',minimum:0},overlay:{enum:['none','wheels','swept-path']}})),...ext});
const effects={oneOf:[obj({type:{const:'environment'},environment:env}),obj({type:{const:'condition-factor'},factor:{type:'number',minimum:1,maximum:1.25}}),obj({type:{const:'repair-factor'},factor:{type:'number',minimum:.5,maximum:1.5}}),obj({type:{const:'offer-vehicle'},vehicleId:str,slot:{enum:['default','specialty']}}),obj({type:{const:'traffic-profile'},profile:{enum:['quiet','normal','busy']}}),obj({type:{const:'retry-credit'},count:{type:'integer',minimum:1,maximum:2}})]};
const selector={oneOf:[obj({vehicleId:str}),obj({class:str})]};
export const schema={$schema:'http://json-schema.org/draft-07/schema#',...opt(obj({format:{const:'parking-lab-content'},schemaVersion:{const:'1.0.0'},packId:{type:'string',pattern:'^[a-z0-9][a-z0-9._-]{0,95}$'},contentVersion:{type:'string',pattern:'^\\d+\\.\\d+\\.\\d+$'},title:str,vehicles:arr(opt(obj({id:str,name:str,baseVehicleId:str}),{color:str,class:str,dimensions:obj(Object.fromEntries(['lengthM','widthM','heightM','wheelbaseM','trackM','frontOverhangM','rearOverhangM'].map(k=>[k,positive]))),dynamics:obj(Object.fromEntries(['massKg','maxSteerDeg','steeringRateDegPerSec','maxForwardMps','maxReverseMps','creepMps','accelMps2','brakeMps2','tractionScale'].map(k=>[k,positive])),[]),equipment:obj({backupCamera:{type:'boolean'},parkingSensors:{type:'boolean'}},[]),repairCostFactor:{type:'number',minimum:.75,maximum:3},...ext}),50),cards:arr(opt(obj({id:str,title:str,description:str,category:{enum:['benefit','tradeoff','challenge']},duration:{enum:['next-stage','run','vehicle-replacement']},effects:arr(effects,10)}),{allowedDifficulties:arr({enum:['relaxed','standard','expert']},3),requiresTags:arr(str),...ext}),200),scenarios:arr(scenario,100),campaigns:arr(opt(obj({id:str,title:str,description:str,progressionRevision:{type:'integer',minimum:1},defaultVehicleId:str,alternativeVehicles:{...arr(selector,3),minItems:3},specialtyPool:{...arr(str,50),minItems:1,uniqueItems:true},stages:{...arr(obj({id:str,scenarioId:str}),100),minItems:1},cardPool:arr(str)}),{subtitle:str,icon:str,color:str,...ext}),20)}),{description:str,author:str,...ext}),definitions:{condition}};
schema.properties.vehicles.items.properties.appearance=obj({style:{enum:['sedan','hatch','suv','pickup','van','sport','offroad','angular','limousine','fastback']},twoTone:{type:'boolean'},wheelRadius:{type:'number',minimum:.2,maximum:.6},roofRack:{type:'boolean'},spoiler:{type:'boolean'},blackWheels:{type:'boolean'},roofSpoiler:{type:'boolean'},boomerangLights:{type:'boolean'}},[]);
const validate=new Ajv({allErrors:true,strict:false}).compile(schema);
export function resolveVehicle(pack,id){const own=pack.vehicles.find(v=>v.id===id);if(!own)return getVehicle(id);const base=clone(getVehicle(own.baseVehicleId));return {...base,...own,...own.dimensions,...own.dynamics,equipment:{...base.equipment,...own.equipment},appearance:{...base.appearance,...own.appearance},id:own.id};}
export function validatePack(pack){
 const errors=[];if(!validate(pack))return validate.errors.slice(0,20).map(e=>`${e.instancePath||'/'}: ${e.message}`);
 const walk=(v,depth=0)=>{if(depth>32)throw Error('Content is nested too deeply.');if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Unsupported property: '+k);walk(x,depth+1);}};
 try{walk(pack);}catch(e){return [e.message];}
 const vid=new Set([...vehicles.map(v=>v.id),...pack.vehicles.map(v=>v.id)]),sid=new Set(pack.scenarios.map(s=>s.id)),cid=new Set(pack.cards.map(c=>c.id));
 for(const key of ['vehicles','scenarios','cards','campaigns'])if(new Set(pack[key].map(x=>x.id)).size!==pack[key].length)errors.push('/'+key+': duplicate IDs');
 if(!pack.scenarios.length)errors.push('/scenarios: at least one scenario is required');
 for(const v of pack.vehicles){if(!vehicles.some(x=>x.id===v.baseVehicleId))errors.push('/vehicles/'+v.id+': unknown base vehicle');if(v.dimensions){const d=v.dimensions;if(Math.abs(d.lengthM-d.wheelbaseM-d.frontOverhangM-d.rearOverhangM)>.01||d.trackM>=d.widthM)errors.push('/vehicles/'+v.id+': inconsistent dimensions');}}
 for(const s of pack.scenarios){
  const at='/scenarios/'+s.id,ids=[...s.surfaces,...s.objects,...s.spaces,...s.routes,...s.actors,...s.objectives,...s.triggers].map(x=>x.id);
  if(new Set(ids).size!==ids.length)errors.push(at+': duplicate scene IDs');
  if(!vid.has(s.spawn.defaultVehicleId))errors.push(at+'/spawn: unknown vehicle');
  if(!s.surfaces.length||s.bounds.minX>=s.bounds.maxX||s.bounds.minY>=s.bounds.maxY)errors.push(at+': invalid ground or bounds');
  const prefabs=new Set(['box','curb','cone','pillar','tree','cart','barrier','building',...vid]);
  for(const o of s.objects)if(!prefabs.has(o.prefab))errors.push(at+'/objects/'+o.id+': unknown prefab');
  for(const a of s.actors){if(a.kind==='driver'&&!vid.has(a.prefab))errors.push(at+'/actors/'+a.id+': unknown vehicle');if(a.kind==='animal'&&a.prefab!=='squirrel')errors.push(at+'/actors/'+a.id+': unknown animal prefab');if(a.kind==='pedestrian'&&!['pedestrian','pedestrian-cart'].includes(a.prefab))errors.push(at+'/actors/'+a.id+': unknown pedestrian prefab');}
  for(const a of s.actors)if(a.routeId&&!s.routes.some(r=>r.id===a.routeId))errors.push(at+'/actors/'+a.id+': unknown route');
  for(const o of s.objectives){if(o.type==='park'&&o.spaceIds.some(id=>!s.spaces.some(sp=>sp.id===id)))errors.push(at+'/objectives/'+o.id+': unknown space');if(o.type==='yield'&&!s.actors.some(a=>a.id===o.actorId))errors.push(at+'/objectives/'+o.id+': unknown actor');}
  for(const h of s.hints||[])if(!s.objectives.some(o=>o.id===h.objectiveId))errors.push(at+'/hints/'+h.id+': unknown objective');
  for(const t of s.triggers)for(const a of t.actions){if(a.actorId&&!s.actors.some(x=>x.id===a.actorId))errors.push(at+'/triggers/'+t.id+': unknown actor');if(a.routeId&&!s.routes.some(x=>x.id===a.routeId))errors.push(at+'/triggers/'+t.id+': unknown route');}
  const checkCondition=(c,depth=0)=>{if(depth>4)errors.push(at+': trigger conditions exceed four levels');if(c.type==='all')c.conditions.forEach(x=>checkCondition(x,depth+1));if(c.objectiveId&&!s.objectives.some(o=>o.id===c.objectiveId))errors.push(at+': unknown trigger objective');if(c.actorId&&!s.actors.some(a=>a.id===c.actorId))errors.push(at+': unknown trigger actor');};s.triggers.forEach(t=>checkCondition(t.when));
  for(const sp of s.spaces)if(sp.initialOccupantActorId&&!s.actors.some(a=>a.id===sp.initialOccupantActorId))errors.push(at+'/spaces/'+sp.id+': unknown occupant');
 }
 for(const c of pack.campaigns){if(!vid.has(c.defaultVehicleId)||c.specialtyPool.some(x=>!vid.has(x))||c.alternativeVehicles.some(x=>x.vehicleId&&!vid.has(x.vehicleId)))errors.push('/campaigns/'+c.id+': unknown vehicle');if(c.stages.some(x=>!sid.has(x.scenarioId)))errors.push('/campaigns/'+c.id+': unknown scenario');if(c.cardPool.some(x=>!cid.has(x)))errors.push('/campaigns/'+c.id+': unknown card');}
 return errors;
}
export function parsePack(text){if(new TextEncoder().encode(text).length>5*1024*1024)throw Error('Pack exceeds the 5 MB content limit.');const pack=JSON.parse(text);const errors=validatePack(pack);if(errors.length)throw Error(errors.join('\n'));return pack;}
export function resolveScenario(raw,run){
 const s=clone(raw);const patch=p=>{if(!p)return;for(const [k,v] of Object.entries(p))if(k==='spawnPose')s.spawn.pose=clone(v);else s[k]=clone(v);};
 patch(s.difficultyOverrides?.[run.difficulty]);if(run.difficulty!=='relaxed')for(let i=1;i<=run.tier;i++)patch(s.prestigeOverrides?.[i]);
 if(run.difficulty!=='relaxed'&&run.tier>0){for(const o of s.objectives)if(o.type==='park'){o.marginM+=.025*run.tier;o.headingToleranceDeg=Math.max(5,o.headingToleranceDeg-run.tier);}for(const route of s.routes)for(const w of route.waypoints)w.targetSpeedMps*=1+.04*run.tier;}
 for(const e of run.effects){if(e.type==='environment'){
   Object.assign(s.environment,e.environment||Object.fromEntries(Object.entries(e).filter(([k])=>['weather','lighting'].includes(k))));
   const weather=e.environment?.weather||e.weather;if(weather==='rain'||weather==='storm')s.surfaces[0].profile='wet-asphalt';if(weather==='snow')s.surfaces[0].profile='packed-snow';
 }if(e.type==='traffic-profile'&&s.trafficVariants?.[e.profile])patch(s.trafficVariants[e.profile]);}
 return s;
}
