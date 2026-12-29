import type { CampusData, CampusRoute, GraphEdge, Point, RouteStep } from '../types/campus'

class Heap {
  private items:{id:string;cost:number}[]=[]
  push(item:{id:string;cost:number}) {const a=this.items;a.push(item);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p].cost<=a[i].cost)break;[a[p],a[i]]=[a[i],a[p]];i=p}}
  pop() {const a=this.items;if(!a.length)return undefined;const v=a[0],last=a.pop()!;if(a.length){a[0]=last;let i=0;while(true){let c=i*2+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1].cost<a[c].cost)c++;if(a[i].cost<=a[c].cost)break;[a[i],a[c]]=[a[c],a[i]];i=c}}return v}
  get length(){return this.items.length}
}
function core(data:CampusData,from:string,to:string,accessible:boolean) {
  const adjacency=new Map<string,{id:string;edge:GraphEdge}[]>(data.graph.nodes.map(n=>[n.id,[]]))
  for(const edge of data.graph.edges){if(accessible&&edge.hasStairs)continue;adjacency.get(edge.a)?.push({id:edge.b,edge});adjacency.get(edge.b)?.push({id:edge.a,edge})}
  if(!adjacency.has(from)||!adjacency.has(to))return null
  const costs=new Map([[from,0]]), previous=new Map<string,{id:string;edge:GraphEdge}>(),heap=new Heap()
  heap.push({id:from,cost:0})
  while(heap.length){const current=heap.pop()!;if(current.cost!==costs.get(current.id))continue;if(current.id===to)break
    for(const next of adjacency.get(current.id) || []){const cost=current.cost+Math.max(0.01,next.edge.meters);if(cost<(costs.get(next.id)??Infinity)){costs.set(next.id,cost);previous.set(next.id,{id:current.id,edge:next.edge});heap.push({id:next.id,cost})}}
  }
  if(!costs.has(to))return null
  const ids=[to],used:GraphEdge[]=[];let id=to
  while(id!==from){const p=previous.get(id);if(!p)return null;used.unshift(p.edge);id=p.id;ids.unshift(id)}
  return {ids,used,meters:+(costs.get(to) || 0).toFixed(1)}
}
function instructions(ids:string[],points:Point[],edges:GraphEdge[]):RouteStep[] {
  if(points.length<2)return [{text:'Ya estás en el destino.',node:ids[0],meters:0}]
  const steps:RouteStep[]=[{text:'Comienza el recorrido por el sendero indicado.',node:ids[0],meters:0}]
  let segment=0
  for(let i=1;i<points.length-1;i++){
    segment+=edges[i-1].meters
    const a=points[i-1],b=points[i],c=points[i+1]
    const cross=(b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x)
    const dot=(b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z)
    const angle=Math.atan2(cross,dot)
    if(Math.abs(angle)>0.7 && segment>5){steps.push({text:`En ${Math.round(segment)} m, gira a la ${angle<0?'izquierda':'derecha'}.`,node:ids[i],meters:Math.round(segment)});segment=0}
    if(edges[i]?.hasStairs)steps.push({text:'Hay escaleras en el siguiente tramo.',node:ids[i],meters:0})
    if(edges[i]?.proposed)steps.push({text:'Conector propuesto: verifica su accesibilidad antes de usarlo.',node:ids[i],meters:0})
  }
  steps.push({text:`Continúa ${Math.round(segment+(edges.at(-1)?.meters||0))} m hasta el destino.`,node:ids.at(-1)!,meters:Math.round(segment+(edges.at(-1)?.meters||0))})
  return steps
}
export function findRoute(data:CampusData,from:string,to:string,accessible=false):CampusRoute|null {
  const selected=core(data,from,to,accessible),shortest=accessible?core(data,from,to,false):null
  if(!selected)return null
  const nodes=new Map(data.graph.nodes.map(n=>[n.id,n]))
  const points=selected.ids.map(id=>{const n=nodes.get(id)!;return{x:n.x,z:n.z}})
  const stairs=selected.used.filter(e=>e.hasStairs).length
  return {nodes:selected.ids,points,meters:selected.meters,minutes:Math.max(1,Math.ceil(selected.meters/(accessible?55:78))),stairs,
    avoidedStairs:accessible?shortest?.used.filter(e=>e.hasStairs).length||0:0,extraMeters:accessible?+(selected.meters-(shortest?.meters||selected.meters)).toFixed(1):0,
    proposed:selected.used.filter(e=>e.proposed).length,steps:instructions(selected.ids,points,selected.used)}
}

export function nearestNode(data:CampusData,point:Point,destination:string,accessible=false):string|null {
  const adjacency=new Map<string,string[]>(data.graph.nodes.map(node=>[node.id,[]]))
  for(const edge of data.graph.edges){
    if(accessible&&edge.hasStairs)continue
    adjacency.get(edge.a)?.push(edge.b)
    adjacency.get(edge.b)?.push(edge.a)
  }
  if(!adjacency.has(destination))return null
  const reachable=new Set([destination]),queue=[destination]
  for(let i=0;i<queue.length;i++)for(const next of adjacency.get(queue[i])||[])if(!reachable.has(next)){reachable.add(next);queue.push(next)}
  let closest:string|null=null,distance=Infinity
  for(const node of data.graph.nodes){if(!reachable.has(node.id))continue;const delta=(node.x-point.x)**2+(node.z-point.z)**2;if(delta<distance){distance=delta;closest=node.id}}
  return closest
}
