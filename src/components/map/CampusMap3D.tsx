import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { CampusEngine } from '../../scene/CampusEngine'
import { useCampusStore } from '../../store/useCampusStore'
import type { CampusData, Point } from '../../types/campus'

export type MapHandle={zoom:(factor:number)=>void;top:()=>void;reset:()=>void;rotate:(value:boolean)=>void;focus:(p:Point)=>void}
export const CampusMap3D=forwardRef<MapHandle,{data:CampusData;debug?:boolean}>(function CampusMap3D({data,debug=false},ref){
  const host=useRef<HTMLDivElement>(null),engine=useRef<CampusEngine|null>(null)
  useImperativeHandle(ref,()=>({zoom:f=>engine.current?.zoom(f),top:()=>engine.current?.top(),reset:()=>engine.current?.reset(),rotate:v=>engine.current?.rotate(v),focus:p=>engine.current?.focus(p)}),[])
  useEffect(()=>{
    if(!host.current)return
    const onSelect=(id:string)=>{
      const state=useCampusStore.getState()
      if(state.mapPickMode==='origin'){
        state.setOrigin(id)
        state.setMapPickMode('destination')
      }else state.setDestination(id)
    }
    const current=new CampusEngine(host.current,data,onSelect,debug)
    engine.current=current
    const places=new Map([...data.totems,...data.destinations].map(place=>[place.id,place]))
    type StoreState=ReturnType<typeof useCampusStore.getState>
    const sync=(state:StoreState,previous?:StoreState)=>{
      if(!previous||state.contrast!==previous.contrast)current.setContrast(state.contrast)
      if(!previous||state.route!==previous.route||state.accessible!==previous.accessible)current.setRoute(state.route,state.accessible,state.contrast)
      if(!previous||state.gps!==previous.gps)current.setGps(state.gps)
      if(!previous||state.origin!==previous.origin||state.gps!==previous.gps){
        const place=places.get(state.origin)
        const point=state.origin==='GPS'?state.gps:place?.point??null
        const label=state.origin==='GPS'?'Mi ubicación actual':place?.name??''
        current.setOriginMarker(point,label)
      }
    }
    sync(useCampusStore.getState())
    const unsubscribe=useCampusStore.subscribe(sync)
    return()=>{unsubscribe();current.dispose();if(engine.current===current)engine.current=null}
  },[data,debug])
  return <div className="map-canvas" ref={host} role="region" aria-label="Mapa tridimensional interactivo del campus. Toca o haz clic en un edificio o tótem para elegir origen o destino según el control de navegación." />
})
