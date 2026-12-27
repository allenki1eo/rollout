// Power gates allow three rivals. Coins have a single winner across the field.
// A warning reserves its targets: jumping dodges the shot, it never retargets.
const RacePack=(()=>{
  function reset(m){
    m.aura=null;m.jamAt=null;m.rescue=m.glued=0;
    m.giant=m.veil=m.pulse=m.surge=0;
    m.surgeType=m.effect=m.prison=null; m.waveMesh=null;
    m.held=m.shot=m.incoming=m.dodged=m.powerIcon=null;
    m.claimed=m.protectedUntil=m.shieldUntil=m.coinIndex=m.usedPowers=0;
  }
  function inRange(g,from,m){
    return m!==from && !m.out && !(m.veil>0) && !m.done && !m.falling && m.grounded && !m.glued && !m.stun && !(m.ghost>0) &&
      !(m.protectedUntil>g.simT) && Math.abs(m.s-from.s)<=18 &&
      !(from.branch && m.branch && from.branch!==m.branch);
  }
  function targets(g,from,kind){
    const priority=m=>Math.abs(m.s-from.s)+(m.s<from.s?18:0);
    return g.racers.filter(m=>inRange(g,from,m) && !m.incoming &&
      (from.human || (m.s>=from.s && g.track.finishS-m.s>22 && !(m.human && g.coaching))))
      .sort((a,b)=>priority(a)-priority(b)).slice(0,kind==='shock'?4:kind==='freeze'?3:1);
  }
  function hit(g,m,kind,notify){
    m.protectedUntil=g.simT+6;
    if(m.shield){m.shield=0; notify(m,'blocked',kind); return false;}
    if(kind==='shock'){
      m.vs*=.6;m.vd+=m.d<0?-4:4;m.fx=.35;
      notify(m,'hit',kind);return true;
    }
    m.effect=kind;
    m.broken=kind==='shatter';
    m.stun=m.broken?2:kind==='chain'?1.55:kind==='confusion'?.95:1.2;
    m.vs=m.vd=m.vy=m.jumpBuf=0;
    m.input.dash=false;
    notify(m,'hit',kind);
    return true;
  }
  function resolve(g,m,notify){
    const shot=m.shot;
    if(!shot || g.simT<shot.at)return;
    m.shot=null;
    if(shot.kind==='shock' && !m.stun && !m.done && !m.falling)m.pulse=g.simT+.55;
    for(const t of shot.victims){
      t.incoming=null;
      if(t.dodged!==shot && !m.stun && !m.done && !m.falling && inRange(g,m,t))hit(g,t,shot.kind,notify);
      else notify(t,'clear',shot.kind);
      t.dodged=null;
    }
  }
  function collect(g,m){
    for(const o of g.orbs){
      if(o.claims>=3 || (m.claimed&o.bit) || Math.abs(o.s-m.s)>1.15 ||
        Math.abs(o.d-m.d)>.9 || Math.abs(m.y-o.y)>1.5)continue;
      o.claims++; m.claimed|=o.bit;
      m.held=o.kind; m.holdUntil=g.simT+6; m.glow=1;
      break;
    }
  }
  const offensive=kind=>['shock','freeze','shatter','chain','confusion'].includes(kind);
  function use(g,m,specs,notify){
    const kind=m.held;
    if(offensive(kind)){
      const victims=targets(g,m,kind);
      if(!victims.length)return;
      m.shot={victims,kind,at:g.simT+.95};
      for(const t of victims){t.incoming=m.shot;notify(t,'warn',kind);}
    }else if(kind==='shield'){
      m.shield=1; m.shieldUntil=g.simT+specs.shield.secs;
    }else if(kind==='magnet'||kind==='giant'||kind==='veil')m[kind]=specs[kind].secs;
    else {m.vs=Math.max(m.vs,Math.min(30,m.vs+7));m.surge=1;m.surgeType='nitro';}
    m.held=null; m.usedPowers++; m.glow=1;
    notify(m,'use',kind);
  }
  // Resolve each physics tick before the next. Earlier contact wins. Within
  // one tick compare swept entry time, then distance, then stable grid ID.
  function claim(g,r,award){
    const gems=g.track.gems;
    if(!gems.length||g.state!=='race'||g.zen||g.trial||g.lesson||!['solo','host'].includes(g.mode))return;
    const pending=g.track.claims??=[];
    for(const m of g.racers){
      if(m.done||m.falling||m.out||m.stun||m.glued)continue;
      const magnet=m.magnet>0,reach=1+(m.stats.collector||0)*.5;
      const half=magnet?8:.8*reach;
      let k=m.coinIndex||0;
      while(k>0 && gems[k-1].s>=m.s-8)k--;
      while(k<gems.length && gems[k].s<m.s-8)k++;
      m.coinIndex=k;
      for(let i=k;i<gems.length;i++){
        const coin=gems[i],ds=coin.s-m.s;
        if(ds>half)break;
        if(coin.taken || ds< -half)continue;
        const dx=coin.d-m.d,dy=coin.y-m.y-r,dist=ds*ds+dx*dx+dy*dy;
        if(magnet?dist>64:Math.abs(dx)>.75*reach||Math.abs(dy)>.85)continue;
        const travel=m.s-(m.previousS??m.s);
        const edge=magnet?Math.sqrt(64-dx*dx-dy*dy):half;
        const when=travel>0?Math.max(0,1+(ds-edge)/travel):0;
        if(!coin.bid)pending.push(i);
        else if(when>coin.when || (when===coin.when && (dist>coin.dist || dist===coin.dist && m.id>=coin.bid.id)))continue;
        coin.bid=m;coin.dist=dist;coin.when=when;
      }
    }
    for(const i of pending){
      const c=gems[i],m=c.bid;
      c.taken=true;c.bid=null;
      if(m.magnet>0||m.stats.collector){c.pull=m;c.at=g.simT;}
      if(m.magnet>0||m.stats.collector)m.dashT=Math.max(0,m.dashT-.32);
      award(m,i);
    }
    pending.length=0;
  }
  function tick(g,specs,notify,r){
    if(g.mode!=='solo'||g.state!=='race'||g.zen||g.trial||!g.orbs?.length)return;
    for(const m of g.racers){
      if(m.human)continue;
      resolve(g,m,notify);
      if(m.shield && m.shieldUntil<=g.simT)m.shield=0;
      if(m.done||m.stun||m.glued||m.falling)continue;
      if(!m.held && !m.shot && !m.shield && !(m.giant>0 || m.veil>0) && !(m.magnet>0))collect(g,m);
      if(m.held && g.simT>=m.holdUntil)m.held=null;
      if(m.held && m.grounded)use(g,m,specs,notify);

    }
  }
  return {claim,tick,targets,hit,reset,offensive};
})();
