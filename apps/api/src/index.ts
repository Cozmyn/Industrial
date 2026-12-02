import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import {frameSchema,cameras,states,type Snapshot,type MeasuredFrame,type CameraId} from '@bakery/shared';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {init,pool,getRecipe,listRecipes,saveFrame,latestFrames,currentState,saveState,readStates,alarms,settings} from './database/store';
import {measure,aggregate} from './modules/calculations';
import {registerReports} from './modules/reports';
import {registerAdmin,evaluateAlarms} from './modules/admin';
await init();
const app=Fastify({logger:true});
await app.register(websocket);
await app.register(swagger,{openapi:{info:{title:'Bakery Line Monitor',version:'1.0.0'}}});
await app.register(swaggerUi,{routePrefix:'/api/docs'});
const peers=new Set<{send:(data:string)=>void;readyState:number}>();
async function snapshot():Promise<Snapshot>{const latest=await latestFrames(),state=await currentState(),recipe=await getRecipe(state.productId);if(!recipe)throw Error('Missing recipe');const cfg=await settings();const frames:Snapshot['frames']={};for(const f of latest)frames[f.cameraId]=f;const aggregates=Object.fromEntries(latest.map(f=>[f.cameraId,aggregate(f.detections)]));const online=Object.fromEntries(cameras.map(id=>[id,!!frames[id]&&Date.now()-Date.parse(frames[id]!.timestamp)<(cfg.find(c=>c.cameraId===id)?.offlineSeconds??10)*1000])) as Record<CameraId,boolean>;return {frames,aggregates,online,state,recipe,alarms:await alarms(),serverTime:new Date().toISOString()};}
async function broadcast(){const current=await snapshot();await evaluateAlarms(current);current.alarms=await alarms();const s=JSON.stringify({type:'snapshot',data:current});for(const p of peers)if(p.readyState===1)p.send(s);}
app.get('/api/v1/health',async()=>{await pool.query('SELECT 1');return {status:'ok'};});
app.get('/api/v1/live',async()=>snapshot());
app.get('/api/v1/recipes',async()=>listRecipes());
app.get('/api/v1/status',async()=>({current:await currentState(),history:await readStates()}));
app.get('/api/v1/alarms',async()=>alarms());
app.get('/api/v1/live/ws',{websocket:true},(socket)=>{peers.add(socket);socket.on('close',()=>peers.delete(socket));void snapshot().then(data=>socket.send(JSON.stringify({type:'snapshot',data}))).catch(()=>socket.close());});
app.post('/api/v1/ingestion/detections',async(req,reply)=>{
 const parsed=frameSchema.safeParse(req.body);if(!parsed.success)return reply.code(400).send({error:'Invalid frame',details:parsed.error.issues});
 const f=parsed.data,r=await getRecipe(f.productId);if(!r)return reply.code(404).send({error:'Unknown product'});
 const measured:MeasuredFrame={...f,recipeVersion:r.version,laneCount:r.lanes,nominalPerHour:r.nominalPerHour,detections:f.detections.map(d=>measure(d,r))};
 const accepted=await saveFrame(measured);if(accepted)await broadcast();return {accepted,aggregate:aggregate(measured.detections)};
});
app.post('/api/v1/simulator/state',async(req,reply)=>{
 if(process.env.DEMO_MODE==='false')return reply.code(403).send({error:'Disabled'});
 const p=z.object({state:z.enum(states),reason:z.string().min(1),productId:z.string(),planned:z.boolean().default(true)}).safeParse(req.body);
 if(!p.success||!await getRecipe(p.data.productId))return reply.code(400).send({error:'Invalid state'});
 const previous=await currentState();if(previous.state===p.data.state&&previous.productId===p.data.productId&&previous.reason===p.data.reason)return previous;
 const event={...p.data,id:randomUUID(),timestamp:new Date().toISOString()};await saveState(event);await broadcast();return event;
});
await registerAdmin(app,broadcast);
await registerReports(app);
const timer=setInterval(()=>void broadcast().catch(e=>app.log.error(e)),2000);timer.unref();
app.addHook('onClose',async()=>{clearInterval(timer);await pool.end()});
await app.listen({host:'0.0.0.0',port:3001});
