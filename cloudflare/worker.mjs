export {Rooms} from "./rooms.mjs";
import {day,verify} from './physics.generated.mjs';

const alias = id => 'Racer ' + id.slice(0,6).toUpperCase();
const purge = (db,date) => db.prepare('DELETE FROM races WHERE date < ?').bind(date);

async function submit(req, env, date) {
  if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json') return 415;
  const {success}=await env.SUBMISSIONS.limit({key:req.headers.get('CF-Connecting-IP') || 'local'});
  if(!success) return 429;
  const size=Number(req.headers.get('content-length'));
  if(size>80000) return 413;
  if(!req.body) return 400;
  const reader=req.body.getReader(), data=new Uint8Array(80000);
  let length=0;
  for(;;){
    const {value,done}=await reader.read();
    if(done) break;
    if(length+value.length>data.length){await reader.cancel();return 413;}
    data.set(value,length);
    length+=value.length;
  }
  let body;
  try {body=JSON.parse(new TextDecoder().decode(data.subarray(0,length)));}
  catch {return 400;}
  if(body?.date!==date||typeof body.key!=='string'||!/^[a-f0-9]{32}$/.test(body.key)) return 400;
  const ticks=verify(date,body.codes);
  if(!ticks || ticks!==body.codes.length) return 422;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(date+body.key));
  const racer=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  return {racer,ticks};
}

export default {
  async scheduled(_event, env) {await purge(env.DB,day()).run();},
  async fetch(req,env) {
    const url=new URL(req.url);
    const headers={'Cache-Control':'no-store','Vary':'Origin'};
    const json=(status,body={})=>Response.json(body,{status,headers});
    if(url.pathname==="/rooms"){
      if(req.headers.get("Origin")!==env.APP_ORIGIN || req.headers.get("Upgrade")?.toLowerCase()!=="websocket")return json(403);
      const gate=await env.SUBMISSIONS.limit({key:"rooms/"+req.headers.get("CF-Connecting-IP")});
      if(!gate.success)return json(429);
      return env.ROOMS.get(env.ROOMS.idFromName("beta")).fetch(req);
    }
    if(url.pathname!=='/api/winter')return json(404);
    const origin=req.headers.get('Origin');
    if(origin && origin!==env.APP_ORIGIN && origin!==url.origin) return json(403);
    if(origin) {
      headers['Access-Control-Allow-Origin']=origin;
      headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';
      headers['Access-Control-Allow-Headers']='Content-Type';
    }
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(!['GET','POST'].includes(req.method))return json(405);
    const date=day(), db=env.DB;
    const queries=[];
    let me=null;
    if(req.method==='POST'){
      const input=await submit(req,env,date);
      if(typeof input==='number') return json(input);
      const {racer,ticks}=input;
      me={name:alias(racer)};
      queries.push(
        purge(db,date),
        db.prepare('INSERT INTO races(date,racer,ticks) VALUES(?,?,?) ON CONFLICT(date,racer) DO UPDATE SET ticks=min(ticks,excluded.ticks)').bind(date,racer,ticks),
        db.prepare('SELECT 1+count(*) AS place FROM races WHERE date=? AND ticks<(SELECT ticks FROM races WHERE date=? AND racer=?)').bind(date,date,racer)
      );
    }
    queries.push(db.prepare('SELECT racer,ticks FROM races WHERE date=? ORDER BY ticks,racer LIMIT 20').bind(date));
    const result=await db.batch(queries);
    if(me) me.place=result.at(-2).results[0].place;
    let prev,place;
    const rows=result.at(-1).results.map(({racer,ticks},i)=>{
      if(ticks!==prev)place=i+1;
      prev=ticks;
      return {name:alias(racer),ticks,place};
    });
    return json(200,{date,me,rows});
  }
};
