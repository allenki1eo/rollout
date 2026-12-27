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
    const entry={revision,featured:!!tr.featured,sprint:!!tr.sprint,expedition:!!tr.expedition,crafted:!!tr.crafted,tour:!!tr.tour,wild:!!tr.events,seed:run.seed,ticks:run.ticks,data:new Uint16Array(run.points)};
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

      if(!reduce && !run.photo && !p.done && run.history.length>=4){
        const at=o=>o.previousS+(o.s-o.previousS)*fraction;
        let chase=null,margin=1.45;
        for(const o of g.racers){
          if(o===m || o.falling || o.done)continue;
          const gap=line-at(o);
          if(gap>=-1e-6 && gap<margin){chase=o;margin=Math.max(0,gap);}
        }
        if(chase && (m===p || chase===p)){
          const frames=run.history.slice();
          if(run.ticks%3===0)frames.pop();
          const last=[];last[m.id]=0;last[chase.id]=-margin;frames.push(last);
          run.photo={frames,first:m,second:chase,margin,elapsed:0,deciding,place:g.finish.length+1};
        }
      }
      finish(m);
      if(m===p)save(run,p,g.track);
    }
    run.crossings.length=0;
  }
  // Reconstruct the timing strip from measured distances, separating lanes
  // vertically like a finish camera. Never move a live racer or advance physics.
  let strip;
  function timingStrip(env,shadow,first){
    const scene=new THREE.Scene(),cam=new THREE.OrthographicCamera();
    scene.environment=env;
    scene.add(new THREE.HemisphereLight(0xfff5e2,0x949eba,.84));
    const key=new THREE.DirectionalLight(0xfff3dd,1.58);
    key.position.set(-4,9,3);scene.add(key);
    const c=document.createElement('canvas');c.width=2048;c.height=512;
    const g=c.getContext('2d');
    const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;map.anisotropy=4;
    const deck=new THREE.Mesh(new THREE.PlaneGeometry(32,8),new THREE.MeshBasicMaterial({map,toneMapped:false}));
    deck.rotation.x=-Math.PI/2;deck.position.x=-10;scene.add(deck);
    const racers=[0,1].map(i=>{
      const ball=new THREE.Mesh(first.mesh.geometry,first.mesh.material);
      const shade=new THREE.Mesh(shadow.geometry,shadow.material);
      shade.rotation.x=-Math.PI/2;
      ball.position.z=shade.position.z=i?.79:-.79;
      scene.add(ball,shade);return {ball,shade};
    });
    return {scene,cam,g,map,racers};
  }
  function paintStrip(strip,world){
    const {scene,g,map}=strip;
    const color=v=>'#'+v.toString(16).padStart(6,'0');
    scene.background=new THREE.Color(world.deck[0]).convertSRGBToLinear();
    for(let j=0;j<32;j++){
      g.fillStyle=color(world.deck[j%2]);g.fillRect(j*64,0,64,512);
      g.fillStyle='#08182822';g.fillRect(j*64,0,2,512);
      g.fillStyle='#ffffff25';g.fillRect(j*64+2,0,2,512);
    }
    g.fillStyle='#06183026';g.fillRect(0,0,2048,512);
    for(const y of [152,256,360]){
      g.fillStyle='#0b2132';g.fillRect(0,y-4,2048,8);
      g.fillStyle='#fff7da';g.fillRect(0,y-2,2048,4);
      for(let x=0;x<2048;x+=16)g.fillRect(x,y,2,x%64===0?11:6);
    }
    // x=0 on the road corresponds to pixel 1664. Timing uses sphere centres.
    for(let j=0;j<32;j++)for(let i=0;i<3;i++){
      g.fillStyle=(i+j)%2?'#f9fcff':'#142032';g.fillRect(1664+i*16,j*16,16,16);
    }
    g.fillStyle='#fc3d40';g.fillRect(1661,0,3,512);
    map.needsUpdate=true;
  }
  function replay(photo,dt,renderer,env,shadow,world,aspect){
    strip ||= timingStrip(env,shadow,photo.first);
    const {cam,scene,racers}=strip;
    if(!photo.painted){paintStrip(strip,world);photo.painted=true;}
    const frames=photo.frames,u=Math.min(1,photo.elapsed/1.58);
    const t=(1-(1-u)**1.45)*(frames.length-1),i=Math.floor(t);
    const x=m=>frames[i][m.id]+(frames[Math.min(i+1,frames.length-1)][m.id]-frames[i][m.id])*(t-i);
    const lead=x(photo.first),second=x(photo.second);
    const target=(lead+second)*.5+.38*(1-u);
    const zoom=1-u*u*(3-2*u);
    const width=Math.max(2.84+zoom*1.9,Math.abs(lead-second)+1.2,aspect*3.48);
    const height=width/aspect;
    cam.left=-width/2;cam.right=width/2;cam.top=height/2;cam.bottom=-height/2;
    cam.near=.1;cam.far=80;cam.updateProjectionMatrix();
    cam.position.set(target,10,1.5+zoom*6);cam.lookAt(target,0,0);
    for(const [j,m] of [photo.first,photo.second].entries()){
      const {ball,shade}=racers[j];
      const d=j?second:lead;
      ball.material=m.mesh.material;
      ball.position.set(d,.36,ball.position.z);
      // Phase the replay print so the portrait comes into view at the
      // freeze frame. One revolution still covers exactly one circumference.
      const last=frames[frames.length-1][m.id];
      ball.rotation.set(-1.34,m.faceYaw||0,(last-d)/.36,'ZXY');
      shade.position.set(d+.05,.008,ball.position.z);
    }
    renderer.render(scene,cam);
    photo.elapsed+=dt;
    return u===1;
  }
  return {best,open,clear,time,begin,display,cross,resolve,replay};
})();
