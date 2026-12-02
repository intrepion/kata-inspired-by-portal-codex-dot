export class Vector3 {
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 toArray(){return [this.x||0,this.y||0,this.z||0]}
 clone(){return new Vector3(this.x,this.y,this.z)}
 copy(v){return this.set(v.x,v.y,v.z)}
 lengthSq(){return this.dot(this)}
 length(){return Math.sqrt(this.lengthSq())}
 distanceTo(v){return this.clone().sub(v).length()}
 clampLength(a,b){const l=this.length();return this.multiplyScalar(Math.max(a,Math.min(b,l))/(l||1))}
 add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z)}
 sub(v){return this.set(this.x-v.x,this.y-v.y,this.z-v.z)}
 multiplyScalar(s){return this.set(this.x*s,this.y*s,this.z*s)}
 addScaledVector(v,s){return this.set(this.x+v.x*s,this.y+v.y*s,this.z+v.z*s)}
 normalize(){const n=Math.hypot(this.x,this.y,this.z);return n?this.multiplyScalar(1/n):this}
 dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}
 crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)}
 lerp(v,t){return this.set(this.x+(v.x-this.x)*t,this.y+(v.y-this.y)*t,this.z+(v.z-this.z)*t)}
}
export class Matrix4{
 makeBasis(...v){this.basis=v.map(a=>a.toArray());return this}
 setPosition(p){this.position=p.toArray();return this}
}
export class Box3 {
 constructor(min,max){Object.assign(this,{min,max})}
 intersectsBox(box){return ['x','y','z'].every(i=>this.min[i]<=box.max[i]&&this.max[i]>=box.min[i]);}
}
export class Ray{
 constructor(origin,direction){Object.assign(this,{origin,direction})}
 at(t,target){return target.copy(this.origin).addScaledVector(this.direction,t)}
 intersectBox(box,target){
  let tMin=-Infinity,tMax=Infinity;
  for(const axis of ['x','y','z']){
   const v=this.direction[axis],o=this.origin[axis];
   if(!v){if(o<box.min[axis]||o>box.max[axis])return null; continue;}
   const a=(box.min[axis]-o)/v,b=(box.max[axis]-o)/v;
   tMin=Math.max(tMin,Math.min(a,b));tMax=Math.min(tMax,Math.max(a,b));
   if(tMin>tMax)return null;
  }
  return tMax<0?null:this.at(tMin<0?tMax:tMin,target);
 }
}
