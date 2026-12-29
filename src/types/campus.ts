export type Point = { x: number; z: number }
export type GraphNode = Point & { id: string }
export type GraphEdge = { a: string; b: string; meters: number; hasStairs: boolean; kind: string; proposed: boolean; id?: string; osmWayId?: number; name?: string; verified?: boolean; customPathId?: string }
export type Place = { id: string; name: string; point: Point; node: string; kind?: string; sourceId?: string }
export type Building = { id: string; name: string; code?: string; polygon: Point[]; center: Point; levels: number; kind: string; tags: Record<string,string> }
export type Space = { id: string; name: string; kind: string; polygon: Point[]; center: Point; tags: Record<string,string> }
export type CampusData = {
  meta: { origin: {lat:number;lon:number}; bounds:{minX:number;maxX:number;minZ:number;maxZ:number}; proposedConnectors:number;note:string;source:string },
  campus: Point[]; buildings: Building[]; spaces: Space[]; roads: {id:string;name:string;points:Point[]}[]; solar: Point[][];
  graph:{nodes:GraphNode[];edges:GraphEdge[]}; totems:Place[]; destinations:Place[]
}
export type RouteStep = { text:string; node:string; meters:number }
export type CampusRoute = { nodes:string[]; points:Point[]; meters:number; minutes:number; stairs:number; avoidedStairs:number; extraMeters:number; proposed:number; steps:RouteStep[] }
export type Aviso = { id:string; title:string; body:string; date:string }
export type Servicio = { id:string; name:string; open:string; close:string; weekdays:number[]; note?:string }
export type Pregunta = { question:string; answer:string }
export type Contacto = { label:string; detail:string; href?:string }
