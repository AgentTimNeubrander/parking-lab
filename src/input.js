import {clamp} from './math.js';
export class Input {
 constructor(onAction){
  this.keys=new Set();this.touch={steer:0,throttle:0,brake:0};this.look=0;this.pitch=0;this.onAction=onAction;this.padPrev=[];this.drag=null;
  window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const actions={KeyF:'drive',KeyR:'reverse',KeyP:'park',Space:'handbrake',KeyC:'camera',KeyG:'prediction',KeyI:'xray',Escape:'pause',KeyH:'help'};if(actions[e.code]&&!e.repeat){e.preventDefault();onAction(actions[e.code]);}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();this.keys.add(e.code);}});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  window.addEventListener('blur',()=>{this.clear();onAction('blur');});document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clear();onAction('blur');}});
  window.addEventListener('gamepaddisconnected',()=>{this.clear();onAction('blur');});
  // Safari needs explicit gesture prevention as well as touch-action on the play surface.
  const preventGameGesture=e=>{if(this.driving&&e.cancelable)e.preventDefault();};
  for(const name of ['gesturestart','gesturechange','touchmove','selectstart','contextmenu'])document.addEventListener(name,preventGameGesture,{passive:false});
  window.addEventListener('pointerdown',e=>{if(e.target.tagName==='CANVAS')this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};});
  window.addEventListener('pointermove',e=>{if(this.drag?.id===e.pointerId){this.look+=(e.clientX-this.drag.x)*.005;this.pitch=clamp(this.pitch-(e.clientY-this.drag.y)*.003,-.6,.6);this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};}});
  window.addEventListener('pointerup',()=>this.drag=null);window.addEventListener('pointercancel',()=>this.drag=null);
 }
 clear(){this.keys.clear();this.touch={steer:0,throttle:0,brake:0};this.drag=null;this.steerDevice=null;}
 read(dt){
  const k=this.keys;let steer=(k.has('KeyD')||k.has('ArrowRight')?1:0)-(k.has('KeyA')||k.has('ArrowLeft')?1:0),throttle=k.has('KeyW')||k.has('ArrowUp')?1:0,brake=k.has('KeyS')||k.has('ArrowDown')?1:0,analog=false;
  const pad=navigator.getGamepads?.()?.find(p=>p?.connected);
  if(steer)this.steerDevice='keyboard';
  if(pad){const dz=x=>Math.abs(x)>.12?x:0;const stick=dz(pad.axes[0]||0);if(!steer&&(stick||this.steerDevice==='pad')){steer=stick;analog=true;this.steerDevice='pad';}throttle=Math.max(throttle,pad.buttons[7]?.value||0);brake=Math.max(brake,pad.buttons[6]?.value||0);this.look+=dz(pad.axes[2]||0)*dt*2;this.pitch=clamp(this.pitch-dz(pad.axes[3]||0)*dt,-.6,.6);
   const acts={0:'handbrake',1:'reverse',2:'drive',3:'camera',9:'pause',4:'park'};for(const [i,a]of Object.entries(acts))if(pad.buttons[i]?.pressed&&!this.padPrev[i])this.onAction(a);this.padPrev=pad.buttons.map(b=>b.pressed);
  }
  if(this.touch.steeringActive||(!steer&&this.steerDevice==='touch')){steer=this.touch.steer;analog=true;}throttle=Math.max(throttle,this.touch.throttle);brake=Math.max(brake,this.touch.brake);
  return {steer,throttle,brake,analogSteer:analog};
 }
 bindTouch(root){
  for(const el of root.querySelectorAll('[data-pedal]')){
   const key=el.dataset.pedal,held=new Set();el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);held.add(e.pointerId);this.touch[key]=1;el.classList.add('held');};el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{held.delete(e.pointerId);this.touch[key]=held.size?1:0;el.classList.toggle('held',held.size>0);};
  }
  const wheel=root.querySelector('[data-wheel]');if(wheel){
   let pointer=null,bounds=null;
   const set=e=>{this.touch.steer=clamp((e.clientX-(bounds.left+bounds.width/2))/(bounds.width*.42),-1,1);wheel.style.setProperty('--turn',this.touch.steer*90+'deg');};
   wheel.onpointerdown=e=>{e.preventDefault();if(pointer!==null)return;pointer=e.pointerId;bounds=wheel.getBoundingClientRect();wheel.setPointerCapture(pointer);this.touch.steeringActive=true;this.steerDevice='touch';set(e);};
   wheel.onpointermove=e=>{if(pointer===e.pointerId)set(e);};
   wheel.onpointerup=wheel.onpointercancel=wheel.onlostpointercapture=e=>{if(e.pointerId!==pointer)return;pointer=null;this.touch.steeringActive=false;this.touch.steer=0;wheel.style.setProperty('--turn','0deg');};
  }
 }
}
