import data from '../data/campus-data.json'
import { avisos, contactos, preguntas, servicios } from '../data/campus-info'
import type { Aviso, CampusData, Contacto, Pregunta, Servicio } from '../types/campus'
export async function getCampusData():Promise<CampusData>{return data as unknown as CampusData}
export async function getAvisos():Promise<Aviso[]>{return avisos}
export async function getServicios():Promise<Servicio[]>{return servicios}
export async function getPreguntas():Promise<Pregunta[]>{return preguntas}
export async function getContactos():Promise<Contacto[]>{return contactos}
export async function submitReporteAccesibilidad(_report:{placeId:string;message:string}):Promise<never>{throw new Error('El envío de reportes requiere un backend; aún no está disponible.')}
