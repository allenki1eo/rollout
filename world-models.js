// Local x points towards the active rail. Geometry is batched by rigid body,
// so trim, fasteners, wheels and markings do not each cost a draw call.
const WorldModels = (() => {
  const cream=0xfff1cf, ink=0x17243a, gold=0xffbc36, red=0xe83e38, teal=0x098685,
    blue=0x1663c1, steel=0x96a6b0, wood=0x8c4230, copper=0xd86a30, lime=0x8cde59,
    pink=0xf02c79, mint=0x46ffe3, ice=0x79dafa, violet=0x7546e3, orange=0xff6017;
  const half=Math.PI/2;
  const colors={
    toy:[red,blue],savanna:[0x58785b,0xdb9947],candy:[pink,0x68e4d6],frost:[blue,ice],
    neon:[violet,mint],coast:[red,teal],copper:[copper,0x4c7768],observatory:[0x36376f,gold],
    rooftops:[gold,0x475465],zen:[0xb02f24,0x467c58],foundry:[0x433742,orange],
    pool:[0x73351c,0x208575],desk:[0x315584,0xf2ab3e],rack:[red,0x243546],snowfall:[red,0x006556]
  };
  function kit(low,srgb=false){
    const shapes={
      cube:new THREE.BoxGeometry(1,1,1),
      cyl:new THREE.CylinderGeometry(.5,.5,1,low?10:18),
      cone:new THREE.CylinderGeometry(.08,.5,1,low?8:12),
      rock:new THREE.DodecahedronGeometry(.5,low?0:1),
      ball:new THREE.SphereGeometry(.5,low?10:18,low?7:12),
      ring:new THREE.TorusGeometry(.44,.06,low?4:7,low?16:28),
      hex:new THREE.CylinderGeometry(.5,.5,1,6)
    };
    const surface=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.12,roughness:.43});
    const p=new THREE.Vector3(),n=new THREE.Vector3(),m=new THREE.Matrix4(),normal=new THREE.Matrix3();
    const q=new THREE.Quaternion(),rot=new THREE.Euler(),tint=new THREE.Color();
    function model(parent,draw,shadow=true){
      const pos=[],norm=[],col=[];
      const part=(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
        const g=typeof type==='string'?shapes[type]:type,a=g.attributes;
        m.compose(p.set(x,y,z),q.setFromEuler(rot.set(rx,ry,rz)),n.set(w,h,d));
        normal.getNormalMatrix(m);tint.setHex(color);if(srgb)tint.convertSRGBToLinear();
        for(let i=0;i<(g.index?.count||a.position.count);i++){
          const j=g.index?g.index.getX(i):i;
          p.fromBufferAttribute(a.position,j).applyMatrix4(m);
          n.fromBufferAttribute(a.normal,j).applyNormalMatrix(normal);
          pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);col.push(tint.r,tint.g,tint.b);
        }
      };
      const box=(...v)=>part('cube',...v), cyl=(...v)=>part('cyl',...v);
      const disk=(color,x,y,z,w,d)=>cyl(color,x,y,z,w,d,w,half);
      const ball=(color,x,y,z,w,h=w,d=w)=>part('ball',color,x,y,z,w,h,d);
      draw({part,box,cyl,disk,ball});
      if(!pos.length)return;
      const g=new THREE.BufferGeometry();
      for(const [key,data] of [['position',pos],['normal',norm],['color',col]])
        g.setAttribute(key,new THREE.Float32BufferAttribute(data,3));
      const obj=new THREE.Mesh(g,surface);
      obj.castShadow=shadow&&!low;obj.receiveShadow=true;parent.add(obj);
      return obj;
    }
    return {model};
  }

  // Build moving pieces in metres at their initial size. The pose supplies
  // both extension and rotation every frame, including on Low.
  function sculpt(kind,b,i,{part,box,cyl,disk,ball},paint){
    const {w,h,l}=b;
    const axle=(color,x,y,z,len,d)=>cyl(color,x,y,z,d,len,d,0,0,half);
    const wheels=(y,r)=>{for(const x of [-.3*w,.3*w]){
      disk(ink,x,y,-l*.44,r,.23);disk(gold,x,y,-l*.44-.12,r*.55,.05);
      disk(ink,x,y,-l*.44-.155,r*.22,.035);
    }};
    switch(kind){
      case 'brick':
        box(red,0,-.09,0,w,.89,l);
        for(const x of [-1.15,-.38,.38,1.15])for(const z of [-.37,.37])cyl(0xff3d1f,x,.44,z,.48,.19,.48);
        for(const x of [-1.15,0,1.15])disk(0xb20f17,x,-.12,-.74,.42,.03);
        break;
      case 'log':
        axle(0x6d361c,0,0,0,w,.97);
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6;
          box(j%2?wood:0x975432,0,.47*Math.cos(a),.47*Math.sin(a),w-.04,.063,.17,a);
        }
        for(const x of [-1,1])for(const [k,c] of [cream,wood,0xdfae61,wood].entries())axle(c,x*(w/2+.012*k),0,0,.035,.87-k*.21);
        break;
      case 'glue':case 'syrup':{
        const liquid=kind==='glue'?0x18b9df:0xda6713;
        ball(liquid,0,0,0,w*.87,.13,l*.83);
        for(let j=0;j<10;j++){
          const a=j*.628;
          ball(liquid,(1.28+.14*Math.sin(3*a))*Math.cos(a),0,.91*Math.sin(a),.78,.115,.68);
        }
        for(const k of [-1,1])for(let j=0;j<3;j++)
          ball(kind==='glue'?0xffffff:0xffd05e,k*(.31+j*.38),.061,-.39+.36*j,.41,.049,.103);
        break;
      }
      case 'paper':
        box([0xffe7a1,0xffffff,0xb2e2ff][i],0,0,0,w,.045,l);
        for(let j=-4;j<=4;j++)box(0x4e9edb,0,.026,j*.16,1.33,.005,.024);
        box(red,-.46,.029,0,.016,.005,1.81);
        for(let j=-1;j<=1;j++)cyl(ink,-.57,.028,j*.62,.075,.009,.075);
        for(let j=0;j<4;j++)box(ink,-.22+j*.17,.034,-.35,.11,.009,.042,0,.22);
        box(0xe9d6b4,.51,.033,-.83,.35,.02,.16,.16);
        break;
      case 'shard':
        part('cone',i===1?0x1d96cf:ice,0,0,0,w,h,l);
        part('cone',cream,0,h*.36,0,w*.32,h*.28,l*.32);
        break;
      case 'arc':
        axle(violet,0,0,0,w,.21);axle(mint,0,.024,-.075,w,.111);
        for(const x of [-1.88,-.63,.63,1.88])axle(pink,x,0,0,.15,.29);
        break;
      case 'barrel':
        axle(wood,0,0,0,w,1.04);
        for(let j=0;j<14;j++){
          const a=j*Math.PI/7;
          box(j%2?0xcf843f:0xb2652c,0,.512*Math.cos(a),.512*Math.sin(a),w,.04,.21,a);
        }
        for(const k of [-1,1]){
          axle(ink,.44*k,0,0,.11,1.09);axle(gold,.44*k,0,0,.021,1.1);
          axle(0xe69e56,.608*k,0,0,.02,.84);
        }break;
      case 'piston':
        axle(steel,0,0,0,w,.78);
        for(let j=0;j<5;j++)axle(copper,w*(j*.18-.36),0,0,w*.105,.89);
        axle(ink,-w*.43,0,0,w*.14,1.19);axle(gold,-w*.466,0,0,w*.05,1.21);break;
      case 'satellite':
        box(gold,0,0,0,.74,.62,.88);disk(ink,0,0,-.46,.44,.12);disk(mint,0,0,-.53,.28,.04);
        for(const k of [-1,1]){
          box(steel,1.08*k,0,0,1.47,.12,.93);
          for(let j=0;j<5;j++)for(const z of [-.21,.21])box(0x1c3b9a,k*(.52+.27*j),.072,z,.24,.025,.38);
        }break;
      case 'cone':
        box(ink,0,-.55,0,.87,.115,.87);
        part('cone',orange,0,.05,0,.83,1.11,.83);
        for(let j=0;j<2;j++)cyl(cream,0,j*.37-.18,0,.66-j*.25,.135,.66-j*.25);break;
      case 'gong':
        disk(wood,0,0,0,1.88,.21);disk(gold,0,0,-.093,1.73,.06);
        disk(copper,0,0,-.13,1.46,.032);part('ring',gold,0,0,-.14,1,1,.18);
        ball(gold,0,0,-.15,.61,.61,.18);
        for(let j=0;j<12;j++)ball(ink,.79*Math.cos(j*.524),.79*Math.sin(j*.524),-.13,.06);
        break;
      case 'ladle':
        cyl(ink,0,0,0,1.78,h,1.78);cyl(orange,0,.655,0,1.62,.035,1.62);
        for(const y of [-.44,.48])cyl(steel,0,y,0,1.88,.09,1.88);
        for(const x of [-.42,0,.31])ball(gold,x,.68,x*.73,.22,.08,.18);
        break;
      case 'chalk':
        box(i?blue:teal,0,0,0,w,h,l);box(0x249ddd,0,.49,0,1.03,.08,1.03);
        cyl(0x003967,0,.533,0,.49,.008,.49);
        for(const y of [-.38,.38])box(cream,0,y,-.515,1.02,.052,.025);
        disk(cream,0,0,-.514,.51,.023);disk(blue,0,0,-.528,.31,.021);break;
      case 'spool':
        axle(red,0,0,0,w,.94);
        for(let j=-10;j<=10;j++)axle(j%2?pink:red,j*.09,0,0,.072,.998);
        for(const x of [-1,1]){axle(cream,x,0,0,.17,1.24);axle(ink,1.09*x,0,0,.025,.46);}break;
      case 'sled':
        for(const z of [-.48,.48]){
          box(steel,0,-.37,z,2.33,.092,.09);box(steel,-1.09,-.231,z,.42,.09,.09,0,0,-.79);
          for(const x of [-.74,.74])box(gold,x,-.16,z,.095,.38,.092);
        }
        for(let j=-2;j<=2;j++)box(j%2?wood:red,0,.055,j*.237,2.14,.153,.213);
        box(red,.91,.279,0,.13,.35,1.16);box(gold,.91,.429,0,.14,.051,1.18);break;
      case 'dice':
        box(i?blue:red,0,0,0,w,h,l);
        for(const side of [-1,1]){
          for(const x of [-.26,.26])disk(cream,x,x*side,-.54,.18,.022);
          cyl(cream,.26*side,.54,.26*side,.2,.023,.2);
        }
        if(i)disk(cream,0,0,-.54,.18,.022);
        break;
      case 'totem':
        part('hex',wood,0,0,0,w,h,l);
        for(const sign of [-1,1]){
          box(gold,sign*.21,h*.13,-.49,.31,h*.14,.08,0,0,sign*.27);
          part('hex',ink,0,sign*.39*h,0,w*1.02,h*.13,l*1.02);
        }
        box(cream,0,-.17*h,-.49,.46,.08*h,.05);
        break;
      case 'pinwheel':
        disk(cream,0,0,0,w,l);
        disk([pink,teal,violet][i],0,0,-.19,w*.91,.045);
        for(let k=0;k<3;k++)box(cream,0,0,-.22,.86,.095,.036,0,0,k*Math.PI/3);
        disk(gold,0,0,-.24,.26,.056);break;
      case 'floes':
        part('hex',blue,0,-.04,0,w,.4,l);
        part('hex',ice,0,.12,0,w,.19,l);
        part('hex',cream,-.02,.209,.03,w*.9,.064,l*.91);break;
      case 'pulse':
        box(ink,0,0,0,w,h,l);
        box(i===1?pink:mint,0,h*.31,0,w,h*.38,l+.03);
        for(let j=-2;j<=2;j++)box(violet,.71*j,-h*.15,-.091,.45,.27*h,.036);
        break;
      case 'buoy':
        cyl(ink,0,-.52,0,1.08,.32,1.08);
        cyl(orange,0,-.39,0,1.03,.26,1.03);
        cyl(red,0,-.02,0,.71,.78,.71);
        cyl(cream,0,-.025,0,.725,.28,.725);
        cyl(ink,0,.37,0,.81,.14,.81);
        ball(gold,0,.51,0,.39);
        disk(ink,0,-.02,-.353,.19,.07);
        break;
      case 'press':
        box(ink,0,0,0,w,h,l);
        box(copper,0,-.42,0,w,.92,l+.028);
        box(steel,0,-.88,0,w,.18,l+.08);
        for(const x of [-.56,0,.56])box(gold,x,-.42,-.59,.26,.74,.04,0,0,-.51);
        break;
      case 'comet':
        ball(i?violet:orange,0,0,0,w);
        part('ring',i?ice:gold,0,0,0,w*1.03,w*1.03,w,1.12);
        disk(cream,.14*w,.14*w,-.46*w,w*.2,w*.053);
        break;
      case 'cargo':
        box(wood,0,0,0,w,h,l);
        for(const sign of [-1,1]){
          box(gold,.62*sign,0,0,.14,h+.03,l+.044);
          box(orange,0,.6*sign,-.68,w,.15,.05);
          box(cream,0,0,-.685,1.39,.095,.055,0,0,sign*.79);
        }
        break;
      case 'drum':
        disk(red,0,0,0,w,l);
        disk(cream,0,0,-.57,w*.91,.06);
        part('ring',ink,0,0,-.61,w,w,.5);
        for(let k=0;k<8;k++)disk(gold,.63*Math.cos(k*.7854),.63*Math.sin(k*.7854),-.64,.085,.048);
        disk(red,0,0,-.62,.51,.04);break;
      case 'hammer':
        box(ink,0,0,0,w,h,l);
        box(orange,0,0,0,w-.07,h*.64,l+.025);
        for(let j=-3;j<=3;j++)box(ink,w*j/8,0,-.6,.22,h*.65,.06,0,0,-.5);
        for(const sign of [-1,1])disk(steel,sign*(w*.5-.24),0,-.62,.27,.06);
        break;
      case 'keys':
        box(ink,0,0,0,w,h,l);
        box(i===1?gold:cream,0,h*.39,0,w*.94,h*.22,l*.96);
        box(i===1?gold:steel,0,0,-l*.5,w*.89,h*.42,.04);
        for(const side of [-1,1])box(ink,side*.13,h*.5,.02,.4,.03,.11,0,side*.74);
        break;
      case 'brush':
        axle(wood,0,0,0,w,.56);
        for(let j=-7;j<=7;j++)axle(j%3?ink:orange,j*.23,0,0,.196,.92);
        for(let j=0;j<5;j++)box(cream,0,.423*Math.sin(j*1.257),.423*Math.cos(j*1.257),w*.91,.09,.09);
        break;
      case 'snowmen':
        ball(cream,0,-.35,0,1.1);
        ball(cream,0,.36,0,.79);
        cyl(i?teal:red,0,.057,0,.89,.15,.89);
        cyl(ink,0,.67,0,.92,.085,.92);cyl(ink,0,.78,0,.56,.23,.56);
        for(const x of [-.14,.14])ball(ink,x,.43,-.36,.096);
        part('cone',orange,0,.31,-.45,.15,.24,.15,-half);break;
      case 'crossfire':
        ball(i?paint:red,0,0,0,w,h,l);
        cyl(cream,0,0,0,w+.008,.14,w+.008);
        disk(ink,0,0,-.53,.44,.1);disk(gold,0,0,-.595,.21,.045);break;
      case 'iris':
        box(ink,0,0,0,w,h,l);
        box(paint,0,0,-.23,w*.91,h*.84,.04);
        box(cream,(i?-1:1)*w*.45,0,-.26,w*.1,h,.04);
        for(const sign of [-1,1])box(gold,0,sign*.16,-.29,w*.48,.12,.055,0,0,(i?1:-1)*sign*.36);
        break;
      case 'rocker':case 'hurdles':
        box(ink,0,0,0,w,h,l);
        box(paint,0,0,0,w-.1,h+.02,l+.02);
        for(let j=-3;j<=3;j++)box(cream,j*.5,0,0,.21,h+.035,l+.035,0,0,-.22);
        for(const side of [-1,1])disk(gold,side*(w/2-.13),0,-l*.52,.2,.06);
        break;
      case 'roadster':{
        // A shaped rocker panel, hood and greenhouse, all batched with the trim.
        const profile=(color,coords,depth)=>{
          const path=new THREE.Shape(coords.map(([x,y])=>new THREE.Vector2(x,y)));
          const shell=new THREE.ExtrudeGeometry(path,{depth:depth-.06,bevelThickness:.03,bevelSize:.026,bevelSegments:2});
          part(shell,color,0,0,-depth/2+.03,1,1,1);
          shell.dispose();
        };
        profile(0xd92514,[[-1.27,-.24],[-1.24,.008],[-1,.107],[-.51,.155],[.55,.15],[1.22,.106],[1.27,-.19],[.99,-.25]],1);
        profile(0x152e45,[[-.64,.13],[-.18,.41],[.39,.41],[.93,.115]],.84);
        box(red,.11,.434,0,.67,.056,.89);
        box(red,.222,.26,0,.066,.35,.9,0,0,.08);
        box(0xa6e5ff,-.38,.29,-.449,.31,.026,.016,0,0,.49);
        box(ink,0,-.25,0,2.61,.076,1.04);
        box(cream,0,-.155,-.507,2.46,.044,.024);
        box(cream,-1.145,.032,0,.235,.09,1.01,0,0,.31);
        box(ink,-1.294,-.118,0,.052,.127,.58);
        box(red,1.115,.263,0,.34,.058,1.11);
        box(ink,1.095,.177,0,.065,.158,.66);
        box(gold,1.211,.029,0,.104,.107,1.04);
        box(0x8d130c,.32,.001,-.52,.28,.039,.026);
        disk(cream,0,-.014,-.527,.287,.025);
        // A symmetric 8 stays legible on both mirrored lanes.
        for(const y of [.034,-.057]){
          disk(ink,0,y,-.549,.122,.014);
          disk(cream,0,y,-.559,.052,.009);
        }
        break;
      }
      case 'train':
        box(red,0,-.25,0,2.34,.32,.94);axle(teal,-.41,.05,0,1.43,.67);
        box(blue,.64,.15,0,.81,.82,.86);box(gold,.64,.58,0,.95,.12,.98);
        box(ice,.64,.24,-.435,.49,.38,.03);cyl(ink,-.79,.45,0,.26,.41,.26);
        cyl(red,-.79,.63,0,.4,.14,.4);axle(gold,-1.13,.05,0,.16,.51);
        wheels(-.39,.53);disk(ink,0,-.38,-.46,.48,.21);disk(red,0,-.38,-.58,.29,.04);break;
      case 'domino':
        box(i?red:blue,0,0,0,w,.29,1.1);box(cream,0,0,0,.05,.31,1.13);
        for(const x of [-.9,-.35,.35,.9])for(const z of [-.29,.29])cyl(cream,x,.153,z,.18,.025,.18);
        for(const x of [-.9,-.35,.35,.9])disk(cream,x,0,-.56,.135,.04);
        break;
      case 'idol':
        box(0x697565,0,.06,0,w,1.9,1);box(0x3e5548,0,.91,0,w+.12,.34,1.18);
        box(0x9ca76d,0,1.085,0,w+.23,.12,1.23);
        for(const x of [-1,1]){
          box(0x273b34,x*.82,.14,-.513,1,.48,.1);
          box(0xffaf35,x*.82,.16,-.58,.32,.28,.09);
          box(0xa6a178,x*.83,.52,-.62,1.32,.23,.26,0,0,.22*x);
          part('cone',cream,x*.97,-.78,-.31,.43,.69,.46,Math.PI);
        }
        box(gold,0,-.04,-.66,.35,.84,.29);box(0x344338,0,-.5,-.51,2.68,.22,.11);break;
      case 'boulder':
        part('rock',0x776551,0,0,0,w,h,l);
        for(const x of [-.39,.39])axle(0xac8c58,x,0,0,.12,1.56);
        disk(gold,0,0,-.82,.38,.09);break;
      case 'taffy':
        box(pink,0,0,0,w,h,l);
        for(let k=-5;k<=5;k++)box(cream,k*.32,0,-.24,.15,.3,.04,0,0,-.42);
        for(const x of [-1,1])ball(0x34d1d1,x*w*.46,0,0,.4,.45,.53);break;
      case 'gumdrop':
        ball([pink,teal,0x9c46d2][i],0,-.02,0,1.06,.7,1);
        cyl(cream,0,-.23,0,.96,.08,.92);ball(cream,-.17,.2,-.31,.15,.08,.11);break;
      case 'icicle':
        part('cone',i===1?0x3098dc:ice,0,0,0,w,h,l,Math.PI);
        part('cone',cream,0,.85,0,1,.82,.98,Math.PI);
        cyl(blue,0,1.14,0,.97,.16,.98);break;
      case 'curling':
        cyl(0x435877,0,-.09,0,1.49,.53,1.49);
        cyl(cream,0,-.02,0,1.52,.07,1.52);cyl(red,0,.18,0,1.15,.17,1.15);
        box(red,0,.32,0,.8,.14,.16);break;
      case 'laser':
        box(0xff1669,0,0,0,w,h,l);box(0xffe6f4,0,0,-.086,w,.051,.035);
        for(const x of [-1.94,1.94])box(violet,x,0,0,.17,.28,.3);break;
      case 'drone':
        ball(violet,0,0,0,1.35,.91,.89);disk(ink,0,0,-.41,.65,.13);
        disk(mint,0,0,-.49,.36,.065);disk(ink,0,0,-.54,.18,.06);
        for(const x of [-.78,.78]){
          box(ink,x,0,0,.54,.27,.54);cyl(mint,x,.17,0,.48,.09,.48);
        }break;
      case 'boom':
        box(cream,0,0,0,w,h,l);
        for(let x=-w*.5+.24;x<w*.5-.12;x+=.67)box(red,x,0,0,.31,h+.018,l+.018);
        disk(ink,-w*.5+.16,0,-.24,.45,.12);disk(gold,-w*.5+.16,0,-.315,.29,.04);break;
      case 'breaker':
        // A cross section curling back towards the racer. Crest and trough
        // move together as the physics body changes height.
        {
          const profile=[[-.50,-.49],[-.35,-.18],[-.09,.07],[.15,.04],
            [.29,-.13],[.28,-.35],[.39,-.42],[.46,-.25],[.38,.13],[-.5,.5]];
          const shades=[0x006698,0x008fb6,0x05bace,0x4fe9ec,0xbaffff,cream,cream,0x86edf2,teal];
          const point=(k,i)=>{
            const [y,z]=profile[i], wave=.088*Math.sin(k*.53)+.036*Math.cos(k*1.41);
            return [w*(k/30-.5),h*(y+(y+.5)*wave),l*(z+wave*.4)];
          };
          const pos=[];
          for(let i=0;i<profile.length-1;i++){
            pos.length=0;
            for(let k=0;k<30;k++){
              const a=point(k,i),b=point(k,i+1),c=point(k+1,i+1),d=point(k+1,i);
              pos.push(...a,...b,...c,...a,...c,...d);
            }
            const strip=new THREE.BufferGeometry();
            strip.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
            strip.computeVertexNormals();
            part(strip,shades[i],0,0,0,1,1,1);
          }
          for(let k=1;k<30;k+=2){
            const [x,y,z]=point(k,6);
            ball(cream,x,y-.03,z,.31,.122+.064*Math.sin(k),.15);
            if(k%3===0)ball(cream,x+.09,y+.14,z-.04,.085);
          }
        }
        break;
      case 'gear':
        disk(copper,0,0,0,1.68,.55);disk(ink,0,0,-.285,1.25,.04);disk(gold,0,0,-.325,.68,.11);
        for(let k=0;k<12;k++){
          const a=k*Math.PI/6;
          box(copper,.86*Math.cos(a),.86*Math.sin(a),0,.29,.26,.58,0,0,a);
          if(!(k%2))box(steel,.49*Math.cos(a),.49*Math.sin(a),-.32,.38,.12,.05,0,0,a);
        }break;
      case 'magnet':
        box(red,0,-.4,0,w,.5,.68);
        for(const x of [-.64,.64]){
          box(red,x,.04,0,.54,.94,.68);box(steel,x,.46,0,.55,.39,.69);
          box(x>0?blue:gold,x,.47,-.35,.38,.12,.06);
          if(x<0)box(gold,x,.47,-.35,.12,.33,.06);
        }break;
      case 'orbit':
        ball(i?0x388cdc:0xe98748,0,0,0,w);
        cyl(i?mint:cream,0,0,0,w+.012,.121,w+.012,0,0,.38);
        if(!i)part('ring',gold,0,0,0,1.73,1.73,.79,1.15,.18,.44);break;
      case 'gravity':
        ball(0x21143e,0,0,0,.95);part('ring',violet,0,0,0,1.13,1.13,1.13);
        part('ring',mint,0,0,0,1.43,1.43,.85,1.1);break;
      case 'girder':
        box(0x53647b,0,0,0,w,h,.32);
        for(const y of [-.235,.235])box(gold,0,y,0,w,.11,l);
        for(let k=-3;k<=3;k++)box(ink,k*.42,0,-.17,.18,.39,.04,0,0,-.56);
        break;
      case 'fan':
        box(ink,0,0,0,w,.34,l);
        for(const x of [-.83,.83]){
          cyl(steel,x,.185,0,1.49,.06,1.49);cyl(ink,x,.225,0,1.34,.029,1.34);
          cyl(gold,x,.27,0,.28,.067,.28);
        }break;
      case 'bamboo':
        axle(0x98b64e,0,0,0,w,.44);
        for(let k=-w/2+.1;k<w/2;k+=.85)axle(0x456637,k,0,0,.09,.48);
        axle(cream,-w*.5,0,0,.04,.45);axle(0x455536,-w*.5-.03,0,0,.035,.31);break;
      case 'shoji':
        box(0xffde9d,0,0,0,w,h,.14);
        for(let k=-2;k<=2;k++)box(wood,k*(w-.11)/4,0,0,.1,h,.25);
        for(let k=-2;k<=2;k++)box(wood,0,k*.47,0,w,.095,.25);
        box(red,(i?-1:1)*(w-.15)/2,0,0,.17,h,.26);break;
      case 'pour':
        cyl(orange,0,0,0,w,h,l);cyl(gold,0,0,-.32,.56,h,.53);
        cyl(cream,0,0,-.54,.13,h,.12);break;
      case 'flame':
        part('cone',orange,0,0,0,w,h,l);part('cone',gold,0,-h*.13,-.25,w*.6,h*.74,l*.6);
        part('cone',cream,0,-h*.26,-.41,w*.3,h*.48,l*.32);break;
      case 'cue':{
        // The entire maple shaft slides across the cushion. The collision
        // interval covers only its on-table length.
        const maple=new THREE.CylinderGeometry(.086,.14,3.24,16);
        part(maple,0xffcf84,1.84,0,0,1,1,1,0,0,half);maple.dispose();
        axle(cream,.14,0,0,.18,.186);axle(blue,.03,0,0,.064,.178);
        axle(wood,3.97,0,0,1.05,.29);axle(ink,4.84,0,0,.85,.295);
        for(const x of [3.5,3.61,4.32,4.45,5.18])axle(gold,x,0,0,.045,.30);
        break;
      }
      case 'stapler':
        box(red,0,0,0,w,h,l);box(0xa41f32,0,-.2,0,w,.12,l+.02);
        box(steel,-.22,-.315,0,w-.48,.16,.71);disk(steel,w*.5-.34,0,-.56,.28,.05);
        box(cream,-1.34,.04,-.55,.59,.068,.035);break;
      case 'pencil':
        part('hex',gold,0,0,0,.57,w*.74,.57,0,0,half);
        part('cone',0xffd694,-.424*w,0,0,.57,.53,.57,0,0,half);
        axle(ink,-w*.493,0,0,.14,.13);axle(steel,w*.38,0,0,.23,.59);
        axle(0xff6a86,w*.46,0,0,.33,.54);break;
      case 'lace':
        axle(cream,0,0,0,w,.2);
        for(let x=-w*.5+.09;x<w*.5;x+=.29)axle(red,x,0,0,.15,.22);
        break;
      case 'sole':
        box(ink,0,-.42,0,3.05,.32,1.32);box(cream,0,-.29,0,w,.21,l);
        box(blue,.64,.13,0,1.81,.9,1.25);ball(blue,-.64,-.025,0,1.87,.57,1.24);
        for(let k=-4;k<=4;k++)box(ink,k*.33,-.59,0,.19,.12,1.29);
        for(let k=0;k<4;k++)box(cream,k*.24-.42,.32+k*.08,0,.12,.1,1.21,.04,0,.12);
        box(gold,.84,.079,-.64,1,.22,.06,0,0,.35);break;
      case 'plow':
        box(0xe02c30,.21,-.08,0,1.78,.65,1.02);
        box(teal,.52,.39,0,.86,.54,.91);box(cream,.52,.65,0,1.02,.12,1.06);
        box(0x133551,.52,.38,-.47,.73,.39,.05);box(ice,.43,.4,-.5,.4,.28,.035);
        box(0x87c9dd,.78,.4,-.5,.17,.28,.035);
        box(ink,-.36,.19,-.4,.54,.11,.26);
        box(ink,.07,.34,0,.088,.41,.88);
        box(gold,.64,.76,0,.22,.19,.21);
        for(const offset of [-.43,-.21,.01])box(ink,offset,-.02,-.518,.08,.19,.037,0,0,.1);
        box(ink,-.82,-.18,0,.18,.81,1.25,0,0,.42);
        box(gold,-.86,-.18,0,.17,.7,1.27,0,0,.42);
        box(cream,-.99,-.52,0,.24,.16,1.29);break;
      case 'parcel':
        box(i?red:teal,0,-.04,0,1.05,1,1.05);box(i?0xff5353:0x239880,0,.32,0,w,.21,l);
        box(gold,0,-.03,0,.157,1.04,1.12);box(gold,0,-.03,0,1.12,1.04,.157);
        for(const x of [-.15,.15])part('ring',gold,x,.54,0,.37,.19,.54,0,0,x*2);
        break;
    }
  }

  function champion(world,b,i,{box,cyl,ball,disk,part}){
    const {w,h,l}=b,k=i?1:-1;
    const stripe=(c,y,t)=>box(c,0,y,0,w+.018,t,l+.018);
    switch(world){
      case 'coast':
        ball(red,.13*k,0,0,.99,1.15,1.02);
        for(const j of [-1,1]){
          ball(0xff5028,-.21*k,.32*j,0,.9,.49,.78);
          part('cone',cream,-.47*k,.17*j,0,.24,.27,.27,0,0,j*2.84);
        }
        disk(wood,.26*k,0,-.46,.38,.11);disk(gold,.26*k,0,-.52,.21,.05);break;
      case 'toy':
        ball(i?red:blue,0,0,0,w,h,l);ball(i?red:blue,-.52*k,-.21,-.25,.66,.69,.71);
        box(ink,0,.4,0,1,.32,.89);box(cream,0,.42,-.46,.72,.16,.06);break;
      case 'savanna':
        cyl(wood,0,.6,0,w,.68,l);cyl(gold,0,.32,0,w+.04,.17,l+.06);
        part('cone',cream,0,-.33,0,w,1.23,l,Math.PI);break;
      case 'candy':case 'copper':{
        const candy=world==='candy';
        disk(candy?cream:ink,0,0,0,w,l);
        for(let j=0;j<10;j++){
          const a=j*Math.PI/5;
          box(candy?red:copper,.48*Math.cos(a),.48*Math.sin(a),-l*.5,.53,.17,.085,0,0,a+.38);
        }
        part('ring',candy?pink:gold,0,0,-l*.5,w,w,.78);
        disk(candy?red:steel,0,0,-l*.5,.54,.14);disk(candy?cream:ink,0,0,-l*.5-.09,.25,.09);break;
      }
      case 'frost':
        part('rock',0xe3ffff,0,0,0,w,w,w);
        for(let j=-1;j<=1;j++)part('rock',ice,j*.42,j*.36,-.7+j*j*.19,.35,.42,.27);break;
      case 'neon':
        box(i===1?mint:ink,0,0,0,w,h,l);
        if(i===1)box(cream,0,0,-.21,w,.074,.04);
        else for(let j=-2;j<=2;j++)box(i?pink:mint,0,j*.33,-.21,.68,.13,.04,0,0,.22);break;
      case 'observatory':
        ball(i?0xeb8842:0x5078ce,0,0,0,w);
        for(const j of [-1,0,1])cyl(i?cream:ice,0,j*.26,0,w-.062*j*j,.096,w-.062*j*j);
        break;
      case 'rooftops':
        box(i?orange:blue,0,0,0,w,h,l);
        for(let j=-3;j<=3;j++)box(ink,j*.27,0,-l*.5,.061,h,.05);
        for(const j of [-1,1])stripe(ink,j*.66,.11);
        box(cream,.46,.18,-.8,.47,.28,.04);break;
      case 'zen':
        cyl(wood,0,0,0,.29,w,.29,0,0,half);
        ball(red,-k*.61,0,0,.64);ball(gold,k*.75,0,0,.34);break;
      case 'foundry':
        box(0x413d4d,0,0,0,w,h,l);
        for(const j of [-1,1])stripe(orange,j*.61,.16);
        for(let j=-3;j<=3;j++)box(gold,j*.44,0,-.75,.21,.86,.08,0,0,-.46);break;
      case 'desk':
        box(i===1?red:ink,0,0,0,w,h,l);stripe(steel,-.4,.16);
        box(cream,0,0,-.63,.68,.09,.05);
        for(const j of [-1,1])box(cream,-.21,j*.11,-.63,.32,.09,.05,0,0,-j*.78);break;
      case 'rack':
        cyl(cream,0,0,0,h,w,h,0,0,half);
        for(let j=-5;j<=5;j++)cyl(i?blue:red,j*.34,0,0,h+.02,.18,h+.02,0,0,half);break;
      case 'snowfall':
        ball(ink,0,-.49,0,.42);ball(gold,0,.16,0,1.07,1.09,1.07);
        part('cone',gold,0,-.13,0,w,.82,w);cyl(gold,0,-.37,0,w,.18,w);
        cyl(red,0,.02,0,1.07,.17,1.07);break;
    }
  }

  // Keep the mascot above jumping height. The trim shows the pass number.
  function crown(o,{box,part,disk,ball},a,b){
    const y=4.25;
    // Match each gantry to the object driving the collision below it.
    const world=o.boss;
    const round=['pool','observatory','candy','frost','zen','copper','snowfall'].includes(world);
    if(round){
      const hue={pool:ink,observatory:0x715bbb,candy:pink,frost:ice,zen:red,copper:copper,snowfall:cream}[world];
      disk(hue,0,y,0,2.12,.93);
      part('ring',world==='pool'?cream:b,0,y,-.48,2.2,2.2,.66);
    }else{
      box(ink,0,y,0,2.64,1.13,.85);
      box(a,0,y+.58,0,2.92,.21,1);
    }
    for(const k of [-1,1]){
      if(world==='neon'){
        box(mint,k*.55,y,-.47,.85,.18,.16,0,0,k*.24);
        box(pink,k*1.46,y+.15,0,.26,1.15,.55,0,0,-k*.36);
        continue;
      }
      disk(cream,k*.46,y,-.51,.76,.15);
      disk(ink,k*.45,y-.06,-.611,.39,.12);
      disk(cream,k*.45-.08,y+.013,-.68,.13,.04);
      box(world==='snowfall'?ink:a,k*.5,y+.33,-.72,.85,.15,.16,0,0,k*.29);
      switch(world){
        case 'coast':
          ball(red,k*1.54,y,0,.87,.92,.91);
          for(const j of [-1,1])ball(red,k*(1.54+.25*j),y+.43,0,.36,.67,.64);
          break;
        case 'pool':case 'candy':
          disk(world==='pool'?(k>0?gold:blue):cream,k*1.51,y+.08,0,.98,.62);
          disk(world==='pool'?cream:pink,k*1.51,y+.08,-.33,.48,.08);break;
        case 'rack':
          part('ring',red,k*.96,y+.92,0,1.98,1.04,1,0,0,k*.5);break;
        case 'savanna':
          disk(wood,k*1.43,y,0,1.24,.56);
          part('cone',cream,k*.94,y-.63,-.53,.32,.73,.34,Math.PI,0,k*.3);break;
        case 'snowfall':
          box(red,0,y+.86,0,2.11,.46,.92);
          ball(cream,k*1.11,y+.71,0,.41);break;
        case 'toy':
          disk(blue,k*1.52,y,0,.76,.62);disk(gold,k*1.52,y,-.35,.39,.12);break;
        case 'rooftops':
          box(gold,k*1.58,y,0,.53,.86,.65);
          for(let i=-1;i<2;i++)box(ink,k*1.58,y+i*.23,-.35,.53,.1,.08,0,0,k*.34);
          break;
        case 'copper':case 'foundry':
          for(let j=-2;j<=2;j++)box(world==='copper'?gold:orange,k*1.32,y+j*.29,0,.56,.135,.62);
          break;
        case 'desk':
          box(cream,k*1.6,y,0,.59,.92,.55);box(ink,k*1.6,y,-.31,.32,.09,.05);
          if(k>0)box(ink,k*1.6,y,-.31,.09,.32,.05);
          break;
        case 'frost':
          for(let j=0;j<3;j++)part('cone',ice,k*(1.1+.42*j),y+.22,0,.4,1.38-j*.24,.4,0,0,-k*.21);
          break;
        case 'zen':
          box(wood,k*1.22,y+.22,0,.17,1.92,.18,0,0,-k*.59);
          ball(gold,k*1.8,y+1.07,0,.46);break;
      }
    }
    if(world==='observatory')part('ring',gold,0,y,-.57,3.71,1.64,1.23,.14,0,.36);
    if(world==='snowfall')part('cone',orange,0,y-.28,-.94,.38,.75,.38,-half);
    if(world==='pool')for(const dy of [-.12,.12])part('ring',cream,0,y+.72+dy,-.59,.28,.28,.58);
    if(round || world==='rack')return;
    for(let j=-1;j<=1;j++){
      const tint=j<=o.round-1?gold:b;
      part('cone',tint,j*.78,y+.98,0,.77,.61,.76);
      ball(tint,j*.78,y+1.33,0,.21);
    }
  }

  function fixture(o,world,{box,part,cyl,disk,ball}){
    const w=o.width,k=o.kind,[a,b]=colors[world];
    // Painted lane markers under the machine. A split screen has no fixed bypass.
    if(k!=='shoji' && k!=='iris'){
      for(const z of [-5.3,-4.55,-3.8]){
        for(const sign of [-1,1])box(0x10b999,-w*.68+sign*.24,.021,z,.61,.038,.16,0,sign*.55);
      }
    }
    const post=(x,h,d,col)=>{
      box(ink,x,.3,0,d+.17,.64,d+.17);box(col,x,h*.5,0,d,h,d);
      box(cream,x,h-.29,0,d+.045,.18,d+.045);box(ink,x,h,0,d+.13,.14,d+.13);
    };
    const arch=(height,d,col)=>{
      for(const side of [-1,1])post(side*(w+.34),height,d,col);
      box(col,0,height,0,2*w+1.25,d,d);box(b,0,height+.5*d,0,2*w+1.43,.11,d+.1);
    };
    if(o.boss){
      arch(4.32,.37,a);
      crown(o,{box,part,disk,ball},a,b);
      for(const side of [-1,1])for(let j=0;j<=o.round;j++)
        box(gold,side*(w+.34),2+j*.52,-.22,.42,.24,.06);
      return;
    }
    if(k===WorldObstacles.specials[world]){
      // The green lamp stays on the bypass side. The amber one is over the
      // working rail, including mirrored sequences.
      for(const sign of [-1,1]){
        const x=sign*(w+.31);
        post(x,1.56,.23,a);
        disk(ink,x,1.43,-.15,.56,.19);
        disk(sign<0?mint:gold,x,1.43,-.26,.37,.05);
      }
      if(k==='press'||k==='cargo'){
        for(const sign of [-1,1])post(sign*(w+.35),4,.32,b);
        box(ink,0,4.12,0,w*2+1.13,.38,.41);
        if(k==='press')for(const x of [-.01,1.91])cyl(steel,x,3.02,0,.46,2.14,.46);
      }
      if(k==='hammer')disk(steel,w,.62,-.62,.9,.25);
      if(k==='keys'||k==='totem'||k==='pulse')box(ink,.94,.009,0,3.94,.02,k==='pulse'?3.26:2.38);
      if(k==='pinwheel')disk(gold,.96,1.79,.27,.31,.21);
      return;
    }
    switch(k){
      case 'crossfire':case 'iris':case 'rocker':case 'hurdles':
        for(const x of [-w-.21,w+.21])post(x,k==='iris'?1.85:1.2,.24,a);
        if(k==='rocker')disk(gold,.9,.96,-.26,.39,.13);
        if(k==='iris')box(ink,0,.012,0,2*w,.03,.5);
        break;
      case 'roadster':
        for(const sign of [-1,1]){
          post(sign*(w+.34),1.46,.24,red);
          for(let r=0;r<2;r++)for(let c=0;c<4;c++)
            box((r+c)%2?ink:cream,sign*(w+.23+c*.193),1.27+r*.2,-.22,.195,.2,.036);
        }
        break;
      case 'train':
        for(const z of [-.34,.34])box(steel,0,.024,z,w*2,.044,.09);
        for(const x of [-w-.4,w+.4]){
          post(x,2,.19,blue);
          for(const sign of [-1,1])box(red,x,1.76,-.22,1.29,.21,.08,0,0,.66*sign);
        }break;
      case 'domino':box(ink,1.85,.063,0,.65,.12,1.38);break;
      case 'idol':arch(4.38,.71,a);for(const x of [-.55,1.98])cyl(wood,x,3.17,0,.14,2.44,.14);break;
      case 'boulder':for(const x of [-w-.47,w+.47]){post(x,2.09,.8,a);disk(gold,x,1.28,-.43,.51,.1);}break;
      case 'taffy':case 'gumdrop':
        for(const x of [-w-.36,w+.36]){
          cyl(cream,x,1.2,0,.16,2.4,.16);disk(pink,x,2.38,0,1.47,.34);
          part('ring',cream,x,2.38,-.18,1.1,1.1,.47);disk(teal,x,2.38,-.2,.46,.08);
        }break;
      case 'icicle':arch(4.13,.53,blue);for(let i=-1;i<=1;i++)cyl(steel,.81+i*1.17,4.14,0,1.1,.46,1.11);break;
      case 'curling':case 'gravity':case 'parcel':
        for(let i=0;i<3;i++)cyl(i===1?cream:a,.66,.017+i*.013,0,3.95-i*1.29,.024,3.95-i*1.29);
        break;
      case 'laser':case 'drone':
        arch(3.55,.28,ink);
        for(const sign of [-1,1])box(mint,sign*(w+.34),1.81,-.17,.104,3.47,.08);
        if(k==='laser')for(const z of [-1.05,1.05])box(pink,.96,.035,z,4,.065,.09);
        break;
      case 'boom':post(w+.15,1.23,.57,teal);disk(gold,w,.5,-.35,.49,.13);
        for(const x of [-w-.54,w+.54]){
          cyl(wood,x,.65,0,.43,1.65,.43);cyl(cream,x,1.5,0,.51,.14,.51);
          ball(gold,x,1.73,0,.34);
        }break;
      case 'breaker':
        for(const x of [-w-.37,w+.37]){
          cyl(red,x,.7,0,.65,1.6,.65);cyl(cream,x,1,0,.68,.38,.68);
          part('cone',red,x,1.8,0,.68,.65,.68);
        }break;
      case 'gear':case 'magnet':
        for(const x of [-w-.45,w+.45]){
          cyl(copper,x,1.08,0,.57,2.4,.57);
          for(let i=0;i<5;i++)cyl(ink,x,.31+i*.414,0,.72,.125,.72);
          ball(gold,x,2.33,0,.45);
        }
        box(ink,.82,.022,0,3.88,.038,.45);break;
      case 'orbit':
        part('ring',gold,.73,1.81,.03,3.02,2.78,.35);break;
      case 'girder':arch(4.63,.32,gold);
        for(let i=-5;i<=5;i++)box(ink,i*.63,4.63,-.18,.24,.35,.04,0,0,.47);break;
      case 'fan':for(const x of [-w-.46,w+.46]){post(x,1.6,.57,steel);box(gold,x,1.72,0,.42,.18,.42);}break;
      case 'bamboo':case 'shoji':
        arch(3.65,.39,red);box(ink,0,3.95,0,2*w+1.87,.17,.66);
        box(red,0,3.14,0,2*w+.71,.16,.25);
        if(k==='bamboo')post(w-.1,1.21,.36,wood);
        for(const x of [-w+.5,w-.5]){ball(gold,x,2.71,0,.46,.64,.46);cyl(ink,x,3,0,.28,.13,.28);}
        break;
      case 'pour':arch(3.96,.68,ink);box(copper,.62,3.64,0,2.48,.67,1.32);
        box(orange,.62,3.37,0,2.32,.15,1.37);break;
      case 'flame':for(let i=-1;i<=1;i++){
        cyl(ink,.79+i*1.16,.045,1.24*i,1.29,.076,1.29);
        cyl(orange,.79+i*1.16,.088,1.24*i,1.08,.04,1.08);
      }break;
      case 'cue':case 'bank':for(const x of [-w-.48,w+.48]){
        if(k==='cue'&&x>0){
          part('ring',gold,w+.23,.53,0,.44,.44,.44,0,half);
          box(wood,x,.26,1,.88,.52,.88);box(blue,x,.76,1,.52,.48,.52);box(ice,x,1.01,1,.53,.06,.53);
          continue;
        }
        cyl(wood,x,.25,0,1.22,.55,1.22);cyl(gold,x,.54,0,1.16,.05,1.16);
        cyl(ink,x,.58,0,.99,.04,.99);
      }break;
      case 'glue':case 'syrup':{
        const paint=k==='glue'?0xfaf7e5:0x9e4215;
        const x=w+.52;
        box(wood,x,-.04,0,1.25,.18,1.56);
        cyl(paint,x,.95,0,1.09,1.79,1.09);
        ball(paint,x,1.78,0,1.08,.62,1.08);
        cyl(orange,x,2.09,0,.62,.25,.62);part('cone',orange,x,2.46,0,.42,.55,.42);
        cyl(blue,x,.95,0,1.11,.87,1.11);disk(cream,x,.95,-.559,.65,.03);
        part('cone',blue,x,1.01,-.586,.21,.3,.21);ball(blue,x,.889,-.585,.213);
        break;
      }
      case 'gong':
        for(const x of [-w-.1,w+.1])cyl(wood,x,1.99,0,.14,3.98,.14);
        box(red,0,4,0,2*w+.5,.25,.31);break;
      case 'stapler':box(steel,.72,.039,0,3.75,.076,1.03);box(ink,2.47,.24,0,.51,.49,1.14);break;
      case 'pencil':for(const x of [-w-.33,w+.33]){box(red,x,.36,0,1,.74,1.29);box(cream,x,.42,0,1.03,.22,1.31);}break;
      case 'lace':for(const x of [-1.09,w+.08])part('ring',steel,x,1.17,0,.55,2.38,2.38,0,half);
        break;
      case 'sole':for(let j=-4;j<=4;j++)box(ink,.92+j*.34,.021,0,.16,.037,1.22);break;
      case 'plow':
        for(const x of [-w-.56,w+.56]){
          post(x,1.72,.34,red);ball(gold,x,1.98,0,.64);part('cone',cream,x,2.45,0,.88,.55,.88);
        }break;
    }
  }

  // Mid-distance silhouettes sit between the rail and the skyline. All copies
  // of a landmark share a single draw call, even on the longest cup routes.
  function landmarks(tr,parent,low,model){
    const template=model(new THREE.Group(),({part,box,cyl,ball,disk})=>{
      switch(tr.world){
        case 'savanna':
          box(0x69735b,0,-2,0,2.1,10,1.9);
          for(const y of [.12,2.8])box(0x3c664c,0,y,0,2.44,.52,2.2);
          for(const side of [-1,1]){
            box(ink,side*.54,1.91,-.97,.75,.48,.12,0,0,.24*side);
            disk(gold,side*.55,1.9,-1.03,.22,.11);
            part('rock',0x448748,side*.73,3.55,0,2.1,1.39,1.82);
          }
          box(0xcaaa68,0,1.52,-1.16,.41,1.01,.44);
          break;
        case 'candy':
          for(let i=0;i<3;i++){
            const x=(i-1)*1.12,h=i===1?4.7:2.6;
            cyl(cream,x,-1,0,1.16,2*h+2,1.16);
            for(let y=-2;y<h;y+=1) cyl([pink,teal,violet][i],x,y,0,1.18,.5,1.18);
            ball(cream,x,h,0,1.16);ball(red,x,h+.58,0,.64);
          }break;
        case 'frost':
          for(let i=-1;i<=1;i++){
            const h=i?2.45:5.2,x=1.2*i;
            part('hex',i?0x277cb9:ice,x,-2,0,1.57,4+h*2,1.71);
            part('cone',i?ice:cream,x,h+.8,0,1.55,1.61,1.66);
          }break;
        case 'neon':
          box(ink,0,-1,0,1.33,12,.91);
          for(let i=0;i<6;i++)box(i<3?mint:pink,0,i*.8,-.52,1.06,.24,.14,0,0,-.3);
          part('ring',violet,0,5.2,0,2.94,2.94,2.94);
          break;
        case 'copper':
          cyl(copper,0,-2,0,1.84,10,1.84);
          for(const y of [-.6,.3,2.83])cyl(ink,0,y,0,2.04,.21,2.04);
          disk(ink,0,1.6,-.93,2.23,.52);disk(cream,0,1.6,-1.22,1.92,.1);
          box(red,.23,1.82,-1.32,.11,.84,.12,0,0,-.77);disk(ink,0,1.6,-1.39,.31,.1);
          cyl(teal,0,3.61,0,.61,1.2,.61);cyl(gold,0,4.2,0,1.09,.18,1.09);
          break;
        case 'observatory':
          cyl(gold,0,-2,0,.22,7.2,.22);
          for(const angle of [0,1.11])part('ring',gold,0,3,0,4.2,4.2,1.14,angle,.21,.33);
          ball(blue,0,3,0,1.81);ball(cream,1.78,3.7,0,.48);break;
        case 'rooftops':
          box(0x623938,0,-4,0,3.55,7,3.55);
          for(const side of [-1,1])box(ink,side*.86,.31,0,.23,1.8,.23);
          cyl(0x965437,0,2.2,0,2.85,2.44,2.85);
          for(const y of [1.32,2.99])cyl(ink,0,y,0,2.93,.16,2.93);
          part('cone',0x394159,0,4,0,3.28,1.27,3.28);break;
        case 'zen':
          box(wood,0,-2,0,.5,9,.5);
          box(ink,0,2.71,0,1.44,.29,1.44);
          cyl(0xffb449,0,1.84,0,1.33,1.65,1.33);
          for(const x of [-.49,.49])box(red,x,1.85,-.46,.12,1.88,.12);
          box(ink,0,1.02,0,1.49,.17,1.49);
          part('cone',0x343448,0,3.18,0,2.47,.84,2.47);ball(gold,0,3.62,0,.34);break;
        case 'foundry':
          for(let i=-1;i<=1;i++){
            const h=i?1.5:3.26;
            part('hex',0x433945,1.1*i,-2,0,1.37,2*h+4,1.39);
            for(const y of [h-1.6,h-.95,h-.3])part('hex',orange,1.1*i,y,0,1.41,.2,1.43);
            part('hex',gold,1.1*i,h,0,1,.05,1);
          }break;
      }
    });
    if(!template)return;
    const dummy=new THREE.Object3D(),poses=[];
    // Frame the exits of major sequences and leave open skyline in
    // between. An outside landmark also previews the next turn.
    const stations=(tr.machines||[]).filter(o=>o.boss || o.kind===WorldObstacles.specials[tr.world]);
    const placements=stations.map(o=>[o.s+9,-o.side,1.07]);
    for(let s=20,i=0;s<tr.finishS;s+=low?41:32,i++){
      if(placements.some(([at])=>Math.abs(at-s)<20))continue;
      const bend=tr.get(s+5,{}).h-tr.get(s-6,{}).h;
      placements.push([s,Math.abs(bend)>.05?Math.sign(bend):i%2?1:-1,.75+.08*(i%4)]);
    }
    for(const [s,side,scale] of placements){
      const a=tr.get(s,{}),d=side*(a.hw+4.4+(s%4)*.49);
      const x=a.x-d*Math.cos(a.h),z=a.z+d*Math.sin(a.h);
      if(!a.floor || !tr.clearView(x,z,2.3))continue;
      dummy.position.set(x,a.y-.41,z);dummy.rotation.y=a.h+side*.37;
      dummy.scale.setScalar(scale);dummy.updateMatrix();
      poses.push(dummy.matrix.clone());
    }
    const mesh=new THREE.InstancedMesh(template.geometry,template.material,poses.length);
    poses.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.frustumCulled=false;mesh.receiveShadow=true;parent.add(mesh);
  }

  function billiardBall(base,b,number,low,materials){
    let mat=materials.get(number);
    const owner=!mat;
    if(owner){
      const face=document.createElement('canvas');face.width=512;face.height=256;
      const g=face.getContext('2d');
      const color={1:'#ffc21f',2:'#1753ca',3:'#ec281f',8:'#10101a',10:'#1655ad',13:'#fa6b13'}[number];
      g.fillStyle=number>8?'#fff9e6':color;g.fillRect(0,0,512,256);
      if(number>8){g.fillStyle=color;g.fillRect(0,76,512,104);}
      g.textAlign='center';g.textBaseline='middle';g.font='900 42px sans-serif';
      for(const x of [128,384]){
        g.fillStyle='#fffbed';g.beginPath();g.arc(x,128,33,0,7);g.fill();
        g.fillStyle='#10121e';g.fillText(String(number),x,129);
      }
      const map=new THREE.CanvasTexture(face);map.encoding=THREE.sRGBEncoding;
      mat=new THREE.MeshStandardMaterial({map,roughness:.16,metalness:.025,envMapIntensity:1.28});
      materials.set(number,mat);
    }
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(b.r,low?16:32,low?12:22),mat);
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.userData.ownMat=owner;
    // Correct the reflected UVs of mirrored assemblies.
    const uv=mesh.geometry.attributes.uv;
    if(base.scale.x<0)for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
    base.add(mesh);
    return mesh;
  }
  function build(tr,parent,low,deck){
    const {model}=kit(low,true);
    landmarks(tr,parent,low,model);
    if(tr.split)SplitModels.build(tr,parent,kit(low,true).model,low,deck);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32);
    g.addColorStop(0,'rgba(9,12,24,.58)');g.addColorStop(.54,'rgba(13,15,30,.32)');g.addColorStop(1,'rgba(13,15,30,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    const shadow=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),depthWrite:false,transparent:true});
    const shadowGeo=new THREE.PlaneGeometry(1,1),balls=new Map();
    for(const o of tr.machines){
      const at=tr.get(o.s,{}),base=o.base=new THREE.Group();
      base.position.set(at.x,at.y,at.z);
      base.rotation.set(Math.atan(at.slope),at.h,0,'YXZ');
      base.scale.x=-o.side;
      parent.add(base);
      o.fixture=model(base,d=>fixture(o,tr.world,d),false);
      o.parts=WorldObstacles.bodies(o,0).map((b,i)=>{
        const number=o.breakShot?[1,3,10,8,2,13,0][i]:o.kind==='rackshot'?[3,8,10][i]:o.kind==='bank'?13:o.boss==='pool'?[1,8,2][i]:0;
        const mesh=number?billiardBall(base,b,number,low,balls):model(base,d=>b.shaft?sculpt('cue',b,i,d,gold):o.boss?champion(o.boss,b,i,d):sculpt(o.kind,b,i,d,colors[tr.world][0]));
        const shade=new THREE.Mesh(shadowGeo,shadow);
        shade.rotation.x=-half;base.add(shade);
        if(o.kind==='roadster'||o.kind==='plow'){
          const car=o.kind==='roadster',r=car?.27:.28;
          o.tires=[-1,1].map(sign=>{
            const tire=model(mesh,({disk,box})=>{
              disk(0x0e1015,0,0,0,r*2,1.078);
              disk(steel,0,0,-.54,r*1.48,.042);
              disk(ink,0,0,-.566,r*1.14,.023);
              for(let j=0;j<4;j++)box(cream,0,0,-.585,r*1.29,.037,.023,0,0,j*.7854);
              disk(car?red:gold,0,0,-.6,.111,.052);
            });
            tire.position.set(car?sign*.829:.204+sign*.597,car?-.19:-.37,0);
            return tire;
          });
        }
        if(o.kind==='fan'||o.kind==='drone'){
          const fan=o.kind==='fan';
          o.rotors=[-1,1].map(side=>{
            const rotor=model(mesh,({box})=>{
              for(let k=0;k<3;k++)box(fan?ice:mint,0,0,0,fan?1.27:.66,.042,.118,0,k*Math.PI/3);
            },false);
            rotor.position.set(side*(fan ? .83 : .78),.258,0);
            return rotor;
          });
        }
        return {mesh,shade,initial:b};
      });
      if(o.kind==='girder'||o.kind==='cargo'){
        o.cables=[-1,1].map(()=>model(base,({cyl})=>cyl(ink,0,0,0,.052,1,.052),false));
      }
    }
    // One owner per shared material. Track teardown also disposes the canvas.
    const first=tr.machines[0].parts[0];
    tr.machines[0].fixture.userData.ownMat=first.shade.userData.ownMat=true;
    animate(tr.machines,0,tr.startS,low);
  }

  function animate(list,t,s,low){
    for(const o of list){
      const dist=o.s-s;
      // Remove passed gates before the chase camera slips behind them.
      // Cull individual bodies once their rear face is behind the racer.
      // The other half of a pair can still be ahead.
      o.base.visible=dist > -4.3 && dist<(low?68:104);
      if(!o.base.visible)continue;
      o.fixture.visible=dist>-.85;
      if(o.cables)for(const cable of o.cables)cable.visible=dist>-.85;
      const poses=WorldObstacles.bodies(o,t);
      for(const [i,b] of poses.entries()){
        const {mesh,shade,initial}=o.parts[i];
        mesh.visible=shade.visible=b.h>.04 && dist+b.z+b.l*.5>-.48;
        if(!mesh.visible)continue;
        mesh.position.set(b.x,b.y,b.z);
        mesh.scale.set(b.w/initial.w,b.h/initial.h,b.l/initial.l);
        mesh.rotation.set(0,0,b.a);
        if(o.kind==='cue'||b.shaft){
          mesh.scale.x=1;
          mesh.position.x=b.x-b.w*.5;
        }
        if(o.tires)for(const tire of o.tires)tire.rotation.z=o.kind==='plow'?-b.x/.28:b.spin;
        if(['barrel','spool','log'].includes(o.kind))mesh.rotation.x=b.spin;
        if(o.kind==='crossfire'||o.kind==='gear'||o.kind==='bank'||o.kind==='gravity')mesh.rotation.z=b.spin;
        if(o.kind==='bank')mesh.rotation.x=b.z/b.r;
        if(o.kind==='rackshot')mesh.rotation.z=-(b.x-.97)/b.r;
        if(b.wheel)mesh.rotation.z=b.spin;
        if(o.boss==='frost'||o.boss==='pool')mesh.rotation.x=b.spin;
        if(o.breakShot&&!b.shaft)mesh.rotation.z=-b.x/b.r;
        if(o.kind==='boulder'||o.kind==='pencil'||o.kind==='rackshot'||o.kind==='brush')mesh.rotation.x=b.spin;
        if(o.kind==='curling'||o.kind==='orbit'||o.kind==='comet')mesh.rotation.y=b.spin;
        if(o.rotors)for(const [j,rotor] of o.rotors.entries())rotor.rotation.y=j?b.spin:-b.spin;
        shade.position.set(b.x,.055,b.z);
        const k=1/(1+Math.max(0,b.y-b.h/2)*.26);
        shade.scale.set((b.w*Math.abs(Math.cos(b.a))+b.h*Math.abs(Math.sin(b.a))+.46)*k,(b.l+.76)*k,1);
        if(o.cables)for(const [j,cable] of o.cables.entries()){
          const cargo=o.kind==='cargo',top=cargo?4.12:4.63;
          const dx=(j===0?-1:1)*(cargo?.62:1.27), y=b.y+dx*Math.sin(b.a);
          cable.position.set(b.x+dx*Math.cos(b.a),(top+y)*.5,0);
          cable.scale.y=top-y;
        }
      }
    }
  }
  return {build,animate,kit};
})();
