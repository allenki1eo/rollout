// Each course has a longer uninterrupted lane and a moving shortcut. Coordinates
// are metres relative to the split midpoint, x towards the special lane and z forward.
const Detours=(()=>{
  const designs={
    pool:        ['Ball return','Dodge the eight',-2.4],
    desk:        ['Paper feed','Jump the tray',.7],
    rack:        ['Spring sole','Ride the heel',1.2],
    coast:       ['Tide bridge','Ride the ramp',-4.45],
    toy:         ['Block lift','Catch the lift',0],
    snowfall:    ['Sleigh run','Jump the crack',1],
    savanna:     ['River ford','Dodge the log',-1.2],
    candy:       ['Waffle press','Time the press',.6],
    frost:       ['Ice chute','Jump the seam',-1.8],
    neon:        ['Phase tunnel','Clear the pulse',.5],
    copper:      ['Flux rail','Resist the pull',1.6],
    observatory: ['Orbit sling','Ride the orbit',2.3],
    rooftops:    ['Air duct','Catch the gust',2],
    zen:         ['Water mill','Duck the scoop',-.7],
    foundry:     ['Cast iron','Leap the ladle',.8]
  };
  const half=30, width=4.2, inset=.12, shift=1.55;
  function create(world,s,side,phase,heat){
    const [label,hint,height]=designs[world];
    return {world,s,s0:s-half,s1:s+half,side,phase,label,hint,height,speed:1.45+heat*.17};
  }
  const ramp=z=>Math.min(1,Math.max(0,(half-Math.abs(z))/19));
  const weight=z=>{const u=ramp(z);return u*u*(3-2*u);};
  const offset=(z,fast)=>weight(z)*(fast?shift:6.2);
  const wave=(o,t)=>Math.sin(o.phase+t*o.speed);
  // Only the lift and the hinged bridge move the running surface.
  function height(o,z,fast,t){
    if(!fast) return weight(z)*.52;
    let y=o.height;
    if(o.world==='toy') y=1.2+1.95*wave(o,t);
    if(o.world==='coast' && z>=-8 && z<=0) y+=(z+8)*.205*(1+wave(o,t));
    return weight(z)*y;
  }
  function missing(o,z,t){
    if(o.world==='coast') return z>0 && z<4;
    if(o.world==='snowfall')return z>=-2 && z<3 && wave(o,t)>.08;
    if(o.world==='frost')return z>=-3 && z<2;
    return false;
  }
  function sample(o,s,d,t,at){
    const z=s-o.s, fast=d*o.side>=0, dir=fast?o.side:-o.side;
    const shiftD=dir*offset(z,fast), y=height(o,z,fast,t);
    at.x-=Math.cos(at.h)*shiftD;at.z+=Math.sin(at.h)*shiftD;
    at.y+=y;at.floor=!fast||!missing(o,z,t);
    at.slope=z>0 && z<.05 ? .1 : .1+(height(o,z-.05,fast,t)-y)*20;
    at.turn=-dir*Math.atan((offset(z+.1,fast)-offset(z-.1,fast))*5);
  }
  // One pose for the moving model, collision and shadow. Obstacles stay in
  // the express lane. A miss costs speed and cannot pin a marble against a wall.
  function obstacle(o,t){
    const p=o.phase+t*o.speed, a=Math.sin(p), b=Math.cos(p);
    switch(o.world){
      case 'pool': return {x:2.1+1.41*a,y:.72,z:0,r:.72,spin:2*a};
      case 'desk': return {x:3.97+1.62*a,y:.25,z:0,w:3.75,h:.5,l:1.65};
      case 'rack': return {x:2.1,y:.58+.3*a,z:0,w:4,h:.25,l:.24};
      case 'snowfall':return {x:2.1+2.55*a,y:.52,z:6,w:1.9,h:1.04,l:1.04};
      case 'savanna':return {x:2.1,y:.48,z:3.9*a,w:4,h:.96,l:.96,spin:8*a};
      case 'candy':return {x:2.1,y:1.38+1.03*a,z:0,w:4,h:.65,l:2.1};
      case 'neon':return {x:2.1,y:.76+.56*a,z:2*b,w:4,h:.18,l:.18};
      case 'zen':return {x:2.1,y:1.68+1.36*a,z:1.36*b,w:3.9,h:.54,l:.57,spin:-p};
      case 'foundry':return {x:2.1+1.25*b,y:.75+.34*a,z:0,w:1.74,h:1.3,l:1.74};
      default:return null;
    }
  }
  function hit(o,m,t,r,floor){
    const b=obstacle(o,t);
    if(!b)return false;
    const x=Math.abs(m.d*o.side-b.x),y=Math.abs(m.y+r-floor-b.y),z=Math.abs(m.s-o.s-b.z);
    if(b.r)return x*x+y*y+z*z<(b.r+r)**2;
    return Math.max(0,x-b.w/2)**2+Math.max(0,y-b.h/2)**2+Math.max(0,z-b.l/2)**2<r*r;
  }
  function drive(o,m,t,dt){
    const z=m.s-o.s;
    if(m.d*o.side<0) return -4.4*weight(z);
    if(Math.abs(z)>15)return 0;
    if(o.world==='desk') m.vd-=o.side*dt*10;
    if(o.world==='copper') m.vd+=(o.side*(2.1+1.6*wave(o,t))-m.d)*dt*13;
    if(o.world==='frost') m.vd+=m.vd*dt*2.2;
    if(o.world==='observatory')m.vd+=o.side*dt*10*wave(o,t);
    return z<-4?9:z>6?6:0;
  }
  const takeoff={rack:-5,rooftops:-3,observatory:-7,toy:1,coast:-.35};
  // Aim for the moving exit gate after committing to the express road.
  // The safe road stays open. Both physics and rendering use the same centre.
  const gate=(o,t)=>2.1+1.02*Math.sin(o.phase+t*o.speed*.67);
  function step(o,m,t,r,floor){
    const z=m.s-o.s;
    if(m.d*o.side<0)return;
    if(o.sprint && !m.sprint && z>=16 && z<=17){
      m.sprint=true;
      if(!m.clipped && Math.abs(m.d*o.side-gate(o,t))<=.84 && m.y-floor<1.65){
        m.vs=Math.min(34,m.vs+7);m.dashT=0;m.glow=1;
        return 'sprint';
      }
    }
    if(Math.abs(z)>12)return;
    const launch=takeoff[o.world];
    if(launch!=null && z>=launch && z<launch+1.3 && m.grounded && !m.launched){
      m.launched=true;m.grounded=false;m.vy=o.world==='coast'?5.5+2*wave(o,t):8.4;
      m.vs+=o.world==='toy'?4+3*wave(o,t):4;
      m.airLeft=m.stats.airJumps;
      return 'lift';
    }
    if(!m.clipped && hit(o,m,t,r,floor)){
      m.clipped=true;m.vs=Math.max(4,m.vs*.53);m.vd*=-.4;
      return 'hit';
    }
    if(z>8 && !m.clipped && !m.express && o.world!=='coast'){
      m.express=true;m.vs+=o.world==='copper'?Math.max(0,7-4*Math.abs(m.d-o.side*2.1)):4;
      return 'pass';
    }
  }
  return {designs,gate,create,half,width,inset,shift,offset,height,wave,missing,sample,obstacle,drive,hit,step};
})();
