import { create } from 'zustand'
import type { CampusRoute } from '../types/campus'

type State={
  origin:string;destination:string;mapPickMode:'destination'|'origin';accessible:boolean;contrast:boolean;largeText:boolean;voice:boolean;route:CampusRoute|null;gps:{x:number;z:number}|null;
  setOrigin:(id:string)=>void;setDestination:(id:string)=>void;setMapPickMode:(mode:'destination'|'origin')=>void;swapOriginDestination:()=>void;setAccessible:(v:boolean)=>void;setContrast:(v:boolean)=>void;setLargeText:(v:boolean)=>void;setVoice:(v:boolean)=>void;setRoute:(v:CampusRoute|null)=>void;setGps:(v:{x:number;z:number}|null)=>void;reset:()=>void
}
const query=new URLSearchParams(window.location.search)
const initial={origin:query.get('from')||query.get('totem')||'T1',destination:query.get('dest')||'',mapPickMode:'destination' as const,accessible:query.get('acc')==='1',contrast:false,largeText:false,voice:false,route:null,gps:null}
export const useCampusStore=create<State>(set=>({...initial,
  setOrigin:origin=>set({origin,route:null}),setDestination:destination=>set({destination,route:null}),
  setMapPickMode:mapPickMode=>set({mapPickMode}),
  swapOriginDestination:()=>set(state=>state.destination&&state.origin!=='GPS'?{origin:state.destination,destination:state.origin,route:null}:state),
  setAccessible:accessible=>set({accessible,route:null}),setContrast:contrast=>set({contrast}),setLargeText:largeText=>set({largeText}),setVoice:voice=>set({voice}),setRoute:route=>set({route}),setGps:gps=>set({gps,route:null}),reset:()=>set({origin:'T1',destination:'',mapPickMode:'destination',accessible:false,contrast:false,largeText:false,voice:false,route:null,gps:null})
}))
