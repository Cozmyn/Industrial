import {cameras,type Frame,type Recipe,type Detection,type LineState} from '@bakery/shared';
import {randomUUID} from 'node:crypto';
const base=(process.env.API_URL||'http://localhost:3001')+'/api/v1';
let seed=12345;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
const vary=(n:number)=>n*(1+(rand()-.5)*.05);
async function request<T>(path:string,body?:unknown):Promise<T>{const r=await fetch(base+path,body===undefined?undefined:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error(path+' '+r.status);return r.json() as Promise<T>;}
const queue:{recipe:Recipe;detections:Detection[];batch:string;stage:number}[]=[];
let cycle=0,lastBatch=0;
async function tick(){
 const live=await request<{recipe:Recipe;state:{state:LineState;productId:string;reason:string}}>('/live');const r=live.recipe;
 cycle++;
 if(cycle%90===0&&live.state.state==='running'){await request('/simulator/state',{state:'fault',reason:'Blocaj temporar bandă',productId:r.id});return;}
 if(live.state.state==='fault'&&live.state.reason==='Blocaj temporar bandă'&&cycle%90===8){await request('/simulator/state',{state:'running',reason:'Reluare producție',productId:r.id});return;}
 if(live.state.state!=='running'){if(live.state.state==='changeover')queue.length=0;return;}
 for(let i=queue.length-1;i>=0;i--){const b=queue[i];const cameraId=cameras[b.stage];const frame:Frame={schemaVersion:1,eventId:b.batch+'-'+cameraId,cameraId,timestamp:new Date().toISOString(),productId:b.recipe.id,beltSpeedMMin:6,source:'simulator',detections:b.detections.map(d=>({...d,heightMm:d.heightMm*(1+b.stage*.004),widthMm:d.widthMm*(1+b.stage*.002)}))};if(!(cameraId==='P2'&&cycle%180>=140&&cycle%180<165))await request('/ingestion/detections',frame);b.stage++;if(b.stage===3)queue.splice(i,1);}
 const now=Date.now();if(now-lastBatch>=r.lanes*3600000/r.nominalPerHour){const batch=randomUUID();const detections=Array.from({length:r.lanes},(_,i):Detection=>({breadId:batch+'-'+(i+1),lineIndex:i+1,heightMm:vary(r.heightMm)*(rand()<.035?1.14:1),widthMm:vary(r.widthMm),lengthMm:vary(r.lengthMm),...(rand()<.012?{defect:'stuck' as const}:rand()<.012?{defect:'missing' as const}:{})}));queue.push({recipe:r,detections,batch,stage:0});lastBatch=now;}
}
for(;;){try{await tick();}catch(e){console.error('Simulator reconnect:',e instanceof Error?e.message:e);}await new Promise(r=>setTimeout(r,1000));}
