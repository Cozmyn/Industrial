import {useEffect,useState} from 'react';
import {Activity,BarChart3,ClipboardList,Factory,Settings,AlarmClock,BookOpen,Moon,Sun} from 'lucide-react';
import {useLiveStream} from './hooks/use-live-stream';
import {Loading} from './components/States';
import Live from './features/live/Live';
import LineStatus from './features/line-status/LineStatus';
import Oee from './features/oee/Oee';
import Reports from './features/reports/Reports';
import Recipes from './features/recipes/Recipes';
import Alarms from './features/alarms/Alarms';
import SettingsScreen from './features/settings/Settings';
const nav=[['live','Live View',Activity],['oee','OEE',BarChart3],['reports','Rapoarte',ClipboardList],['status','Status linie',Factory],['recipes','Produse și rețete',BookOpen],['alarms','Alarme',AlarmClock],['settings','Setări',Settings]] as const;
export default function App(){const [page,setPage]=useState(location.hash.slice(1)||'live');const [light,setLight]=useState(localStorage.getItem('bakery-theme')==='light');const {data,connection}=useLiveStream();useEffect(()=>{const handler=()=>setPage(location.hash.slice(1)||'live');window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)},[]);return <div className={'shell '+(light?'light':'')}><aside><div className="brand"><Factory/> BAKERY <small>MONITOR / 01</small></div><nav aria-label="Navigare principală">{nav.map(([key,label,Icon])=><button key={key} aria-current={page===key?'page':undefined} onClick={()=>{location.hash=key;setPage(key)}}><Icon size={20}/>{label}</button>)}</nav></aside><main><header><span>LINIA 01 · SIMULARE</span><div className="header-actions"><span className={connection==='live'?'ok':'warn'} role="status">{connection==='live'?'● LIVE':connection==='offline'?'OFFLINE':'CONECTARE'}</span><button aria-label="Schimbă tema" onClick={()=>{setLight(!light);localStorage.setItem('bakery-theme',!light?'light':'dark')}}>{light?<Moon/>:<Sun/>}</button></div></header><h1>{nav.find(n=>n[0]===page)?.[1]??'Live View'}</h1>{connection!=='live'&&data&&<div role="alert" className="notice">Conexiune întreruptă. Sunt afișate ultimele date primite.</div>}{!data&&connection==='offline'?<section className="panel" role="alert">Serviciul API nu răspunde. Reconectare automată în curs.</section>:!data?<Loading/>:page==='live'?<Live data={data}/>:page==='status'?<LineStatus data={data}/>:page==='oee'?<Oee/>:page==='reports'?<Reports/>:page==='recipes'?<Recipes/>:page==='alarms'?<Alarms data={data}/>:page==='settings'?<SettingsScreen/>:<Live data={data}/>}</main></div>}
