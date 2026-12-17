import { Clock3, Footprints, Share2, Volume2, TriangleAlert } from 'lucide-react'
import { useCampusStore } from '../../store/useCampusStore'
import { speak } from '../../services/voiceService'
export function RouteCard({onShare}:{onShare:()=>void}){
  const route=useCampusStore(s=>s.route),destination=useCampusStore(s=>s.destination),voice=useCampusStore(s=>s.voice),accessible=useCampusStore(s=>s.accessible)
  if(!route||!destination)return <div className="route-placeholder"><Footprints size={25}/><span>Selecciona un destino para ver tu ruta.</span></div>
  const message=`Ruta al destino ${destination}. ${Math.round(route.meters)} metros, ${route.minutes} minutos. ${route.steps.map(s=>s.text).join(' ')}`
  return <section className="route-card" aria-live="polite" aria-label="Tu ruta">
    <div className="route-top"><span className="eyebrow">RUTA A {destination}</span><strong>{Math.round(route.meters)} m</strong></div>
    <div className="route-stats"><span><Clock3 size={17}/> {route.minutes} min aprox.</span><span><Footprints size={17}/> {accessible?'Sin escaleras':`${route.stairs} tramo${route.stairs===1?'':'s'} con escaleras`}</span></div>
    {accessible&&<p className="route-detail">Evita {route.avoidedStairs} tramo(s) con escaleras · +{Math.max(0,Math.round(route.extraMeters))} m frente a la ruta más corta.</p>}
    {route.proposed>0&&<p className="route-warning"><TriangleAlert size={17}/> Incluye {route.proposed} conector(es) propuesto(s). Verifica accesibilidad en terreno.</p>}
    <details className="route-steps"><summary>Ver indicaciones paso a paso</summary><ol>{route.steps.map((s,i)=><li key={`${s.node}-${i}`}>{s.text}</li>)}</ol></details>
    <div className="route-actions"><button className="secondary-btn" onClick={onShare}><Share2 size={17}/> Compartir ruta</button><button className="secondary-btn" onClick={()=>speak(message)}><Volume2 size={17}/> {voice?'Repetir':'Escuchar'}</button></div>
  </section>
}
