import { create } from 'zustand'
import type { CampusRoute } from '../types/campus'

type State={
  totem:string;destination:string;accessible:boolean;contrast:boolean;largeText:boolean;voice:boolean;route:CampusRoute|null;gps:{x:number;z:number}|null;
  setTotem:(id:string)=>void;setDestination:(id:string)=>void;setAccessible:(v:boolean)=>void;setContrast:(v:boolean)=>void;setLargeText:(v:boolean)=>void;setVoice:(v:boolean)=>void;setRoute:(v:CampusRoute|null)=>void;setGps:(v:{x:number;z:number}|null)=>void;reset:()=>void
}
const query=new URLSearchParams(window.location.search)
const initial={totem:['T1','T2','T3'].includes(query.get('totem')||'')?query.get('totem')!:'T1',destination:query.get('dest')||'',accessible:query.get('acc')==='1',contrast:false,largeText:false,voice:false,route:null,gps:null}
export const useCampusStore=create<State>(set=>({...initial,
  setTotem:totem=>set({totem}),setDestination:destination=>set({destination}),setAccessible:accessible=>set({accessible}),setContrast:contrast=>set({contrast}),setLargeText:largeText=>set({largeText}),setVoice:voice=>set({voice}),setRoute:route=>set({route}),setGps:gps=>set({gps}),reset:()=>set({totem:'T1',destination:'',accessible:false,contrast:false,largeText:false,voice:false,route:null,gps:null})
}))
