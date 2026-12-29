import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Accessibility, ArrowUpRight, Contrast, Info, LocateFixed, MapPinned, Type, Volume2, VolumeX } from 'lucide-react'
import { CampusMap3D, type MapHandle } from '../components/map/CampusMap3D'
import { MapControls } from '../components/map/MapControls'
import { ModeToggle } from '../components/totem/ModeToggle'
import { NavigationPanel } from '../components/navigation/NavigationPanel'
import { RouteCard } from '../components/navigation/RouteCard'
import { InfoPanel } from '../components/totem/InfoPanel'
import { HelpModal, QrShareModal, TourModal } from '../components/totem/Modals'
import { getCampusData } from '../services/campusService'
import { speak, stopSpeaking } from '../services/voiceService'
import { findRoute, nearestNode } from '../routing/dijkstra'
import { useCampusStore } from '../store/useCampusStore'
import type { CampusData, Place, Point } from '../types/campus'

const distanceSquared=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2

export function MapPage(){
  const [data,setData]=useState<CampusData|null>(null),[help,setHelp]=useState(false),[tour,setTour]=useState(false),[qr,setQr]=useState(false),[split,setSplit]=useState(64),[gpsAnnouncement,setGpsAnnouncement]=useState('')
  const map=useRef<MapHandle|null>(null),splitRef=useRef<HTMLDivElement>(null)
  const {origin,destination,accessible,contrast,largeText,voice,route,gps,setOrigin,setDestination,setRoute,setContrast,setLargeText,setVoice,setGps,reset}=useCampusStore()
  const kiosk=new URLSearchParams(location.search).get('kiosk')==='1'
  const debug=new URLSearchParams(location.search).get('debug')==='1'
  useEffect(()=>{void getCampusData().then(setData)},[])
  const allPlaces=useMemo(()=>data?[...data.totems,...data.destinations]:[],[data])
  const originPlace=allPlaces.find(p=>p.id===origin),destinationPlace=allPlaces.find(p=>p.id===destination)
  const originName=origin==='GPS'?'Mi ubicación actual':originPlace?`${data?.totems.some(p=>p.id===origin)?`${origin} · `:''}${originPlace.name}`:''
  const destinationName=destinationPlace?`${data?.totems.some(p=>p.id===destination)?`${destination} · `:''}${destinationPlace.name}`:''
  useEffect(()=>{if(!data)return;if(origin!=='GPS'&&!originPlace)setOrigin('T1');if(destination&&!destinationPlace)setDestination('')},[data,origin,originPlace,destination,destinationPlace,setOrigin,setDestination])
  useEffect(()=>{
    if(!data)return
    if(!destinationPlace||origin===destination){setRoute(null);return}
    const from=origin==='GPS'?(gps?nearestNode(data,gps,destinationPlace.node,accessible):null):originPlace?.node
    setRoute(from?findRoute(data,from,destinationPlace.node,accessible):null)
  },[data,origin,originPlace,destination,destinationPlace,accessible,gps,setRoute])
  useEffect(()=>{document.documentElement.classList.toggle('high-contrast',contrast);document.documentElement.classList.toggle('large-text',largeText);return()=>{document.documentElement.classList.remove('high-contrast','large-text')}},[contrast,largeText])
  useEffect(()=>{if(!data||(origin!=='GPS'&&!originPlace))return;const params=new URLSearchParams(location.search);params.set('from',origin);params.delete('totem');if(destination)params.set('dest',destination);else params.delete('dest');if(accessible)params.set('acc','1');else params.delete('acc');history.replaceState({},'',`${location.pathname}?${params}`)},[data,origin,originPlace,destination,accessible])
  useEffect(()=>{if(!voice||!route||!destinationName||!originName)return;speak(`Ruta desde ${originName} hacia ${destinationName}. ${Math.round(route.meters)} metros. ${route.steps.map(s=>s.text).join(' ')}`);return stopSpeaking},[voice,route,originName,destinationName])
  useEffect(()=>{if(!kiosk)return;let timer:ReturnType<typeof setTimeout>;const restart=()=>{clearTimeout(timer);timer=setTimeout(()=>{reset();setGpsAnnouncement('');setHelp(false);setTour(false);setQr(false);map.current?.reset()},120000)};const events=['pointerdown','keydown','touchstart'];events.forEach(e=>window.addEventListener(e,restart));restart();return()=>{clearTimeout(timer);events.forEach(e=>window.removeEventListener(e,restart))}},[kiosk,reset])
  const shareUrl=useMemo(()=>{
    const u=new URL(location.href)
    const closest=origin==='GPS'&&gps?allPlaces.reduce<Place|null>((best,place)=>!best||distanceSquared(place.point,gps)<distanceSquared(best.point,gps)?place:best,null):null
    u.searchParams.set('from',origin==='GPS'?closest?.id||'T1':originPlace?.id||'T1')
    u.searchParams.delete('totem')
    if(destination)u.searchParams.set('dest',destination);else u.searchParams.delete('dest')
    if(accessible)u.searchParams.set('acc','1');else u.searchParams.delete('acc')
    u.searchParams.delete('kiosk')
    return u.toString()
  },[origin,originPlace,gps,allPlaces,destination,accessible])
  const locate=()=>{if(!navigator.geolocation){alert('La ubicación GPS no está disponible en este dispositivo.');return}navigator.geolocation.getCurrentPosition(pos=>{if(!data)return;const {lat,lon}=data.meta.origin,x=(pos.coords.longitude-lon)*111320*Math.cos(lat*Math.PI/180),z=(lat-pos.coords.latitude)*111320;const b=data.meta.bounds;if(x<b.minX-50||x>b.maxX+50||z<b.minZ-50||z>b.maxZ+50){alert('Tu ubicación parece estar fuera del campus.');return}setGps({x,z});setOrigin('GPS');setGpsAnnouncement('Tu ubicación GPS está señalada en el mapa y ahora es el origen de la ruta.');map.current?.focus({x,z})},()=>alert('No se pudo obtener la ubicación. Revisa el permiso de GPS.'),{enableHighAccuracy:true,timeout:10000})}
  const startDrag=(event:React.PointerEvent)=>{event.preventDefault();const target=event.currentTarget as HTMLElement;target.setPointerCapture(event.pointerId);const move=(e:PointerEvent)=>{const box=splitRef.current?.getBoundingClientRect();if(box)setSplit(Math.min(78,Math.max(40,(e.clientX-box.left)/box.width*100)))};const stop=()=>{target.removeEventListener('pointermove',move);target.removeEventListener('pointerup',stop)};target.addEventListener('pointermove',move);target.addEventListener('pointerup',stop)}
  return <main className="app-shell">
    <header className="site-header"><div className="brand"><span className="brand-mark">L<span>•</span></span><div><strong>LookYourWay</strong><small>USM · SEDE VIÑA DEL MAR</small></div></div><div className="header-right"><span className="campus-pill"><span/> Campus José Miguel Carrera</span><Link to="/info" className="info-link"><Info size={18}/> Información</Link></div></header>
    <div className="workspace" ref={splitRef} style={{'--split':`${split}%`} as React.CSSProperties}>
      <section className="map-pane" aria-labelledby="map-heading">
        <div className="map-topbar"><div><span className="eyebrow">EXPLORA EL CAMPUS</span><h1 id="map-heading">Tu camino empieza aquí<span>.</span></h1><p>Mapa 3D · Rutas desde cualquier edificio o tótem</p></div><button className="tour-btn" onClick={()=>setTour(true)}>Tour 360° <ArrowUpRight size={17}/></button></div>
        <div className="map-stage">{data?<CampusMap3D ref={map} data={data} debug={debug}/>:<div className="map-loading">Cargando mapa del campus…</div>}{data&&<><div className="map-legend">{debug?<><span><i className="legend-dot debug-path"/> Sendero</span><span><i className="legend-dot debug-stairs"/> Escalera</span><span><i className="legend-dot debug-proposed"/> Conector</span><span><i className="legend-dot debug-entry"/> Entrada</span></>:<><span><i className="legend-dot route"/> Ruta {accessible?'sin escaleras':'general'}</span><span><i className="legend-dot proposed"/> Conector propuesto</span></>}</div><MapControls map={map}/></>}</div>
        <div className="map-footer"><span><MapPinned size={17}/> Basado en OpenStreetMap · USM Sede Viña</span><span>Los conectores propuestos requieren revisión en terreno.</span></div>
      </section>
      <div className="splitter" role="separator" aria-orientation="vertical" aria-label="Cambiar ancho de paneles" tabIndex={0} onPointerDown={startDrag} onKeyDown={e=>{if(e.key==='ArrowLeft')setSplit(v=>Math.max(40,v-2));if(e.key==='ArrowRight')setSplit(v=>Math.min(78,v+2))}}><span/></div>
      <aside className="side-pane" aria-label="Navegación e información"><div className="side-scroll"><div className="side-head"><span className="eyebrow">NAVEGACIÓN ACCESIBLE</span><span className="side-badge"><Accessibility size={15}/> PARA TODAS LAS PERSONAS</span></div><ModeToggle/>{data&&<NavigationPanel data={data}/>}<RouteCard onShare={()=>setQr(true)} originName={originName} destinationName={destinationName}/><div className="tools-section"><button onClick={()=>setContrast(!contrast)} aria-pressed={contrast}><Contrast size={18}/> Alto contraste</button><button onClick={()=>setLargeText(!largeText)} aria-pressed={largeText}><Type size={18}/> A+ Texto</button><button onClick={()=>setVoice(!voice)} aria-pressed={voice}>{voice?<Volume2 size={18}/>:<VolumeX size={18}/>} Guía por voz</button><button onClick={locate}><LocateFixed size={18}/> Mi ubicación GPS</button></div><InfoPanel onHelp={()=>setHelp(true)}/></div></aside>
    </div>
    <HelpModal open={help} onClose={()=>setHelp(false)}/><TourModal open={tour} onClose={()=>setTour(false)}/><QrShareModal open={qr} onClose={()=>setQr(false)} url={shareUrl}/>
    <span className="sr-only" role="status" aria-live="polite">{gpsAnnouncement}</span>
  </main>
}
