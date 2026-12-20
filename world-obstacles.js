// Fixed-step definitions shared with the daily replay verifier. Each world
// alternates two mechanisms, then revisits both with harder combinations.
const WorldObstacles = (() => {
  const worlds = {
    toy: ['train','domino'], savanna:['idol','boulder'], candy:['taffy','gumdrop'],
    frost:['icicle','curling'], neon:['laser','drone'], coast:['boom','breaker'],
    copper:['gear','magnet'], observatory:['orbit','gravity'], rooftops:['girder','fan'],
    zen:['bamboo','shoji'], foundry:['pour','flame'], pool:['cue','bank'],
    desk:['stapler','pencil'], rack:['lace','sole'], snowfall:['plow','parcel']
  };
  const notes = {
    train:['Toy train','Cross behind the engine or take the coin lane.'],
    domino:['Dominoes','Jump a fallen domino before it stands up.'],
    idol:['Stone jaw','Roll under the carved stone as it lifts.'],
    boulder:['Boulder','Dodge the rolling stone before it reaches you.'],
    taffy:['Taffy pull','Skim under the ribbon or jump it at the bottom.'],
    gumdrop:['Gumdrops','Ride a low gumdrop for a spring jump.'],
    icicle:['Ice teeth','Watch the sockets. Ice drops in a ripple.'],
    curling:['Curling stone','Pass behind the sliding stone or jump it.'],
    laser:['Laser pair','Clear both low beams in one jump.'],
    drone:['Sky drone','Wait for the drone to climb or slip past it.'],
    boom:['Harbour boom','Pass under the raised arm or jump its tip.'],
    breaker:['Reef break','Jump the foam before it rolls into you.'],
    gear:['Gear wheel','Keep away from the rising teeth.'],
    magnet:['Magnet','Steer against the pull or jump the magnetic field.'],
    orbit:['Twin moons','Pass below the higher moon.'],
    gravity:['Gravity well','Steer away from the swirl or jump its pull.'],
    girder:['Sky crane','Duck under the rising beam.'],
    fan:['Roof vent','Countersteer the gust or jump over the vent.'],
    bamboo:['Bamboo dip','Wait for the hollow end to tip upwards.'],
    shoji:['Paper doors','Stay in the moving opening between the screens.'],
    pour:['Hot pour','Wait for the molten stream to stop.'],
    flame:['Fire vents','Dodge the line of fire as each vent ignites.'],
    cue:['Cue strike','Jump the cue as its blue tip slides out.'],
    bank:['Bank shot','Watch the rebound. Pass behind the striped ball.'],
    stapler:['Stapler','Roll under the open stapler or skirt its hinge.'],
    pencil:['Pencil roll','Leap over the pencil as it rolls towards you.'],
    lace:['Jump rope','Jump as the cord swings down.'],
    sole:['Shoe stamp','Stay out of the tread marks when the shoe drops.'],
    plow:['Snowplow','Pass behind the snowplow as it clears the road.'],
    parcel:['Gift carousel','Cut inside the turning pair of presents.']
  };
  const kindFor=(world,heat)=>worlds[world][heat%2];
  const level=(wave)=>Math.min(1,Math.max(0,.5+wave*.85));
  const box=(x,y,z,w,h,l,a=0,spin=0)=>({x,y,z,w,h,l,a,spin});
  const ball=(x,y,z,r,spin)=>({...box(x,y,z,2*r,2*r,2*r,0,spin),r});
  const pair=fn=>[-1,1].map(fn);
  const triple=fn=>[-1,0,1].map(fn);
  // x runs from the road centre toward the machine. Mirroring the entire
  // assembly also mirrors its collision shapes, guides and bypass.
  function bodies(o,t){
    const p=t*o.speed+o.phase, f=Math.sin(p), c=Math.cos(p), up=level(f), w=o.width;
    const hinged=(pivot,height,len,h,l,a)=>box(pivot-len*.5*Math.cos(a),
      height+len*.5*Math.sin(a),0,len,h,l,-a);
    switch(o.kind){
      case 'train': return [box(1.43+1.23*f,.64,0,2.38,1.26,.98)];
      case 'domino': return [hinged(1.85,.17,2.55,.32,1.14,1.57*up)];
      case 'idol': return [box(.72,1.09+2.35*up**2,0,3.55,2.16,1.1)];
      case 'boulder': return [ball(.68+.76*c,.86,2.52*f,.86,2.93*f)];
      case 'taffy': return [box(1,1.23+.82*f,0,3.7+.35*c,.28,.46,c*.15)];
      case 'gumdrop': return triple(k=>box(.96+k*1.14,.36+1.3*level(Math.sin(p-k*1.8))**3,k*.46,1.08,.72,1.04));
      case 'icicle': return triple(k=>({...box(.81+1.17*k,1.27+2.05*level(Math.sin(p-k*.98)),0,.94,2.48,.91),cone:-1}));
      case 'curling': return [box(1.05+1.28*f,.38,1.73*c,1.52,.76,1.52,0,p)];
      case 'laser': return pair(k=>box(.96,.27+2.15*up,1.05*k,4,.145,.16));
      case 'drone': return [box(1.12+f,.62+1.83*c*c,1.05*Math.sin(2*p),2.02,.92,1.07,c*.19,p*6)];
      case 'boom': return [hinged(w,.48,w+1.04,.27,.39,1.21*up)];
      case 'breaker': return [box(.88+.19*c,.32+.24*up,1.96*f,3.65,.64+.48*up,.7,0,2*f)];
      case 'gear': return [{...ball(.79+.98*c,.47+.41*f,0,.98,-p*1.85),wheel:1,l:.64}];
      case 'magnet': return [box(.92+.85*f,.66,0,1.83,1.31,.73)];
      case 'orbit': return pair(k=>ball(.73+k*1.32*c,1.81+k*1.19*f,0,.59,p*k));
      case 'gravity': return [ball(.81+.88*f,.52,.9*c,.5,p*2)];
      case 'girder': return [box(.95+.22*f,1.42+.92*c,0,3.44,.58,.72,.13*f)];
      case 'fan': return [box(.91,.18,0,3.48,.36,1.88,0,p*5)];
      case 'bamboo': return [hinged(w-.18,1.14,w+.68,.43,.48,.13+.34*f)];
      case 'shoji': {
        const mid=1.16*f, gap=1.38-.075*o.heat;
        return pair(k=>box(mid+k*(gap+w*.5),.99,0,w,1.98,.25));
      }
      case 'pour': return [box(.62+.62*f,3.5-1.74*up,0,1.06,Math.max(.01,3.48*up),1.06)];
      case 'flame': return triple(k=>{
        const h=.025+1.86*level(Math.sin(p+k*1.71))**2;
        return {...box(.79+1.16*k,h*.5,k*1.24,1.03,h,1.03),cone:1};
      });
      case 'cue': {
        const reach=.68+(w+.36)*(.5+.5*f)**4;
        return [box(w-reach*.5,.47,0,reach,.28,.32)];
      }
      case 'bank': {
        const bounce=2*Math.asin(f)/Math.PI;
        return [ball(.78+1.27*bounce,.67,1.88*c,.67,-1.9*bounce)];
      }
      case 'stapler': return [hinged(2.51,.36,3.61,.53,1.08,.78*up**.58)];
      case 'pencil': return [box(.95,.29,2.1*f,3.97,.58,.58,0,-7.24*f)];
      case 'lace': return [box(.95,1.17+1.02*c,1.02*f,3.95,.23,.23)];
      case 'sole': return [box(.93+.37*c,.65+2.52*up**2,0,3.18,1.29,1.42,.09*c)];
      case 'plow': return [box(1.25+1.19*f,.65,.76*c,2.2,1.29,1.23)];
      case 'parcel': return pair(k=>box(.66+k*1.31*f,.57,k*1.31*c,1.1,1.14,1.1));
    }
  }
  function section(kind,start,width,heat,rnd,straight,coins,list){
    const count=heat<2?2:3, spacing=25-heat*1.7+rnd()*2;
    const first=rnd()<.5?-1:1, beat=rnd()*Math.PI*2;
    straight(26+(count-1)*spacing);
    for(let i=0;i<count;i++){
      const side=i===1 || (i===2 && rnd()<.4) ? -first : first;
      const o={kind,width,heat,side,s:start+14+i*spacing,phase:beat+i*(2+rnd()),speed:1.55+heat*.21+rnd()*.38};
      list.push(o);
      if(kind==='shoji')coins(o.s-4,o.s+4,0,4);
      else {
        coins(o.s-7,o.s+3,-side*width*.68,5);
        // A shorter inside line offers a bonus for timing a jump or duck.
        const low=['cue','lace','pencil','laser','breaker','fan','bank','curling'].includes(kind);
        coins(o.s-2,o.s+2,side*.44,3,low ? .42 : 0,low ? .85 : 0);
      }
    }
  }
  function contact(b,x,y,z,r){
    const dx=x-b.x,dy=y-b.y,dz=z-b.z;
    if(b.cone){
      // In radial cross section the sloping face runs from the base to the
      // narrow tip. Include both end caps so jumping the tip is fair.
      const yFromBase=b.h*.5+b.cone*dy,radial=Math.hypot(dx,dz);
      const base=b.w*.5, taper=.84*base;
      if(yFromBase>=0 && yFromBase<=b.h && radial<=base-taper*yFromBase/b.h)return true;
      const t=Math.max(0,Math.min(1,((base-radial)*taper+yFromBase*b.h)/(taper*taper+b.h*b.h)));
      return Math.max(0,radial-base+taper*t)**2+(yFromBase-t*b.h)**2<r*r;
    }
    if(b.wheel)return Math.max(0,Math.hypot(dx,dy)-b.r)**2+Math.max(0,Math.abs(dz)-b.l*.5)**2<r*r;
    if(b.r)return dx*dx+dy*dy+dz*dz<(r+b.r)**2;
    const c=Math.cos(b.a),s=Math.sin(b.a);
    return Math.max(0,Math.abs(c*dx+s*dy)-b.w/2)**2+
      Math.max(0,Math.abs(c*dy-s*dx)-b.h/2)**2+Math.max(0,Math.abs(dz)-b.l/2)**2<r*r;
  }
  function safe(o,t){
    return o.kind==='shoji'?1.16*Math.sin(t*o.speed+o.phase):-.68*o.width;
  }
  function steer(list,m,t,target){
    for(const o of list){
      const ds=o.s-m.s;
      if(ds>18)break;
      if(ds>=-1.2)return o.side*safe(o,t+Math.max(0,ds)/Math.max(5,m.vs));
    }
    return target;
  }
  function step(list,m,t,floor,r,dt){
    for(const o of list){
      const z=m.s-o.s;
      if(z < -6)break;
      if(z > 6 || m.lastMachine===o)continue;
      const x=m.d*o.side, lift=m.y-floor, shapes=bodies(o,t), b=shapes[0];
      if(o.kind==='magnet'||o.kind==='gravity'){
        const dx=b.x-x,dz=b.z-z,range=Math.hypot(dx,dz);
        if(lift<.78 && range<4.2 && range>.01){
          const pull=(1-range/4.2)*dt/range;
          m.vd+=o.side*(dx*16+(o.kind==='gravity'?dz*12:0))*pull;
        }
      }
      for(const shape of shapes){
        if(!contact(shape,x,lift+r,z,r))continue;
        m.lastMachine=o;
        if(o.kind==='fan'){
          m.vd-=o.side*(3.6+2*Math.sin(t*o.speed+o.phase));m.vy=4.2;
        }else if(o.kind==='gumdrop'){
          m.vy=8.5;m.vs=Math.min(25,m.vs+2.4);
        }else{
          m.vs=Math.max(2,m.vs*(['taffy','pour'].includes(o.kind) ? .48 : .68));
          const dir=o.kind==='shoji'?Math.sign(safe(o,t)-x):-1;
          m.vd=o.side*dir*(['bank','gear','plow'].includes(o.kind)?6:3.3);
          m.vy=o.kind==='flame'||o.kind==='breaker'?8.1:5;
        }
        m.grounded=false;m.fx=.45;
        return o.kind;
      }
    }
    return null;
  }
  return {worlds,notes,kindFor,bodies,section,safe,steer,contact,step};
})();
