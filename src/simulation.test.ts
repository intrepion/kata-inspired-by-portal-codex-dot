import {it,expect} from 'vitest';
import {Vector3} from 'three';
import {Simulation,readProgress} from './simulation';
it('a ray selects the nearest eligible panel and rejects a second gateway on it',()=>{
 const s=new Simulation(0);const origin=new Vector3(-3,1.2,6),dir=new Vector3(-1,0,0);
 expect(s.place(0,origin,dir)).toBe('Gateway linked');
 expect(s.place(1,origin,dir)).toBe('Panel already occupied');
 expect(s.portals[1]).toBe(null);
});
it('invalid and occluded placement leaves the current gateway intact',()=>{
 const s=new Simulation(1);s.place(0,new Vector3(-3,1.2,6),new Vector3(-1,0,0));
 expect(s.place(0,new Vector3(0,1.4,7),new Vector3(0,0,-1))).toBe('Aim at a marked pale panel');
 expect(s.portals[0]?.id).toBe('A');
});
it('a player crosses a wall gateway, retains speed and cannot immediately bounce',()=>{
 const s=new Simulation(0);s.place(0,new Vector3(-3,1.2,6),new Vector3(-1,0,0));s.place(1,new Vector3(-3,1.2,-6),new Vector3(-1,0,0));
 s.player.position.set(-9.4,.9,6);s.player.velocity.set(-25,0,0);s.forward.set(-1,0,0);s.step(.04);
 expect(s.crossings).toBe(1);expect(s.player.position.z).toBeCloseTo(-6);expect(s.player.velocity.x).toBeGreaterThan(23);expect(s.forward.x).toBe(1);
 s.step(.05);expect(s.crossings).toBe(1);
});
it('a high speed floor entry launches toward the shelf',()=>{
 const s=new Simulation(3);const a=s.level.panels[0],b=s.level.panels[1];
 s.place(0,new Vector3(-3,8,-2),new Vector3(0,-1,0));s.place(1,new Vector3(-3,5,0),b.center.clone().sub(new Vector3(-3,5,0)).normalize());
 expect(s.portals[0]).toBe(a);expect(s.portals[1]).toBe(b);
 s.player.position.set(-3,.3,-2);s.player.velocity.set(0,-30,0);s.step(.02);
 expect(s.crossings).toBe(1);expect(s.player.velocity.x).toBeGreaterThan(29);expect(s.player.position.y).toBeCloseTo(4.2,1);
});
it('reset rebuilds every mutable chamber field and malformed saves are ignored',async()=>{
 const {readProgress,saveProgress}=await import('./simulation');const s=new Simulation(2);s.held=true;s.switchActive=true;s.complete=true;s.crossings=7;s.player.position.set(3,20,3);s.cube!.position.set(0,-3,0);s.portals[0]=s.level.panels[0];s.reset();
 expect(s.player.position.toArray()).toEqual([-3,.86,7]);expect(s.cube!.position.toArray()).toEqual([-6,.46,-7]);expect([s.held,s.switchActive,s.complete]).toEqual([false,false,false]);expect(s.portals).toEqual([null,null]);expect(s.crossings).toBe(0);
 for(const raw of ['broken','{"version":1,"unlocked":99}','{"version":1,"unlocked":1.5}','{"version":2,"unlocked":3}'])expect(readProgress(raw)).toBe(0);
 expect(readProgress(saveProgress(4))).toBe(4);
});
it('a cube powers the receiver only when released and the exit requires its power',()=>{
 const s=new Simulation(2);s.player.position.copy(s.level.switch!).add(new Vector3(0,.75,0));s.cube!.position.copy(s.level.switch!).add(new Vector3(0,.33,0));s.step(.1);expect(s.switchActive).toBe(true);expect(s.interact()).toContain('secured');s.step(.01);expect(s.switchActive).toBe(false);
 s.player.position.copy(s.level.exit);s.step(.01);expect(s.complete).toBe(false);
 s.held=false;s.cube!.position.copy(s.level.switch!).add(new Vector3(0,.33,0));s.cube!.velocity.set(0,0,0);s.step(.1);expect(s.complete).toBe(true);
});
it('settling after a crossing stays on the destination floor instead of treating the floor as a side wall',()=>{
 const s=new Simulation(0);s.place(0,new Vector3(-3,1.2,6),new Vector3(-1,0,0));s.place(1,new Vector3(-3,1.2,-6),new Vector3(-1,0,0));s.player.position.set(-9.4,.851,6);s.player.velocity.set(-5,-.15,0);s.step(.1);s.step(.15);expect(s.player.position.z).toBeCloseTo(-6);expect(s.player.position.x).toBeGreaterThan(-9.5);expect(s.player.position.y).toBeCloseTo(.851);
});
it('reversing during the destination guard cannot enter the backing wall',()=>{
 const s=new Simulation(0);s.place(0,new Vector3(-3,1.2,6),new Vector3(-1,0,0));s.place(1,new Vector3(-3,1.2,-6),new Vector3(-1,0,0));s.player.position.set(-9.4,.9,6);s.player.velocity.set(-25,0,0);s.step(.02);expect(s.crossings).toBe(1);s.player.velocity.set(-25,0,0);s.step(.05);expect(s.crossings).toBe(1);expect(s.player.position.x).toBeGreaterThan(-9.48);
});
it('looking down while setting down a held cube leaves it above the floor',()=>{
 const s=new Simulation(4);s.player.position.set(-5,.851,7);expect(s.interact()).toContain('secured');s.forward.set(0,-.8,-.6);expect(s.interact()).toBe('Cube released');s.step(.1);expect(s.cube!.position.y).toBeGreaterThanOrEqual(.43);
});
it('a floor entry too far off-center cannot emerge outside the upright destination aperture',()=>{
 const s=new Simulation(3);s.place(0,new Vector3(-3,8,-2),new Vector3(0,-1,0));s.place(1,new Vector3(-3,5,0),new Vector3(-1,0,0));s.player.position.set(-3,.05,-3);s.player.velocity.set(0,-20,0);s.step(.02);expect(s.crossings).toBe(0);expect(s.player.position.x).toBeCloseTo(-3);
});
it('the wall-travel gap cannot be jumped without gateways',()=>{
 const s=new Simulation(0);s.player.position.set(-3,.851,s.level.solids.find(x=>x.id==='near')!.min.z-.25);s.player.grounded=true;s.player.velocity.set(0,0,-5.2);s.step(1/120,{wish:new Vector3(0,0,-1),jump:true});for(let i=0;i<250;i++)s.step(1/120,{wish:new Vector3(0,0,-1)});expect(s.respawns).toBeGreaterThan(0);expect(s.crossings).toBe(0);expect(s.complete).toBe(false);
});
it('a late-in-substep wall crossing tolerates normal floor contact at the destination',()=>{
 const s=new Simulation(0);s.place(0,new Vector3(-3,1.2,6),new Vector3(-1,0,0));s.place(1,new Vector3(-3,1.2,-6),new Vector3(-1,0,0));s.player.position.set(-9.7,.851,6);s.player.velocity.set(-5,0,0);s.step(1/120);expect(s.crossings).toBe(1);expect(s.player.position.y).toBeGreaterThanOrEqual(.85);
});
it('a newly blocked destination rejects crossing without sending the player into a solid',async()=>{
 const {box}=await import('./levels');const s=new Simulation(0);s.place(0,new Vector3(-3,1.2,6),new Vector3(-1,0,0));s.place(1,new Vector3(-3,1.2,-6),new Vector3(-1,0,0));s.level={...s.level,solids:[...s.level.solids,box('obstruction',[-9.2,1.2,-6],[1,3,3])]};s.player.position.set(-9.7,.9,6);s.player.velocity.set(-10,0,0);s.step(.02);expect(s.crossings).toBe(0);expect(s.player.position.z).toBe(6);expect(s.lastEvent).toContain('obstructed');
});

