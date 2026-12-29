import fs from 'node:fs'
import { findRoute } from '../src/routing/dijkstra.ts'
const data=JSON.parse(fs.readFileSync(new URL('../src/data/campus-data.json',import.meta.url),'utf8'))
const allPlaces=[...data.totems,...data.destinations]
let checked=0
const errors=[]
for(const origin of allPlaces) for(const destination of allPlaces) for(const accessible of [false,true]) {
  if(origin.id===destination.id)continue
  const route=findRoute(data,origin.node,destination.node,accessible)
  checked++
  if(!route || route.nodes[0]!==origin.node || route.nodes.at(-1)!==destination.node || !Number.isFinite(route.meters) || (accessible && route.stairs!==0)) errors.push(`${origin.id} → ${destination.id} (${accessible?'accesible':'general'})`)
}
if(errors.length){console.error(`${errors.length} rutas inválidas:`,errors.slice(0,30).join(', '));process.exitCode=1}
else console.log(`Verificadas ${checked}/${checked} rutas: ${allPlaces.length} orígenes × ${allPlaces.length-1} destinos distintos × 2 modos; 0 escaleras en modo accesible.`)
