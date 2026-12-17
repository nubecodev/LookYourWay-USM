import { useEffect, useState } from 'react'
import { ArrowUpRight, Bell, CircleHelp, Clock3, LifeBuoy } from 'lucide-react'
import { getAvisos, getPreguntas, getServicios } from '../../services/campusService'
import { serviceOpen } from '../../data/campus-info'
import type { Aviso, Pregunta, Servicio } from '../../types/campus'
export function InfoPanel({onHelp}:{onHelp:()=>void}){
  const [avisos,setAvisos]=useState<Aviso[]>([]),[services,setServices]=useState<Servicio[]>([]),[questions,setQuestions]=useState<Pregunta[]>([]),[now,setNow]=useState(new Date())
  useEffect(()=>{void Promise.all([getAvisos(),getServicios(),getPreguntas()]).then(([a,s,q])=>{setAvisos(a);setServices(s);setQuestions(q)});const id=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(id)},[])
  return <div className="info-content">
    <section className="info-block" aria-labelledby="alerts-heading"><div className="block-title"><Bell size={18}/><h2 id="alerts-heading">Avisos del campus</h2></div>{avisos.map(a=><article className="notice" key={a.id}><span>{a.date}</span><h3>{a.title}</h3><p>{a.body}</p></article>)}</section>
    <section className="info-block" aria-labelledby="hours-heading"><div className="block-title"><Clock3 size={18}/><h2 id="hours-heading">Servicios y horarios</h2></div><p className="small-note">Horarios referenciales · hora de Chile</p><div className="service-list">{services.map(s=>{const open=serviceOpen(s,now);return <div className="service-row" key={s.id}><div><strong>{s.name}</strong><small>{s.open}–{s.close} · lun–vie</small></div><span className={`status ${open?'open':'closed'}`} aria-label={open?'Abierto según horario referencial':'Cerrado según horario referencial'}>{open?'Abierto':'Cerrado'}</span></div>})}</div></section>
    <section className="info-block" aria-labelledby="faq-heading"><div className="block-title"><CircleHelp size={18}/><h2 id="faq-heading">Preguntas frecuentes</h2></div>{questions.map(q=><details className="faq" key={q.question}><summary>{q.question}</summary><p>{q.answer}</p></details>)}</section>
    <button className="help-btn" onClick={onHelp}><LifeBuoy size={21}/> Necesito ayuda <ArrowUpRight size={18}/></button>
  </div>
}
