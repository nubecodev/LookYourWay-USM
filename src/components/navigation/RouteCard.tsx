import { Clock3, Footprints, Share2, Volume2, TriangleAlert } from 'lucide-react'
import { useCampusStore } from '../../store/useCampusStore'
import { speak } from '../../services/voiceService'
export function RouteCard({onShare,originName,destinationName}:{onShare:()=>void;originName:string;destinationName:string}){
  const route=useCampusStore(s=>s.route),origin=useCampusStore(s=>s.origin),destination=useCampusStore(s=>s.destination),gps=useCampusStore(s=>s.gps),voice=useCampusStore(s=>s.voice),accessible=useCampusStore(s=>s.accessible)
  if(destination&&!destinationName)return <div className="route-placeholder" role="status"><Footprints size={25}/><span>Cargando lugares…</span></div>
  if(destination&&origin===destination)return <div className="route-placeholder" role="status"><Footprints size={25}/><span>Ya estás en {destinationName}. Elige otro destino para trazar una ruta.</span></div>
  if(!destination)return <div className="route-placeholder"><Footprints size={25}/><span>Selecciona un destino para ver tu ruta.</span></div>
  if(origin==='GPS'&&!gps)return <div className="route-placeholder" role="status"><Footprints size={25}/><span>Activa Mi ubicación GPS para trazar la ruta.</span></div>
  if(!route)return <div className="route-placeholder" role="status"><Footprints size={25}/><span>Calculando ruta…</span></div>
  const message=`Ruta desde ${originName} hacia ${destinationName}. ${Math.round(route.meters)} metros, ${route.minutes} minutos. ${route.steps.map(s=>s.text).join(' ')}`
  return <section className="route-card" aria-live="polite" aria-label="Tu ruta">
    <div className="route-top"><span className="route-title">Desde {originName} → {destinationName}</span><strong>{Math.round(route.meters)} m</strong></div>
    <div className="route-stats"><span><Clock3 size={17}/> {route.minutes} min aprox.</span><span><Footprints size={17}/> {accessible?'Sin escaleras':`${route.stairs} tramo${route.stairs===1?'':'s'} con escaleras`}</span></div>
    {accessible&&<p className="route-detail">Evita {route.avoidedStairs} tramo(s) con escaleras · +{Math.max(0,Math.round(route.extraMeters))} m frente a la ruta más corta.</p>}
    {route.proposed>0&&<p className="route-warning"><TriangleAlert size={17}/> Incluye {route.proposed} conector(es) propuesto(s). Verifica accesibilidad en terreno.</p>}
    <details className="route-steps"><summary>Ver indicaciones paso a paso</summary><ol>{route.steps.map((s,i)=><li key={`${s.node}-${i}`}>{s.text}</li>)}</ol></details>
    <div className="route-actions"><button className="secondary-btn" onClick={onShare}><Share2 size={17}/> Compartir ruta</button><button className="secondary-btn" onClick={()=>speak(message)}><Volume2 size={17}/> {voice?'Repetir':'Escuchar'}</button></div>
  </section>
}
