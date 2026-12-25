import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {overlap,clone,corners,contains,localPoint} from '../src/math.js';
import {vehicles,getVehicle,builtinPack,scenarios,rect,pose} from '../src/catalog.js';
import {initialState,stepVehicle,parked,shift,hits} from '../src/physics.js';
import {freshProgress,newRun,eligibleOffers,advanceProgress,finishRun,scoreStage,commitStage,drawCards,chooseCard,expireEffects,validateSave,defaultSave,compatibleCard,recordRetry} from '../src/progress.js';
import {validatePack,parsePack,resolveScenario} from '../src/content.js';
import {Simulation} from '../src/simulation.js';
const v=getVehicle('builtin:family-sedan'),surface=scenarios[0].surfaces;
test('all 22 built-in stages and the published example satisfy the importer',()=>{
 assert.deepEqual(builtinPack.campaigns.map(c=>c.stages.length),[3,7,12]);
 assert.deepEqual(validatePack(builtinPack),[]);
 assert.deepEqual(validatePack(JSON.parse(readFileSync('examples/first-drive.parking.json','utf8'))),[]);
});
test('rotated collision uses the local axes, including narrow parallel gaps',()=>{
 const a=rect(0,0,2,8,35),offset=localPoint(a,2.1,0),b={...a,...offset};
 assert.equal(overlap(a,b),false);b.x=localPoint(a,1.9,0).x;b.y=localPoint(a,1.9,0).y;assert.equal(overlap(a,b),true);
 assert.equal(overlap(a,b),overlap(b,a));assert.equal(overlap(a,{...a,x:30}),false);
});
test('gear interlock rejects a moving reversal and park holds a slope',()=>{
 const s=initialState(pose(0,0));s.speed=2;assert.equal(shift(s,'R'),false);s.speed=0;assert.equal(shift(s,'R'),true);s.gear='P';
 for(let i=0;i<120;i++)stepVehicle(s,v,{throttle:1},1/60,[{...surface[0],gradeY:.1}]);assert.equal(s.y,0);
});
test('reversing with right steering rotates opposite to forward motion',()=>{
 const forward=initialState(pose(0,0)),back=initialState(pose(0,0));
 for(const [s,g]of[[forward,'D'],[back,'R']]){s.gear=g;s.parkingBrake=false;for(let i=0;i<120;i++)stepVehicle(s,v,{throttle:.4,steer:.5},1/60,surface);}
 assert.ok(forward.x>0);assert.ok(forward.headingDeg>0&&forward.headingDeg<90);assert.ok(back.headingDeg>270);assert.ok(back.y<0);
});
test('long wheelbase has lower curvature at the same speed and steer angle',()=>{
 const short={...v,wheelbaseM:2.1},long={...v,wheelbaseM:3.6};
 const run=car=>{const s={...initialState(pose(0,0)),gear:'D',parkingBrake:false,speed:1,steer:.4};for(let i=0;i<60;i++)stepVehicle(s,car,{},1/60,surface);return s.headingDeg;};assert.ok(run(short)>run(long));
});
test('ice braking travels farther than dry braking',()=>{
 const stop=profile=>{const s={...initialState(pose(0,0)),gear:'D',parkingBrake:false,speed:3,vy:3};let t=0;while(s.speed>.001&&t<20){stepVehicle(s,v,{brake:1},1/60,[{...surface[0],profile}]);t+=1/60;}return s.y;};assert.ok(stop('ice')>stop('dry-asphalt')*2);
});
test('parking checks the entire body, correct heading, and securing',()=>{
 const sp={rect:rect(0,0,3,6),acceptedHeadingsDeg:[0,180],headingToleranceDeg:12};const o={maxSpeedMps:.1,marginM:.1,requireSecured:true,headingToleranceDeg:12};
 const s=initialState(pose(0,0));assert.equal(parked(s,v,sp,o),true);s.x=1;assert.equal(parked(s,v,sp,o),false);s.x=0;s.parkingBrake=false;assert.equal(parked(s,v,sp,o),false);
});
test('stage completion is held and does not happen on merely entering the bay',()=>{
 const sim=new Simulation(scenarios[0],v);sim.car={...initialState(pose(0,7)),gear:'D',parkingBrake:false};sim.step({brake:1},1/60);assert.equal(sim.finished,false);
 sim.car=initialState(pose(0,7));for(let i=0;i<80;i++)sim.step({},1/60);assert.equal(sim.finished,true);
});
test('prestige needs every difficulty and ascension resets all earned bonus slots',()=>{
 const p=freshProgress(),c=builtinPack.campaigns[0];assert.equal(advanceProgress(p),false);
 for(let tier=0;tier<4;tier++){
  assert.equal(p.tier,tier);for(const d of ['relaxed','standard','expert']){const r=newRun(builtinPack,c,d,p);finishRun(p,r);assert.equal(finishRun(p,r),false);}assert.equal(advanceProgress(p),true);
 }
 assert.equal(p.tier,0);assert.equal(p.ascensions,1);assert.deepEqual(p.completed,[]);
 const r=newRun(builtinPack,c,'expert',p,'builtin:supercar');assert.equal(r.vehicleId,'builtin:supercar');assert.equal(eligibleOffers(r).length,1);
});
test('practice never grants run completion; every garage vehicle can',()=>{
 const p=freshProgress(),c=builtinPack.campaigns[0];const practice=newRun(builtinPack,c,'expert',p,'builtin:microcar',1,0);assert.equal(finishRun(p,practice),false);
 const run=newRun(builtinPack,c,'expert',p,'builtin:microcar',1);assert.equal(finishRun(p,run),true);assert.deepEqual(p.completed,['expert']);
});
test('a stage score can only be committed once and repair price only changes scoring',()=>{
 const r=newRun(builtinPack,builtinPack.campaigns[0],'standard',freshProgress());const stats={damagePoints:100,yieldPoints:0,placement:1,violationPoints:0};const cheap=scoreStage(r,{...v,repairCostFactor:1},stats,scenarios[0]),costly=scoreStage(r,{...v,repairCostFactor:3},stats,scenarios[0]);assert.equal(costly.damage,cheap.damage*3);assert.ok(costly.total<cheap.total);assert.equal(commitStage(r,'home',cheap),true);assert.equal(commitStage(r,'home',cheap),false);assert.equal(r.score,cheap.total);
});
test('card offers persist, are distinct, and independent categories approach 25/50/25',()=>{
 const counts={benefit:0,tradeoff:0,challenge:0};let allHard=false;
 for(let seed=1;seed<=2000;seed++){const r=newRun(builtinPack,builtinPack.campaigns[0],'expert',freshProgress(),null,seed);const cards=drawCards(r);assert.equal(new Set(cards.map(c=>c.id)).size,3);assert.deepEqual(drawCards(r),cards);for(const c of cards)counts[c.category]++;if(cards.every(c=>c.category==='challenge'))allHard=true;}
 assert.ok(allHard);for(const [k,p]of Object.entries({benefit:.25,tradeoff:.5,challenge:.25}))assert.ok(Math.abs(counts[k]/6000-p)<.035,JSON.stringify(counts));
});
test('next-stage cards survive retries and expire after that stage',()=>{
 const r=newRun(builtinPack,builtinPack.campaigns[0],'standard',freshProgress());chooseCard(r,{id:'test',duration:'next-stage',effects:[{type:'repair-factor',factor:.5}]});assert.equal(r.stageIndex,1);assert.equal(r.effects.length,1);expireEffects(r);assert.equal(r.effects.length,0);
});
test('import rejects unknown references and invalid dimensions before installation',()=>{
 const p=JSON.parse(readFileSync('examples/first-drive.parking.json','utf8'));p.scenarios[0].objectives[0].spaceIds=['missing'];assert.throws(()=>parsePack(JSON.stringify(p)),/unknown space/);
 const q=clone(builtinPack);q.scenarios[0].bounds.minX=100;assert.ok(validatePack(q).some(e=>e.includes('bounds')));
});
test('save exports round-trip progress without merging another campaign',()=>{
 const s=defaultSave();s.progress.a={...freshProgress(),tier:2};s.progress.b=freshProgress();const restored=validateSave(JSON.parse(JSON.stringify(s)));assert.equal(restored.progress.a.tier,2);assert.equal(restored.progress.b.tier,0);restored.progress.a.tier=8;assert.throws(()=>validateSave(restored));
});

