import {describe,expect,it} from 'vitest';
import type {MeasuredFrame,Measurement} from '@bakery/shared';
import {advanceConveyor,ingestFrame,initialConveyor,isVisible,stationaryRow,CAMERA_LENGTH_MM} from './conveyor';
const m=(id:string,lengthMm=250):Measurement=>({breadId:id,lineIndex:1,heightMm:85,widthMm:110,lengthMm,volumeCm3:1500,geometricVolumeCm3:2300,weightG:500,conforming:true,violations:[]});
const f=(eventId:string,detections:Measurement[],second=0):MeasuredFrame=>({schemaVersion:1,eventId,cameraId:'P1',timestamp:new Date(Date.UTC(2026,0,1,0,0,second)).toISOString(),productId:'paine-alba-500',beltSpeedMMin:6,source:'simulator',detections,recipeVersion:1,laneCount:6,nominalPerHour:3600});
describe('camera conveyor',()=>{
 it('enters from the top, moves at actual belt speed, exits once without wrapping',()=>{
   let s=ingestFrame(initialConveyor(),f('1',[m('a')]));
   expect(s.tracks[0].leadingEdgeMm).toBe(0);
   expect(isVisible(s.tracks[0])).toBe(false);
   s=advanceConveyor(s,6,1);
   expect(s.tracks[0].leadingEdgeMm).toBe(100);
   expect(isVisible(s.tracks[0])).toBe(true);
   s=advanceConveyor(s,6,(CAMERA_LENGTH_MM+250-100)/100+.01);
   expect(s.tracks).toHaveLength(0);
   expect(ingestFrame(s,f('1',[m('a')])).tracks).toHaveLength(0);
   expect(ingestFrame(s,f('2',[m('a')],1)).tracks).toHaveLength(0);
   expect(ingestFrame(s,f('3',[m('b')],2)).tracks[0].leadingEdgeMm).toBe(0);
 });
 it('keeps old and new loaves independent as rows overlap',()=>{
   let s=ingestFrame(initialConveyor(),f('1',[m('a',260)]));
   s=advanceConveyor(s,6,6);
   s=ingestFrame(s,f('2',[{...m('b',215),widthMm:87}],6));
   expect(s.tracks.map(t=>[t.measurement.breadId,t.leadingEdgeMm,t.measurement.lengthMm,t.measurement.widthMm])).toEqual([['a',600,260,110],['b',0,215,87]]);
   s=advanceConveyor(s,6,2);
   expect(s.tracks.map(t=>t.measurement.breadId)).toEqual(['b']);
 });
 it('does not move when stopped and does not reset a tracked bread on a repeated observation',()=>{
   let s=ingestFrame(initialConveyor(),f('1',[m('a')]));
   s=advanceConveyor(s,6,1);
   expect(advanceConveyor(s,0,10)).toBe(s);
   s=ingestFrame(s,f('2',[{...m('a'),widthMm:105}],2));
   expect(s.tracks[0].leadingEdgeMm).toBe(100);
   expect(s.tracks[0].measurement.widthMm).toBe(105);
   expect(ingestFrame(s,f('0',[m('old')],0))).toBe(s);
 });
 it('does not draw missing loaves and supports a stationary accessible view',()=>{
   const frame=f('1',[{...m('missing'),defect:'missing'},{...m('present'),lineIndex:2}]);
   expect(ingestFrame(initialConveyor(),frame).tracks.map(t=>t.measurement.breadId)).toEqual(['present']);
   expect(stationaryRow(frame)[0].leadingEdgeMm).toBe(CAMERA_LENGTH_MM/2+125);
 });
 it('clears incompatible camera geometry when a new product arrives',()=>{
   const s=ingestFrame(initialConveyor(),f('1',[m('a')]));
   const next=ingestFrame(s,{...f('2',[m('b')],1),productId:'franzela-300',laneCount:8});
   expect(next.tracks.map(t=>t.measurement.breadId)).toEqual(['b']);
 });
});
