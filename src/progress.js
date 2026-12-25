import {rng,clone,clamp} from './math.js';
import {vehicles} from './catalog.js';
export const difficulties=['relaxed','standard','expert'];
export const progressKey=(pack,c)=>JSON.stringify([pack.packId,c.id,c.progressionRevision]);
export const freshProgress=()=>({tier:0,ascensions:0,completed:[],best:{},stages:{},runs:0});
export function newRun(pack,c,difficulty,progress,vehicleId,seed=Date.now()>>>0,practiceIndex=null){
 const random=rng(seed),used=[c.defaultVehicleId],alts=c.alternativeVehicles.map(x=>{let id=x.vehicleId;if(!id||used.includes(id)){const cls=x.class||vehicles.find(v=>v.id===id)?.class||'sedan';id=vehicles.find(v=>v.class===cls&&!used.includes(v.id))?.id;}if(!id)throw Error('The campaign needs three distinct compatible alternatives.');used.push(id);return id;}),pool=c.specialtyPool.filter(x=>!used.includes(x));
 if(!pool.length)throw Error('The specialty pool must contain a vehicle outside the other four offers.');
 const offers=[c.defaultVehicleId,...alts,pool[Math.floor(random()*pool.length)]];
 return {packId:pack.packId,packSnapshot:clone(pack),campaignId:c.id,contentVersion:pack.contentVersion,progressionRevision:c.progressionRevision,difficulty,tier:progress.tier,ascensions:progress.ascensions,seed,rngState:random.state(),offers,vehicleId:vehicleId||c.defaultVehicleId,stageIndex:practiceIndex??0,practice:practiceIndex!==null,score:0,stageScores:[],effects:[],cards:[],rerolls:difficulty==='relaxed'?9999:difficulty==='standard'?2:0,skips:difficulty==='relaxed'?9999:difficulty==='standard'?1:0,choices:null,checkpoint:null,retryPenalty:0,status:'active'};
}
export function eligibleOffers(run){return run.difficulty!=='expert'?run.offers:run.offers.slice(0,[1,2,3,5][run.tier]);}
export function vehicleFactor(run,v){return eligibleOffers(run).includes(v.id)?clamp(v.challenge||1.05,1.05,1.3):1;}
export function scoreStage(run,v,stats,scenario){
 const base=scenario.scoring?.completionPoints||1000,safety=Math.min(scenario.scoring?.safetyCap??250,stats.yieldPoints||0),placement=Math.round(clamp(stats.placement??.8,0,1)*(scenario.scoring?.placementCap??100));
 const repairFactor=run.effects.filter(e=>e.type==='repair-factor').reduce((a,e)=>a*e.factor,1);
 const damage=Math.round((stats.damagePoints||0)*v.repairCostFactor*repairFactor*(run.difficulty==='relaxed'?.08:1));
 const violations=Math.round(stats.violationPoints||0)+(run.retryPenalty||0);
 const factors={vehicle:vehicleFactor(run,v),difficulty:{relaxed:1,standard:1.15,expert:1.30}[run.difficulty],prestige:1+.05*run.tier,ascension:1+.02*run.ascensions,conditions:clamp(run.effects.filter(e=>e.type==='condition-factor').reduce((a,e)=>a*e.factor,scenario.scoring?.conditionFactor||1),1,1.5)};
 return {base,safety,placement,damage,violations,factors,total:Math.round(Math.max(0,base+safety+placement-damage-violations)*Object.values(factors).reduce((a,b)=>a*b,1))};
}
export function commitStage(run,stageId,result){if(run.stageScores.some(x=>x.stageId===stageId))return false;run.stageScores.push({stageId,...result});run.score+=result.total;run.status='results';run.checkpoint=null;return true;}
export function finishRun(progress,run){
 if(run.practice||run.status==='complete')return false;
 if(!progress.completed.includes(run.difficulty))progress.completed.push(run.difficulty);
 const key=`${run.difficulty}:${run.tier}:${run.ascensions}`;progress.best[key]=Math.max(progress.best[key]||0,run.score);progress.runs++;
 run.status='complete';return true;
}
export function advanceProgress(p){
 if(!difficulties.every(d=>p.completed.includes(d)))return false;
 if(p.tier===3){p.tier=0;p.ascensions++;}else p.tier++;
 p.completed=[];return true;
}
const card=(id,title,category,description,effects,duration='next-stage')=>({id,title,category,description,effects,duration});
export const deck=[
 card('quiet','Quiet Hour','benefit','A calmer aisle for the next stop.',[{type:'traffic-profile',profile:'quiet'}]),
 card('repair','A Friendly Body Shop','benefit','Half the damage-point deduction at the next stop.',[{type:'repair-factor',factor:.5}]),
 card('micro','Small Favor','benefit','Switch to Pocket Rocket for the rest of this run. It joins your bonus selection.',[{type:'offer-vehicle',vehicleId:'builtin:microcar',slot:'specialty'}],'vehicle-replacement'),
 card('rain','Rain on the Receipt','tradeoff','Wet pavement and reduced visibility. Earn 10% more.',[{type:'environment',weather:'rain'},{type:'condition-factor',factor:1.10}]),
 card('night','After Hours','tradeoff','The next stop is after dark. Earn 10% more.',[{type:'environment',lighting:'night'},{type:'condition-factor',factor:1.10}]),
 card('truck','Long Way Around','tradeoff','Switch to Long Haul for the rest of this run. Its longer wheelbase earns a bigger vehicle bonus.',[{type:'offer-vehicle',vehicleId:'builtin:large-truck',slot:'default'}],'vehicle-replacement'),
 card('fog','Head in the Clouds','tradeoff','Fog shortens the view. Earn 12% more.',[{type:'environment',weather:'fog'},{type:'condition-factor',factor:1.12}]),
 card('snow','Fresh Tracks','challenge','Packed snow changes stopping distances. Earn 20% more.',[{type:'environment',weather:'snow'},{type:'condition-factor',factor:1.20}]),
 card('storm','Storm Chaser','challenge','Rain and gusts at the next stop. Earn 25% more.',[{type:'environment',weather:'storm'},{type:'condition-factor',factor:1.25}]),
 card('care','Precious Cargo','challenge','Damage deductions rise by 50% at the next stop. Earn 15% more.',[{type:'repair-factor',factor:1.5},{type:'condition-factor',factor:1.15}]),
 card('coverage','Roadside Membership','benefit','For the rest of this run, bodywork deductions are 25% lower.',[{type:'repair-factor',factor:.75}],'run'),
 card('night-shift','The Night Shift','tradeoff','Every remaining stop is after dark. Earn 10% more throughout the rest of this run.',[{type:'environment',lighting:'night'},{type:'condition-factor',factor:1.10}],'run'),
 card('fragile','Handle With Care','challenge','For the rest of this run, bodywork deductions rise 50%. Earn 15% more.',[{type:'repair-factor',factor:1.5},{type:'condition-factor',factor:1.15}],'run')
];
export function compatibleCard(card,scenario){return !scenario||((card.requiresTags||[]).every(t=>(scenario.tags||[]).includes(t))&&card.effects.every(e=>e.type!=='traffic-profile'||scenario.trafficVariants?.[e.profile]));}
export function drawCards(run,cards=deck,scenario=null){
 if(run.choices)return run.choices;
 const random=rng(run.rngState||run.seed),chosen=[];
 for(let i=0;i<3;i++){
  const roll=random(),category=roll<.25?'benefit':roll<.75?'tradeoff':'challenge';
  let pool=cards.filter(c=>c.category===category&&!chosen.some(x=>x.id===c.id)&&(!c.allowedDifficulties||c.allowedDifficulties.includes(run.difficulty))&&compatibleCard(c,scenario));
  if(!pool.length){pool=[card(`fallback-${category}-${i}`,category==='benefit'?'Repair Voucher':category==='tradeoff'?'Careful Work':'Handle With Care',category,category==='benefit'?'Damage deductions are reduced.':'Extra scoring potential, with increased damage deductions.',category==='benefit'?[{type:'repair-factor',factor:.75}]:[{type:'repair-factor',factor:1.25},{type:'condition-factor',factor:1.1}])];}
  chosen.push(clone(pool[Math.floor(random()*pool.length)]));
 }
 run.rngState=random.state();run.choices=chosen;return chosen;
}
export function chooseCard(run,card){
 if(card){run.cards.push(card.id);for(const effect of card.effects){
  if(effect.type==='offer-vehicle'){
   const index=effect.slot==='default'?0:4;const dupe=run.offers.indexOf(effect.vehicleId);
   if(dupe>=0) [run.offers[dupe],run.offers[index]]=[run.offers[index],run.offers[dupe]];else run.offers[index]=effect.vehicleId;
   run.vehicleId=effect.vehicleId;
  }else run.effects.push({...effect,sourceTitle:card.title,expiresAfter:card.duration==='next-stage'?run.stageIndex+1:null});
 }}
 run.choices=null;run.stageIndex++;run.retryPenalty=0;run.status='active';run.checkpoint=null;
}
export function expireEffects(run){run.effects=run.effects.filter(e=>e.expiresAfter==null||e.expiresAfter>run.stageIndex);}
export function recordRetry(run,failure){
 if(failure?.kind==='run')return false;
 const credit=failure?.kind==='stage'&&run.effects.find(e=>e.type==='retry-credit'&&e.count>0);
 if(credit)credit.count--;else run.retryPenalty+=run.difficulty==='relaxed'?0:50;
 run.checkpoint=null;run.status='active';return true;
}
export function defaultSave(){return {format:'parking-lab-save',version:1,progress:{},run:null,settings:{quality:'auto',assist:true,prediction:true,xray:false,units:'mph',touch:false},imports:[],lastVehicle:'builtin:family-sedan'};}
export function loadSave(storage){try{const raw=storage.getItem('parking-lab.v1');if(!raw)return defaultSave();return validateSave(JSON.parse(raw));}catch{return defaultSave();}}
export function validateSave(s){if(s?.format!=='parking-lab-save'||s.version!==1||!s.progress||!Array.isArray(s.imports))throw new Error('This is not a supported Parking Lab save.');
 for(const p of Object.values(s.progress)){if(!Number.isInteger(p.tier)||p.tier<0||p.tier>3||!Number.isInteger(p.ascensions)||p.ascensions<0||!Array.isArray(p.completed)||p.completed.some(d=>!difficulties.includes(d)))throw new Error('Invalid campaign progression.');}
 return {...defaultSave(),...s,settings:{...defaultSave().settings,...s.settings}};
}
