import type {MeasuredFrame,Measurement} from '@bakery/shared';

// Demonstration geometry in millimetres. Replace with calibrated camera FOV
// and actual lane centres when connecting a physical line.
export const CAMERA_LENGTH_MM=480;
export const LANE_PITCH_MM=220;
export type BreadTrack={measurement:Measurement;frame:MeasuredFrame;leadingEdgeMm:number};
export type ConveyorState={tracks:BreadTrack[];seen:string[];lastEventId:string|null;latestTimestamp:number|null;laneCount:number|null;productId:string|null};
export const initialConveyor=():ConveyorState=>({tracks:[],seen:[],lastEventId:null,latestTimestamp:null,laneCount:null,productId:null});
export const speedMmPerSecond=(metresPerMinute:number)=>Math.max(0,metresPerMinute)*1000/60;
export const centreOfLane=(index:number)=>(index-.5)*LANE_PITCH_MM;
export const hasExited=(track:BreadTrack)=>track.leadingEdgeMm-track.measurement.lengthMm>=CAMERA_LENGTH_MM;
export const isVisible=(track:BreadTrack)=>track.leadingEdgeMm>0&&!hasExited(track);

export function ingestFrame(state:ConveyorState,frame:MeasuredFrame,initialAgeSeconds=0):ConveyorState{
  const time=Date.parse(frame.timestamp);
  if(!Number.isFinite(time)||state.lastEventId===frame.eventId||
     (state.latestTimestamp!==null&&time<state.latestTimestamp))return state;
  const geometryChanged=state.laneCount!==null&&(state.laneCount!==frame.laneCount||state.productId!==frame.productId);
  const tracks=geometryChanged?[]:[...state.tracks];
  const seen=new Set(state.seen);
  const initialPosition=state.latestTimestamp===null?Math.max(0,initialAgeSeconds)*speedMmPerSecond(frame.beltSpeedMMin):0;
  for(const measurement of frame.detections){
    if(measurement.lineIndex<1||measurement.lineIndex>frame.laneCount)continue;
    const id=measurement.breadId;
    const index=tracks.findIndex(t=>t.measurement.breadId===id);
    if(measurement.defect==='missing'){
      seen.add(id);
      if(index!==-1)tracks.splice(index,1);
      continue;
    }
    if(index!==-1){
      tracks[index]={...tracks[index],measurement,frame};
      continue;
    }
    if(seen.has(id))continue;
    seen.add(id);
    const track={measurement,frame,leadingEdgeMm:initialPosition};
    if(!hasExited(track))tracks.push(track);
  }
  return {tracks,seen:[...seen].slice(-2048),lastEventId:frame.eventId,latestTimestamp:time,laneCount:frame.laneCount,productId:frame.productId};
}

export function advanceConveyor(state:ConveyorState,metresPerMinute:number,elapsedSeconds:number):ConveyorState{
  const distance=speedMmPerSecond(metresPerMinute)*Math.max(0,elapsedSeconds);
  if(!distance||!state.tracks.length)return state;
  return {...state,tracks:state.tracks.map(t=>({...t,leadingEdgeMm:t.leadingEdgeMm+distance})).filter(t=>!hasExited(t))};
}

// Reduced-motion users see the current measured row, not artificial movement.
export function stationaryRow(frame:MeasuredFrame|undefined):BreadTrack[]{
  if(!frame)return [];
  return frame.detections.filter(m=>m.defect!=='missing').map(measurement=>({
    measurement,frame,leadingEdgeMm:CAMERA_LENGTH_MM/2+measurement.lengthMm/2,
  }));
}
