import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trace} from './view.mjs';
import {chambers} from '../../../src/levels.ts';
class Target {
 constructor(){const classes=new Set();this.classList={add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x),toggle:(x,b)=>b?classes.add(x):classes.delete(x)}}
 handlers={};children=[];addEventListener(t,f){(this.handlers[t]??=[]).push(f)}
 fire(t,e={}){const event={target:this,preventDefault(){this.prevented=true},...e};for(const fn of this.handlers[t]??[])fn(event);return event}
 append(e){this.children.push(e)} replaceChildren(){this.children=[]}
 focus(){this.focused=true} setPointerCapture(id){this.captured=id} animate(){this.animated=true}
}
const elements=new Map(), el=id=>{if(!elements.has(id))elements.set(id,new Target());return elements.get(id)};
const app=el('app'), scene=el('scene'), branch=el('.brand'), doc=new Target();
Object.assign(doc,{querySelector:s=>s==='#app'?app:branch,getElementById:el,createElement:()=>new Target(),exitPointerLock(){this.pointerLockElement=null}});
const win=new Target(), frames=[], storage=new Map([['parallax-progress','{"version":1,"unlocked":2}']]);
Object.assign(globalThis,{document:doc,window:win,matchMedia:()=>({matches:true}),requestAnimationFrame:f=>frames.push(f),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
const key=(code,extra={})=>win.fire('keydown',{code,...extra}), up=code=>win.fire('keyup',{code}), click=id=>el(id).fire('click');
let now=performance.now();
const draw=()=>{now+=50; assert.equal(frames.length,1);frames.shift()(now)};
test('entry menu, settings, restart, pause and resize wire into the real simulation',async()=>{
 await import('../../../src/main.ts');
 now=performance.now();
 assert.match(app.innerHTML,/First person puzzle chamber/);
 assert.equal(el('motion').checked,true);
 assert.equal(el('title').textContent,chambers[2].title);
 assert.deepEqual(el('chambers').children.map(x=>x.disabled),[false,false,false,true,true]);
 click('fresh');assert.equal(storage.has('parallax-progress'),false);
 assert.equal(el('title').textContent,chambers[0].title);
 assert.equal(el('chambers').children[1].disabled,true);
 el('mute').checked=true;el('mute').fire('change');el('motion').checked=false;el('motion').fire('change');
 click('begin');assert.ok(scene.focused);assert.ok(el('overlay').classList.contains('hidden'));
 const z=trace.sim.player.position.z;key('KeyW');draw();up('KeyW');assert.ok(trace.sim.player.position.z<z);
 assert.ok(key('ArrowUp').prevented);draw();up('ArrowUp');assert.ok(trace.pitch>0);
 assert.ok(key('Space').prevented);up('Space');
 click('hint');assert.equal(el('toast').textContent,chambers[0].hint);
 key('KeyE');assert.match(el('toast').textContent,/cube/i);
 key('KeyR');assert.equal(trace.sim.player.position.z,z);assert.match(el('toast').textContent,/Chamber reset/);
 win.fire('resize');assert.equal(trace.resizes,1);
 key('Escape');assert.equal(el('overlay').classList.contains('hidden'),false);
 assert.equal(el('begin').textContent,'Resume repair ↗');
 click('begin');win.fire('blur');assert.equal(el('overlay').classList.contains('hidden'),false);
 click('begin');doc.hidden=true;doc.fire('visibilitychange');assert.equal(el('overlay').classList.contains('hidden'),false);
 click('begin');assert.ok(branch.fire('click').prevented);assert.equal(el('overlay').classList.contains('hidden'),false);
 draw();assert.equal(el('cyan').textContent,'Unplaced');assert.equal(el('amber').textContent,'Unplaced');assert.equal(el('power').textContent,'LINK TWO PANELS TO CROSS');
});
test('pointer look distinguishes clicks from drags, links both destinations, and completion persists the next chamber',async()=>{
 click('fresh');click('begin');
 assert.ok(scene.fire('contextmenu').prevented);
 scene.fire('pointerdown',{clientX:5,clientY:5,pointerId:4});
 assert.equal(scene.captured,4);
 win.fire('pointermove',{clientX:25,clientY:10});
 scene.fire('pointerup',{button:0});
 draw();assert.ok(trace.yaw<0);assert.equal(trace.sim.portals[0],null);
 key('KeyR');
 scene.requestPointerLock=()=>Promise.reject(new Error('denied'));
 scene.fire('dblclick');await Promise.resolve();assert.equal(el('toast').textContent,'Drag or arrow keys to look');
 scene.requestPointerLock=()=>{doc.pointerLockElement=scene};
 scene.fire('dblclick');assert.equal(doc.pointerLockElement,scene);
 const sim=trace.sim;
 let lastYaw=0,lastPitch=0;
 const aimAt=panel=>{
  const delta=panel.center.clone().sub(sim.player.position);delta.y-=.55;
  const yaw=Math.atan2(-delta.x,-delta.z),pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
  win.fire('pointermove',{movementX:(lastYaw-yaw)/.0022,movementY:(lastPitch-pitch)/.0022});lastYaw=yaw;lastPitch=pitch;
 };
 const [near,far]=sim.level.panels;
 aimAt(near);scene.fire('pointerdown',{clientX:0,clientY:0,button:0});scene.fire('pointerup',{button:0});
 assert.equal(sim.portals[0],near);
 Object.assign(sim.player.position,{x:-3,y:.851,z:-9});
 aimAt(far);scene.fire('pointerdown',{clientX:0,clientY:0,button:2});scene.fire('pointerup',{button:2});
 assert.equal(sim.portals[1],far);assert.equal(el('toast').textContent,'Gateway linked');
 // Advance via the real chamber step (not the app completion flag), isolating completion UI from traversal already tested in campaign.
 assert.equal(sim.complete,false);
 Object.assign(sim.player.position,sim.level.exit,{y:.851});sim.player.velocity.set(0,0,0);sim.player.grounded=true;
 draw();assert.ok(sim.complete);assert.equal(doc.pointerLockElement,null);
 assert.equal(JSON.parse(storage.get('parallax-progress')).unlocked,1);
 assert.equal(el('begin').textContent,'Next chamber ↗');
 assert.equal(el('chambers').children[1].disabled,false);
 click('begin');assert.equal(trace.sim.level,chambers[1]);assert.ok(el('overlay').classList.contains('hidden'));
});

test('paused input is ignored; alternative controls and the final chamber recover from storage failure',()=>{
 click('fresh');click('pause');
 const start=trace.sim;
 key('Escape');key('KeyR');scene.fire('pointerdown',{pointerId:10});scene.fire('pointerup',{button:0});
 win.fire('pointermove',{movementX:100});win.fire('blur');doc.hidden=false;doc.fire('visibilitychange');
 assert.equal(trace.sim,start);assert.notEqual(scene.captured,10);

 const tones=[];
 globalThis.AudioContext=class {
  currentTime=0;destination={};resume(){return Promise.resolve()}
  createOscillator(){return {frequency:{setValueAtTime:f=>tones.push(f),exponentialRampToValueAtTime(){}},connect(node){return node},start(){},stop(){}}}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
 };
 el('mute').checked=false;el('mute').fire('change');
 click('begin');assert.equal(tones[0],500);
 scene.requestPointerLock=()=>{throw Error('pointer lock unavailable')};
 scene.fire('dblclick');assert.equal(el('toast').textContent,'Drag or arrow keys to look');
 delete scene.requestPointerLock;scene.fire('dblclick');
 key('KeyH');assert.equal(el('toast').textContent,chambers[0].hint);up('KeyH');
 key('KeyQ');up('KeyQ');const cyan=trace.sim.portals[0];
 key('Digit1',{repeat:true});up('Digit1');assert.equal(trace.sim.portals[0],cyan);
 key('KeyF');up('KeyF');
 for(const code of ['ShiftRight','ArrowLeft','ArrowDown','KeyS','KeyA'])key(code);
 const before=trace.sim.player.position.clone();draw();
 for(const code of ['ShiftRight','ArrowLeft','ArrowDown','KeyS','KeyA'])up(code);
 assert.ok(trace.yaw>0&&trace.pitch<0);
 assert.ok(trace.sim.player.position.x<before.x&&trace.sim.player.position.z>before.z);

 const write=localStorage.setItem,remove=localStorage.removeItem;
 localStorage.setItem=()=>{throw Error('storage denied')};
 localStorage.removeItem=()=>{throw Error('storage denied')};
 try{
  const saved=storage.get('parallax-progress');
  click('fresh');click('begin');assert.equal(storage.get('parallax-progress'),saved);
  for(let i=0;i<chambers.length;i++){
   const sim=trace.sim;assert.equal(sim.level,chambers[i]);
   if(sim.level.switch){
    sim.cube.position.copy(sim.level.switch).add(new sim.cube.position.constructor(0,.32,0));
    sim.cube.velocity.set(0,0,0);
   }
   Object.assign(sim.player.position,sim.level.exit,{y:sim.level.exit.y-.049});
   sim.player.velocity.set(0,0,0);sim.player.grounded=true;draw();
   assert.ok(sim.complete,'chamber '+(i+1)+' completed');
   assert.match(el('toast').textContent,/Storage unavailable/);
   if(i<4)click('begin');
  }
  assert.match(el('menu-message').textContent,/RELAY RESTORED/);
  assert.match(el('begin').textContent,/Replay chamber/);
  assert.equal(el('chambers').children[4].disabled,false);
  const last=trace.sim;click('begin');assert.notEqual(trace.sim,last);assert.equal(trace.sim.level,chambers[4]);
 }finally{localStorage.setItem=write;localStorage.removeItem=remove}
});

test('uncaptured clicks and traversals update the portal HUD, with motion reduction respected',()=>{
 click('fresh');click('begin');key('KeyR');
 const ordinaryYaw=trace.yaw;
 win.fire('pointermove',{clientX:120,clientY:45});draw();assert.equal(trace.yaw,ordinaryYaw);
 key('ArrowRight');key('KeyD');draw();up('ArrowRight');up('KeyD');
 assert.ok(trace.yaw<ordinaryYaw);
 // Click without pointer lock: only pointer-up places the selected color.
 key('KeyR');
 const sim=trace.sim, [near,far]=sim.level.panels;
 const aimAt=(panel,last)=>{const d=panel.center.clone().sub(sim.player.position);d.y-=.55;const yaw=Math.atan2(-d.x,-d.z),pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));scene.fire('pointerdown',{clientX:0,clientY:0,pointerId:17});win.fire('pointermove',{clientX:(last.yaw-yaw)/.004,clientY:(last.pitch-pitch)/.004});scene.fire('pointerup',{button:0});return {yaw,pitch}};
 const prior=aimAt(near,{yaw:0,pitch:0});
 scene.fire('pointerdown',{clientX:0,clientY:0,pointerId:18});
 assert.equal(sim.portals[0],null);
 scene.fire('pointerup',{button:0});assert.equal(sim.portals[0],near);
 aimAt(far,prior);
 scene.fire('pointerdown',{clientX:0,clientY:0,pointerId:19});scene.fire('pointerup',{button:2});
 assert.equal(sim.portals[1],far);
 el('motion').checked=false;el('motion').fire('change');
 sim.player.position.copy(near.center).addScaledVector(near.normal,.14);sim.player.position.y=.851;
 sim.player.velocity.copy(near.normal).multiplyScalar(-12);sim.player.grounded=false;draw();
 assert.equal(sim.crossings,1);assert.equal(el('reticle').animated,true);
 assert.equal(el('toast').textContent,'Crossing complete');
 el('motion').checked=true;el('motion').fire('change');el('reticle').animated=false;
 sim.player.position.copy(far.center).addScaledVector(far.normal,.14);sim.player.position.y=.851;sim.player.guard=null;
 sim.player.velocity.copy(far.normal).multiplyScalar(-12);sim.player.grounded=false;draw();
 assert.equal(sim.crossings,2);assert.equal(el('reticle').animated,false);
});

test('receiver guidance follows the actual held and released cube',()=>{
 for(let index=0;index<2;index++){
  const chamber=trace.sim;
  chamber.player.position.copy(chamber.level.exit);chamber.player.position.y-=.049;
  chamber.player.velocity.set(0,0,0);chamber.player.grounded=true;draw();
  assert.equal(chamber.complete,true);
  click('begin');
 }
 const sim=trace.sim;assert.equal(sim.level,chambers[2]);
 draw();assert.equal(el('power').textContent,'○ RECEIVER NEEDS A CUBE');
 sim.player.position.copy(sim.cube.position).add(new sim.player.position.constructor(.4,.5,0));
 key('KeyE');up('KeyE');draw();
 assert.equal(sim.held,true);
 assert.match(el('target').textContent,/CUBE SECURED/);
 assert.equal(el('power').textContent,'◈ RELAY CUBE SECURED');
});
