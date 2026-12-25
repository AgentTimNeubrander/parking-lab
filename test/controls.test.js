import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Input} from '../src/input.js';
import {carModel} from '../src/render.js';
import {initialState,stepVehicle} from '../src/physics.js';
import {vehicles,getVehicle,scenarios,pose} from '../src/catalog.js';

test('A/left and D/right reach physics with the correct sign, even with an idle controller',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 const pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:10},()=>({value:0,pressed:false}))};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[pad]}});
 try{
  const input=Object.assign(Object.create(Input.prototype),{keys:new Set(),touch:{steer:0,throttle:0,brake:0},look:0,pitch:0,padPrev:[],onAction:()=>{}});
  for(const [key,sign]of[['KeyA',-1],['ArrowLeft',-1],['KeyD',1],['ArrowRight',1]]){
   input.keys=new Set([key,'KeyW']);const command=input.read(1/60);
   assert.equal(command.steer,sign);assert.equal(command.throttle,1);assert.equal(command.analogSteer,false);
   const s={...initialState(pose(0,0)),gear:'D',parkingBrake:false};
   for(let i=0;i<60;i++)stepVehicle(s,getVehicle('builtin:family-sedan'),command,1/60,scenarios[0].surfaces);
   assert.equal(Math.sign(s.x),sign);
   // The world maps north to Three -Z. Its camera must preserve the driver's left/right.
   const camera=new THREE.PerspectiveCamera(70,1,.1,100);camera.position.set(0,2,10);camera.lookAt(0,0,-10);camera.updateMatrixWorld();
   assert.equal(Math.sign(new THREE.Vector3(s.x,0,-s.y).project(camera).x),sign);
  }
  input.keys=new Set();pad.axes[0]=-.7;assert.equal(input.read(1/60).steer,-.7);
  pad.axes[0]=0;assert.equal(input.read(1/60).analogSteer,true);
  input.keys=new Set(['KeyD']);assert.equal(input.read(1/60).steer,1);
 }finally{if(previous)Object.defineProperty(globalThis,'navigator',previous);else delete globalThis.navigator;}
});

test('vehicle meshes retain their dimensions and distinct parametric silhouettes',()=>{
 const shapes=new Set(),lengths=new Set();
 for(const v of vehicles){
  const model=carModel(v),size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  assert.ok(size.x>=v.widthM*.95&&size.x<v.widthM*1.3,v.id+' width');
  assert.ok(size.z>=v.lengthM*.95&&size.z<v.lengthM*1.2,v.id+' length');
  assert.ok(size.y>v.heightM*.75&&size.y<v.heightM*1.2,v.id+' height');
  assert.equal(model.userData.wheels.length,2);
  shapes.add(v.appearance.style);lengths.add(v.lengthM);
 }
 assert.ok(shapes.size>=8);assert.ok(lengths.size>=10);
 const parked=scenarios.flatMap(s=>s.objects).filter(o=>o.prefab.startsWith('builtin:'));
 assert.ok(new Set(parked.map(o=>o.prefab)).size>=6);
 for(const o of parked){assert.equal(o.widthM,getVehicle(o.prefab).widthM);assert.equal(o.lengthM,getVehicle(o.prefab).lengthM);}
});

test('driving blocks Safari gestures, retains menu gestures, and releases independent touch pointers safely',()=>{
 const old=Object.fromEntries(['window','document','navigator'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const win=new EventTarget(),doc=new EventTarget();
 for(const [key,value]of Object.entries({window:win,document:doc,navigator:{getGamepads:()=>[]}}))Object.defineProperty(globalThis,key,{configurable:true,value});
 try{
  const input=new Input(()=>{});
  for(const name of ['gesturestart','gesturechange','touchmove','selectstart','contextmenu']){
   input.driving=true;const play=new Event(name,{cancelable:true});doc.dispatchEvent(play);assert.equal(play.defaultPrevented,true,name);
   input.driving=false;const menu=new Event(name,{cancelable:true});doc.dispatchEvent(menu);assert.equal(menu.defaultPrevented,false,name+' menu');
  }
  const element=()=>({classList:{add(){},remove(){},toggle(){}},style:{setProperty(){}},setPointerCapture(){},getBoundingClientRect:()=>({left:0,width:100})});
  const brake={...element(),dataset:{pedal:'brake'}},wheel=element();
  input.bindTouch({querySelectorAll:()=>[brake],querySelector:()=>wheel});
  const pointer=(id,x=50)=>({pointerId:id,clientX:x,preventDefault(){}});
  brake.onpointerdown(pointer(1));brake.onpointerdown(pointer(2));brake.onpointerup(pointer(1));assert.equal(input.read(1/60).brake,1);
  brake.onlostpointercapture(pointer(2));assert.equal(input.read(1/60).brake,0);
  wheel.onpointerdown(pointer(3,0));assert.equal(input.read(1/60).steer,-1);
  wheel.onpointermove(pointer(3,50));assert.equal(input.read(1/60).steer,0);assert.equal(input.read(1/60).analogSteer,true);
  wheel.onpointercancel(pointer(3));assert.equal(input.read(1/60).steer,0);
  input.keys.add('KeyD');assert.equal(input.read(1/60).steer,1);
 }finally{for(const [key,descriptor]of Object.entries(old)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
});

test("Ian's Whip is a red fastback with the photo-inspired details",()=>{
 const civic=getVehicle('builtin:ians-whip');assert.equal(civic.name,"Ian's Whip");assert.equal(civic.class,'hatchback');assert.equal(civic.color,'#c92332');assert.equal(civic.appearance.style,'fastback');
 assert.equal(civic.appearance.blackWheels,true);assert.equal(civic.appearance.roofSpoiler,true);assert.equal(civic.appearance.boomerangLights,true);
 assert.ok(civic.wheelbaseM<civic.lengthM);assert.ok(carModel(civic).children.length>20);
});
