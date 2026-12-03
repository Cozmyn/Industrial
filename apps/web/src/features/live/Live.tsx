import {useEffect,useRef,useState} from 'react';
import {ArrowDown,Camera,X} from 'lucide-react';
import {cameras,type Snapshot,type Measurement,type MeasuredFrame,type Aggregate,type CameraId} from '@bakery/shared';
import {fmt,date,stateLabels} from '../../services/api';
import {Button} from '../../components/ui/button';
import {BreadArtwork,BreadDefinitions} from './BreadArtwork';
import {CAMERA_LENGTH_MM,LANE_PITCH_MM,centreOfLane,isVisible,type BreadTrack} from './conveyor';
import {useConveyor} from './useConveyor';

const fields=[['Înălțime','heightMm','mm'],['Lățime','widthMm','mm'],['Lungime','lengthMm','mm'],['Volum estimat','volumeCm3','cm³'],['Greutate estimată','weightG','g']] as const;
const statKeys=['height','width','length','volume','weight'] as const;
type SelectBread=(m:Measurement,f:MeasuredFrame)=>void;
const shortId=(value:string)=>value.slice(-8);

function MovingBread({track,prefix,select}:{track:BreadTrack;prefix:string;select:SelectBread}){
  const {measurement:m,frame,leadingEdgeMm:y}=track;
  const width=m.widthMm,length=m.lengthMm;
  const visible=isVisible(track);
  return <g className="svg-bread" data-bread-id={m.breadId} data-leading-edge={y.toFixed(2)}
    data-width-mm={width} data-length-mm={length} transform={'translate('+centreOfLane(m.lineIndex)+' '+y+')'}
    role="button" tabIndex={visible?0:-1} aria-hidden={!visible}
    aria-label={'Pâine '+m.lineIndex+', '+(m.conforming?'conformă':'abatere')+', H '+fmt(m.heightMm)+' mm, l '+fmt(width)+' mm, L '+fmt(length)+' mm'}
    onClick={()=>select(m,frame)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(m,frame)}}}>
    <title>{'Pâine '+shortId(m.breadId)+' · H '+fmt(m.heightMm)+' · l '+fmt(width)+' · L '+fmt(length)+' mm · '+fmt(m.weightG)+' g'}</title>
    <rect className="bread-hit" x={-width/2-6} y={-length-6} width={width+12} height={length+12} rx={14} fill="transparent" stroke={m.conforming?'transparent':'#fb7185'} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeDasharray={m.conforming?undefined:'5 3'}/>
    <g transform={'translate('+(-width/2)+' '+(-length)+') scale('+(width/100)+' '+(length/200)+')'}>
      <BreadArtwork prefix={prefix} breadId={m.breadId} productId={frame.productId}/>
    </g>
    {!m.conforming&&<g transform={'translate('+(width/2+5)+' '+(-length+10)+')'} pointerEvents="none"><circle r="13" fill="#be123c" stroke="#fecdd3" strokeWidth="2"/><text y="6" textAnchor="middle" fill="#fff" fontSize="19" fontWeight="700">!</text></g>}
  </g>;
}

function IndividualMeasurements({frame,select}:{frame:MeasuredFrame;select:SelectBread}){
  return <section className="individual-measurements" aria-label={'Măsurători individuale '+frame.cameraId}>
    <div className="section-head"><h3>Ultimele măsurători individuale</h3><span className="muted small">Apasă pe o pâine pentru detalii</span></div>
    <div className="bread-data-grid">{Array.from({length:frame.laneCount},(_,i)=>{
      const m=frame.detections.find(d=>d.lineIndex===i+1);
      if(!m||m.defect==='missing')return <div key={i} className="bread-data-card bread-data-missing"><span>Culoar {i+1}</span><strong className="warn">Lipsă</strong></div>;
      return <button type="button" key={m.breadId} className={'bread-data-card '+(!m.conforming?'bread-data-reject':'')} onClick={()=>select(m,frame)}
        aria-label={'Detalii culoar '+m.lineIndex+', pâine '+shortId(m.breadId)}>
        <span className="bread-data-title">Culoar {i+1}<span className={m.conforming?'ok':'bad'}>{m.conforming?'OK':'NOK'}</span></span>
        <span className="bread-data-id">{shortId(m.breadId)}</span>
        <span className="bread-data-dims"><span>H <b>{fmt(m.heightMm)}</b></span><span>l <b>{fmt(m.widthMm)}</b></span><span>L <b>{fmt(m.lengthMm)}</b></span><span className="muted">mm</span></span>
        <span className="bread-data-value">{fmt(m.weightG,0)} g <span className="muted">{fmt(m.volumeCm3,0)} cm³</span></span>
      </button>;
    })}</div>
  </section>;
}

