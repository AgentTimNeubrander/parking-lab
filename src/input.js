import {clamp} from './math.js';
export class Input {
 constructor(onAction){
  this.keys=new Set();this.touch={steer:0,throttle:0,brake:0};this.look=0;this.pitch=0;this.onAction=onAction;this.padPrev=[];this.drag=null;
  window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const actions={KeyF:'drive',KeyR:'reverse',KeyP:'park',Space:'handbrake',KeyC:'camera',KeyG:'prediction',KeyI:'xray',Escape:'pause',KeyH:'help'};if(actions[e.code]&&!e.repeat){e.preventDefault();onAction(actions[e.code]);}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();this.keys.add(e.code);}});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  window.addEventListener('blur',()=>{this.clear();onAction('blur');});document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clear();onAction('blur');}});
  window.addEventListener('gamepaddisconnected',()=>{this.clear();onAction('blur');});
  window.addEventListener('pointerdown',e=>{if(e.target.tagName==='CANVAS')this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};});
  window.addEventListener('pointermove',e=>{if(this.drag?.id===e.pointerId){this.look+=(e.clientX-this.drag.x)*.005;this.pitch=clamp(this.pitch-(e.clientY-this.drag.y)*.003,-.6,.6);this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};}});
  window.addEventListener('pointerup',()=>this.drag=null);
 }
 clear(){this.keys.clear();this.touch={steer:0,throttle:0,brake:0};}
 read(dt){
  const k=this.keys;let steer=(k.has('KeyD')||k.has('ArrowRight')?1:0)-(k.has('KeyA')||k.has('ArrowLeft')?1:0),throttle=k.has('KeyW')||k.has('ArrowUp')?1:0,brake=k.has('KeyS')||k.has('ArrowDown')?1:0,analog=false;
  const pad=navigator.getGamepads?.()?.find(p=>p?.connected);
  if(steer)this.steerDevice='keyboard';
  if(pad){const dz=x=>Math.abs(x)>.12?x:0;const stick=dz(pad.axes[0]||0);if(!steer&&(stick||this.steerDevice==='pad')){steer=stick;analog=true;this.steerDevice='pad';}throttle=Math.max(throttle,pad.buttons[7]?.value||0);brake=Math.max(brake,pad.buttons[6]?.value||0);this.look+=dz(pad.axes[2]||0)*dt*2;this.pitch=clamp(this.pitch-dz(pad.axes[3]||0)*dt,-.6,.6);
   const acts={0:'handbrake',1:'reverse',2:'drive',3:'camera',9:'pause',4:'park'};for(const [i,a]of Object.entries(acts))if(pad.buttons[i]?.pressed&&!this.padPrev[i])this.onAction(a);this.padPrev=pad.buttons.map(b=>b.pressed);
  }
  if(this.touch.steer){steer=this.touch.steer;analog=true;}throttle=Math.max(throttle,this.touch.throttle);brake=Math.max(brake,this.touch.brake);
  return {steer,throttle,brake,analogSteer:analog};
 }
 bindTouch(root){
  for(const el of root.querySelectorAll('[data-pedal]')){
   const key=el.dataset.pedal;el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);this.touch[key]=1;el.classList.add('held');};el.onpointerup=el.onpointercancel=()=>{this.touch[key]=0;el.classList.remove('held');};
  }
  const wheel=root.querySelector('[data-wheel]');if(wheel){const set=e=>{const r=wheel.getBoundingClientRect();this.touch.steer=clamp((e.clientX-(r.left+r.width/2))/(r.width*.42),-1,1);wheel.style.setProperty('--turn',this.touch.steer*90+'deg');};wheel.onpointerdown=e=>{e.preventDefault();wheel.setPointerCapture(e.pointerId);set(e);};wheel.onpointermove=e=>{if(wheel.hasPointerCapture(e.pointerId))set(e);};wheel.onpointerup=wheel.onpointercancel=()=>{this.touch.steer=0;wheel.style.setProperty('--turn','0deg');};}
 }
}