it('blocked placement leaves the existing gateway untouched while a cube can occlude the ray',()=>{
 const s=new Simulation(2), panel=s.level.panels[0];
 const eye=panel.center.clone().addScaledVector(panel.normal,5);
 const direction=panel.normal.clone().multiplyScalar(-1);
 const block=(id:string,x:number,y:number,z:number,w:number)=>({id,kind:'wall' as const,min:new Vector3(x-w,y-w,z-w),max:new Vector3(x+w,y+w,z+w)});
 const occluder=block('ray block',panel.center.x+2.5,panel.center.y,panel.center.z,.2);
 s.level={...s.level,solids:[...s.level.solids,occluder]};
 expect(s.rayTarget(eye,direction).panel).toBeNull();
 s.level={...s.level,solids:s.level.solids.filter(p=>p!==occluder)};
 s.cube!.position.copy(panel.center).addScaledVector(panel.normal,2);
 expect(s.rayTarget(eye,direction).panel).toBeNull();
 s.cube!.position.y+=3;
 expect(s.place(0,eye,direction)).toBe('Gateway linked');
 const exitRoom=block('exit footprint',panel.center.x+.45,panel.center.y-.55,panel.center.z,.21);
 s.level={...s.level,solids:[...s.level.solids,exitRoom]};
 expect(s.rayTarget(eye,direction).panel).toBe(panel);
 expect(s.place(0,eye,direction)).toBe('Destination blocked');
 expect(s.portals[0]).toBe(panel);
});

