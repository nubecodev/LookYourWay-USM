import * as THREE from 'three'
import { terrainHeight } from '../routing/terrain'
import type { CampusRoute } from '../types/campus'

export class RouteOverlay {
  group=new THREE.Group()
  private marker:THREE.Mesh|null=null
  private curve:THREE.CatmullRomCurve3|null=null
  set(route:CampusRoute|null,accessible:boolean,contrast:boolean){
    this.group.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}})
    this.group.clear();this.marker=null;this.curve=null
    if(!route||route.points.length<2)return
    const points=route.points.map(p=>new THREE.Vector3(p.x,terrainHeight(p)+0.65,p.z))
    this.curve=new THREE.CatmullRomCurve3(points,false,'centripetal')
    const color=contrast?0xffe600:accessible?0x2ee4d1:0xf4bc3b
    const tube=new THREE.Mesh(new THREE.TubeGeometry(this.curve,Math.max(60,points.length*4),contrast?1.5:1,6,false),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.93}))
    this.group.add(tube)
    const end=points.at(-1)!
    const pin=new THREE.Mesh(new THREE.ConeGeometry(3.3,9,12),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0.4}))
    pin.rotation.x=Math.PI;pin.position.copy(end).add(new THREE.Vector3(0,7,0));this.group.add(pin)
    this.marker=new THREE.Mesh(new THREE.SphereGeometry(2.8,16,12),new THREE.MeshBasicMaterial({color:contrast?0xffffff:0xffffff}))
    this.group.add(this.marker)
  }
  animate(time:number){if(this.marker&&this.curve)this.marker.position.copy(this.curve.getPoint((time*0.00006)%1)).add(new THREE.Vector3(0,1.2,0))}
}
