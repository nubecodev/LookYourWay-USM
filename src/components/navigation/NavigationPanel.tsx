import { useMemo, useState } from 'react'
import { ArrowUpDown, Search, MapPin } from 'lucide-react'
import { useCampusStore } from '../../store/useCampusStore'
import type { CampusData } from '../../types/campus'
const serviceOrder=['FAB','GYM','LIB','CAS','CAFE','KIO','IMP','RREE','PLAZA','PATIO','FUT','MULTI','BASK','PARK']
export function NavigationPanel({data}:{data:CampusData}){
  const [search,setSearch]=useState(''),origin=useCampusStore(s=>s.origin),destination=useCampusStore(s=>s.destination),gps=useCampusStore(s=>s.gps),mapPickMode=useCampusStore(s=>s.mapPickMode),setOrigin=useCampusStore(s=>s.setOrigin),setDestination=useCampusStore(s=>s.setDestination),setMapPickMode=useCampusStore(s=>s.setMapPickMode),swapOriginDestination=useCampusStore(s=>s.swapOriginDestination)
  const buildings=useMemo(()=>data.destinations.filter(p=>p.kind==='building').sort((a,b)=>a.id.localeCompare(b.id,'es',{numeric:true})),[data])
  const services=useMemo(()=>data.destinations.filter(p=>p.kind!=='building').sort((a,b)=>{const ai=serviceOrder.indexOf(a.id),bi=serviceOrder.indexOf(b.id);return (ai<0?Infinity:ai)-(bi<0?Infinity:bi)||a.name.localeCompare(b.name,'es')}),[data])
  const matches=useMemo(()=>[...data.totems,...buildings,...services].filter(p=>`${p.id} ${p.name}`.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es'))),[data,buildings,services,search])
  return <section className="nav-section" aria-labelledby="navigate-heading">
    <div className="section-heading"><span className="eyebrow">01 / TU RECORRIDO</span><h2 id="navigate-heading">¿A dónde vamos?</h2><p>Elige tu punto de partida y destino.</p></div>
    <fieldset className="map-pick-control">
      <legend>Al tocar el mapa elegir:</legend>
      <div className="map-pick-options">
        <button type="button" className={mapPickMode==='destination'?'active':''} aria-pressed={mapPickMode==='destination'} onClick={()=>setMapPickMode('destination')}>Destino</button>
        <button type="button" className={mapPickMode==='origin'?'active':''} aria-pressed={mapPickMode==='origin'} onClick={()=>setMapPickMode('origin')}>Origen</button>
      </div>
    </fieldset>
    {mapPickMode==='origin'&&<p className="map-pick-hint" role="status">Toca un edificio o tótem en el mapa para elegir tu punto de partida.</p>}
    <label className="field-label" htmlFor="origin">Estás en</label>
    <div className="select-wrap"><MapPin size={19}/><select id="origin" value={origin} onChange={e=>setOrigin(e.target.value)}>
      {(gps||origin==='GPS')&&<optgroup label="Mi ubicación"><option value="GPS">GPS · {gps?'Mi ubicación actual':'Activa tu ubicación para iniciar'}</option></optgroup>}
      <optgroup label="Puntos de orientación (Tótems)">{data.totems.map(t=><option key={t.id} value={t.id}>{t.id} · {t.name}</option>)}</optgroup>
      <optgroup label="Edificios">{buildings.map(p=><option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}</optgroup>
      <optgroup label="Espacios y servicios">{services.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>
    </select></div>
    {origin==='GPS'&&<p className="origin-status" role="status">{gps?'Tu ubicación actual es el punto de partida.':'Activa Mi ubicación GPS para calcular la ruta desde aquí.'}</p>}
    <button className="swap-btn" type="button" aria-label="Intercambiar origen y destino" onClick={swapOriginDestination} disabled={!destination||origin==='GPS'}><ArrowUpDown size={17}/> Intercambiar origen y destino</button>
    <label className="field-label" htmlFor="destination-search">Busca un edificio, servicio o tótem</label>
    <div className="search-wrap"><Search size={19}/><input id="destination-search" type="search" placeholder="Ej. biblioteca, C2, casino…" value={search} onChange={e=>setSearch(e.target.value)} /></div>
    <div className="destination-list" aria-label="Destinos disponibles">{matches.map(p=><button key={p.id} type="button" className={`destination-chip ${destination===p.id?'selected':''} ${origin===p.id?'origin':''}`} aria-pressed={destination===p.id} aria-label={`${p.id.startsWith('T')?`${p.id} · `:''}${p.name}${origin===p.id?' (origen actual)':''}`} onClick={()=>setDestination(p.id)}><span className="dest-code">{p.id.length<=4?p.id:'●'}</span><span>{p.name}</span>{origin===p.id&&<span className="origin-tag">Origen</span>}</button>)}</div>
    {matches.length===0&&<p className="empty">No hay destinos con ese nombre.</p>}
  </section>
}
