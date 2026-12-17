import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MapPage } from './pages/MapPage'
import { InfoPage } from './pages/InfoPage'
export default function App(){return <BrowserRouter><Routes><Route path="/" element={<MapPage/>}/><Route path="/info" element={<InfoPage/>}/><Route path="*" element={<MapPage/>}/></Routes></BrowserRouter>}
