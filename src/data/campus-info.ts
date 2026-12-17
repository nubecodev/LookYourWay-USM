import type { Aviso, Contacto, Pregunta, Servicio } from '../types/campus'

export const avisos:Aviso[] = [
  {id:'mapa',title:'Mapa en actualización',body:'La geometría proviene de OpenStreetMap. Los conectores marcados como propuestos requieren comprobación en terreno.',date:'Información del mapa'},
  {id:'servicios',title:'Consulta horarios antes de viajar',body:'Los horarios indicados son referenciales; confirma la atención con cada servicio.',date:'Servicios'}
]
export const servicios:Servicio[] = [
  {id:'LIB',name:'Biblioteca',open:'08:30',close:'19:00',weekdays:[1,2,3,4,5]},
  {id:'CAS',name:'Casino',open:'12:00',close:'15:30',weekdays:[1,2,3,4,5]},
  {id:'CAFE',name:'Cafetería Tía Rebeca',open:'08:30',close:'18:00',weekdays:[1,2,3,4,5]},
  {id:'KIO',name:'Kiosco',open:'08:30',close:'19:00',weekdays:[1,2,3,4,5],note:'Horario registrado en OSM'},
  {id:'GYM',name:'Gimnasio',open:'09:00',close:'18:00',weekdays:[1,2,3,4,5]},
  {id:'RREE',name:'RREE',open:'09:00',close:'17:00',weekdays:[1,2,3,4,5]}
]
export const preguntas:Pregunta[] = [
  {question:'¿Cómo activo un recorrido sin escaleras?',answer:'Selecciona “Movilidad reducida” antes o después de elegir un destino. La ruta se recalcula al instante. Revisa los conectores propuestos antes de usarlos.'},
  {question:'¿Cómo llevo la ruta al celular?',answer:'Pulsa “Compartir ruta” y escanea el código QR. Tu tótem, destino y modo de ruta se incluirán en el enlace.'},
  {question:'¿El mapa funciona sin conexión?',answer:'Sí, después de la primera carga la aplicación y los datos del mapa quedan disponibles en el dispositivo. El tour 360° necesita conexión.'}
]
export const contactos:Contacto[] = [
  {label:'Emergencias en Chile',detail:'131 ambulancia · 132 bomberos · 133 carabineros'},
  {label:'Seguridad del campus',detail:'Acércate a la portería o al personal de la sede.'},
  {label:'Dirección',detail:'Av. Federico Santa María 6090, Viña del Mar.'}
]
export function serviceOpen(service:Servicio,now=new Date()) {
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Santiago',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now)
  const value=(type:string)=>parts.find(p=>p.type===type)?.value||''
  const day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(value('weekday'))
  const minutes=Number(value('hour'))*60+Number(value('minute'))
  const parse=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3))
  return service.weekdays.includes(day) && minutes>=parse(service.open) && minutes<parse(service.close)
}
