import pg from 'pg';
import type {Recipe,MeasuredFrame,Alarm,StateEvent,CameraSettings,Role} from '@bakery/shared';
import {randomUUID,randomBytes,scryptSync} from 'node:crypto';
export const pool=new pg.Pool({connectionString:process.env.DATABASE_URL||'postgresql://bakery@localhost:5432/bakery'});
export const recipes:Recipe[]=[
 {id:'paine-alba-500',name:'Pâine albă',heightMm:85,widthMm:120,lengthMm:250,targetWeightG:500,shapeFactor:.65,density:.302,tolerancePct:5,lanes:6,nominalPerHour:3600,version:1},
 {id:'franzela-300',name:'Franzelă',heightMm:70,widthMm:85,lengthMm:280,targetWeightG:300,shapeFactor:.60,density:.300,tolerancePct:5,lanes:8,nominalPerHour:3600,version:1},
 {id:'seminte-600',name:'Pâine cu semințe',heightMm:95,widthMm:130,lengthMm:240,targetWeightG:600,shapeFactor:.65,density:.311,tolerancePct:5,lanes:12,nominalPerHour:3600,version:1}
];
export type User={id:string;username:string;role:Role;passwordHash:string;active:boolean};
export function hashPassword(password:string){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,64).toString('hex');}
export async function init(){
 await pool.query(`CREATE TABLE IF NOT EXISTS recipes(id text PRIMARY KEY,data jsonb NOT NULL);
 CREATE TABLE IF NOT EXISTS recipe_versions(id text NOT NULL,version integer NOT NULL,data jsonb NOT NULL,PRIMARY KEY(id,version));
 CREATE TABLE IF NOT EXISTS frames(id text PRIMARY KEY,camera text NOT NULL,ts timestamptz NOT NULL,product text NOT NULL,data jsonb NOT NULL);
 CREATE INDEX IF NOT EXISTS frames_ts ON frames(ts);
 CREATE INDEX IF NOT EXISTS frames_camera_ts ON frames(camera,ts);
 CREATE TABLE IF NOT EXISTS line_events(id text PRIMARY KEY,ts timestamptz NOT NULL,data jsonb NOT NULL);
 CREATE TABLE IF NOT EXISTS alarms(id text PRIMARY KEY,data jsonb NOT NULL);
 CREATE TABLE IF NOT EXISTS camera_settings(id text PRIMARY KEY,data jsonb NOT NULL);
 CREATE TABLE IF NOT EXISTS users(id text PRIMARY KEY,username text UNIQUE NOT NULL,data jsonb NOT NULL);
 CREATE TABLE IF NOT EXISTS audit(id text PRIMARY KEY,ts timestamptz NOT NULL,actor text NOT NULL,action text NOT NULL,data jsonb NOT NULL);`);
 for(const r of recipes){await pool.query('INSERT INTO recipes VALUES($1,$2) ON CONFLICT DO NOTHING',[r.id,r]);await pool.query('INSERT INTO recipe_versions VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[r.id,r.version,r]);}
 for(const cameraId of ['P1','P2','P3'])await pool.query('INSERT INTO camera_settings VALUES($1,$2) ON CONFLICT DO NOTHING',[cameraId,{cameraId,mmPerPixel:1,offlineSeconds:10,weightDriftPct:8}]);
 const count=await pool.query('SELECT count(*)::int AS n FROM line_events');
 if(count.rows[0].n===0)await saveState({id:randomUUID(),timestamp:new Date().toISOString(),state:'running',reason:'Pornire simulator',productId:recipes[0].id,planned:true});
 if(process.env.DEMO_MODE!=='false')for(const [username,role] of [['operator','Operator'],['supervizor','Supervizor'],['calitate','Calitate'],['admin','Admin']] as const){const u:User={id:randomUUID(),username,role,passwordHash:hashPassword(username+'-demo'),active:true};await pool.query('INSERT INTO users VALUES($1,$2,$3) ON CONFLICT(username) DO NOTHING',[u.id,u.username,u]);}
}
export async function listRecipes():Promise<Recipe[]>{return (await pool.query('SELECT data FROM recipes ORDER BY id')).rows.map(r=>r.data);}
export async function getRecipe(id:string):Promise<Recipe|undefined>{return (await pool.query('SELECT data FROM recipes WHERE id=$1',[id])).rows[0]?.data;}
export async function saveRecipe(r:Recipe){const c=await pool.connect();try{await c.query('BEGIN');await c.query('INSERT INTO recipe_versions VALUES($1,$2,$3)',[r.id,r.version,r]);await c.query('INSERT INTO recipes VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET data=excluded.data',[r.id,r]);await c.query('COMMIT');}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
export async function saveFrame(f:MeasuredFrame){return (await pool.query('INSERT INTO frames VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[f.eventId,f.cameraId,f.timestamp,f.productId,f])).rowCount===1;}
export async function latestFrames():Promise<MeasuredFrame[]>{return (await pool.query('SELECT DISTINCT ON(camera) data FROM frames ORDER BY camera,ts DESC')).rows.map(r=>r.data);}
export async function readFrames(from:string,to:string):Promise<MeasuredFrame[]>{return (await pool.query('SELECT data FROM frames WHERE ts >= $1 AND ts < $2 ORDER BY ts',[from,to])).rows.map(r=>r.data);}
export async function saveState(s:StateEvent){await pool.query('INSERT INTO line_events VALUES($1,$2,$3)',[s.id,s.timestamp,s]);}
export async function currentState():Promise<StateEvent>{return (await pool.query('SELECT data FROM line_events ORDER BY ts DESC LIMIT 1')).rows[0].data;}
export async function readStates():Promise<StateEvent[]>{return (await pool.query('SELECT data FROM line_events ORDER BY ts')).rows.map(r=>r.data);}
export async function alarms():Promise<Alarm[]>{return (await pool.query("SELECT data FROM alarms ORDER BY data->>'raisedAt' DESC")).rows.map(r=>r.data);}
export async function saveAlarm(a:Alarm){await pool.query('INSERT INTO alarms VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET data=excluded.data',[a.id,a]);}
export async function settings():Promise<CameraSettings[]>{return (await pool.query('SELECT data FROM camera_settings ORDER BY id')).rows.map(r=>r.data);}
export async function saveSettings(s:CameraSettings){await pool.query('UPDATE camera_settings SET data=$2 WHERE id=$1',[s.cameraId,s]);}
export async function audit(actor:string,action:string,data:unknown){await pool.query('INSERT INTO audit VALUES($1,now(),$2,$3,$4)',[randomUUID(),actor,action,JSON.stringify(data)]);}
