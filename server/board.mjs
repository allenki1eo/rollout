// Same-origin preview and scoreboard. No account or real name required.
import http from 'node:http';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {readFile} from 'node:fs/promises';
import {verify,day} from './replay.mjs';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2'};
export function board(filename){
  const db=new DatabaseSync(filename);
  db.exec(`CREATE TABLE IF NOT EXISTS races (date TEXT, racer TEXT, ticks INTEGER, PRIMARY KEY(date,racer));
           CREATE INDEX IF NOT EXISTS fastest ON races(date,ticks,racer)`);
  const scores=db.prepare('SELECT racer,ticks FROM races WHERE date=? ORDER BY ticks,racer LIMIT 20');
  const put=db.prepare('INSERT INTO races VALUES(?,?,?) ON CONFLICT(date,racer) DO UPDATE SET ticks=min(ticks,excluded.ticks)');
  const rank=db.prepare('SELECT 1+count(*) AS place FROM races WHERE date=? AND ticks<(SELECT ticks FROM races WHERE date=? AND racer=?)');
  const remove=db.prepare('DELETE FROM races WHERE date<?');
  const attempts=new Map();
  const server=http.createServer(async(req,res)=>{
    const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    try {
      const url=new URL(req.url,'http://localhost');
      if(url.pathname!=='/api/winter'){
        const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
        const type=types[extname(file)];
        if(!file.startsWith(resolve(root)+sep)||!type||req.method!=='GET')return json(404,{});
        const data=await readFile(file);
        res.writeHead(200,{'Content-Type':type});res.end(data);return;
      }
      const date=day();
      // A packaged Capacitor build can use a separate HTTPS endpoint.
      if(process.env.APP_ORIGIN && req.headers.origin===process.env.APP_ORIGIN){
        res.setHeader('Access-Control-Allow-Origin',process.env.APP_ORIGIN);
        res.setHeader('Access-Control-Allow-Headers','Content-Type');
        res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
        res.setHeader('Vary','Origin');
      }
      if(req.method==='OPTIONS')return json(204,{});
      let self=null;
      remove.run(date);
      if(req.method==='POST'){
        const ip=req.socket.remoteAddress, now=Date.now();
        for(const [k,v] of attempts)if(v.until<=now) attempts.delete(k);
        const limit=attempts.get(ip)||{until:now+60000,count:0};
        attempts.set(ip,limit);
        if(++limit.count>20)return json(429,{});
        if(!req.headers['content-type']?.startsWith('application/json'))return json(415,{});
        const chunks=[];let size=0;
        for await(const buf of req){size+=buf.length;if(size>80000)return json(413,{});chunks.push(buf);}
        const body=JSON.parse(Buffer.concat(chunks).toString());
        if(body?.date!==date||typeof body.key!=='string'||!/^([a-f0-9]{32})$/.test(body.key))return json(400,{});
        const ticks=verify(date,body.codes);
        if(!ticks || ticks!==body.codes.length)return json(422,{});
        self=createHash('sha256').update(date+body.key).digest('hex');
        put.run(date,self,ticks);
      }else if(req.method!=='GET')return json(405,{});
      let prev,place;
      const rows=scores.all(date).map(({racer,ticks},i)=>{
        if(ticks!==prev)place=i+1;
        prev=ticks;
        return {name:'Racer '+racer.slice(0,6).toUpperCase(),ticks,place};
      });
      json(200,{date,rows,me:self?{place:rank.get(date,date,self).place,name:'Racer '+self.slice(0,6).toUpperCase()}:null});
    }catch(e){if(!res.headersSent)json(e.code==='ENOENT'?404:400,{});}
  });
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  board(process.env.BOARD_DB||'winter.sqlite').listen(Number(process.env.PORT||8787),process.env.HOST||'127.0.0.1',function(){
    console.log('Rollout listening at',this.address());
  });
}
