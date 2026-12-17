import { useEffect, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { X, ExternalLink } from 'lucide-react'
import { contactos } from '../../data/campus-info'
export function Modal({open,onClose,title,children,className=''}:{open:boolean;onClose:()=>void;title:string;children:React.ReactNode;className?:string}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const d=ref.current;if(!d)return;if(open&&!d.open)d.showModal();else if(!open&&d.open)d.close()},[open])
  return <dialog ref={ref} className={`modal ${className}`} onClose={onClose} onClick={e=>{if(e.target===ref.current)onClose()}} aria-label={title}><div className="modal-head"><h2>{title}</h2><button aria-label="Cerrar" onClick={onClose}><X size={22}/></button></div>{children}</dialog>
}
export function HelpModal({open,onClose}:{open:boolean;onClose:()=>void}){return <Modal open={open} onClose={onClose} title="Necesito ayuda"><p>Si hay una emergencia, solicita apoyo al personal de la sede o llama al servicio correspondiente.</p><div className="contact-list">{contactos.map(c=><div key={c.label}><strong>{c.label}</strong><span>{c.detail}</span></div>)}</div><p className="small-note">Esta aplicación no envía alertas automáticamente.</p></Modal>}
export function TourModal({open,onClose}:{open:boolean;onClose:()=>void}){const url='https://tour360.usm.cl/recorridos/sede-vinadelmar/';return <Modal open={open} onClose={onClose} title="Tour 360° USM Viña" className="tour-modal"><p>Explora la sede en una visita virtual.</p>{open&&<iframe title="Tour 360° USM Sede Viña del Mar" src={url} loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>}<a href={url} target="_blank" rel="noopener noreferrer">Abrir tour en otra pestaña <ExternalLink size={16}/></a></Modal>}
export function QrShareModal({open,onClose,url}:{open:boolean;onClose:()=>void;url:string}){return <Modal open={open} onClose={onClose} title="Lleva tu ruta al celular"><p>Escanea el código para abrir el mapa con el mismo origen, destino y modo.</p><div className="qr-wrap"><QRCodeSVG value={url} size={224} marginSize={3} title="Código QR de la ruta"/></div><a className="share-link" href={url}>{url}</a></Modal>}
