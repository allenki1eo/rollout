// Local-only split times. Save one line per heat with the exact generator seed.
// 10 Hz at 6 bytes/sample, less than 1 MB for all 60 even at the time limits.
// No credentials, names, network activity or changes to the existing save keys.
const Championship=(()=>{
  const cache=new Map(), revision=1, interval=12;
  let db,reset=false;
  function open(onReady){
    try{
      const request=indexedDB.open('RolloutLines',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('lines');
      request.onsuccess=()=>{
        db=request.result;
        if(reset)clear();
        const cursor=db.transaction('lines').objectStore('lines').openCursor();
        cursor.onsuccess=()=>{
          const c=cursor.result;
          if(!c){onReady();return;}
          const r=c.value;
          if(!reset && r?.revision===revision && Number.isInteger(r.seed) && r.ticks>0 &&
             r.data instanceof Uint16Array && r.data.length===3*(1+Math.ceil(r.ticks/interval)) &&
             !cache.has(c.key))cache.set(c.key,r);
          c.continue();
        };
      };
    }catch{} // A private window can still race in memory.
  }
  function clear(){
    reset=true;cache.clear();
    try{db?.transaction('lines','readwrite').objectStore('lines').clear();}catch{}
  }
  const key=(world,heat)=>world+'/'+heat;
  const best=(world,heat)=>cache.get(key(world,heat));
  const time=ticks=>Math.floor(ticks/7200)+':'+(ticks/120%60).toFixed(2).padStart(5,'0');
  function sample(run,p,tr){
    const floor=tr.get(p.s,{}).y;
    run.points.push(Math.round(p.s*20),Math.round(p.d*200)+32768,Math.round((p.y-floor)*200)+32768);
  }
  function begin(g,seed,record,parent,r){
    const run={seed,record,points:[],ticks:0,history:[],crossings:[],id:key(g.trackWorld,g.stage)};
    sample(run,g.player,g.track);
    if(record){
      const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),
        new THREE.MeshBasicMaterial({color:0x73ffef,transparent:true,opacity:.35,depthWrite:false}));
      mesh.userData.ownMat=true;
      const belt=new THREE.Mesh(new THREE.TorusGeometry(r,.025,5,24),
        new THREE.MeshBasicMaterial({color:0x9affe9,transparent:true,opacity:.8,depthWrite:false}));
      belt.userData.ownMat=true;mesh.add(belt);
      mesh.visible=false;parent.add(mesh);run.mesh=mesh;
    }
    return run;
  }
  function save(run,p,tr){
    if(run.saved)return;
    run.saved=true;run.finishTicks=run.ticks;
    const prior=cache.get(run.id);
    if(prior && prior.ticks<=run.ticks)return;
    if(run.ticks%interval)sample(run,p,tr);
    const entry={revision,wild:!!tr.events,seed:run.seed,ticks:run.ticks,data:new Uint16Array(run.points)};
    cache.set(run.id,entry);
    run.improved=true;
    try{db?.transaction('lines','readwrite').objectStore('lines').put(entry,run.id);}catch{}
  }
  function display(g,r){
    const run=g.line;
    if(!run?.mesh)return;
    const {mesh,record,ticks}=run;
    mesh.visible=false;
    if(g.state!=='race'||g.player.done||ticks>=record.ticks)return;
    const i=Math.floor(ticks/interval);
    const t=(ticks-i*interval)/Math.min(interval,record.ticks-i*interval);
    const mix=k=>{
      const j=i*3+k, a=record.data[j],b=record.data[j+3];
      return Math.abs(record.data[i*3+3]-record.data[i*3])>90?a:a+(b-a)*t;
    };
    const s=mix(0)/20,d=(mix(1)-32768)/200,delta=s-g.player.s;
    run.delta=delta;
    if(delta<.95 || delta>55)return;
    const a=g.track.get(s,{},d,g.simT),y=g.track.get(s,{}).y+(mix(2)-32768)/200;
    if(y<a.y-1)return;
    mesh.visible=true;
    if(g.track.events && Mayhem.at(g.track,s)?.type===2){
      const o=Mayhem.at(g.track,s),f=Mayhem.frame(o,s,a.h,g.track.flatLoop);
      Mayhem.point(a,f,d,y+r-a.y,mesh.position);
    }else mesh.position.set(a.x-Math.cos(a.h)*d,y+r,a.z+Math.sin(a.h)*d);
    mesh.rotation.y=a.h;
  }
  // Capture only the last stretch. Compare the instant each centre crosses
  // the stripe within the same physics tick, independently of grid order.
  function cross(run,m,line){
    const span=m.s-m.previousS;
    const fraction=span>0?Math.max(0,Math.min(1,(line-m.previousS)/span)):0;
    run.crossings.push({m,fraction});
  }
  function resolve(g,finish,reduce){
    const run=g.line, p=g.player, line=g.track.finishS;
    run.ticks++;
    if(!p.done && run.ticks%interval===0)sample(run,p,g.track);
    if(!reduce && !run.photo && !p.done && p.s>line-28 && run.ticks%3===0){
      const frame=[];
      for(const m of g.racers)frame[m.id]=m.s-line;
      run.history.push(frame);
      if(run.history.length>24)run.history.shift();
    }
    if(!run.crossings.length)return;
    run.crossings.sort((a,b)=>a.fraction-b.fraction);
    for(const {m,fraction} of run.crossings){
      if(g.finish.length>=g.q)break;
      const deciding=g.finish.length===g.q-1;
      const opening=!g.finish.length;
      if((deciding || opening) && !reduce && !run.photo && !p.done && run.history.length>=4){
        const at=o=>o.previousS+(o.s-o.previousS)*fraction;
        let chase=null,margin=1.45;
        for(const o of g.racers){
          if(o===m || o.falling || o.done)continue;
          const gap=line-at(o);
          if(gap>=-1e-6 && gap<margin){chase=o;margin=Math.max(0,gap);}
        }
        if(chase && (m===p || (deciding && chase===p))){
          const frames=run.history.slice();
          if(run.ticks%3===0)frames.pop();
          const last=[];last[m.id]=0;last[chase.id]=-margin;frames.push(last);
          run.photo={frames,first:m,second:chase,margin,elapsed:0,deciding};
        }
      }
      finish(m);
      if(m===p)save(run,p,g.track);
    }
    run.crossings.length=0;
  }
  // Side-on timing camera. Separate the two lanes for legibility and use
  // the real longitudinal samples, including the interpolated last frame.
  function replay(photo,canvas,preview,dt){
    if(!photo.art){
      photo.art=[photo.first,photo.second].map(m=>{
        const c=document.createElement('canvas');c.width=c.height=96;
        const ctx=c.getContext('2d');
        if(m.skin)preview(ctx,m.skin,30);
        else {ctx.fillStyle=m.color;ctx.beginPath();ctx.arc(48,48,46,0,7);ctx.fill();}
        return c;
      });
    }
    const g=canvas.getContext('2d'), frames=photo.frames;
    const t=Math.min(1,photo.elapsed/1.28)*(frames.length-1),i=Math.floor(t);
    const x=m=>frames[i][m.id]+(frames[Math.min(i+1,frames.length-1)][m.id]-frames[i][m.id])*(t-i);
    const shift=Math.max(0,-x(photo.first)-3.4),px=576+shift*102;
    g.fillStyle='#0b2034';g.fillRect(0,0,720,372);
    g.font='italic 800 40px Sprint,sans-serif';g.fillStyle='#ffce32';
    g.fillText('PHOTO FINISH',30,51);g.textAlign='right';
    g.fillStyle='#e2eef7';g.fillText(t<frames.length-1?'REPLAY':Math.max(0,Math.round(photo.margin*100))+' CM',690,51);
    g.textAlign='left';
    for(let j=0;j<2;j++){
      const y=140+119*j,m=j?photo.second:photo.first;
      g.fillStyle='#1a3c55';g.fillRect(0,y-58,720,115);
      g.fillStyle='#638095';
      for(let n=-24;n<4;n++)g.fillRect(px+102*n,y+41,3,15);
      g.fillStyle='#fff';g.fillRect(px-2,y-58,4,119);
      for(let k=0;k<8;k++)g.fillRect(px+3+(k%2)*15,y-58+k*15,15,15);
      g.save();g.translate(px+x(m)*102,y);g.rotate(x(m)/.36);
      g.drawImage(photo.art[j],-37,-37,74,74);g.restore();
      g.fillStyle=m.isPlayer?'#ffce32':'#f5fbff';g.font='600 29px Barlow,sans-serif';
      g.fillText(m.isPlayer?'YOU':m.name,22,y+8,153);
    }
    g.fillStyle='#73f2ce';g.font='600 26px Barlow,sans-serif';
    g.fillText(t<frames.length-1?'Race to the line':(photo.first.isPlayer?'You':photo.first.name)+' across first',26,353,490);
    g.fillStyle='#eee';g.fillText('Tap to skip',559,353);
    photo.elapsed+=dt;
  }
  return {best,open,clear,time,begin,display,cross,resolve,replay};
})();
