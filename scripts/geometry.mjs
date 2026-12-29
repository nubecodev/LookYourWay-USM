export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

const cross = (a, b) => a.x * b.z - a.z * b.x
const subtract = (a, b) => ({ x: a.x - b.x, z: a.z - b.z })

export function distanceToSegment(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = dx * dx + dz * dz ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz))) : 0
  return distance(p, { x: a.x + t * dx, z: a.z + t * dz })
}

export function distanceToBoundary(p, polygon) {
  let best = Infinity
  for (let i = 0; i < polygon.length; i++) best = Math.min(best, distanceToSegment(p, polygon[i], polygon[(i + 1) % polygon.length]))
  return best
}

export function pointInPolygon(p, polygon, includeBoundary = true) {
  if (polygon.length < 3) return false
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j], b = polygon[i]
    if (distanceToSegment(p, a, b) < 1e-6) return includeBoundary
    if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) inside = !inside
  }
  return inside
}

export function segmentInsidePolygon(a, b, polygon, outsideMargin = 0) {
  const samples = Math.max(2, Math.ceil(distance(a, b)))
  for (let i = 0; i <= samples; i++) {
    const t = i / samples, p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
    if (!pointInPolygon(p, polygon) && distanceToBoundary(p, polygon) > outsideMargin + 1e-6) return false
  }
  return true
}

export function segmentCrossesPolygonInterior(a, b, polygon) {
  if (polygon.length < 3) return false
  const direction = subtract(b, a), intersections = [0, 1]
  for (let i = 0; i < polygon.length; i++) {
    const c = polygon[i], side = subtract(polygon[(i + 1) % polygon.length], c)
    const denominator = cross(direction, side)
    if (Math.abs(denominator) < 1e-9) continue
    const offset = subtract(c, a)
    const t = cross(offset, side) / denominator, u = cross(offset, direction) / denominator
    if (t > 0 && t < 1 && u >= 0 && u <= 1) intersections.push(t)
  }
  intersections.sort((x, y) => x - y)
  for (let i = 1; i < intersections.length; i++) {
    const t = (intersections[i - 1] + intersections[i]) / 2
    if (pointInPolygon({ x: a.x + direction.x * t, z: a.z + direction.z * t }, polygon, false)) return true
  }
  return false
}
