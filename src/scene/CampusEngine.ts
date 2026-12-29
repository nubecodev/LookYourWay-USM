import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'
import { terrainHeight } from '../routing/terrain'
import { RouteOverlay } from './RouteOverlay'
import type { CampusData, CampusRoute, Point } from '../types/campus'

const C={ground:0xe9f1e9,academic:0xe8edf2,workshop:0xb9d8e4,sport:0xd9e8dc,edge:0x56717f,path:0x8caaa8,stairs:0xe3a255,tree:0x3e946b}
export class CampusEngine {
  private scene=new THREE.Scene()
  private camera=new THREE.PerspectiveCamera(44,1,1,3000)
  private renderer=new THREE.WebGLRenderer({antialias:true,alpha:false})
  private labels=new CSS2DRenderer()
  private controls:OrbitControls
  private observer:ResizeObserver
  private frame=0
  private route=new RouteOverlay()
  private currentRoute:CampusRoute|null=null
  private contrast=false
  private objects:THREE.Object3D[]=[]
  private buildingMeshes:THREE.Mesh[]=[]
  private pickableMeshes:THREE.Mesh[]=[]
  private pathMeshes:THREE.Line[]=[]
  private stepMarkers:CSS2DObject[]=[]
  private gpsMarker:THREE.Mesh|null=null
  private originMarker:THREE.Group|null=null
  private originPulse:THREE.Group|null=null
  private originRingMaterial:THREE.MeshBasicMaterial|null=null
  private originLabel:CSS2DObject|null=null
  private raycaster=new THREE.Raycaster()
  private pointer=new THREE.Vector2()
  private pointerDown:{id:number;x:number;y:number}|null=null
  private reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  private data:CampusData
  private accessible=false
  private onSelect:(id:string)=>void
  private onPointerDown=(event:PointerEvent)=>{
    if(event.pointerType==='mouse'&&event.button!==0)return
    this.pointerDown={id:event.pointerId,x:event.clientX,y:event.clientY}
  }
  private onPointerCancel=()=>{this.pointerDown=null}
  private onPointerUp=(event:PointerEvent)=>{
    const start=this.pointerDown
    this.pointerDown=null
    if(!start||start.id!==event.pointerId||Math.hypot(event.clientX-start.x,event.clientY-start.y)>6)return
    const box=this.renderer.domElement.getBoundingClientRect()
    if(!box.width||!box.height)return
    this.pointer.set((event.clientX-box.left)/box.width*2-1,-(event.clientY-box.top)/box.height*2+1)
    this.raycaster.setFromCamera(this.pointer,this.camera)
    const hit=this.raycaster.intersectObjects(this.pickableMeshes,false)[0]
    const id=hit?.object.userData.destination as string|undefined
    if(id)this.onSelect(id)
  }
  constructor(private host:HTMLElement,data:CampusData,onSelect:(id:string)=>void,private debug=false){
    this.data=data;this.onSelect=onSelect
    this.scene.background=new THREE.Color(0xdcebf2)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap
    this.renderer.domElement.style.width='100%';this.renderer.domElement.style.height='100%';this.renderer.domElement.setAttribute('aria-label','Mapa tridimensional interactivo del campus')
    host.append(this.renderer.domElement)
    this.labels.domElement.style.position='absolute';this.labels.domElement.style.inset='0';this.labels.domElement.style.pointerEvents='none'
    host.append(this.labels.domElement)
    this.controls=new OrbitControls(this.camera,this.renderer.domElement)
    this.controls.enableDamping=true;this.controls.minDistance=60;this.controls.maxDistance=1100;this.controls.maxPolarAngle=Math.PI/2.05
    this.camera.position.set(160,260,220);this.controls.target.set(0,0,20)
    this.scene.add(new THREE.HemisphereLight(0xffffff,0x6d899b,2.6))
    const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-150,380,180);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-400;sun.shadow.camera.right=400;sun.shadow.camera.top=400;sun.shadow.camera.bottom=-400;this.scene.add(sun)
    this.build()
    this.scene.add(this.route.group)
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize()
    this.renderer.domElement.addEventListener('pointerdown',this.onPointerDown)
    this.renderer.domElement.addEventListener('pointerup',this.onPointerUp)
    this.renderer.domElement.addEventListener('pointercancel',this.onPointerCancel)
    this.animate()
  }
  private material(color:number){return new THREE.MeshStandardMaterial({color,roughness:0.85,metalness:0.02})}
  private polygon(poly:Point[],height:number,base:number,color:number){
    const shape=new THREE.Shape();poly.forEach((p,i)=>i?shape.lineTo(p.x,-p.z):shape.moveTo(p.x,-p.z))
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,steps:1});geometry.rotateX(-Math.PI/2)
    const mesh=new THREE.Mesh(geometry,this.material(color));mesh.position.y=base;mesh.castShadow=true;mesh.receiveShadow=true;return mesh
  }
  private line(points:Point[],color:number,width=1){
    const geometry=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,terrainHeight(p)+0.35,p.z)))
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color,linewidth:width}));this.scene.add(line);this.pathMeshes.push(line);return line
  }
  private debugLine(a:Point,b:Point,color:number,radius=0.7){
    const start=new THREE.Vector3(a.x,terrainHeight(a)+1.2,a.z),end=new THREE.Vector3(b.x,terrainHeight(b)+1.2,b.z)
    if(start.distanceToSquared(end)<0.001)return
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(start,end),1,radius,6,false),new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false}))
    mesh.renderOrder=3;this.scene.add(mesh)
  }
  private label(text:string,p:Point,height=8,className='map-label'){
    const el=document.createElement('span');el.className=className;el.textContent=text
    const obj=new CSS2DObject(el);obj.position.set(p.x,terrainHeight(p)+height,p.z);this.scene.add(obj);return obj
  }
  private build(){
    const b=this.data.meta.bounds
    const navigableIds=new Set([...this.data.totems,...this.data.destinations].map(place=>place.id))
    const geo=new THREE.PlaneGeometry(b.maxX-b.minX+100,b.maxZ-b.minZ+100,50,50)
    geo.rotateX(-Math.PI/2);geo.translate((b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2)
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++)pos.setY(i,terrainHeight({x:pos.getX(i),z:pos.getZ(i)}))
    geo.computeVertexNormals();const ground=new THREE.Mesh(geo,this.material(C.ground));ground.receiveShadow=true;this.scene.add(ground);this.objects.push(ground)
    for(const space of this.data.spaces){
      const color=space.kind==='wood'?0xb9d7bd:space.kind==='pitch'?0x81b995:space.kind==='parking'?0xbcc9c9:0x8ec9a7
      const mesh=this.polygon(space.polygon,0.12,terrainHeight(space.center)+0.05,color);mesh.receiveShadow=true;this.scene.add(mesh);this.objects.push(mesh)
    }
    this.line(this.data.campus,0x729591)
    for(const road of this.data.roads)this.line(road.points,0x8c9eaa)
    const nodeMap=new Map(this.data.graph.nodes.map(n=>[n.id,n]))
    for(const edge of this.data.graph.edges){const a=nodeMap.get(edge.a),b=nodeMap.get(edge.b);if(!a||!b)continue
      if(this.debug)this.debugLine(a,b,edge.proposed?0xea580c:edge.hasStairs?0xdc2626:0x16a34a,edge.proposed||edge.hasStairs?1:0.65)
      if(edge.hasStairs){this.addStairs(a,b);const m=this.label('🪜',{x:(a.x+b.x)/2,z:(a.z+b.z)/2},7,'stairs-label');m.visible=false;this.stepMarkers.push(m)}
      else if(!this.debug)this.line([a,b],edge.proposed?0xc87556:C.path,edge.proposed?2:1)
    }
    for(const building of this.data.buildings){
      const height=Math.max(5,building.levels*3.5),base=terrainHeight(building.center)
      const mesh=this.polygon(building.polygon,height,base,building.kind==='workshop'?C.workshop:building.kind==='sport'?C.sport:C.academic)
      const destination=building.code||this.data.destinations.find(d=>d.sourceId===building.id)?.id
      if(destination&&navigableIds.has(destination)){mesh.userData.destination=destination;this.pickableMeshes.push(mesh)}
      mesh.userData.kind=building.kind
      this.buildingMeshes.push(mesh);this.scene.add(mesh)
      const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color:C.edge,transparent:true,opacity:0.6}));edges.position.copy(mesh.position);this.scene.add(edges);this.objects.push(edges)
      if(building.code||/FabLab|Gimnasio|Cafetería/i.test(building.name))this.label(building.code||building.name,building.center,height+3)
    }
    for(const poly of this.data.solar){const p=poly.reduce((a,v)=>({x:a.x+v.x/poly.length,z:a.z+v.z/poly.length}),{x:0,z:0});const solar=this.polygon(poly,0.4,terrainHeight(p)+7.6,0x183f64);this.scene.add(solar);this.objects.push(solar)}
    this.addTrees()
    for(const totem of this.data.totems){
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.6,9,8),this.material(0x08447e))
      pole.position.set(totem.point.x,terrainHeight(totem.point)+4.5,totem.point.z)
      pole.userData.destination=totem.id;pole.userData.isTotem=true
      this.scene.add(pole);this.objects.push(pole);this.pickableMeshes.push(pole)
      const touchTarget=new THREE.Mesh(new THREE.CylinderGeometry(5,5,15,12),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide}))
      touchTarget.position.set(totem.point.x,terrainHeight(totem.point)+7.5,totem.point.z)
      touchTarget.userData.destination=totem.id
      this.scene.add(touchTarget);this.pickableMeshes.push(touchTarget)
      this.label(totem.id,totem.point,13,'totem-label')
    }
    if(this.debug)for(const destination of this.data.destinations){
      const entry=nodeMap.get(destination.node)
      if(!entry)continue
      this.debugLine(destination.point,entry,0x7c3aed,0.35)
      const marker=new THREE.Mesh(new THREE.SphereGeometry(2.5,10,8),new THREE.MeshBasicMaterial({color:0x7c3aed,depthTest:false,depthWrite:false}))
      marker.position.set(entry.x,terrainHeight(entry)+3,entry.z);marker.renderOrder=4;this.scene.add(marker)
      this.label(destination.id,entry,7,'debug-entry-label')
    }
    for(const object of this.objects) {
      if(object instanceof THREE.Mesh)object.userData.baseColor=(object.material as THREE.MeshStandardMaterial).color.getHex()
      if(object instanceof THREE.LineSegments)object.userData.baseColor=(object.material as THREE.LineBasicMaterial).color.getHex()
    }
    for(const line of this.pathMeshes)line.userData.baseColor=(line.material as THREE.LineBasicMaterial).color.getHex()
  }
  private addStairs(a:Point,b:Point){
    const length=Math.hypot(b.x-a.x,b.z-a.z),angle=Math.atan2(b.z-a.z,b.x-a.x)
    const count=Math.max(2,Math.round(length/2))
    for(let i=0;i<count;i++){const t=(i+0.5)/count,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
      const step=new THREE.Mesh(new THREE.BoxGeometry(length/count*0.86,0.3,2.6),this.material(C.stairs));step.rotation.y=-angle;step.position.set(p.x,terrainHeight(p)+0.5+i*0.08,p.z);this.scene.add(step);this.objects.push(step)}
  }
  private addTrees(){
    const woods=this.data.spaces.filter(s=>s.kind==='wood'||s.kind==='grass')
    const positions:Point[]=[]
    for(const s of woods) for(let i=0;i<Math.min(24,Math.floor(s.polygon.length*1.5));i++){
      const a=s.polygon[i%s.polygon.length],b=s.polygon[(i*7+3)%s.polygon.length],t=((i*37)%83)/100
      positions.push({x:a.x*(1-t)+b.x*t,z:a.z*(1-t)+b.z*t})
    }
    if(!positions.length)return
    const crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(3.8,10,6),this.material(C.tree),positions.length)
    const dummy=new THREE.Object3D();positions.forEach((p,i)=>{dummy.position.set(p.x,terrainHeight(p)+5,p.z);dummy.rotation.y=i*1.7;dummy.updateMatrix();crowns.setMatrixAt(i,dummy.matrix)})
    this.scene.add(crowns);this.objects.push(crowns)
  }
  setOriginMarker(point:Point|null,label=''){
    if(this.originMarker){
      this.scene.remove(this.originMarker)
      this.originLabel?.element.remove()
      this.originPulse?.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();(object.material as THREE.Material).dispose()}})
      this.originMarker=null;this.originPulse=null;this.originRingMaterial=null;this.originLabel=null
    }
    if(!point)return
    const marker=new THREE.Group()
    marker.position.set(point.x,terrainHeight(point)+0.9,point.z)
    const pulse=new THREE.Group()
    const outline=new THREE.Mesh(new THREE.RingGeometry(4.7,7.3,48),new THREE.MeshBasicMaterial({color:0x000000,side:THREE.DoubleSide,depthTest:false,depthWrite:false}))
    outline.rotation.x=-Math.PI/2;outline.renderOrder=20;pulse.add(outline)
    const ringMaterial=new THREE.MeshBasicMaterial({color:this.contrast?0xffe500:0x00a79a,side:THREE.DoubleSide,transparent:true,opacity:1,depthTest:false,depthWrite:false})
    const ring=new THREE.Mesh(new THREE.RingGeometry(5.15,6.85,48),ringMaterial)
    ring.rotation.x=-Math.PI/2;ring.position.y=0.04;ring.renderOrder=21;pulse.add(ring)
    marker.add(pulse)
    const element=document.createElement('span')
    element.className='origin-label'
    element.textContent=`Estás aquí · ${label}`
    const labelObject=new CSS2DObject(element)
    labelObject.position.set(0,11,0)
    marker.add(labelObject)
    this.scene.add(marker)
    this.originMarker=marker;this.originPulse=pulse;this.originRingMaterial=ringMaterial;this.originLabel=labelObject
  }
  setRoute(route:CampusRoute|null,accessible:boolean,contrast:boolean){this.currentRoute=route;this.accessible=accessible;this.route.set(route,accessible,contrast);this.stepMarkers.forEach(m=>m.visible=accessible)}
  setContrast(value:boolean){this.contrast=value;this.scene.background=new THREE.Color(value?0x05070b:0xdcebf2)
    for(const mesh of this.buildingMeshes){
      const material=mesh.material as THREE.MeshStandardMaterial
      material.color.setHex(value?0xffffff:mesh.userData.kind==='workshop'?C.workshop:mesh.userData.kind==='sport'?C.sport:C.academic)
      material.emissive.setHex(value?0xffffff:0x000000)
      material.emissiveIntensity=value?1:0
    }
    for(const object of this.objects) {
      if(object instanceof THREE.Mesh)(object.material as THREE.MeshStandardMaterial).color.setHex(value?(object.userData.isTotem?0xffe500:object===this.objects[0]?0x050505:object.userData.baseColor===C.tree?0xffffff:0x242424):object.userData.baseColor)
      if(object instanceof THREE.LineSegments)(object.material as THREE.LineBasicMaterial).color.setHex(value?0x000000:object.userData.baseColor)
    }
    for(const line of this.pathMeshes)(line.material as THREE.LineBasicMaterial).color.setHex(value?0xffffff:line.userData.baseColor)
    if(this.gpsMarker)(this.gpsMarker.material as THREE.MeshBasicMaterial).color.setHex(value?0xffe500:0x236cff)
    this.originRingMaterial?.color.setHex(value?0xffe500:0x00a79a)
    this.route.set(this.currentRoute,this.accessible,value)
  }
  setGps(p:Point|null){if(this.gpsMarker){this.scene.remove(this.gpsMarker);this.gpsMarker.geometry.dispose();(this.gpsMarker.material as THREE.Material).dispose();this.gpsMarker=null}if(p){this.gpsMarker=new THREE.Mesh(new THREE.SphereGeometry(3.5,16,12),new THREE.MeshBasicMaterial({color:this.contrast?0xffe500:0x236cff}));this.gpsMarker.position.set(p.x,terrainHeight(p)+4,p.z);this.scene.add(this.gpsMarker)}}
  zoom(factor:number){this.camera.position.sub(this.controls.target).multiplyScalar(factor).add(this.controls.target);this.controls.update()}
  top(){this.camera.position.set(this.controls.target.x+0.01,600,this.controls.target.z);this.controls.update()}
  reset(){this.camera.position.set(160,260,220);this.controls.target.set(0,0,20);this.controls.update()}
  rotate(value:boolean){this.controls.autoRotate=value;this.controls.autoRotateSpeed=0.8}
  focus(p:Point){this.controls.target.set(p.x,terrainHeight(p),p.z);this.camera.position.set(p.x+95,terrainHeight(p)+140,p.z+120);this.controls.update()}
  private resize(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);this.labels.setSize(w,h)}
  private animate=()=>{this.frame=requestAnimationFrame(this.animate);this.controls.update();const time=performance.now();this.route.animate(time);if(this.originPulse){const pulse=this.reducedMotion.matches?0:(Math.sin(time*0.003)+1)/2;this.originPulse.scale.setScalar(1+pulse*0.16);if(this.originRingMaterial)this.originRingMaterial.opacity=0.85+pulse*0.15}this.renderer.render(this.scene,this.camera);this.labels.render(this.scene,this.camera)}
  dispose(){cancelAnimationFrame(this.frame);this.observer.disconnect();this.renderer.domElement.removeEventListener('pointerdown',this.onPointerDown);this.renderer.domElement.removeEventListener('pointerup',this.onPointerUp);this.renderer.domElement.removeEventListener('pointercancel',this.onPointerCancel);this.controls.dispose();this.scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.LineSegments){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}});this.renderer.dispose();this.host.replaceChildren()}
}
