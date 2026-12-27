// Fixed-step definitions shared with the daily replay verifier. Each world
// has two classic mechanisms and a third for new solo routes.
const WorldObstacles = (() => {
  const worlds = {
    toy: ['train','domino'], savanna:['idol','boulder'], candy:['taffy','gumdrop'],
    frost:['icicle','curling'], neon:['laser','drone'], coast:['boom','breaker'],
    copper:['gear','magnet'], observatory:['orbit','gravity'], rooftops:['girder','fan'],
    zen:['bamboo','shoji'], foundry:['pour','flame'], pool:['cue','bank'],
    desk:['stapler','pencil'], rack:['lace','sole'], snowfall:['plow','parcel']
  };
  // Alternate the handling skill between adjacent heats in each world.
  const challenges=['hurdles','iris','rocker','crossfire'];
  const challengeFor=(id,heat)=>challenges[(Object.keys(worlds).indexOf(id)+heat+3)%4];
  const notes = {
    hurdles:['Double hurdle','Jump once over both bars, or stay wide.'],
    iris:['Iris gate','Line up with the moving gap as it opens.'],
    rocker:['Balance beam','Slip under the high end or jump the low tip.'],
    crossfire:['Crossfire','Thread the rolling pair or take the outside line.'],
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
  // [metres, turn in radians, passing width, successive turn multipliers]
  const profiles={
    toy:[25,.55,.72,[1,-1,.5]],savanna:[42,.62,.9,[-1,.5,.8]],candy:[22,.43,.48,[1,.7,-1]],
    frost:[45,.36,1.05,[-1,1,-.7]],neon:[24,.67,.82,[1,-.8,-1]],coast:[36,.44,.8,[-1,.85,1]],
    copper:[30,.61,.64,[1,.55,-1]],observatory:[48,.73,1,[1,-1,.65]],rooftops:[26,.47,.31,[-1,.7,-1]],
    zen:[44,.45,.72,[1,-.55,-1]],foundry:[28,.58,.51,[-1,-.85,1]],pool:[32,.32,1.12,[1,-1,-.6]],
    desk:[23,.48,.62,[-1,.55,1]],rack:[27,.45,.34,[1,-1,.9]],snowfall:[38,.5,1.15,[-1,.6,-1]]
  };
  const specials={
    toy:'dice',savanna:'totem',candy:'pinwheel',frost:'floes',neon:'pulse',
    coast:'buoy',copper:'press',observatory:'comet',rooftops:'cargo',zen:'drum',
    foundry:'hammer',pool:'rackshot',desk:'keys',rack:'brush',snowfall:'snowmen'
  };
  Object.assign(notes,{
    roadster:['Wind-up racer','Slip behind the moving sports car.'],
    dice:['Dice bounce','Pass under the high die or follow the arrows.'],
    totem:['Stone steps','Cross behind the last sinking stone.'],
    pinwheel:['Candy wheel','Pass below the rising sweets.'],
    floes:['Ice floes','Jump the second slab as it slides in.'],
    pulse:['Pulse bars','Cross just after the last flash sinks.'],
    buoy:['Swing buoys','Watch the second buoy swing back.'],
    press:['Twin press','Follow the piston as it rises.'],
    comet:['Comet trail','The small comet follows a beat later.'],
    cargo:['Sling load','Pass under the crate at the top of its swing.'],
    drum:['Drum roll','Jump the drum or ride the outside.'],
    hammer:['Forge hammer','Wait for the hammer to lift.'],
    rackshot:['Break shot','Follow the arrows past the scattering balls.'],
    keys:['Key run','Cross the low keys before they pop up.'],
    brush:['Shoe brush','Jump as the bristles roll toward you.'],
    snowmen:['Snow patrol','Slip behind the sliding pair.']
  });
  const lead={
    toy:'brick',savanna:'log',candy:'syrup',frost:'shard',neon:'arc',coast:'barrel',
    copper:'piston',observatory:'satellite',rooftops:'cone',zen:'gong',foundry:'ladle',
    pool:'chalk',desk:'glue',rack:'spool',snowfall:'sled'
  };
  Object.assign(notes,{
    brick:['Spring brick','Drive under the raised block.'],
    log:['Rolling log','Jump the log before it rolls back.'],
    syrup:['Caramel spill','Jump the sticky pool or stay wide.'],
    shard:['Ice ridge','Steer around the rising crystals.'],
    arc:['Arc fence','Jump when the rail drops.'],
    barrel:['Tide barrels','Cut across after the barrels pass.'],
    piston:['Brass ram','Wait for the ram to retract.'],
    satellite:['Solar wings','Cross below the rising satellite.'],
    cone:['Traffic cones','Weave around the sliding work zone.'],
    gong:['Temple gong','Slip behind the swinging gong.'],
    ladle:['Hot crucible','Cross after the crucible lifts.'],
    chalk:['Cue chalk','Avoid the sliding chalk cubes.'],
    glue:['Wet glue','Jump the spill to avoid getting stuck.'],
    paper:['Loose papers','Duck under the fluttering pages.'],
    spool:['Thread spool','Jump as the spool rolls toward you.'],
    sled:['Race sled','Cut behind the passing sled.']
  });
  function opening(id,heat){
    const a=lead[id],b=id==='desk'?'paper':specials[id],[c,d]=worlds[id];
    return [[a,b],[d,a,b],[b,c,a],[a,d,b,c]][heat];
  }
  const kindFor=(world,heat)=>worlds[world][heat%2];
  const level=(wave)=>Math.min(1,Math.max(0,.5+wave*.85));
  const box=(x,y,z,w,h,l,a=0,spin=0)=>({x,y,z,w,h,l,a,spin});
  const ball=(x,y,z,r,spin)=>({...box(x,y,z,2*r,2*r,2*r,0,spin),r});
  const pair=fn=>[-1,1].map(fn);
  const triple=fn=>[-1,0,1].map(fn);
  // Each champion has three passes across the home straight. Its local
  // negative edge stays open even when the other two lanes close together.
  const finals={
    coast:['Captain Claw','Slip past the snapping pincers.'],
    toy:['Jack Attack','Cross while the boxing gloves retract.'],
    savanna:['Tusker','Dodge the swinging tusks.'],
    candy:['Sugar Rush','Pass between the spinning peppermints.'],
    frost:['Avalanche','Watch the snowballs roll downhill.'],
    neon:['Pulse Core','Jump the low pulse between the drones.'],
    copper:['The Dynamo','Pick a side as the flywheels separate.'],
    observatory:['Eclipse','Take the lane under the rising planet.'],
    rooftops:['Sky Freight','Cut under the rising containers.'],
    zen:['Drum Master','Slip past the drumsticks as they rise.'],
    foundry:['Iron Fist','Cross after the hammer falls.'],
    pool:['Break King','Follow the eight ball through the break.'],
    desk:['Backspace','Dodge the typing keys.'],
    rack:['Double Knot','Jump the turning laces.'],
    snowfall:['Bell Tower','Watch the two bells swing apart.']
  };
  // Encounter layout is opt-in so a saved line still replays on its original road.
  function encounter(world,heat,start,width,rnd,straight,coins,list,pads){
    const first=rnd()<.5?-1:1, phase=rnd()*Math.PI*2;
    const spacing=[[],[36],[34,31],[32,28,25]][heat];
    let s=start+22;
    for(let round=0;round<spacing.length;round++){
      const side=round===1?-first:first;
      list.push({s,kind:'chief',boss:world,round,side,width,heat,phase:phase+round*2.27,
        beats:spacing.length,speed:[0,1.26,1.58,1.88][heat]+round*.38});
      coins(s-12,s-3,-side*width*.72,5);
      // A timed cut underneath the moving part offers a faster exit.
      pads.push({s0:s+4,s1:s+9,d0:side*.55-.71,d1:side*.55+.71});
      s+=spacing[round];
    }
    straight(s-start);
  }
  function showdown(world,start,width,rnd,straight,coins,list,pads){
    const first=rnd()<.5?-1:1, phase=rnd()*Math.PI*2;
    straight(110);
    for(let round=0;round<3;round++){
      const s=start+21+round*32,side=round===1?-first:first;
      list.push({s,kind:'chief',boss:world,round,side,width,heat:3,
        phase:phase+round*2.27,speed:1.7+round*.44});
      coins(s-10,s-3,-side*width*.71,4);
      pads.push({s0:s+4,s1:s+9,d0:-.17*side-.76,d1:-.17*side+.76});
    }
  }
  function chief(o,p){
    const a=Math.sin(p),c=Math.cos(p),lift=level(a),wave=k=>Math.sin(p+k*1.55);
    switch(o.boss){
      case 'coast':return pair(k=>box(1+k*(1.64-1.25*lift),.68+.18*c,k*.61,1.24,1.22,1.03,-k*.29*c));
      case 'toy':return pair(k=>box(.95+k,1.57+1.03*wave(k),k*1.56,1.78,1.14,1.22,.14*c));
      case 'savanna':return pair(k=>box(.87+.94*k+.34*a,.95+.5*c,-.6*k,.56,1.88,.82,k*.27+.27*a));
      case 'candy':return pair(k=>({...ball(.9+1.28*k*a,.88+.29*k*c,1.45*k*c,.78,p*k*2),wheel:1,l:.51}));
      case 'frost':return pair(k=>ball(.95+1.09*k+.21*c,.84,-2.25*wave(k),.84,-3*wave(k)));
      case 'neon':return triple(k=>box(.97+1.33*k,k?.98+.38*k*c:1.3+1.07*a,0,k?.82:2,k?1.8:.17,.39));
      case 'copper':return pair(k=>({...ball(1+k*(1.17+.48*a),.85+.48*k*c,1.1*k,.72,p*3*k),wheel:1,l:.62}));
      case 'observatory':return pair(k=>ball(.9+1.25*k*c,1.88+1.13*k*a,k*.78,.8,k*p));
      case 'rooftops':return pair(k=>box(.95+1.05*k,1.94+1.19*wave(k),k*.95,2.02,1.43,1.51));
      case 'zen':return pair(k=>box(.9+1.06*k,1.37+.78*wave(k),k*.83,1.89,.61,.61,.52*wave(k)));
      case 'foundry':return [box(.95+.23*c,.87+2.04*lift**3,0,3.6,1.69,1.46)];
      case 'pool':return triple(k=>ball(.98+k*(1.04+.42*a),.64,k===0?1.7*c:-.83*c,.64,k*p+2*c));
      case 'desk':return triple(k=>box(.94+1.34*k,1.37+.86*wave(k),.77*k,1.26,1,1.23));
      case 'rack':return pair(k=>box(.98,1.18+1.02*k*c,k*1.2*a,4,.26,.26));
      case 'snowfall':return pair(k=>box(.91+k*(1.21+.36*a),1.06+.48*k*c,.83*k,1.19,1.41,1.18,k*.38*a));
    }
  }
  // x runs from the road centre toward the machine. Mirroring the entire
  // assembly also mirrors its collision shapes, guides and bypass.
  function bodies(o,t){
    const p=t*o.speed+o.phase, f=Math.sin(p), c=Math.cos(p), up=level(f), w=o.width;
    const hinged=(pivot,height,len,h,l,a)=>box(pivot-len*.5*Math.cos(a),
      height+len*.5*Math.sin(a),0,len,h,l,-a);
    switch(o.kind){
      case 'chief': {
        if(o.breakShot){
          // The cue strikes across the felt. Each ball has a separate travelling hitbox.
          const strike=Math.max(0,Math.min(1,(f+.35)*2));
          const fan=Math.max(0,(f-.15)/.85);
          const tip=2.92-strike*1.11;
          const rack=[];
          for(let row=0;row<3;row++)for(let j=0;j<=row;j++){
            const lane=j-row*.5;
            rack.push(ball(1.43-row*.70-fan*(row===0?.86:.37),.39,
              lane*(.81+fan*1.97)+fan*(row===0?-1.68:row===2?.22:0),.39,lane*fan*5));
          }
          rack.push({...box((w+tip)/2,.47,0,Math.max(.16,w-tip),.28,.32),shaft:true});
          return rack;
        }
        if(!o.beats)return chief(o,p);
        // First read the regular rhythm, then a hesitation, then a reverse sweep.
        // The visible mesh, collision and driving line all use these same bodies.
        const beat=o.round===0?p:o.round===1?p+.65*Math.sin(p): -p+.41*Math.sin(2*p);
        const shapes=chief(o,beat);
        if(o.round===2)for(const b of shapes)b.z+=.67*Math.sin(p+b.x);
        return shapes;
      }
      case 'brick':return [box(.82,.55+2.2*up**2,0,3.18,1.08,1.48)];
      case 'log':return [box(.9,.49,2.36*f,3.76,.98,.98,0,2.36*f/.49)];
      case 'syrup':case 'glue':return [box(.87,.045,0,3.54+.22*c,.09,2.45+.2*f)];
      case 'shard':return triple(k=>{const h=.09+1.85*level(Math.sin(p+k*1.7))**2;return box(.94+k*1.18,h/2,k*.58,.95,h,.89);});
      case 'arc':return [box(.81,1.22+1.02*c,.54*f,4,.23,.23)];
      case 'barrel':return pair(k=>box(.94+k*1.02+f*.57,.54,k*1.18*c,1.22,1.08,1.08,0,k*c*2.19));
      case 'piston':return [box(w-(1.22+f),.68,0,2.44+2*f,1.19,1.25)];
      case 'satellite':return [box(.96,1.56+1.2*f,c,3.64,.65,.95,.21*c)];
      case 'cone':return triple(k=>({...box(.9+k*1.11+.54*f,.61,k*1.42,.87,1.22,.87),cone:1}));
      case 'gong':return [box(.95+1.09*f,1.64-.68*c,0,1.88,1.88,.32,.34*f)];
      case 'ladle':return [box(.81+.95*c,.68+1.42*up,0,1.88,1.3,1.88,.34*c)];
      case 'chalk':return pair(k=>box(1+k*1.08+.67*c,.51,k*1.49*f,1.02,1.02,1.02));
      case 'paper':return triple(k=>box(.85+k*1.07+.42*c,1.06+.86*Math.sin(p+1.7*k),k*1.33,1.38,.09,1.84,.37*Math.cos(p+k)));
      case 'spool':return [box(.87,.62,1.96*f,2.18,1.24,1.24,0,3.16*f)];
      case 'sled':return [box(1.02+1.26*f,.43,.77*c,2.4,.86,1.22)];
      case 'dice':return pair(k=>box(.93+1.11*k+.21*f,.55+1.84*level(k*c),k*.89,1.08,1.08,1.08,.68*f*level(k*c)));
      case 'totem':return triple(k=>{
        const h=.03+1.78*level(Math.sin(p-1.4*k))**2;
        return box(.9+1.26*k,h*.5,.66*k,1.15,h,1.12);
      });
      case 'pinwheel':return triple(k=>{
        const a=p+k*2*Math.PI/3;
        return {...ball(.96+1.31*Math.cos(a),1.79+1.25*Math.sin(a),0,.54,-a*2),wheel:true,l:.38};
      });
      case 'floes':return pair(k=>box(.98+k*(.95+.54*f),.24,1.28*k+.44*c,1.26,.48,1.27));
      case 'pulse':return triple(k=>{
        const h=.02+1.26*level(Math.sin(p-.91*k))**3;
        return box(.96,h*.5,1.36*k,3.82,h,.18);
      });
      case 'buoy':return pair(k=>box(.96+1.26*k*f,.73+.16*(1+k*c),1.64*k,1.08,1.42,1.08,.27*k*c));
      case 'press':return pair(k=>box(.95+k*.96,1.01+1.7*level(k*f)**2,0,1.86,1.94,1.12));
      case 'comet':return [0,1,2].map(i=>{
        const a=p-i*.7,r=.71-i*.14;
        return ball(.96+1.28*Math.cos(a),r+1.61*level(Math.sin(a)),1.2*(1-i),r,a);
      });
      case 'cargo':return [box(1.02+1.22*f,.75+1.08*f*f,0,1.62,1.42,1.34,.27*f)];
      case 'drum':return [{...ball(.93+1.22*Math.sin(p+.52*f),.72,.82*c,.72,-2.1*f),wheel:true,l:1.17}];
      case 'hammer':return [hinged(w,.62,w+.83,1.07,1.16,1.02*up**2)];
      case 'rackshot':return triple(k=>ball(.97+k*(.61+.83*up),.53,k?1.41*up:-1.24*up-.92,.53,k?2.66*up:-2.34*up));
      case 'keys':return triple(k=>{
        const h=.03+1.13*level(Math.sin(p+k*2.09));
        return box(.93+1.26*k,h*.5,k*.14,1.21,h,1.78);
      });
      case 'brush':return [box(.95,.46,1.95*Math.sin(p+.55*f),3.77,.92,.92,0,-4.24*Math.sin(p+.55*f))];
      case 'snowmen':return pair(k=>box(.96+k*1.13*Math.sin(p+k*.62),.91,k*1.21,1.12,1.81,1.12,k*.16*c));
      case 'hurdles': return pair(k=>box(.96,.32+.16*Math.sin(p+k),1.48*k,3.94,.32,.34));
      case 'iris': {
        const gap=1.28+.27*c,mid=1.13*f;
        return pair(k=>{
          const len=w-gap-k*mid;
          return box(k*(w-len*.5),.79,0,len,1.58,.46);
        });
      }
      case 'rocker': return [box(.9,.96,0,3.88,.27,.42,.44*f)];
      case 'crossfire': return pair(k=>ball(.78+k*1.36*f,.57,k*1.83*c,.57,k*p*2));
      case 'roadster':return [box(1.51+1.23*f,.46,0,2.64,.92,1.15,0,-1.23*f/.27)];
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
  function challenge(kind,signature,set,start,width,heat,rnd,straight,coins,list,pads,world){
    const first=rnd()<.5?-1:1, beat=rnd()*Math.PI*2;
    const interval=32-heat*2, count=heat===3?4:3;
    // Teach, reverse, then link. The first landing needs a long run-out
    // for the demo's dash and brake. Subsequent sets trade a wide approach
    // for a tight pair and give steering back before the following section.
    const special=specials[world],other=world && worlds[world][(heat+1)%2];
    const plan=[
      [kind,special,signature,other],
      [special,other,kind,signature],
      [other,kind,special,signature],
      [signature,special,other,kind]
    ][set];
    const gaps=heat===0?[42,30]:[[6,-3,2],[-3,6,-1],[2,3,-4],[4,-4,5]][set].map(n=>interval+n);
    straight(36+(world?gaps.slice(0,count-1).reduce((a,b)=>a+b):interval*(count-1)));
    let at=start+16;
    for(let j=0;j<count;j++){
      // Some sets hold the second line for a beat, then demand a cut.
      const shift=world && set%2 && j>=1?1:0;
      const s=at, side=(j-shift)%2?-first:first;
      at+=world?(gaps[j]||0):interval;
      // Later sets combine the world's own mechanism with the new one.
      const obstacle=world ? plan[j] : set%2===j%2 && set>0 ? signature : kind;
      list.push({kind:obstacle,s,width,heat,side,phase:beat+j*2.32,speed:1.45+heat*.22+rnd()*.26,challenge:true});
      // Risk a tighter line to catch the boost on the far side of the obstacle.
      const d=['iris','shoji'].includes(obstacle)?0:.58*side;
      pads.push({s0:s+3.5,s1:s+7,d0:d-.82,d1:d+.82});
      if(d)coins(s-8,s-2,-side*width*.68,4);
    }
  }
  function section(kind,start,width,heat,rnd,straight,coins,list,special,expedition=false){
    const count=heat<2?2:3, spacing=25-heat*1.7+rnd()*2;
    const first=rnd()<.5?-1:1, beat=rnd()*Math.PI*2;
    straight(26+(count-1)*spacing);
    for(let i=0;i<count;i++){
      const side=i===1 || (i===2 && rnd()<.4) ? -first : first;
      const o={kind:i===1 && special?special:kind,width,heat,side,s:start+14+i*spacing,phase:beat+i*(2+rnd()),speed:1.55+heat*.21+rnd()*.38};
      list.push(o);
      if(o.kind==='shoji')coins(o.s-4,o.s+4,0,4);
      else {
        coins(o.s-7,o.s+3,-side*width*.68,5);
        // A shorter inside line offers a bonus for timing a jump or duck.
        const low=['cue','lace','pencil','laser','breaker','fan','bank','curling'].includes(kind);
        // Keep balls, shafts and the snowplow in clear view as they cross.
        if(expedition && ['rackshot','cue','bank','plow'].includes(o.kind))
          coins(o.s+4,o.s+8,side*.44,3);
        else coins(o.s-2,o.s+2,side*.44,3,low ? .42 : 0,low ? .85 : 0);
      }
    }
  }
  function contact(b,x,y,z,r){
    // A vent's recessed pilot light and a shut foundry nozzle are harmless.
    if(b.h<=.04)return false;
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
    return o.boss?-.74*o.width:o.kind==='iris'?1.13*Math.sin(t*o.speed+o.phase):o.kind==='shoji'?1.16*Math.sin(t*o.speed+o.phase):-.68*o.width;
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
    if(m.lastMachine && Math.abs(m.s-m.lastMachine.s)>4.5)m.lastMachine=null;
    for(const o of list){
      const z=m.s-o.s;
      if(z < -6)break;
      if(z>6 || m.lastMachine===o)continue;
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
        if(m.shield>0 && !['gumdrop','fan'].includes(o.kind)){
          m.shield=0;m.fx=.45;return 'blocked';
        }
        if(o.kind==='glue'||o.kind==='syrup'){
          m.glued=o.kind==='glue'?1.14:.72;m.vs=m.vy=m.vd=0;
          m.grounded=true;m.y=floor;m.fx=.36;return o.kind;
        }
        if(o.kind==='paper'){
          m.vs*=.67;m.vd-=o.side*5;m.vy=2.3;
        }else if(o.kind==='gong'||o.kind==='piston'){
          m.vd=-o.side*8;m.vy=3;m.vs*=.46;
        }else if(o.kind==='brush'||o.kind==='drum'){
          m.vs*=.75;m.vd-=o.side*4.4;m.vy=7.2;
        }else if(o.kind==='fan'){
          m.vd-=o.side*(3.6+2*Math.sin(t*o.speed+o.phase));m.vy=4.2;
        }else if(o.kind==='gumdrop'){
          m.vy=8.5;m.vs=Math.min(25,m.vs+2.4);
        }else{
          // A solid hit must cost speed even when the pack is pushing from behind.
          m.vs=Math.min(9,Math.max(2,m.vs*(['taffy','pour'].includes(o.kind) ? .4 : .57)));
          const dir=(o.kind==='shoji'||o.kind==='iris')?Math.sign(safe(o,t)-x):-1;
          m.vd=o.side*dir*(['bank','gear','plow'].includes(o.kind)?6:3.3);
          m.vy=o.kind==='flame'||o.kind==='breaker'?8.1:5;
        }
        m.grounded=false;m.fx=.45;
        return o.kind;
      }
    }
    return null;
  }
  return {opening,lead,profiles,specials,finals,encounter,showdown,worlds,notes,challenge,challengeFor,kindFor,bodies,section,safe,steer,contact,step};
})();
