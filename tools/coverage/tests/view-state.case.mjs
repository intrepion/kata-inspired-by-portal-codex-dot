import {test} from 'node:test';
import assert from 'node:assert/strict';
import {View} from '../../../src/view.ts';
import {Simulation} from '../../../src/simulation.ts';
import {transformPoint} from '../../../src/gateway.ts';
import {Vector3} from './math.mjs';
const labels=[];
Object.assign(globalThis,{innerWidth:800,innerHeight:600,devicePixelRatio:2,document:{createElement:()=>({getContext:()=>({clearRect(){},fillText(s){labels.push(s)}})})}});
test('exit follows receiver, resize updates targets, and linked gateways render separately before the main view',()=>{
 const view=new View({}), sim=new Simulation(2);
 view.build(sim);assert.ok(view.cube);assert.ok(view.switchMesh);assert.ok(labels.includes('POWER RECEIVER'));assert.equal(view.renderer.dpr,1.75);
 view.render(sim,0,0);assert.equal(view.door.visible,false);assert.equal(view.switchMesh.material.emissive.value,0x4c3010);
 assert.deepEqual(view.cube.position.toArray(),sim.cube.position.toArray());
 sim.switchActive=true;view.render(sim,0,0);assert.ok(view.door.visible);assert.equal(view.switchMesh.material.emissive.value,0x2fa786);
 sim.portals[1]=sim.level.panels[1];view.refreshPortals(sim);
 const oldTarget=view.targets[1], oldPortal=view.portalMeshes[0];
 assert.equal(oldPortal.userData.slot,1);assert.equal(oldPortal.material.uniforms.linked.value,false);
 view.renderer.calls=[];view.render(sim,0,0);assert.equal(view.renderer.calls.length,1);assert.equal(view.renderer.calls[0].target,null);
 sim.portals[0]=sim.level.panels[0];view.refreshPortals(sim);
 assert.ok(oldTarget.disposed);assert.ok(oldPortal.geometry.disposed);assert.ok(oldPortal.children[0].material.disposed);
 assert.deepEqual(view.portalMeshes.map(x=>x.material.uniforms.linked.value),[true,true]);
 assert.equal(view.portalMeshes[0].geometry.args[0].kind,'ellipse');
 assert.equal(view.portalMeshes[1].geometry.args[0].closed,true);
 Object.assign(globalThis,{innerWidth:1000,innerHeight:800});view.resize();
 assert.equal(view.camera.aspect,1.25);assert.deepEqual(view.targets.map(t=>[t.width,t.height]),[[650,520],[650,520]]);
 view.renderer.calls=[];view.render(sim,0,0);
 const calls=view.renderer.calls;
 assert.deepEqual(calls.map(c=>c.target),[...view.targets,null]);assert.deepEqual(calls.map(c=>c.slots),[[false,false],[false,false],[true,true]]);
 for(const i of [0,1]){
  const dst=sim.portals[1-i];assert.equal(calls[i].clipping.length,1);assert.deepEqual(calls[i].clipping[0].normal.toArray(),dst.normal.toArray());
  const eye=sim.player.position.clone().add(new Vector3(0,.55,0));assert.deepEqual(calls[i].position,transformPoint(eye,sim.portals[i],dst).toArray());
  const res=view.portalMeshes[i].material.uniforms.resolution.value;assert.deepEqual([res.x,res.y],[1750,1400]);
 }
 assert.deepEqual(calls[2].clipping,[]);assert.equal(view.renderer.target,null);
 const oldTargets=[...view.targets]; const oldTexture=view.world.children.find(o=>o.material?.map).material.map;
 view.build(new Simulation(0));assert.ok(oldTexture.disposed);assert.ok(oldTargets.every(t=>t.disposed));assert.equal(view.cube,null);assert.equal(view.switchMesh,null);assert.equal(view.portalMeshes.length,0);
});
