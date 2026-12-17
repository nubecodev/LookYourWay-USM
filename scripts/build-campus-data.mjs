import fs from 'node:fs'
import path from 'node:path'

const source = path.resolve('osm-usm-vina.json')
if (!fs.existsSync(source)) throw new Error(`Falta el respaldo OSM local: ${source}`)
const elements = JSON.parse(fs.readFileSync(source, 'utf8')).elements
const nodes = new Map(elements.filter(e => e.type === 'node').map(e => [e.id, e]))
const ways = new Map(elements.filter(e => e.type === 'way').map(e => [e.id, e]))
const relations = elements.filter(e => e.type === 'relation')
const origin = { lat: -33.0366, lon: -71.4867 }
const cos = Math.cos(origin.lat * Math.PI / 180)
const project = p => ({ x: +((p.lon - origin.lon) * 111320 * cos).toFixed(2), z: +((origin.lat - p.lat) * 111320).toFixed(2) })
const point = id => { const n = nodes.get(id); return n ? project(n) : null }
const coords = w => (w.nodes || []).map(point).filter(Boolean)
const center = polygon => polygon.reduce((a, p) => ({ x: a.x + p.x / polygon.length, z: a.z + p.z / polygon.length }), { x: 0, z: 0 })
const dist = (a, b) => Math.hypot(a.x-b.x, a.z-b.z)
const campusWay = ways.get(155042564)
if (!campusWay) throw new Error('No se encontró el polígono del campus way 155042564')
const campus = coords(campusWay)
const bounds = campus.reduce((b,p) => ({minX:Math.min(b.minX,p.x),maxX:Math.max(b.maxX,p.x),minZ:Math.min(b.minZ,p.z),maxZ:Math.max(b.maxZ,p.z)}), {minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity})
const nearby = p => p && p.x >= bounds.minX-45 && p.x <= bounds.maxX+45 && p.z >= bounds.minZ-45 && p.z <= bounds.maxZ+45
const title = t => t?.name || t?.['building:name'] || t?.ref || ''
const buildings = []
const spaces = []
const roads = []
const wayIdsInMultipolygons = new Set()
function addBuilding(id, tags, poly, sourceType='way') {
  if (poly.length < 4 || !nearby(center(poly))) return
  const name = title(tags) || `Edificio OSM ${id}`
  const match = name.match(/^Edificio\s+(C1|C2|[A-Z])$/i)
  const code = match?.[1]?.toUpperCase()
  if (buildings.some(b => b.id === `${sourceType}-${id}`)) return
  buildings.push({ id: `${sourceType}-${id}`, osmId:id, name, code, polygon:poly, center:center(poly), levels:Number(tags['building:levels']) || (code === 'R' ? 4 : 2), kind: /Gimnas|deport/i.test(name) ? 'sport' : /FabLab|Taller|Edificio C\b/i.test(name) ? 'workshop' : 'academic', tags })
}
for (const rel of relations) {
  if (rel.tags?.type !== 'multipolygon' || !rel.tags?.building) continue
  const outer = rel.members?.filter(m => m.type === 'way' && m.role === 'outer') || []
  for (let i=0;i<outer.length;i++) { const w=ways.get(outer[i].ref); if (!w) continue; wayIdsInMultipolygons.add(w.id); addBuilding(`${rel.id}-${i}`, rel.tags, coords(w), 'relation') }
}
for (const w of ways.values()) {
  const t=w.tags || {}; const poly=coords(w); const c=poly.length ? center(poly) : null
  if (!nearby(c)) continue
  if (t.building && !wayIdsInMultipolygons.has(w.id)) addBuilding(w.id,t,poly)
  if (poly.length >= 3 && (t.leisure || t.landuse === 'grass' || t.natural === 'wood' || t.amenity === 'parking' || t.area === 'yes')) {
    if (!t.building) {
      const mappedName={107921215:'Estacionamiento Norte',155042607:'Multicancha',155042608:'Cancha de Básquetbol',155042609:'Cancha de Fútbol',155042610:'Estacionamiento Interior'}[w.id]
      spaces.push({ id:`way-${w.id}`, name:mappedName || title(t) || (t.natural === 'wood' ? 'Bosque poniente' : t.landuse === 'grass' ? 'Área verde' : t.amenity === 'parking' ? 'Estacionamiento' : 'Espacio abierto'), kind: t.leisure || t.landuse || t.natural || t.amenity || 'plaza', polygon:poly, center:c, tags:t })
    }
  }
  if (t.highway && /Federico Santa Mar|Olivar/i.test(title(t))) roads.push({id:`way-${w.id}`,name:title(t),points:poly})
}
const poi = []
for (const e of elements) {
  const t=e.tags || {}; const name=title(t)
  if (!name || !/(Edificio|FabLab|Gimnas|Cafeter|Biblioteca|Casino|Kiosco|Impres|RREE|Plaza Cívica|Patio Central|Cancha|Multicancha|Estacionamiento|Banco Santander)/i.test(name)) continue
  const p=e.type==='node' ? project(e) : e.type==='way' ? center(coords(e)) : null
  if (!nearby(p)) continue
  poi.push({id:`${e.type}-${e.id}`,name,point:p,tags:t})
}
// Solar installation is mapped as an OSM relation over the C roof.
const solar = relations.filter(r => /PMGD PFV UTFSM Viña del Mar/i.test(r.tags?.name || '')).flatMap(r => (r.members || []).filter(m=>m.type==='way').map(m=>ways.get(m.ref)).filter(Boolean).map(w=>coords(w)).filter(p=>p.length>=3 && nearby(center(p))))
// OSM nodes are preserved as graph vertices. Endpoint welding is limited to nearby pedestrian endpoints.
const graphNodes = new Map()
const edges = []
const edgeKeys = new Set()
const endpointIds = new Set()
function ensure(id,p) { if (!graphNodes.has(id)) graphNodes.set(id,{id,...p}) }
function edge(a,b,hasStairs=false,kind='osm',proposed=false) {
  if (a===b || !graphNodes.has(a) || !graphNodes.has(b)) return
  const key=[a,b].sort().join('|') + `|${hasStairs ? 'stairs' : 'level'}`; if(edgeKeys.has(key)) return
  edgeKeys.add(key); edges.push({a,b,meters:+dist(graphNodes.get(a),graphNodes.get(b)).toFixed(2),hasStairs,kind,proposed})
}
for (const w of ways.values()) {
  const h=w.tags?.highway
  if (!['service','footway','path','steps','pedestrian'].includes(h)) continue
  const ids=(w.nodes||[]).filter(id => nearby(point(id)))
  if (ids.length<2) continue
  for (const id of ids) ensure(String(id),point(id))
  for (let i=1;i<ids.length;i++) edge(String(ids[i-1]),String(ids[i]),h==='steps',h)
  endpointIds.add(String(ids[0])); endpointIds.add(String(ids.at(-1)))
}
const graphList = [...graphNodes.values()]
const endpoints=[...endpointIds].map(id=>graphNodes.get(id))
for (let i=0;i<endpoints.length;i++) for(let j=i+1;j<endpoints.length;j++) {
  const a=endpoints[i], b=endpoints[j]
  if(dist(a,b)>0.2 && dist(a,b)<2.5) edge(a.id,b.id,false,'weld')
}
console.log('Red inicial:', graphList.length, 'nodos;', edges.length, 'tramos')
function components(accessible) {
  const adj=new Map(graphList.map(n=>[n.id,[]]))
  for(const e of edges) if(!accessible || !e.hasStairs) { adj.get(e.a).push(e.b); adj.get(e.b).push(e.a) }
  const seen=new Set(), groups=[]
  for(const n of graphList) if(!seen.has(n.id)) {const q=[n.id], group=[];seen.add(n.id);for(let i=0;i<q.length;i++){const id=q[i];group.push(id);for(const next of adj.get(id))if(!seen.has(next)){seen.add(next);q.push(next)}}groups.push(group)}
  return groups.sort((a,b)=>b.length-a.length)
}
// Connect isolated mapped path segments at their nearest endpoints. These are proposed links requiring field review.
let bridges=0
console.log('Componentes iniciales:', components(true).map(g=>g.length).slice(0,20), 'total', components(true).length)
while(true) {
  const groups=components(true)
  if(groups.length===1) break
  const main=groups[0].map(id=>graphNodes.get(id))
  let best=null
  for(const group of groups.slice(1)) for(const id of group) {
    const a=graphNodes.get(id)
    for(const b of main) {const d=dist(a,b);if(!best || d<best.d)best={a,b,d}}
  }
  if(!best) break
  edge(best.a.id,best.b.id,false,'proposed_connector',true)
  bridges++
  if(bridges>100) throw new Error('Demasiados componentes de caminos aislados')
}
function nearest(p) { let best=null; for(const n of graphList){const d=dist(p,n);if(!best||d<best.d)best={n,d}} return best?.n }
const plaza=spaces.find(s=>s.name==='Plaza Cívica')?.center || project({lat:-33.03618,lon:-71.48658})
const c2=buildings.find(b=>b.code==='C2')?.center || project({lat:-33.03764,lon:-71.48670})
const u=buildings.find(b=>b.code==='U')?.center || c2
const workshop={x:(c2.x+u.x)/2,z:(c2.z+u.z)/2}
const requested = [
  ['T1','Acceso principal · Av. Federico Santa María',project({lat:-33.03499,lon:-71.48692})],
  ['T2','Plaza Cívica · sector P–H–A–G',plaza],
  ['T3','Talleres e Informática · C1–C2–U',workshop]
]
const totems=requested.map(([id,name,target])=>{const n=nearest(target);return{id,name,point:{x:n.x,z:n.z},node:n.id}})
const destinations=[]
function addDestination(id,name,p,kind,sourceId) {if(!p)return;const n=nearest(p);if(!n)return; destinations.push({id,name,kind,point:p,node:n.id,sourceId})}
const needed=['A','B','C','C1','C2','D','E','F','G','H','J','M','P','R','S','U']
for(const code of needed) {
  const b=buildings.find(b=>b.code===code)
  const p=poi.find(p=>new RegExp(`Edificio ${code}\\b`,'i').test(p.name))
  if(b || p) addDestination(code,`Edificio ${code}`,b?.center||p.point,'building',b?.id||p.id)
}
const extra=[['FAB','FabLab'],['GYM','Gimnasio'],['CAFE','Cafetería Tía Rebeca'],['LIB','Biblioteca'],['CAS','Casino'],['KIO','Kiosco'],['IMP','Impresiones'],['RREE','RREE'],['PLAZA','Plaza Cívica'],['PATIO','Patio Central'],['FUT','Cancha de Fútbol'],['MULTI','Multicancha'],['BASK','Cancha de Básquetbol'],['PARK','Estacionamiento Norte']]
for(const [id,label] of extra) {
  const patterns={FUT:/fútbol|football|soccer/i,MULTI:/muticancha|multicancha/i,BASK:/basketball|básquet/i,PARK:/estacionamiento|parking/i}
  const matches=n=>patterns[id] ? patterns[id].test(n) : n.toLowerCase().includes(label.toLowerCase())
  const found=poi.find(p=>matches(p.name))||spaces.find(s=>matches(s.name))||buildings.find(b=>matches(b.name))
  if(found)addDestination(id,label,found.point||found.center,'place',found.id)
}
for(const [id,label,wayId] of [['FUT','Cancha de Fútbol',155042609],['PARK','Estacionamiento Norte',107921215]]) {
  if(destinations.some(d=>d.id===id))continue
  const w=ways.get(wayId),poly=w&&coords(w)
  if(poly?.length)addDestination(id,label,center(poly),'place',`way-${wayId}`)
}
if(needed.some(id=>!destinations.some(d=>d.id===id))) throw new Error(`Faltan edificios: ${needed.filter(id=>!destinations.some(d=>d.id===id)).join(', ')}`)
// Keep only proposed links needed to reach a selected destination from the totems.
const targets=[...totems,...destinations].map(p=>p.node)
function targetsConnected(){
  const adj=new Map(graphList.map(n=>[n.id,[]]))
  for(const e of edges)if(!e.hasStairs){adj.get(e.a).push(e.b);adj.get(e.b).push(e.a)}
  const seen=new Set([targets[0]]),q=[targets[0]]
  for(let i=0;i<q.length;i++)for(const id of adj.get(q[i])||[])if(!seen.has(id)){seen.add(id);q.push(id)}
  return targets.every(id=>seen.has(id))
}
for(let i=edges.length-1;i>=0;i--)if(edges[i].proposed){const [candidate]=edges.splice(i,1);if(!targetsConnected())edges.splice(i,0,candidate)}
bridges=edges.filter(e=>e.proposed).length
const result={meta:{source:'OpenStreetMap local',sourceFile:'osm-usm-vina.json',generatedAt:new Date().toISOString(),origin,bounds,proposedConnectors:bridges,note:'Los conectores propuestos no confirman rampas ni condiciones de accesibilidad en terreno.'},campus,buildings,spaces,roads,solar,poi,graph:{nodes:graphList,edges},totems,destinations}
fs.mkdirSync(path.resolve('src/data'),{recursive:true})
fs.writeFileSync(path.resolve('src/data/campus-data.json'),JSON.stringify(result))
console.log(`Generados ${buildings.length} edificios, ${spaces.length} espacios, ${graphList.length} nodos, ${edges.length} tramos, ${bridges} conectores propuestos, ${destinations.length} destinos.`)