it('cube handling distinguishes distance, obstructions and respawn while held',()=>{
 const s=new Simulation(2), cube=s.cube!;
 expect(s.interact()).toBe('Move closer to the cube');
 s.player.position.set(0,.86,7);cube.position.set(0,.86,5.3);
 const slab={id:'cube divider',kind:'wall' as const,min:new Vector3(-.4,.3,5.99),max:new Vector3(.4,1.5,6.1)};
 s.level={...s.level,solids:[...s.level.solids,slab]};
 expect(s.interact()).toBe('Cube is behind a wall');
 s.level={...s.level,solids:s.level.solids.filter(p=>p!==slab)};
 expect(s.interact()).toContain('Cube secured');
 s.level={...s.level,solids:[...s.level.solids,slab]};
 expect(s.interact()).toBe('No room to set down the cube');
 expect(s.held).toBe(true);
 s.player.position.y=-10;s.step(1/120);
 expect(s.respawns).toBe(1);
 expect(s.held).toBe(true);
 expect(s.cube!.position.distanceTo(s.player.position)).toBeLessThan(1);
 s.held=false;cube.position.y=-10;s.step(1/120);
 expect(s.lastEvent).toBe('Cube recovered');
 expect(s.cube===cube).toBe(false);
 expect(s.cube!.position.toArray()).toEqual(s.level.cube!.toArray());
});

it('a loose cube can cross without counting a player traversal',()=>{
 const s=new Simulation(2), [from,to]=s.level.panels;
 s.portals=[from,to];
 const cube=s.cube!;
 cube.position.copy(from.center).addScaledVector(from.normal,.15);
 cube.velocity.copy(from.normal).multiplyScalar(-24);
 s.step(1/120);
 expect(cube.guard).toBe(to.id);
 expect(cube.position.distanceTo(to.center)).toBeLessThan(1);
 expect(s.crossings).toBe(0);
});

it('missing progress reads as a new relay',()=>{
 expect(readProgress(null)).toBe(0);
});

it('jumping into an overhead platform stops ascent without moving the player sideways',()=>{
 const s=new Simulation(0);
 s.player.position.set(0,.851,7);s.player.grounded=true;
 const ceiling={id:'overhead platform',kind:'platform' as const,min:new Vector3(-1,1.8,6),max:new Vector3(1,2,8)};
 s.level={...s.level,solids:[...s.level.solids,ceiling]};
 s.step(.1,{wish:new Vector3(),jump:true});
 expect(s.player.position.y+s.player.halfHeight<=1.8).toBe(true);
 expect(s.player.position.x).toBe(0);
 expect(s.player.velocity.y<=0).toBe(true);
});

it('settling inside floor tolerance does not eject a stationary player horizontally',()=>{
 const s=new Simulation(0);
 s.player.position.set(0,.6,7);s.player.velocity.set(0,-1,0);
 s.step(1/120);
 expect(s.player.position.x).toBe(0);
 expect(s.player.position.z).toBe(7);
 expect(s.player.position.y-s.player.halfHeight).toBeGreaterThanOrEqual(0);
 expect(s.player.grounded).toBe(true);
});
