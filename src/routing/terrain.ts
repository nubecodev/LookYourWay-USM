import type { Point } from '../types/campus'
// Approximate terraces for visual orientation; no surveyed elevation data is available.
export function terrainHeight(p:Point):number {
  const south = Math.max(0, p.z)
  return 0.35 + 0.012*south + 0.5/(1+Math.exp((-p.z-65)/12)) + 0.65/(1+Math.exp((-p.z+75)/12))
}
