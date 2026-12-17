import fs from 'node:fs'
import { findRoute } from '../src/routing/dijkstra.ts'
const data=JSON.parse(fs.readFileSync(new URL('../src/data/campus-data.json',import.meta.url),'utf8'))
let checked=0
const errors=[]
for(const totem of data.totems) for(const dest of data.destinations) for(const accessible of [false,true]) {
  const route=findRoute(data,totem.node,dest.node,accessible)
  checked++
  if(!route || (accessible && route.stairs!==0)) errors.push(`${totem.id} → ${dest.id} (${accessible?'accesible':'general'})`)
}
if(errors.length){console.error('Rutas inválidas:',errors.join(', '));process.exitCode=1}
else console.log(`Verificadas ${checked}/${checked} rutas: ${data.totems.length} tótems × ${data.destinations.length} destinos × 2 modos; 0 escaleras en modo accesible.`)