test('campaign defaults start clear and fit at least one goal in every stage',()=>{
 for(const c of builtinPack.campaigns)for(const st of c.stages){
  const scene=scenarios.find(s=>s.id===st.scenarioId),car=getVehicle(c.defaultVehicleId);
  assert.equal(hits(initialState(scene.spawn.pose),car,scene.objects),undefined,scene.id+' spawn');
  for(const o of scene.objectives.filter(o=>o.type==='park'))assert.ok(o.spaceIds.some(id=>{
   const sp=scene.spaces.find(sp=>sp.id===id);return sp.acceptedHeadingsDeg.some(h=>parked(initialState({...sp.rect,headingDeg:h}),car,sp,o));
  }),scene.id+' parking clearance');
 }
});

test('Costco eventually vacates the suitable bay, and failures survive snapshots',()=>{
 const scene=scenarios.find(s=>s.id==='costco'),sim=new Simulation(scene,getVehicle('builtin:large-truck'));
 for(let i=0;i<120*60;i++)sim.step({},1/60);
 const departure=sim.actors.find(a=>a.id==='suitable-departure');assert.equal(departure.done,true);assert.ok(Math.hypot(departure.car.x-departure.pose.x,departure.car.y-departure.pose.y)>15);
 const failed=new Simulation(scenarios[0],v,'expert');failed.incident('wall',5);
 const restored=new Simulation(scenarios[0],v,'expert',failed.snapshot());assert.equal(restored.failure.kind,'run');
});


