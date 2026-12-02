import {Vector3 as Vec} from './math.mjs';
export class Vector3 extends Vec { applyQuaternion(){return this} }
export class Vector2 extends Vec {}
class Object3D {
 position=new Vector3();scale=new Vector3(1,1,1);up=new Vector3(0,1,0);rotation=new Vector3();quaternion={setFromRotationMatrix:m=>{this.matrix=m}};visible=true;children=[];userData={};
 add(v){this.children.push(v)} remove(v){this.children=this.children.filter(x=>x!==v)} clear(){this.children=[]} traverse(fn){fn(this);for(const x of this.children)x.traverse(fn)}
}
export class Group extends Object3D {}
export class Scene extends Group {}
export class PerspectiveCamera extends Object3D {
 updateProjectionMatrix(){} updateMatrixWorld(){}
 copy(c){this.position.copy(c.position);this.rotation.copy(c.rotation);return this}
 lookAt(point){this.lookingAt=point} getWorldDirection(v){return v.set(0,0,-1)}
}
class Disposable {constructor(...args){this.args=args} dispose(){this.disposed=true}}
export class BufferGeometry extends Disposable {setAttribute(name,value){this[name]=value}}
export class BoxGeometry extends BufferGeometry{} export class CylinderGeometry extends BoxGeometry{} export class PlaneGeometry extends BoxGeometry{} export class EdgesGeometry extends BoxGeometry{} export class TubeGeometry extends BoxGeometry{} export class ShapeGeometry extends BoxGeometry{}
export class Texture extends Disposable{} export class CanvasTexture extends Texture{}
export class Color {constructor(v){this.set(v)} set(v){this.value=v}}
export class MeshBasicMaterial extends Disposable {constructor(o){super();Object.assign(this,o)}}
export class MeshStandardMaterial extends MeshBasicMaterial {constructor(o){super(o);this.emissive=new Color(o.emissive)}}
export class ShaderMaterial extends MeshBasicMaterial{} export class PointsMaterial extends MeshBasicMaterial{} export class LineBasicMaterial extends MeshBasicMaterial{}
export class Mesh extends Object3D {constructor(geometry,material){super();Object.assign(this,{geometry,material})}}
export class LineSegments extends Mesh{} export class Points extends Mesh{}
export class GridHelper extends Object3D{} export class PointLight extends Object3D{} export class HemisphereLight extends Object3D{} export class DirectionalLight extends Object3D{}
export class Fog extends Disposable{} export class CatmullRomCurve3 extends Disposable{} export class Float32BufferAttribute extends Disposable{}
export class Plane {constructor(normal,constant){Object.assign(this,{normal,constant})}}
export class Shape {
 points=[];
 absellipse(x,y,w,h){this.moveTo(x+w,y);this.lineTo(x,y+h);this.kind='ellipse'}
 moveTo(x,y){this.points.push({x,y})} lineTo(x,y){this.points.push({x,y})}
 closePath(){this.closed=true}
 getPoints(){return this.points}
}
export class WebGLRenderTarget extends Disposable {
 texture=new Texture();constructor(w,h){super();this.setSize(w,h)} setSize(w,h){this.width=w;this.height=h}
}
export class WebGLRenderer {
 calls=[];clippingPlanes=[];target=null;
 setPixelRatio(dpr){this.dpr=dpr} setClearColor(v){this.clearColor=v} setSize(w,h){this.width=w;this.height=h}
 getDrawingBufferSize(v){return v.set(this.width*this.dpr,this.height*this.dpr)}
 setRenderTarget(target){this.target=target}
 render(scene,camera){this.calls.push({target:this.target,clipping:this.clippingPlanes,slots:scene.children.at(-1).children.filter(x=>x.userData.slot!==undefined).map(x=>x.visible),position:camera.position.toArray()})}
}
export const SRGBColorSpace='srgb', ACESFilmicToneMapping='aces', DoubleSide='double';