function CameraCard({id,frame,online,running,lanes,summary,serverTime,select}:{id:CameraId;frame?:MeasuredFrame;online:boolean;running:boolean;lanes:number;summary?:Aggregate;serverTime:string;select:SelectBread}){
  const count=frame?.laneCount??lanes;
  const tracks=useConveyor(frame,serverTime,online,running);
  const width=count*LANE_PITCH_MM,prefix='loaf-'+id;
  return <article className="panel camera-card">
    <div className="section-head"><h2><Camera size={19}/> {id} · Punct detecție</h2><span className={'status '+(online?'ok':'bad')}>{online?'ONLINE':'OFFLINE'}</span></div>
    <div className="camera-window">
      <div className="camera-direction"><span>INTRARE ÎN CADRU</span><ArrowDown size={16}/><span>VEDERE DE SUS</span></div>
      <svg className="belt-svg" viewBox={'0 0 '+width+' '+CAMERA_LENGTH_MM} role="group" aria-label={'Bandă '+id}>
        <BreadDefinitions prefix={prefix}/>
        <defs>
          <clipPath id={prefix+'-window'}><rect width={width} height={CAMERA_LENGTH_MM}/></clipPath>
          <linearGradient id={prefix+'-belt'} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#303a45"/><stop offset=".5" stopColor="#222b35"/><stop offset="1" stopColor="#303a45"/></linearGradient>
          <pattern id={prefix+'-slats'} width="28" height="22" patternUnits="userSpaceOnUse"><path d="M0 0 H28 M0 11 H28" stroke="#748292" opacity=".13" strokeWidth=".9"/><path d="M0 2 H28 M0 13 H28" stroke="#111820" opacity=".32"/></pattern>
        </defs>
        <rect width={width} height={CAMERA_LENGTH_MM} fill={'url(#'+prefix+'-belt)'}/>
        <rect width={width} height={CAMERA_LENGTH_MM} fill={'url(#'+prefix+'-slats)'}/>
        {Array.from({length:count},(_,i)=><g key={i} pointerEvents="none"><path d={'M '+i*LANE_PITCH_MM+' 0 V '+CAMERA_LENGTH_MM} stroke="#8293a4" strokeOpacity=".55" strokeDasharray="5 8" strokeWidth="1" vectorEffect="non-scaling-stroke"/><text x={centreOfLane(i+1)} y="23" textAnchor="middle" fill="#dbe5ed" opacity=".8" fontSize="18">{String(i+1).padStart(2,'0')}</text></g>)}
        <g clipPath={'url(#'+prefix+'-window)'}>
          {tracks.map(t=><MovingBread key={t.measurement.breadId} track={t} prefix={prefix} select={select}/>)}
        </g>
        <path d={'M 0 2 H '+width+' M 0 '+(CAMERA_LENGTH_MM-2)+' H '+width} stroke="#38bdf8" strokeWidth="1" opacity=".75" vectorEffect="non-scaling-stroke" pointerEvents="none"/>
      </svg>
      <div className="camera-direction"><span>IEȘIRE DIN CADRU</span><ArrowDown size={16}/><span>{count} CULOARE</span></div>
    </div>
    <div className="section-head small"><span>{summary?.count??0}/{count} pâini · {summary?.outOfTolerance??0} abateri</span><span>{frame?date(frame.timestamp):'Fără date'}</span></div>
    {frame&&<IndividualMeasurements frame={frame} select={select}/>}
    <div className="metrics">{fields.map(([label,key,unit],i)=>{const s=summary?.[statKeys[i]]??{min:null,max:null,mean:null};return <div key={key}><span className="muted">{i<3?'Max. ': 'Med. '}{label}</span><strong>{fmt(i<3?s.max:s.mean)} <small>{unit}</small></strong><span className="muted">min {fmt(s.min)} · med {fmt(s.mean)} · max {fmt(s.max)}</span></div>})}</div>
  </article>;
}

export default function Live({data,connected=true}:{data:Snapshot;connected?:boolean}){
  const [selected,setSelected]=useState<{m:Measurement;f:MeasuredFrame}|null>(null);
  const close=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!selected)return;
    const before=document.activeElement;
    close.current?.focus();
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setSelected(null);};
    document.addEventListener('keydown',key);
    return()=>{document.removeEventListener('keydown',key);if(before instanceof HTMLElement&&before.isConnected)before.focus();};
  },[selected]);
  return <>
    <div className="overview">
      <div className="panel"><span className="muted">Produs activ</span><strong>{data.recipe.name}</strong></div>
      <div className="panel"><span className="muted">Stare linie</span><strong>{stateLabels[data.state.state]}</strong></div>
      <div className="panel"><span className="muted">Viteză bandă</span><strong>{fmt(data.state.state==='running'?(data.frames.P3?.beltSpeedMMin??data.frames.P1?.beltSpeedMMin):0)} m/min</strong></div>
      <div className="panel"><span className="muted">Camere online</span><strong>{connected?cameras.filter(c=>data.online[c]).length:0}/3</strong></div>
    </div>
    <p className="muted small live-geometry-note">Vizualizare schematică · dimensiuni proporționale în mm · câmp demonstrativ {CAMERA_LENGTH_MM} mm, pas culoar {LANE_PITCH_MM} mm. Poziții estimate din viteza benzii, nu imagini de la camere.</p>
    <div className="stack">{cameras.map(id=><CameraCard key={id} id={id} frame={data.frames[id]} online={connected&&data.online[id]} running={data.state.state==='running'} lanes={data.recipe.lanes} summary={data.aggregates[id]} serverTime={data.serverTime} select={(m,f)=>setSelected({m,f})}/>)}</div>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="panel modal" role="dialog" aria-modal="true" aria-label="Detalii pâine" onClick={e=>e.stopPropagation()}>
      <div className="section-head"><h2>{selected.f.cameraId} · Culoar {selected.m.lineIndex}</h2><button className="action" ref={close} aria-label="Închide detalii" onClick={()=>setSelected(null)}><X/></button></div>
      <p className="muted break">{selected.m.breadId}</p><p className={selected.m.conforming?'ok':'bad'}>{selected.m.conforming?'Conformă':'Abateri: '+selected.m.violations.join(', ')}</p>
      <dl>{fields.map(([label,key,u])=><div className="section-head" key={key}><dt>{label}</dt><dd><strong>{fmt(selected.m[key])} {u}</strong></dd></div>)}</dl>
      <p className="muted">Rețetă v{selected.f.recipeVersion} · {date(selected.f.timestamp)}</p><Button onClick={()=>setSelected(null)}>Închide</Button>
    </section></div>}
  </>;
}
