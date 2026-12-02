import type {Detection,Measurement,Recipe,Oee} from '@bakery/shared';
export function measure(d:Detection,r:Recipe):Measurement{
 const geometricVolumeCm3=d.heightMm*d.widthMm*d.lengthMm/1000;
 const volumeCm3=geometricVolumeCm3*r.shapeFactor,weightG=volumeCm3*r.density;
 const limits:[string,number,number][]=[['H',d.heightMm,r.heightMm],['l',d.widthMm,r.widthMm],['L',d.lengthMm,r.lengthMm],['greutate',weightG,r.targetWeightG]];
 const violations=limits.filter(([,v,t])=>Math.abs(v-t)>t*r.tolerancePct/100+1e-9).map(([k])=>k);
 if(d.defect)violations.push(d.defect);
 return {...d,geometricVolumeCm3,volumeCm3,weightG,conforming:violations.length===0,violations};
}
export function aggregate(rows:Measurement[]){
 const stats=(key:'heightMm'|'widthMm'|'lengthMm'|'volumeCm3'|'weightG')=>{const values=rows.filter(r=>r.defect!=='missing').map(r=>r[key]);return values.length?{min:Math.min(...values),max:Math.max(...values),mean:values.reduce((a,b)=>a+b,0)/values.length}:{min:null,max:null,mean:null}};
 return {count:rows.filter(r=>r.defect!=='missing').length,outOfTolerance:rows.filter(r=>!r.conforming&&r.defect!=='missing').length,height:stats('heightMm'),width:stats('widthMm'),length:stats('lengthMm'),volume:stats('volumeCm3'),weight:stats('weightG')};
}
export function calculateOee(plannedSeconds:number,runSeconds:number,total:number,good:number,idealSeconds:number,losses:Oee['losses']=[]):Oee{
 const availability=plannedSeconds>0?runSeconds/plannedSeconds:null,performance=runSeconds>0?idealSeconds/runSeconds:null,quality=total>0?good/total:null;
 return {availability,performance,quality,oee:availability!==null&&performance!==null&&quality!==null?availability*performance*quality:null,plannedSeconds,runSeconds,total,good,idealSeconds,losses};
}
export function shiftAt(timestamp:string){const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Bucharest',hour:'2-digit',hourCycle:'h23'}).format(new Date(timestamp)));return hour>=6&&hour<14?'I':hour>=14&&hour<22?'II':'III';}
