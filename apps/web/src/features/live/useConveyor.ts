import {useEffect,useRef,useState} from 'react';
import type {MeasuredFrame} from '@bakery/shared';
import {advanceConveyor,ingestFrame,initialConveyor,stationaryRow,type BreadTrack} from './conveyor';

function useReducedMotion(){
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setReduced(media.matches);
    media.addEventListener('change',update);
    return()=>media.removeEventListener('change',update);
  },[]);
  return reduced;
}

export function useConveyor(frame:MeasuredFrame|undefined,serverTime:string,online:boolean,running:boolean){
  const reduced=useReducedMotion();
  const model=useRef(initialConveyor());
  const [tracks,setTracks]=useState<BreadTrack[]>([]);
  useEffect(()=>{
    if(!frame||!online)return;
    const age=running?(Date.parse(serverTime)-Date.parse(frame.timestamp))/1000:0;
    const next=ingestFrame(model.current,frame,Number.isFinite(age)?Math.max(0,age):0);
    if(next!==model.current){model.current=next;setTracks(next.tracks);}
  },[frame,serverTime,online,running]);

  const speed=frame?.beltSpeedMMin??0;
  useEffect(()=>{
    if(!online||!running||reduced||speed<=0)return;
    let last=performance.now(),raf=0;
    const tick=(now:number)=>{
      const next=advanceConveyor(model.current,speed,Math.max(0,now-last)/1000);
      last=now;
      if(next!==model.current){model.current=next;setTracks(next.tracks);}
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(raf);
  },[online,running,reduced,speed]);

  return reduced?stationaryRow(frame):tracks;
}
