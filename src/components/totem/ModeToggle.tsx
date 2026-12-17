import { Accessibility, Map as MapIcon } from 'lucide-react'
import { useCampusStore } from '../../store/useCampusStore'
export function ModeToggle(){const accessible=useCampusStore(s=>s.accessible),set=useCampusStore(s=>s.setAccessible)
  return <div className="mode-toggle" role="group" aria-label="Modo de navegación">
    <button className={!accessible?'active':''} aria-pressed={!accessible} onClick={()=>set(false)}><MapIcon size={19}/> Mapa general</button>
    <button className={accessible?'active':''} aria-pressed={accessible} onClick={()=>set(true)}><Accessibility size={20}/> Movilidad reducida</button>
  </div>
}
