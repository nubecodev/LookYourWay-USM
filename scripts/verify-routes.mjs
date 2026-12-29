import fs from 'node:fs'
import { distance, pointInPolygon, segmentCrossesPolygonInterior } from './geometry.mjs'
import { findRoute } from '../src/routing/dijkstra.ts'

const data=JSON.parse(fs.readFileSync(new URL('../src/data/campus-data.json',import.meta.url),'utf8'))
const allPlaces=[...data.totems,...data.destinations]
const nodes=new Map(data.graph.nodes.map(node=>[node.id,node]))
const {lat,lon}=data.meta.origin,cos=Math.cos(lat*Math.PI/180)
const wgs84=p=>({lat:+(lat-p.z/111320).toFixed(7),lon:+(lon+p.x/(111320*cos)).toFixed(7)})
const label=edge=>edge.id||`edge-${[edge.a,edge.b].sort().join('-')}`
let checked=0
const errors=[],detours=new Map()
for(const origin of allPlaces)for(const destination of allPlaces)for(const accessible of [false,true]){
  if(origin.id===destination.id)continue
  const route=findRoute(data,origin.node,destination.node,accessible)
  checked++
  if(!route||route.nodes[0]!==origin.node||route.nodes.at(-1)!==destination.node||!Number.isFinite(route.meters)||(accessible&&route.stairs!==0)){
    errors.push(`${origin.id} → ${destination.id} (${accessible?'accesible':'general'})`)
    continue
  }
  const straight=distance(origin.point,destination.point)
  if(straight>20&&route.meters/straight>2.5){
    const key=[origin.id,destination.id].sort().join('|'),factor=route.meters/straight
    if(!detours.has(key)||detours.get(key).factor<factor)detours.set(key,{from:origin.id,to:destination.id,mode:accessible?'accesible':'general',meters:route.meters,straight,factor})
  }
}
if(errors.length){console.error(`${errors.length} rutas inválidas:`,errors.slice(0,30).join(', '));process.exitCode=1}
else console.log(`Verificadas ${checked}/${checked} rutas: ${allPlaces.length} orígenes × ${allPlaces.length-1} destinos distintos × 2 modos; 0 escaleras en modo accesible.`)

const buildingCrossings=[],outsideEdges=[],connectors=[]
for(const edge of data.graph.edges){
  const a=nodes.get(edge.a),b=nodes.get(edge.b)
  if(!a||!b){errors.push(`Nodo ausente en ${label(edge)}`);process.exitCode=1;continue}
  for(const building of data.buildings)if(segmentCrossesPolygonInterior(a,b,building.polygon))buildingCrossings.push(`${label(edge)} → ${building.name}`)
  const outside=[a,b].filter(point=>!pointInPolygon(point,data.campus))
  if(outside.length)outsideEdges.push(`${label(edge)} (${outside.map(point=>`${point.id}: ${JSON.stringify(wgs84(point))}`).join('; ')})`)
  if(edge.proposed)connectors.push(`${label(edge)} · ${edge.meters.toFixed(2)} m · ${JSON.stringify(wgs84(a))} → ${JSON.stringify(wgs84(b))}`)
}
const distantEntries=data.destinations.flatMap(place=>{
  const node=nodes.get(place.node)
  return node&&distance(place.point,node)>18?[`${place.id} · ${place.name}: ${distance(place.point,node).toFixed(2)} m (${place.node})`]:[]
})
const print=(title,items)=>{
  console.log(`\n${title}: ${items.length}`)
  for(const item of items)console.log(`  - ${item}`)
}
console.log('\nAuditoría geométrica')
print('Aristas que cruzan edificios',buildingCrossings)
print('Aristas con nodos fuera del campus',outsideEdges)
print('Conectores propuestos',connectors)
print('Top 10 rutas con factor de rodeo > 2.5 (distancia recta > 20 m)',[...detours.values()].sort((a,b)=>b.factor-a.factor).slice(0,10).map(item=>`${item.from} ↔ ${item.to} (${item.mode}): ${item.meters.toFixed(1)} m / ${item.straight.toFixed(1)} m = ${item.factor.toFixed(2)}×`))
print('Destinos con nodo de enganche a más de 18 m',distantEntries)
