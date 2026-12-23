// Everything here is in road coordinates. Physics, preview and the renderer
// sample the same wave edge, debris positions, bridge timers and gravity frame.
const Mayhem=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const names={
    coast:'Storm surge',pool:'Chalk wave',desk:'Ink spill',zen:'Flash flood',candy:'Soda surge',
    frost:'Avalanche',snowfall:'Avalanche',toy:'Ball pit',rack:'Marble spill',savanna:'Rockslide',
    foundry:'Eruption',copper:'Slag vents',observatory:'Meteor field',neon:'Plasma jets',rooftops:'Steam burst'
  };
  const family=world=>Math.floor(Object.keys(names).indexOf(world)/5);
  function zone(world,type,s0,side,width,heat){
    const z={world,type,side,width,heat,s0,s1:s0+[36,54,132][type],family:family(world)};
    if(type===0){
      z.tiles=Array.from({length:6},(_,i)=>({s:s0+3+i*5,start:Infinity}));
      z.label=['frost','snowfall'].includes(world)?'Thin ice':'Falling road';
    }else if(type===1)z.label=names[world];
    else z.label='Gravity loop';
    return z;
  }
  function at(tr,s){
    if(tr.events)for(const o of tr.events)if(s>=o.s0 && s<=o.s1)return o;
    return null;
  }
  const age=(tile,t)=>t-tile.start;
  const support=(o,t,s,d)=>{
    const tile=o.tiles[Math.floor((s-o.s0-3)/5)];
    if(!tile || d*o.side<=0)return true;
    const a=age(tile,t);
    return a<.62 || a>=3.55;
  };
  function debris(o,t,i){
    const p=t*(1.63+.19*o.heat)+i*2.37;
    if(!o.family){
      const x=.86+1.84*Math.sin(p);
      return {x,z:13+i*14,h:1.04+.24*Math.cos(p)};
    }
    if(o.family===1){
      const r=.67+.14*(i%2);
      return {x:.98+1.82*Math.sin(p),z:10+i*8+1.5*Math.cos(p),r,y:r+.43*Math.abs(Math.sin(p*2))};
    }
    const u=(p/(2*Math.PI))%1;
    return {x:i%2?-.31:1.67,z:10+i*8,r:.98,h:2.8*Math.sin(Math.PI*clamp((u-.42)/.53)),warning:u>.17&&u<=.42};
  }
  const count=o=>o.family?5:3;
  function impact(o,t,s,d,lift,r){
    const x=d*o.side;
    for(let i=0;i<count(o);i++){
      const b=debris(o,t,i),dz=s-o.s0-b.z;
      if(Math.abs(dz)>1.6)continue;
      if(!o.family){
        if(x+r>b.x && Math.abs(dz)<.62+r && lift<b.h)return i;
      }else if(o.family===1){
        if((x-b.x)**2+(lift+r-b.y)**2+dz*dz<(r+b.r)**2)return i;
      }else if(b.h>.07 && lift<b.h && (x-b.x)**2+dz*dz<(b.r+.65*r)**2)return i;
    }
    return -1;
  }
  function step(o,m,t,y,r){
    if(m.falling||m.done)return;
    const z=m.s-o.s0;
    if(!o.type){
      const tile=o.tiles[Math.floor((z-3)/5)];
      if(!tile||m.d*o.side<=0||!m.grounded)return;
      if(tile.start===Infinity || age(tile,t)>3.6)tile.start=t;
      if(!m.ranBridge && z>30){
        m.ranBridge=true;m.vs+=3.6;m.glow=1;
        return 'bridge';
      }
    }else if(o.type===1){
      const hit=impact(o,t,m.s,m.d,m.y-y,r);
      if(hit<0 || (m.stormHits & (1<<hit)))return;
      m.stormHits|=1<<hit;
      if(m.shield){m.shield=0;return 'block';}
      m.vs=Math.max(4,m.vs*.59);m.vd=-o.side*4;m.vy=o.family===2?7:4.4;
      m.grounded=false;m.fx=.42;return 'hit';
    }else{
      for(let j=0;j<3;j++){
        if(Math.abs(z-34-j*32)>1.55 || Math.abs(m.d-(j===1?-1:1)*o.side*1.33)>.94 ||
           m.loopBits & (1<<j) || !m.grounded)continue;
        m.loopBits|=1<<j;m.vs=Math.min(32,m.vs+4.3);m.glow=1;
        return 'loop';
      }
    }
  }
  function aim(tr,m,target){
    for(const o of tr.events){
      if(m.s<o.s0-24 || m.s>o.s1)continue;
      if(o.type===2){
        const j=Math.floor((m.s-o.s0-4)/32);
        if(j<0||j>2)return 0;
        return (j===1?-1:1)*o.side*1.33;
      }
      const bold=m.driver==='Scout'||(o.type===1 && m.driver==='Sprinter' && m.skill>.66);
      if(!o.type && bold && m.vs>11){
        const z=m.s-o.s0;
        const tile=o.tiles.find(k=>k.s+5>m.s && k.s<m.s+10 && k.start!==Infinity);
        if(tile && m.grounded && tile.s-m.s<4 && tile.s>m.s)m.jumpBuf=.12;
        if(!tile || z>0)return o.side*1.24;
      }
      if(o.type===1 && bold){
        if(m.grounded && (m.s-o.s0+4)%14>12)m.jumpBuf=.12;
        return o.side*1.4;
      }
      return -o.side*o.width*.74;
    }
    return target;
  }
  // A 360 degree corkscrew around the downhill axis. d and lift remain in
  // the rotating road frame. Steering, jumping and the camera use its normal.
  function frame(o,s,h,flat=false){
    const z=s-o.s0;
    const a=flat?0:o.side*2*Math.PI*smooth((z-10)/112);
    const sin=Math.sin(a),cos=Math.cos(a),cx=Math.cos(h),sz=Math.sin(h);
    const rise=flat?0:4.8*(1-cos);
    return {a,ux:cx*sin,uy:cos,uz:-sz*sin,dx:-cx*cos,dy:sin,dz:sz*cos,
      x:-4.8*cx*sin,y:rise,z:4.8*sz*sin};
  }
  function point(a,f,d,lift,v){
    return v.set(a.x+f.x+d*f.dx+lift*f.ux,a.y+f.y+d*f.dy+lift*f.uy,a.z+f.z+d*f.dz+lift*f.uz);
  }
  function cut(g){
    const order=g.racers.slice().sort((a,b)=>Number(b.done)-Number(a.done) || b.s-a.s || a.id-b.id);
    if(g.finish.length || order.length<=1)return {end:true,order};
    if(g.stageT<g.nextCut)return null;
    g.nextCut+=4;
    const last=order.at(-1);
    last.place=order.length;last.out=true;
    if(last===g.player)return {end:true,order};
    g.racers=g.racers.filter(m=>m!==last);
    return {last,end:order.length===2,order};
  }
  return {zone,at,age,support,debris,count,impact,step,aim,frame,point,cut};
})();
