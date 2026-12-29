import fs from 'node:fs'
import path from 'node:path'

const data = JSON.parse(fs.readFileSync(new URL('../src/data/campus-data.json', import.meta.url), 'utf8'))
const { lat, lon } = data.meta.origin
const cos = Math.cos(lat * Math.PI / 180)
const wgs84 = p => [+(lon + p.x / (111320 * cos)).toFixed(7), +(lat - p.z / 111320).toFixed(7)]
const ring = polygon => {
  const points = polygon.map(wgs84)
  if (points.length && (points[0][0] !== points.at(-1)[0] || points[0][1] !== points.at(-1)[1])) points.push(points[0])
  return points
}
const feature = (geometry, properties) => ({ type: 'Feature', geometry, properties })
const line = (a, b) => ({ type: 'LineString', coordinates: [wgs84(a), wgs84(b)] })
const dottedLink = (a, b) => {
  const length = Math.hypot(b.x - a.x, b.z - a.z)
  if (length < 0.1) return line(a, b)
  const pointAt = meters => ({ x: a.x + (b.x - a.x) * meters / length, z: a.z + (b.z - a.z) * meters / length })
  const coordinates = []
  for (let start = 0; start < length; start += 3) coordinates.push([wgs84(pointAt(start)), wgs84(pointAt(Math.min(start + 1.5, length)))])
  return { type: 'MultiLineString', coordinates }
}
const graphNodes = new Map(data.graph.nodes.map(node => [node.id, node]))
const features = [feature({ type: 'Polygon', coordinates: [ring(data.campus)] }, {
  name: 'Perímetro del campus', kind: 'campus', stroke: '#073b74', 'stroke-width': 3, fill: '#073b74', 'fill-opacity': 0
})]

for (const building of data.buildings) features.push(feature({ type: 'Polygon', coordinates: [ring(building.polygon)] }, {
  name: building.name, code: building.code || '', kind: 'building', stroke: '#64748b', 'stroke-width': 1, fill: '#64748b', 'fill-opacity': 0.25
}))

for (const edge of data.graph.edges) {
  const a = graphNodes.get(edge.a), b = graphNodes.get(edge.b)
  if (!a || !b) throw new Error(`Faltan nodos de la arista ${edge.id || `${edge.a}-${edge.b}`}`)
  const color = edge.proposed ? '#ea580c' : edge.hasStairs ? '#dc2626' : '#16a34a'
  features.push(feature(line(a, b), {
    name: edge.name || edge.id || `${edge.a}-${edge.b}`, edgeId: edge.id, osmWayId: edge.osmWayId ?? null,
    meters: edge.meters, kind: edge.kind, hasStairs: edge.hasStairs, proposed: edge.proposed,
    verified: edge.verified ?? null, customPathId: edge.customPathId ?? null,
    stroke: color, 'stroke-width': edge.proposed || edge.hasStairs ? 4 : 2
  }))
}

for (const totem of data.totems) features.push(feature({ type: 'Point', coordinates: wgs84(totem.point) }, {
  name: `${totem.id} · ${totem.name}`, id: totem.id, node: totem.node, kind: 'totem', markerColor: '#1d4ed8', 'marker-color': '#1d4ed8', 'marker-size': 'medium'
}))

for (const destination of data.destinations) {
  const entry = graphNodes.get(destination.node)
  if (!entry) throw new Error(`Falta el nodo de entrada de ${destination.id}`)
  features.push(feature({ type: 'Point', coordinates: wgs84(entry) }, {
    name: `Entrada ${destination.id} · ${destination.name}`, id: destination.id, node: destination.node,
    kind: 'destination_entry', markerColor: '#7c3aed', 'marker-color': '#7c3aed', 'marker-size': 'small'
  }))
  features.push(feature(dottedLink(destination.point, entry), {
    name: `Enganche ${destination.id} · ${destination.name}`, id: destination.id, node: destination.node,
    kind: 'destination_link', meters: +Math.hypot(destination.point.x - entry.x, destination.point.z - entry.z).toFixed(2),
    stroke: '#7c3aed', 'stroke-width': 1, 'stroke-dasharray': '2,4', 'stroke-opacity': 0.9
  }))
}

const output = path.resolve('.local-notes/debug-graph.geojson')
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, JSON.stringify({ type: 'FeatureCollection', features }, null, 2) + '\n')
console.log(`GeoJSON creado: ${output} (${features.length} elementos; ${data.graph.edges.length} aristas, ${data.destinations.length} destinos).`)
