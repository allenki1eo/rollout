// Batch static trim. Only the six drop panels or the moving bodies animate.
// Positive local X points to the side at risk, local Z is down the hill.
const MayhemModels=(()=>{
  const ink=0x102338,brass=0xffbc36,white=0xfff6e2,foam=0xb7ffff,mint=0x31ebbd,red=0xff4934;
  function bridge(o,model){
    const w=o.width,ice=o.label==='Thin ice';
    const board=ice?0x9bdcf5:0xb97447,edge=ice?0x25769f:0x6d3c29;
    model(o.root,({box,cyl})=>{
      for(let i=0;i<36;i++){
        box(i%2?board:ice?0xb9ebff:0xc98353,-w/2,-.16,i+.5,w,.32,.978);
        if(i<3||i>=33)box(board,w/2,-.16,i+.5,w,.32,.978);
      }
      for(const k of [-1,1]){
        box(ink,k*(w+.09),.13,18,.21,.49,36);
        box(k>0?brass:mint,k*(w+.09),.39,18,.23,.058,36);
        for(let j=0;j<=6;j++){
          const z=3+j*5;
          cyl(edge,k*(w+.25),-1.05,z,.44,3.5,.44);
          cyl(white,k*(w+.25),.62,z,.49,.16,.49);
        }
      }
      for(let j=0;j<6;j++){
        for(const k of [-1,1])box(mint,-w*.69+.28*k,.026,4+j*5,.72,.04,.14,0,k*.57);
        box(ink,-.074,.02,5.5+j*5,.13,.03,4.97);
      }
    },false);
    for(const tile of o.tiles){
      tile.panel=model(o.root,({box,disk})=>{
        for(let i=-2;i<=2;i++){
          box(ice?(i%2?0x6ec6f3:0x81d7ff):(i%2?0xb7602f:0xcf7130),0,-.17,i,w-.045,.33,.962);
          for(const k of [-1,1])box(edge,k*(w*.5-.24),.009,i,.085,.018,.11);
        }
        for(let j=0;j<6;j++)box(ink,-1.43+j*.55,.018,-2.22,.26,.022,.52,0,-.54);
        for(let j=0;j<4;j++)box(ice?white:edge,-.89+j*.47,.022,.12+(j%2)*.09,.66,.018,.074,0,j%2?.66:-.66);
        for(const k of [-1,1])box(brass,0,.015,k*2.45,w-.04,.024,.065);
      },false);
      tile.panel.position.set(w/2,0,tile.s-o.s0+2.5);
      tile.lamp=model(o.root,({box})=>box(red,w/2,.05,tile.s-o.s0+2.5,w-.11,.058,.24),false);
    }
  }
  function storm(o,model,low){
    const w=o.width;
    const paint={desk:0x452083,pool:0x178cc2,candy:0xf64280,zen:0x339890,neon:0xe533ae,
      rooftops:0xbbdce3,observatory:0xb057f2,copper:0xff8020}[o.world];
    o.props=[];
    for(let i=0;i<Mayhem.count(o);i++){
      const b=Mayhem.debris(o,0,i);
      const obj=model(o.root,({box,part,cyl,ball})=>{
        if(!o.family){
          box(paint||0x0485b2,.39,0,0,.78,.78,1.18);
          box(0x36cddd,.64,.62,0,.72,.34,1.16);
          for(let j=0;j<10;j++){
            const p=j/10;
            ball(foam,p+.045,.82+.07*Math.sin(j*4),-.22,.15,.27,1.12);
            if(!low)ball(white,p+.08,1.08+(j%3)*.11,-.43,.039,.1,.11);
          }
        }else if(o.family===1){
          const color=['rack','toy'].includes(o.world)?[0xfcb824,0x2877d1,0xf84a2a][i%3]:
            o.world==='savanna'?0x79543e:0xb4dbea;
          part('rock',color,0,0,0,2,2,2);
          for(const k of [-1,1])part('rock',o.world==='savanna'?0x9e7750:white,k*.35,.56,-.38,.94,.78,.86);
        }else{
          part('cone',paint||0xff4e14,0,.5,0,1.88,1,1.88);
          part('cone',o.world==='rooftops'?white:brass,0,.34,-.33,1.41,.71,1.37);
          for(const k of [-1,1])ball(white,k*.39,.81,-.25,.12,.1,.12);
        }
      },false);
      let spot;
      if(o.family)spot=model(o.root,({part,cyl})=>{
        if(o.family===1)cyl(ink,0,.038,0,b.r*1.5,.04,b.r*1.5);
        else{
          cyl(ink,0,.047,0,2.1,.074,2.1);
          part('ring',red,0,.09,0,1.93,1.93,.44,Math.PI/2);
          cyl(brass,0,.084,0,1.28,.035,1.28);
        }
      },false);
      o.props.push({obj,spot});
    }
    model(o.root,({box})=>{
      for(let j=0;j<11;j++){
        for(const k of [-1,1])box(mint,-.74*w+k*.28,.045,2+j*5,.69,.046,.17,0,k*.55);
      }
      for(let j=0;j<Mayhem.count(o);j++){
        const z=Mayhem.debris(o,0,j).z;
        box(ink,w+.22,1,z,.2,2,.33);
        for(let i=0;i<3;i++)box(i===1?white:red,w+.21,1.25+i*.25,z,.28,.21,.42);
      }
    },false);
  }
  function gravity(o,tr,parent){
    const xyz=[],rgb=[],faces=[],v=new THREE.Vector3(),color=new THREE.Color();
    const pts=[];
    for(let j=0;j<=264;j++){
      const s=o.s0+j*.5,a=tr.get(s,{});
      pts.push([a,Mayhem.frame(o,s,a.h,tr.flatLoop)]);
    }
    function band(j,x,y,d,h,c,x2=x,d2=d){
      const n=xyz.length/3;
      color.setHex(c).convertSRGBToLinear();
      for(const [k,l,u] of [[j,x,d],[j+1,x2,d2]]){
        for(const [side,lift] of [[l,y],[u,h]]){
          Mayhem.point(...pts[k],side,lift,v);
          xyz.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b);
        }
      }
      faces.push(n,n+1,n+2,n+1,n+3,n+2);
    }
    const w=o.width;
    for(let i=0;i<264;i++){
      const t=i*.5;
      band(i,-w,0,w,0,i%12===0?0x415375:0x283955);
      for(const k of [-1,1]){
        band(i,k*w,0,k*w,.48,ink);
        band(i,k*w,.48,k*(w+.21),.48,i%6<4?0x5ddcff:white);
        band(i,k*(w-.19),.011,k*(w-.04),.011,0x41c9fb);
        if(i%8<5)band(i,k*2.6,.012,k*2.65,.012,0x93b6ca);
      }
      for(let j=0;j<3;j++){
        const center=34+j*32,z=t-center,d=1.33*o.side*(j===1?-1:1);
        if(z< -2 || z>=2)continue;
        band(i,d-.96,.028,d+.96,.028,0x008fe8);
        const a=i%3;
        if(a!==2)for(const k of [-1,1]){
          const x=d+k*(.82-.4*a);
          band(i,x,.053,x-.28*k,.053,foam,x-.4*k,x-.68*k);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.setIndex(faces);
    o.road=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    o.road.userData.ownMat=true;parent.add(o.road);
    // Hoops are centred on the corkscrew axis, well outside the camera.
    const ring=new THREE.TorusGeometry(6.95,.118,5,42);
    const mat=new THREE.MeshBasicMaterial({color:0x49cbfa});
    for(let j=0;j<8;j++){
      const hoop=new THREE.Mesh(ring,mat);
      const a=tr.get(o.s0+10+j*16,{});
      hoop.position.set(a.x,a.y+4.8,a.z);hoop.rotation.y=a.h;
      o.root.add(hoop);hoop.userData.ownMat=j===0;
    }
  }
  function build(tr,parent,low,flat){
    tr.flatLoop=flat;
    const {model}=WorldModels.kit(low,true);
    for(const o of tr.events){
      const a=tr.get(o.s0,{});
      o.root=new THREE.Group();parent.add(o.root);
      if(o.type===2){gravity(o,tr,parent);continue;}
      o.root.position.set(a.x,a.y,a.z);o.root.rotation.y=a.h;o.root.scale.x=-o.side;
      // Follow the grade without shrinking horizontal distances.
      o.root.matrixAutoUpdate=false;
      o.root.updateMatrix();o.root.matrix.elements[9]=-.1;
      if(!o.type)bridge(o,model);else storm(o,model,low);
    }
    let first;
    for(const o of tr.events)o.root.traverse(obj=>{if(!first && obj.material?.isMeshStandardMaterial)first=obj;});
    if(first)first.userData.ownMat=true;
  }
  function animate(tr,t,s){
    for(const o of tr.events){
      o.root.visible=s>=o.s0-108 && s<o.s1+14;
      if(o.road)o.road.visible=o.root.visible;
      if(!o.root.visible)continue;
      if(o.type===0)for(const tile of o.tiles){
        const age=Mayhem.age(tile,t),drop=Math.min(1,Math.max(0,(age-.62)/.57),Math.max(0,(3.55-age)/.48));
        tile.panel.position.y=-6*drop*drop;
        tile.panel.rotation.x=drop*1.19;
        tile.lamp.visible=age>=0 && age<.62;
      }
      if(o.type!==1)continue;
      o.props.forEach(({obj,spot},i)=>{
        const b=Mayhem.debris(o,t,i),visible=o.s0+b.z>s-1;
        obj.visible=visible;
        if(spot){spot.position.set(b.x,0,b.z);spot.visible=visible;}
        if(!visible)return;
        if(o.family===0){
          obj.position.set(b.x,0,b.z);obj.scale.set(o.width+.19-b.x,b.h,1);
        }else if(o.family===1){
          obj.position.set(b.x,b.y,b.z);obj.rotation.z=-b.x/b.r;obj.scale.setScalar(b.r);
        }else{
          obj.position.set(b.x,0,b.z);obj.visible=b.h>.07;
          obj.scale.set(1,b.h,1);spot.scale.setScalar(b.warning?1.17:1);
        }
      });
    }
  }
  return {build,animate};
})();
