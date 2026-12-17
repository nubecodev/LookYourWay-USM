import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { InfoPanel } from '../components/totem/InfoPanel'
import { HelpModal } from '../components/totem/Modals'
import { useState } from 'react'
export function InfoPage(){const[help,setHelp]=useState(false);return <main className="info-page"><header><Link to="/" aria-label="Volver al mapa"><ArrowLeft/> Volver al mapa</Link><span>LookYourWay</span></header><div className="info-page-inner"><p className="eyebrow">USM / SEDE VIÑA DEL MAR</p><h1>Información del campus</h1><InfoPanel onHelp={()=>setHelp(true)}/></div><HelpModal open={help} onClose={()=>setHelp(false)}/></main>}
