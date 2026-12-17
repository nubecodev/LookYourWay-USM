import { useMemo, useState } from 'react'
import { Search, MapPin } from 'lucide-react'
import { useCampusStore } from '../../store/useCampusStore'
import type { CampusData } from '../../types/campus'
export function NavigationPanel({data}:{data:CampusData}){
  const [search,setSearch]=useState(''),totem=useCampusStore(s=>s.totem),destination=useCampusStore(s=>s.destination),setTotem=useCampusStore(s=>s.setTotem),setDestination=useCampusStore(s=>s.setDestination)
  const matches=useMemo(()=>data.destinations.filter(p=>`${p.id} ${p.name}`.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es'))),[data,search])
  return <section className="nav-section" aria-labelledby="navigate-heading">
    <div className="section-heading"><span className="eyebrow">01 / TU RECORRIDO</span><h2 id="navigate-heading">¿A dónde vamos?</h2><p>Elige tu punto de partida y destino.</p></div>
    <label className="field-label" htmlFor="totem">Estás en</label>
    <div className="select-wrap"><MapPin size={19}/><select id="totem" value={totem} onChange={e=>setTotem(e.target.value)}>{data.totems.map(t=><option key={t.id} value={t.id}>{t.id} · {t.name}</option>)}</select></div>
    <label className="field-label" htmlFor="destination-search">Busca un edificio o servicio</label>
    <div className="search-wrap"><Search size={19}/><input id="destination-search" type="search" placeholder="Ej. biblioteca, C2, casino…" value={search} onChange={e=>setSearch(e.target.value)} /></div>
    <div className="destination-list" aria-label="Destinos disponibles">{matches.map(p=><button key={p.id} className={`destination-chip ${destination===p.id?'selected':''}`} aria-pressed={destination===p.id} onClick={()=>setDestination(p.id)}><span className="dest-code">{p.id.length<=4?p.id:'●'}</span><span>{p.name}</span></button>)}</div>
    {matches.length===0&&<p className="empty">No hay destinos con ese nombre.</p>}
  </section>
}
