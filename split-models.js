// The local x axis points out along the express lane. Mirror the whole set
// together so a left-hand split and its right-hand counterpart play alike.
const SplitModels=(()=>{
  const ink=0x142337, cream=0xfff4da, red=0xea4237, mint=0x46ffce, blue=0x1262c4,
    brass=0xf5ae29, steel=0x788b9e, wood=0x944024, ice=0x79d8f5, green=0x126956;
  const half=Math.PI/2;
  // Batch the two decks and their rails. Lift tracks and bridge leaves update
  // the same vertices in place. Panels spanning an opening are separate.
  function road(o,parent,fast,deck){
    const sign=fast?1:-1, positions=[],colors=[], uv=[], trim=[], top=[], tint=new THREE.Color();
    const {width,inset,offset,height}=Detours;
    const moving=fast && ['coast','toy'].includes(o.world);
    const accent=fast?brass:cream;
    function strip(z,a,b,h1,h2,c,isTop=false){
      const indices=isTop?top:trim;
      const k=positions.length/3;
      tint.setHex(c).convertSRGBToLinear();
      for(const u of [z,z+.5]){
        const x=offset(u,fast);
        positions.push(sign*(a+x),h1-.1*u,u,sign*(b+x),h2-.1*u,u);
        const v=(o.s+u)/deck.scale;
        uv.push(0,v,1,v);
        colors.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b);
      }
      const flip=(b>a)!==fast;
      if(flip) indices.push(k,k+1,k+2,k+1,k+3,k+2);
      else indices.push(k,k+2,k+1,k+1,k+2,k+3);
    }
    const lip=.38;
    for(let z=-30;z<30;z+=.5){
      const hole=fast && (o.world==='coast'&&z>=0&&z<4 || o.world==='snowfall'&&z>=-2&&z<3 || o.world==='frost'&&z>=-3&&z<2);
      if(hole)continue;
      strip(z,inset,width,0,0,deck.colors[Math.abs(Math.floor((o.s+z)/4.5))%2],true);
      for(const side of [-1,1]){
        const x=side===1?width:inset;
        strip(z,x,x,0,lip,ink);
        strip(z,x,x+side*.155,lip,lip,Math.floor(z/2)%2?accent:ink);
        strip(z,x+side*.155,x+side*.155,lip,-.42,ink);
        strip(z,x-side*.18,x-side*.085,.015,.015,fast?brass:cream);
      }
    }
    const geo=new THREE.BufferGeometry(), pos=new THREE.Float32BufferAttribute(positions,3);
    geo.setAttribute('position',pos);
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(top.concat(trim));
    geo.addGroup(0,top.length,0);geo.addGroup(top.length,trim.length,1);
    const mesh=new THREE.Mesh(geo,[deck.mat,deck.trim]);
    mesh.receiveShadow=true;parent.add(mesh);
    function adjust(t){
      for(let i=0;i<pos.count;i++){
        const z=positions[i*3+2];
        if(t && o.world==='coast' && (z< -8 || z>0))continue;
        pos.setY(i,positions[i*3+1]+height(o,z,fast,t));
      }
      pos.needsUpdate=true;
      geo.computeVertexNormals();
    }
    adjust(0);
    if(moving)o.adjust=adjust;
  }
  function build(tr,parent,model,low,deck){
    const o=tr.split, world=o.world, at=tr.get(o.s,{});
    const root=o.root=new THREE.Group();
    root.position.set(at.x,at.y,at.z);root.rotation.y=at.h;root.scale.x=-o.side;parent.add(root);
    road(o,root,false,deck);road(o,root,true,deck);
    if(o.sprint){
      o.gate=model(root,({box,part})=>{
        for(const k of [-1,1]){
          box(ink,k*.96,.91,0,.19,1.79,.24);
          box(mint,k*.96,.91,-.13,.108,1.64,.05);
          for(const z of [-1.67,-1,-.33])box(mint,k*.34,.053,z,.87,.046,.17,0,k*.58);
        }
        part('ring',mint,0,1,0,1.98,1.98,.75);
      },false);
      o.gate.rotation.x=Math.atan(.1);
    }
    const center=Detours.shift+2.1;
    // The frame follows the grade, keeping a clear line through each portal.
    const frame=o.frame=new THREE.Group();
    frame.position.set(center,o.height,0);frame.rotation.x=Math.atan(.1);root.add(frame);
    const details=model(root,({box,cyl,part})=>{
      if(['desk','rack','pool'].includes(world)){
        const base=world==='pool'?0x0b503a:0x9c6139;
        box(base,0,-3.66,0,36,1,61,.1);
        for(const x of [-17.6,17.6]){
          box(wood,x,1.4,0,.65,10,61,.1);box(brass,x,5,0,.72,.25,61,.1);
          for(const z of [-24,-12,0,12,24]){
            box(ink,x*.84,1-.1*z,z,1.08,9,1.08);
            box(brass,x*.84,5.5-.1*z,z,1.28,.3,1.28);
          }
        }
      }
      cyl(ink,0,3.43,-30,.43,.86,.43);
      cyl(brass,0,3.77,-30,.46,.18,.46);
      for(const z of [-38,-36,-34,-32]){
        for(const side of [-1,1])box(mint,2.05+side*.42,-z*.1+.048,z,1.06,.05,.19,.1,side*.52);
      }
      for(const z of [-18,-9,0,9,18]){
        const x=-2.1-Detours.offset(z,false);
        const y=Detours.height(o,z,false,0)-z*.1;
        box(ink,x,y-.33,z,4.52,.6,.52);
        for(const side of [-1,1]){
          cyl(steel,x+side*1.74,y-3.3,z,.38,6.4,.38);
          box(brass,x+side*1.74,y-.89,z,.44,.3,.44);
        }
      }
    },false);
    details.userData.ownMat=true;
    const tube=['pool','neon','coast','observatory'].includes(world);
    if(tube){
      const sections=o.hoops=[];
      const water=world==='coast', span=water?[-16,-13,-10,-7,6,9,12,15]:[-10,-6,-2,2,6,10];
      const glaze=new THREE.MeshBasicMaterial({color:water?0x18b9db:0x8de6ff,transparent:true,
        opacity:water?.19:.085,side:THREE.DoubleSide,depthWrite:false});
      const shell=new THREE.CylinderGeometry(2.87,2.87,water?3:4,low?16:28,1,true,Math.PI/2,Math.PI);
      for(const z of span){
        const unit=new THREE.Group();frame.add(unit);unit.position.z=z;
        if(water)unit.position.y=Detours.height(o,z,true,0)-o.height;
        if(world==='observatory'){
          // Rotating rings taper towards the sling without touching the rails.
          const r=1+(10-z)*.029;
          const rotor=model(unit,({box})=>{
            for(let k=0;k<9;k++){
              const a=k*2*Math.PI/9;
              box(k%3?ice:brass,Math.cos(a)*3.04,Math.sin(a)*3.04,0,.6,.12,1.45,0,.35,a);
            }
          },false);
          rotor.position.y=1.55;unit.userData.rotor=rotor;
          unit.scale.set(r,r,1);
        }
        const glass=new THREE.Mesh(shell,glaze);
        glass.rotation.x=-half; glass.position.y=1.6;glass.userData.ownMat=sections.length===0;unit.add(glass);
        model(unit,({part,box})=>{
          part('ring',world==='pool'?0x572c20:ink,0,1.55,0,6.28,6.28,3.1);
          part('ring',water?ice:brass,0,1.55,-.115,6.05,6.05,1.5);
          for(const x of [-2.18,2.18])box(mint,x,.81,0,.11,.12,water?3:4);
        },false);
        sections.push(unit);
      }
    }
    if(world==='coast'){
      // Aquarium windows sit just outside the timber rails. Keep the chase
      // camera clear over the pivot and across the jump.
      model(frame,({box,part,ball})=>{
        box(0x0b4f59,0,-3.2,0,14,.44,41);
        for(const side of [-1,1]){
          box(0x08778a,side*3.15,-.82,0,.12,4.3,39);
          for(let k=-5;k<=5;k++){
            const x=side*2.92,z=k*3.15;
            part('rock',k%2?0xff7050:0x00b49f,x,-.67,z,.68,1.25,.47);
            for(let j=0;j<3;j++)ball(ice,x,.21+j*.27,z+.2*j,.1+.04*j);
          }
        }
      },false);
      o.fish=model(frame,({ball,part})=>{
        for(const side of [-1,1])for(let k=-4;k<=4;k++){
          const x=side*2.78,z=k*3.4,y=k%2?.54:.86;
          ball(k%3?brass:red,x,y,z,.22,.42,.79);
          part('cone',cream,x,y,z+.52,.5,.36,.21,half);
          ball(ink,x-side*.073,y+.04,z-.22,.078);
        }
      },false);
    }
    const panel=(c,y)=>model(frame,({box})=>{
      box(c,0,y,.5,4.16,.24,5);
      for(let k=0;k<4;k++)box(cream,.38*(k%2),y+.14,k-1,2.6,.02,.08,0,k%2?.26:-.28);
    });
    if(world==='snowfall')o.ice=panel(ice,-.12);
    if(world==='frost'||world==='snowfall'){
      model(frame,({box})=>{
        const lip=world==='snowfall'?-2:-3;
        for(const z of [lip-.2,lip+5.2]){
          box(ink,0,.045,z,4.08,.09,.36);
          for(let x=-1.8;x<2;x+=.55)box(brass,x,.1,z,.26,.05,.39,0,.34);
        }
      },false);
    }
    o.housing=model(frame,({part,box,cyl,ball,disk})=>{
      switch(world){
        case 'pool':
          for(const side of [-1,1]){
            box(wood,side*2.6,.72,-7,.68,2.5,6);
            box(brass,side*2.6,2,-7,.75,.13,6.1);
            for(let j=0;j<3;j++){
              ball([red,brass,blue][j],side*2.65,2.55,-9+1.36*j,1.08);
              disk(cream,side*2.65,2.55,-9.51+1.36*j,.43,.07);
            }
          }
          break;
        case 'desk':
          for(const x of [-2.67,2.67]){
            box(ink,x,1.65,-4,1.06,4.1,3.5);
            box(cream,x,2.7,-4,1.11,2.12,3.6);
          }
          box(cream,0,4.1,-4,6.5,1.22,3.65);
          box(ink,0,4.1,-5.86,5.63,.51,.21);
          box(mint,1.75,4.1,-6.01,.82,.22,.14);
          box(steel,0,4.9,-3.68,4.6,1.25,.5,-.31);
          box(cream,0,5.35,-3.75,3.95,1.92,.09,-.31);
          box(blue,0,5.87,-4,2.95,.13,.05,-.31);
          box(ink,5.64,-.41,0,6,2.66,2.7);
          box(blue,5.64,1.15,0,6,.48,2.86);
          cyl(steel,3,1,4,.27,3.3,.27);
          part('ring',ink,3,2.9,4,3.6,3.6,2);
          break;
        case 'rack':
          for(const side of [-1,1]){
            box(red,side*2.57,.79,0,.76,2.1,10);
            box(cream,side*2.55,.19,0,.91,.39,10.32);
            for(let j=-3;j<=3;j+=2)part('ring',cream,side*2.53,1.87,j,.42,.42,.7,half);
          }
          for(let k=0;k<4;k++)box(red,0,.035,-6+k*.6,3.75,.075,.32);
          for(const x of [-1.55,1.55])for(let i=0;i<5;i++)part('ring',steel,x,-.33*i-.37,-5,.94,.94,1,half);
          break;
        case 'coast':
          for(const x of [-2.5,2.5]){
            cyl(wood,x,.35,-8,.49,4.8,.49);cyl(cream,x,2.48,-8,.53,.46,.53);
            cyl(red,x,2.15,-8,.53,.27,.53);
            box(ink,x,1.35,4,.38,5.1,.38);
            ball(brass,x,4,4,.58);
            for(let y=0;y<4;y++)box(y%2?red:cream,x,y+.35,4,.42,.87,.42);
          }
          break;
        case 'toy':
          for(const x of [-2.62,2.62])for(const z of [-5,5]){
            for(let j=0;j<5;j++){
              box([blue,red,brass,green,blue][j],x,j*1.16-1.8,z,1.12,1.16,1.33);
              disk(cream,x,j*1.16-1.8,z-.66,.52,.13);
            }
            cyl(brass,x,3.48,z,.61,.34,.61);
          }
          box(brass,0,-.35,0,5.3,.6,9.7);
          break;
        case 'snowfall':
          for(const x of [-2.46,2.46]){
            cyl(red,x,1,-2,.21,2,.21);
            for(let j=0;j<3;j++)cyl(cream,x,.42+j*.57,-2,.225,.3,.225);
            ball(brass,x,2,-2,.45);
          }
          break;
        case 'candy':
          for(const x of [-2.6,2.6]){
            cyl(cream,x,1.9,0,.61,4.4,.61);
            for(let i=0;i<6;i++)cyl(0xff5485,x,.35+i*.65,0,.64,.3,.64);
          }
          box(0xa33854,0,4.14,0,6,.58,2.4);ball(red,0,4.75,0,1.03);break;
        case 'copper':
          for(const side of [-1,1])for(const z of [-6,0,6]){
            cyl(ink,side*2.8,.9,z,1,2.6,1);
            for(let k=0;k<6;k++)cyl(0xdb6b36,side*2.8,.34+.28*k,z,1.37,.15,1.37);
            ball(side>0?red:blue,side*2.8,2.19,z,.9);
          }break;
        case 'rooftops':
          for(const x of [-1,1]){
            box(ink,x,.04,-3,1.85,.08,4);
            for(let k=0;k<11;k++)box(steel,x,.09,-4.74+k*.34,1.83,.06,.13);
          }break;
        case 'zen':
          for(const x of [-2.35,2.35]){
            box(wood,x,.64,0,.27,2.48,.51);
            cyl(0x46663d,x,1.68,0,.46,.6,.46,0,0,half);
          }break;
        case 'foundry':
          for(const x of [-2.5,2.5]){
            box(ink,x,1.82,0,.4,4.5,.68);
            for(let k=0;k<4;k++)box(brass,x,.74*k+.21,0,.45,.32,.73);
          }
          box(steel,0,4.02,0,5.6,.42,.65);break;
        case 'frost':
          for(const x of [-2.45,2.45])for(let i=-3;i<3;i++)part('cone',i%2?ice:cream,x,.55,i*1.24,1,2.6+i*.37,1);
          break;
        case 'savanna':
          for(const x of [-2.8,2.8])for(const z of [-5,5]){
            cyl(wood,x,.78,z,.47,2.6,.47);
            for(let k=0;k<4;k++)part('rock',green,x+Math.cos(k*half)*.74,2.11,z+Math.sin(k*half)*.74,1.58,.45,1.58);
          }break;
      }
    });
    if(world==='desk'){
      o.roller=model(frame,({cyl})=>{
        cyl(ink,0,0,0,.46,4.25,.46,0,0,half);
        for(let i=0;i<5;i++)cyl(steel,-1.7+i*.85,0,0,.51,.22,.51,0,0,half);
      });
      o.roller.position.set(0,3.37,-5.51);
    }
    if(world==='zen'){
      o.pivot=model(frame,({part,box})=>{
        for(const x of [-2.27,2.27]){
          part('ring',wood,x,0,0,3.39,3.39,1.8,0,half);
          for(let k=0;k<3;k++)box(wood,x,0,0,.19,.21,2.98,k*Math.PI/3);
        }
      });
      o.pivot.position.y=1.68;
    }
    if(world==='desk'||world==='rooftops'){
      o.fan=model(frame,({box,disk})=>{
        for(let i=0;i<5;i++){
          const a=i*Math.PI*.4;
          box(blue,.77*Math.cos(a),.77*Math.sin(a),0,1.25,.48,.16,.28,0,a);
        }
        disk(brass,0,0,0,.6,.32);
      });
      o.fan.position.set(world==='desk'?3:2.8,world==='desk'?2.9:1.6,3.8);
    }
    o.moving=model(frame,({part,box,ball,disk,cyl})=>{
      switch(world){
        case 'pool':
          ball(0x111420,0,0,0,1.44);
          for(const z of [-.69,.69]){
            disk(cream,0,0,z,.66,.08);
            for(const y of [-.103,.103])part('ring',ink,0,y,z*1.07,.237,.249,.18);
          }break;
        case 'desk':
          box(cream,0,0,0,3.75,.5,1.65);box(ink,-1.83,.05,0,.14,.6,1.76);
          for(let j=0;j<3;j++)box(j===2?brass:steel,-.4,.28,-.42+j*.43,2.75,.08,.23);
          break;
        case 'rack':
          for(let i=0;i<12;i++)cyl(i%2?cream:0xeabc68,(i-5.5)/3,0,0,.25,.34,.25,0,0,half);
          break;
        case 'snowfall':
          box(red,0,0,0,1.8,.48,1);
          for(const z of [-.37,.37])box(brass,0,-.39,z,2,.14,.11);
          box(green,.3,.37,0,.66,.41,.65);box(brass,.3,.37,0,.13,.43,.67);
          box(cream,-.48,.35,0,.62,.29,.69);box(red,-.48,.35,0,.15,.3,.7);
          break;
        case 'savanna':
          cyl(wood,0,0,0,.96,4,.96,0,0,half);
          for(const x of [-1.6,1.6])cyl(brass,x,0,0,.99,.19,.99,0,0,half);
          for(const y of [-.45,.45])box(0x60311d,0,y,0,3,.14,.16);break;
        case 'candy':
          box(0xb65421,0,0,0,4,.6,2.1);cyl(ink,0,1.28,0,.52,2.6,.52);
          for(let i=-3;i<=3;i++)box(brass,i*.54,0,0,.09,.65,2.14);
          for(let z=-1;z<=1;z+=.5)box(brass,0,0,z,4.03,.65,.09);break;
        case 'neon':
          box(0xf61765,0,0,0,4,.18,.18);box(cream,0,0,-.1,4,.067,.05);break;
        case 'zen':
          cyl(0x629053,0,0,0,.52,3.94,.52,0,0,half);
          for(const x of [-1.77,1.77])cyl(brass,x,0,0,.57,.12,.57,0,0,half);
          break;
        case 'foundry':
          cyl(ink,0,0,0,1.72,1.26,1.72);
          cyl(0xff652b,0,.65,0,1.54,.07,1.54);
          for(const x of [-.75,.75])box(steel,x,1.85,0,.12,3.92,.18);
          cyl(brass,0,-.29,0,1.75,.16,1.75);break;
      }
    });
    if(o.moving){
      const mat=new THREE.MeshBasicMaterial({color:0x142334,transparent:true,opacity:.26,depthWrite:false});
      o.shadow=new THREE.Mesh(new THREE.CircleGeometry(1,16),mat);
      o.shadow.rotation.x=-half;o.shadow.userData.ownMat=true;frame.add(o.shadow);
    }
    update(o,0,tr.startS,low);
  }
  function update(o,t,s,low){
    const root=o.root;
    root.visible=s>o.s-(low?99:145)&&s<o.s+43;
    if(!root.visible)return;
    if(o.gate){
      const z=16.5;
      o.gate.visible=s<o.s+z+.2;
      o.gate.position.set(Detours.offset(z,true)+Detours.gate(o,t),Detours.height(o,z,true,t)-.1*z,z);
    }
    if(o.adjust)o.adjust(t);
    const wave=Detours.wave(o,t);
    if(o.world==='toy')o.frame.position.y=Detours.height(o,0,true,t);
    if(o.ice){
      o.ice.visible=wave<=.08;
      o.ice.position.y=wave>.08?-3:0;
    }
    if(o.housing && o.world==='desk') o.housing.visible=s<o.s-1.4;
    if(o.housing && o.world==='candy') o.housing.visible=s<o.s+1.6;
    if(o.fan)o.fan.rotation.z=t*7;
    if(o.pivot)o.pivot.rotation.x=-(o.phase+o.speed*t);
    if(o.fish){o.fish.position.z=Math.sin(t*.86)*1.5;o.fish.position.y=.1*Math.sin(t*2.3);}
    if(o.roller){o.roller.rotation.x=-t*5;o.roller.visible=o.housing.visible;}
    if(o.hoops)for(const hoop of o.hoops){
      hoop.visible=s<o.s+hoop.position.z+1;
      if(hoop.userData.rotor)hoop.userData.rotor.rotation.z=t*1.5+hoop.position.z*.27;
    }
    const b=Detours.obstacle(o,t);
    if(!b)return;
    o.shadow.visible=o.moving.visible=s<o.s+b.z+1.6;
    o.moving.position.set(b.x-2.1,b.y,b.z);
    if(o.world==='pool')o.moving.rotation.z=-b.spin;
    else if(b.spin!=null)o.moving.rotation.x=b.spin;
    o.shadow.position.set(b.x-2.1,.037,b.z);
    o.shadow.scale.set(b.r||b.w*.52,b.r||b.l*.56,1);
  }
  return {build,update};
})();
