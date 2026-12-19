// Load only repository source. Player input is passed as integer data to the
// simulator, never interpolated into code. No client time, seed or perks.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const src=read('index.html');
function extract(a,b){
  const i=src.indexOf(a), j=src.indexOf(b,i);
  if(i<0||j<=i) throw Error('Missing game section '+a);
  return src.slice(i,j);
}
const engine = vm.runInNewContext([
  read('winter.js'),read('hazards.js'),extract('const clamp =','const $ ='),
  extract('const WORLDS =','let curWorld'),extract('const DS =','/* ---------- Track meshes'),
  extract('const baseStats =','\n'),extract('const STEP =','\n'),
  extract('const GRAV =','/* =========================================================\n   Online multiplayer'),
  `const G={mode:'solo',state:'race'};
   function onFinish(m){m.done=true;}
   function verify(date,codes){
     if(!Array.isArray(codes)||!codes.length||codes.length>Winter.limit) return null;
     const tr=G.track=buildTrack(Winter.seed(date),0,'snowfall',true);
     const m={vs:0,vd:0,vy:0,grounded:true,input:{},human:true,stats:baseStats(),dashT:0,ghost:0,
              jumpBuf:0,fx:0,glow:0,airLeft:0};
     Winter.position(m,tr);
     for(let i=0;i<codes.length;i++){
       const code=codes[i];
       if(!Number.isInteger(code)||code<0||code>3215) return null;
       Winter.apply(m,code);
       G.simT=i*STEP;
       stepMarble(m,STEP);
       if(m.done) return i+1;
     }
     return null;
   }
   ({verify,day:Winter.day})`
].join('\n'));
export const {verify,day}=engine;
