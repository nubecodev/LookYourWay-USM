import { useState } from 'react'
import { LocateFixed, Maximize, Minus, Plus, RotateCw } from 'lucide-react'
import type { MapHandle } from './CampusMap3D'
export function MapControls({map}: {map:React.RefObject<MapHandle|null>}){
  const [rotating,setRotating]=useState(false)
  return <div className="map-controls" aria-label="Controles del mapa">
    <button title="Acercar" aria-label="Acercar mapa" onClick={()=>map.current?.zoom(0.75)}><Plus size={19}/></button>
    <button title="Alejar" aria-label="Alejar mapa" onClick={()=>map.current?.zoom(1.3)}><Minus size={19}/></button>
    <button title="Vista superior" aria-label="Vista superior" onClick={()=>map.current?.top()}><LocateFixed size={19}/></button>
    <button title="Vista inicial" aria-label="Restablecer vista" onClick={()=>map.current?.reset()}><Maximize size={19}/></button>
    <button title="Girar mapa" aria-label="Girar mapa automáticamente" aria-pressed={rotating} onClick={()=>{setRotating(!rotating);map.current?.rotate(!rotating)}}><RotateCw size={19}/></button>
  </div>
}
