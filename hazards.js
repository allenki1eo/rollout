// Solo-only sections. Distances are along the road, d increases to the driver's right.
// Layout, physics, the bot's look-ahead and the renderer use the same poses.
const RaceHazards = (() => {
  const labels = { bounce:'High bounce', punch:'Side press', weave:'Slalom', swings:'Pendulum', drums:'Pistons', rollers:'Roller', shutters:'Moving gap' };

  const advice = {
    bounce:'Pass under the ball at the top of its bounce.',
    punch:'Follow the coins away from the extending arm.',
    weave:'Aim for the lit openings on alternating sides.',
    swings:'Pass the pendulum on its upswing.',
    rollers:'Jump the rollers or take the open side.',
    drums:'Avoid the amber lights. Pistons rise there.',
    shutters:'Follow the moving gap between the gates.'
  };
  function tip(recipe){
    const first = recipe.split(' ').find(kind=>advice[kind]);
    return advice[first] || '';
  }

  function section(kind, start, width, heat, random, straight, coins, out){
    const count = ['weave','bounce','punch'].includes(kind) ? 3 + (heat>1?1:0) : kind === 'drums' ? 3 : 2;
    const spacing = (kind === 'drums' ? 12 : 18) - heat;
    straight(16 + spacing * (count - 1));
    const first = random()<.5 ? -1 : 1;
    const phase = random()*Math.PI*2;
    const tempo=.85+.32*random();
    for (let k=0;k<count;k++){
      const s = start + 8 + k*spacing + (random()-.5)*2;
      const side = k%2 ? -first : first;
      const o = {kind,s,side,width,phase:phase+k*Math.PI,speed:1.55+.18*heat};
      if (kind==='swings'){
        o.length = 3.15;
        o.radius = .65;
        o.amplitude = Math.asin((width-1.22)/o.length);
      } else if (kind==='rollers'){
        o.length = width*1.14;
        o.radius = .29;
      } else if (kind==='shutters'){
        o.gap = 2.85 - heat*.14;
        o.speed = .93 + heat*.1;
      } else {
        o.radius = .64;
        o.speed = 2.65 + heat*.22;
      }
      if (kind==='bounce'){
        o.radius=.93; o.speed=2.2+heat*.17;
      } else if (kind==='weave'){
        o.gap=2.65-.15*heat; o.radius=.24;
      } else if(kind==='punch') o.radius=.46;
      o.speed*=tempo;
      o.phase+=random()*.8;
      out.push(o);
      // A coin line marks the permanent bypass. A moving aperture has no fixed safe side.
      if (kind==='bounce' || kind==='punch' || kind==='weave') coins(s-3,s+2,-side*width*.63,4);
      else if (kind !== 'shutters') coins(s-2,s+2,kind==='swings'?side*(width-.62):-side*width*.61,3);
    }
  }

  function pose(o,time){
    const phase = o.phase + o.speed*time;
    const wave = Math.sin(phase);
    switch (o.kind){
      case 'bounce': {
        const f=(phase/(Math.PI*2))%1;
        return {d:o.side*o.width*.27,y:o.radius+10.4*f*(1-f)};
      }
      case 'weave': return {d:-o.side*(o.width-o.gap*.5-.16)};
      case 'punch': {
        const reach=.45+(o.width*1.22-.45)*Math.pow(.5+.5*wave,2);
        return {d:o.side*(o.width-reach*.5),reach};
      }
      case 'swings': {
        const angle = o.amplitude*wave;
        return {angle,d:o.length*Math.sin(angle),y:o.radius+.04+o.length*(1-Math.cos(angle))};
      }
      case 'rollers': return {d:o.side*(o.width-o.length*.5),angle:time*3*o.side};
      case 'shutters': return {d:(o.width-o.gap*.5-.46)*wave};
      case 'drums': return {d:o.side*o.width*.37,height:1.12*Math.min(1,Math.max(0,.55+wave)),rising:Math.cos(phase)>0};
    }
  }

  // Rounded collision volumes. Lift the marble over a low obstacle on impact
  // so a dense pack cannot pin the back row against a roller or rising piston.
  function contact(o,p,d,lift,r){
    if (o.kind==='punch') return lift<.96 && Math.abs(d-p.d)<p.reach*.5+r;
    if (o.kind==='swings' || o.kind==='bounce'){
      const dy = lift+r-p.y;
      return (d-p.d)**2+dy*dy < (r+o.radius)**2;
    }
    if (o.kind==='weave') return lift<1.55 && o.side*(d-p.d)+r>o.gap*.5;
    if (o.kind==='shutters') return lift<1.14 && Math.abs(d-p.d)+r>o.gap*.5;
    if (o.kind==='drums') return lift+.035<p.height && Math.abs(d-p.d)<r+o.radius;
    return lift<o.radius*2 && Math.abs(d-p.d)<o.length*.5+r;
  }

  function collide(list,m,t,floor,r){
    if(m.lastHazard && Math.abs(m.lastHazard.s-m.s)>2)m.lastHazard=null;
    for (const o of list){
      const offset = o.s-m.s;
      const reach = r + (o.kind==='shutters' ? .22 : o.radius);
      if (Math.abs(offset)>reach || m.lastHazard===o) continue;
      const p=pose(o,t);
      if (!contact(o,p,m.d,m.y-floor,r)) continue;
      m.lastHazard=o;
      // Give a direct hit time to rise before the marble crosses the obstacle.
      if (offset>0) m.s=o.s-reach;
      const towards = ['shutters','weave'].includes(o.kind) ? Math.sign(p.d-m.d) : Math.sign(m.d-p.d)||-o.side;
      m.vs = Math.min(7,Math.max(2,m.vs*.58));
      m.vd = towards*(o.kind==='rollers'?1.5:4);
      m.grounded=false;
      m.vy = Math.max(m.vy,o.kind==='rollers'?5.4:7.35);
      m.fx=.5;
      return true;
    }
    return false;
  }

  function steer(list,m,time,target){
    for (const o of list){
      const ahead = o.s-m.s;
      if (ahead<0 || ahead>13) continue;
      const p=pose(o,time+ahead/Math.max(5,m.vs));
      if (o.kind==='shutters' || o.kind==='weave') return p.d;
      if (o.kind==='bounce' || o.kind==='punch') return -o.side*o.width*.62;
      if (o.kind==='rollers') return -o.side*o.width*.55;
      if (o.kind==='drums' && p.height>.04) return -o.side*o.width*.48;
      if (o.kind==='swings' && Math.abs(target-p.d)<1.25) return p.d>0?-1.48:1.48;
    }
    return target;
  }

  // Share the geometry and finishes within one track. Track teardown owns them.
  function build(tr,group,materials){
    if (!tr.hazards.length) return;
    const {ink,paint,stripe,metal,signal}=materials;
    const box=new THREE.BoxGeometry(1,1,1), cylinder=new THREE.CylinderGeometry(1,1,1,16);
    const ball=new THREE.SphereGeometry(1,18,12);
    function add(parent,geo,mat,x,y,z,w,h,d){
      const part=new THREE.Mesh(geo,mat);
      part.position.set(x,y,z); part.scale.set(w,h,d);
      part.castShadow=true;part.receiveShadow=true;parent.add(part);
      return part;
    }
    const models=tr.rotations ? tr.rotations.flatMap(slot=>slot.options.flat()) : tr.hazards;
    for (const o of models){
      const at=tr.get(o.s,{}), base=new THREE.Group(), moving=new THREE.Group();
      base.position.set(at.x,at.y,at.z);
      base.rotation.set(Math.atan(at.slope),at.h,0,'YXZ');
      o.base=base;
      if(tr.rotations){
        base.visible=tr.hazards.includes(o);
      }
      base.add(moving);group.add(base);
      const {width,radius,length}=o;
      if (o.kind==='bounce'){
        add(moving,ball,paint,0,0,0,radius,radius,radius);
        add(moving,cylinder,stripe,0,0,0,radius+.01,.13,radius+.01);
        add(moving,cylinder,signal,0,radius,0,.17,.19,.17);
        add(base,cylinder,ink,-o.side*width*.27,.035,0,.98,.05,.98);
        add(base,cylinder,signal,-o.side*width*.27,.067,0,.8,.025,.8);
      } else if(o.kind==='punch'){
        const sign=-o.side;
        add(base,box,ink,sign*(width+.08),.61,0,.4,1.22,1.24);
        o.shaft=add(base,box,metal,0,.49,0,1,.48,.56);
        add(moving,box,paint,0,.48,0,.38,.96,.92);
        add(moving,box,stripe,0,.52,0,.4,.19,.94);
        add(moving,box,signal,0,1,0,.29,.09,.63);
      } else if(o.kind==='weave'){
        const span=2*width-o.gap-.16, x=-o.side*(width-span*.5);
        add(base,box,paint,x,.78,0,span,1.56,.48);
        add(base,box,stripe,x,1.53,0,span,.09,.5);
        for(const y of [.57,1.01]){
          const arrow=add(base,box,stripe,x,y,-.255,.78,.17,.05);
          arrow.rotation.z=o.side*(y<.7?.65:-.65);
        }
        add(base,box,signal,x+o.side*(span*.5-.08),.78,0,.16,1.56,.51);
      } else if (o.kind==='swings'){
        const top=length+radius+.04;
        for(const sign of [-1,1]){
          add(base,box,ink,sign*(width+.17),top/2,0,.24,top,.26);
          add(base,box,stripe,sign*(width+.17),top-.33,0,.26,.23,.28);
        }
        add(base,box,metal,0,top,0,2*width+.62,.22,.33);
        moving.position.y=top;
        add(moving,cylinder,ink,0,-length*.5,0,.055,length,.055);
        add(moving,ball,paint,0,-length,0,radius,radius,radius);
        add(moving,cylinder,stripe,0,-length,0,radius+.01,.16,radius+.01);
        add(moving,cylinder,metal,0,-length+radius,0,.18,.18,.18);
      } else if(o.kind==='rollers'){
        const axle=add(moving,cylinder,paint,0,0,0,radius,length,radius);
        axle.rotation.z=Math.PI/2;
        for(const side of [-1,1]){
          const cuff=add(moving,cylinder,ink,side*(length/2-.1),0,0,.31,.2,.31);
          cuff.rotation.z=Math.PI/2;
          add(moving,box,stripe,0,side*radius,0,length-.4,.025,.095);
        }
        moving.position.y=radius;
      } else if(o.kind==='drums'){
        add(base,cylinder,ink,-o.side*width*.37,.022,0,radius+.12,.045,radius+.12);
        o.lamp=add(base,cylinder,signal,-o.side*width*.37,.054,0,radius+.06,.02,radius+.06);
        add(moving,cylinder,paint,0,.49,0,radius,.98,radius);
        add(moving,cylinder,stripe,0,.73,0,radius+.014,.16,radius+.014);
        add(moving,cylinder,metal,0,.97,0,radius,.06,radius);
      } else {
        o.panels=[-1,1].map(side=>{
          const panel=add(base,box,paint,0,.57,0,1,1.14,.44);
          const edge=add(base,box,stripe,0,.57,0,.1,1.14,.46);
          const chevron=add(base,box,ink,0,.59,-.23,.26,.26,.05);
          chevron.rotation.z=Math.PI/4;
          return {side,panel,edge,chevron};
        });
      }
      o.moving=moving;
    }
  }

  function animate(list,time,focus,low){
    for(const o of list){
      o.base.visible=o.s-focus>-(o.radius||.22)-.5 && o.s-focus<(low?72:118);
      if(!o.base.visible)continue;
      const p=pose(o,time);
      if(o.kind==='bounce') o.moving.position.set(-p.d,p.y,0);
      else if(o.kind==='punch'){
        o.shaft.scale.x=p.reach;
        o.shaft.position.x=-p.d;
        o.moving.position.x=-o.side*(o.width-p.reach+.19);
      } else if(o.kind==='weave') continue;
      else if(o.kind==='swings') o.moving.rotation.z=-p.angle;
      else if(o.kind==='rollers'){
        o.moving.position.x=-p.d;
        o.moving.rotation.x=p.angle;
      } else if(o.kind==='drums'){
        o.moving.position.x=-p.d;
        o.moving.scale.y=Math.max(.001,p.height);
        o.lamp.visible=p.rising || p.height>.02;
      } else for(const {side,panel,edge,chevron} of o.panels){
        const inside=-p.d+side*o.gap*.5;
        panel.scale.x=o.width-side*inside;
        panel.position.x=(side*o.width+inside)*.5;
        edge.position.x=inside+side*.05;
        chevron.position.x=inside+side*.28;
      }
    }
  }
  return {labels,tip,section,pose,contact,collide,steer,build,animate};
})();
