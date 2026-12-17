import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { CampusEngine } from '../../scene/CampusEngine'
import { useCampusStore } from '../../store/useCampusStore'
import type { CampusData, Point } from '../../types/campus'

export type MapHandle={zoom:(factor:number)=>void;top:()=>void;reset:()=>void;rotate:(value:boolean)=>void;focus:(p:Point)=>void}
export const CampusMap3D=forwardRef<MapHandle,{data:CampusData}>(function CampusMap3D({data},ref){
  const host=useRef<HTMLDivElement>(null),engine=useRef<CampusEngine|null>(null)
  const setDestination=useCampusStore(s=>s.setDestination)
  useImperativeHandle(ref,()=>({zoom:f=>engine.current?.zoom(f),top:()=>engine.current?.top(),reset:()=>engine.current?.reset(),rotate:v=>engine.current?.rotate(v),focus:p=>engine.current?.focus(p)}),[])
  useEffect(()=>{if(!host.current)return;engine.current=new CampusEngine(host.current,data,setDestination);return()=>{engine.current?.dispose();engine.current=null}},[data,setDestination])
  useEffect(()=>useCampusStore.subscribe(s=>{engine.current?.setContrast(s.contrast);engine.current?.setRoute(s.route,s.accessible,s.contrast);engine.current?.setGps(s.gps)}),[])
  useEffect(()=>{const s=useCampusStore.getState();engine.current?.setContrast(s.contrast);engine.current?.setRoute(s.route,s.accessible,s.contrast);engine.current?.setGps(s.gps)},[data])
  return <div className="map-canvas" ref={host} role="img" aria-label="Mapa tridimensional del campus. Selecciona edificios en la lista para navegación accesible." />
})