test('cards require authored traffic variants and retry credits cannot erase a run failure',()=>{
 const quiet={effects:[{type:'traffic-profile',profile:'quiet'}],requiresTags:['lot']};
 assert.equal(compatibleCard(quiet,{tags:['lot']}),false);
 assert.equal(compatibleCard(quiet,{tags:['lot'],trafficVariants:{quiet:{actors:[]}}}),true);
 const run=newRun(builtinPack,builtinPack.campaigns[0],'standard',freshProgress());run.effects=[{type:'retry-credit',count:1}];
 assert.equal(recordRetry(run,{kind:'run'}),false);assert.equal(run.effects[0].count,1);
 assert.equal(recordRetry(run,{kind:'stage'}),true);assert.equal(run.effects[0].count,0);assert.equal(run.retryPenalty,0);
 recordRetry(run,{kind:'stage'});assert.equal(run.retryPenalty,50);
});

test('vehicle cards change the selected car and run-long effects survive successive stages',()=>{
 const run=newRun(builtinPack,builtinPack.campaigns[0],'relaxed',freshProgress());
 chooseCard(run,{id:'truck',title:'Truck',duration:'vehicle-replacement',effects:[{type:'offer-vehicle',vehicleId:'builtin:large-truck',slot:'default'}]});
 assert.equal(run.vehicleId,'builtin:large-truck');assert.equal(run.offers[0],run.vehicleId);assert.equal(new Set(run.offers).size,5);
 chooseCard(run,{id:'coverage',title:'Coverage',duration:'run',effects:[{type:'repair-factor',factor:.75}]});
 for(let i=0;i<5;i++){expireEffects(run);chooseCard(run,null);assert.equal(run.vehicleId,'builtin:large-truck');assert.equal(run.effects[0].factor,.75);}
});

test('every garage vehicle starts outside NPC bodies and remains unhit while waiting in the crowded entry',()=>{
 for(const scene of scenarios)for(const car of vehicles)for(const a of scene.actors){
  const body=a.kind==='driver'?getVehicle(a.prefab):{widthM:.65,lengthM:.65};
  assert.equal(overlap({...scene.spawn.pose,width:car.widthM,length:car.lengthM},{...a.pose,width:body.widthM,length:body.lengthM},.3),false,scene.id+' '+car.id+' '+a.id);
 }
 for(const id of ['last-stop','costco','leaving'])for(const car of vehicles){
  const sim=new Simulation(scenarios.find(s=>s.id===id),car,'expert');
  for(let i=0;i<60*30;i++)sim.step({},1/60);
  assert.equal(sim.stats.contacts,0,id+' '+car.id);assert.equal(sim.failure,null);
 }
});

test('squirrels wait for an approach, dart across the aisle, and never cause a physical collision',()=>{
 const sim=new Simulation(scenarios.find(s=>s.id==='pick'),v,'expert'),squirrel=sim.actors.find(a=>a.kind==='animal');
 for(let i=0;i<60;i++)sim.step({},1/60);assert.equal(squirrel.initialState,'waiting');
 sim.car=initialState(pose(-8,-7,90));for(let i=0;i<60*8;i++)sim.step({},1/60);
 assert.equal(squirrel.initialState,'following-route');assert.ok(squirrel.car.y<-12);assert.equal(sim.failure,null);assert.equal(sim.stats.contacts,0);
});

test('busy-lot NPC vehicles never overlap and Costco departures still leave the lot',()=>{
 for(const id of ['costco','last-stop','leaving']){
  const sim=new Simulation(scenarios.find(s=>s.id===id),getVehicle('builtin:large-truck'));
  for(let tick=0;tick<180*60;tick++){
   sim.step({},1/60);const drivers=sim.actors.filter(a=>a.kind==='driver'&&!a.removed);
   for(let i=0;i<drivers.length;i++)for(let j=i+1;j<drivers.length;j++){
    const a=drivers[i],b=drivers[j],av=getVehicle(a.prefab),bv=getVehicle(b.prefab);
    assert.equal(overlap({...a.car,width:av.widthM,length:av.lengthM},{...b.car,width:bv.widthM,length:bv.lengthM}),false,`${id} tick ${tick}: ${a.id}/${b.id}`);
   }
  }
  if(id==='costco')for(const actorId of ['tiny-departure','suitable-departure'])assert.equal(sim.actors.find(a=>a.id===actorId).removed,true,actorId+' clears exit');
 }
});
