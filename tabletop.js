// Original miniature sets. Keep all props beyond the cushions and batch by shape.
const Tabletop = (() => {
  function surface(id,texture){
    return texture(512,512,(g,w,h)=>{
      let seed=123;
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      g.fillStyle={pool:'#14845e',desk:'#fff0cc',rack:'#394360'}[id];
      g.fillRect(0,0,w,h);
      if(id==='desk'){
        g.fillStyle='#82adbd';
        for(let y=16;y<h;y+=32) g.fillRect(0,y,w,1.3);
        g.fillStyle='#d87563';g.fillRect(47,0,2,h);
        for(let y=32;y<h;y+=64){
          g.fillStyle='#bead91';g.beginPath();g.arc(20,y,6,0,7);g.fill();
          g.fillStyle='#594d45';g.fillRect(0,y-3,23,6);
        }
      } else if(id==='rack'){
        g.strokeStyle='#4b5472';g.lineWidth=4;
        for(let y=-32;y<h;y+=32){
          for(let x=0;x<w;x+=64){
            g.beginPath();g.moveTo(x,y);g.lineTo(x+32,y+18);g.lineTo(x+64,y);g.stroke();
          }
        }
      }
      for(let i=0;i<32000;i++){
        g.fillStyle=rnd()<.5?'rgba(0,0,0,.065)':'rgba(255,255,255,.085)';
        g.fillRect(rnd()*w,rnd()*h,1,1+rnd()*2);
      }
      if(id!=='desk'){
        g.fillStyle=id==='rack'?'#ffdebc':'#edda8e';
        for(const x of [18,491]){
          if(id==='rack') for(let y=0;y<512;y+=16)g.fillRect(x,y,3,10);
          else g.fillRect(x,0,2,h);
        }
      }
    },true);
  }
  function surround(mesh,tr,a,b,strip,edge,mat,material){
    const id=tr.world;
    const finish=(name,color)=>material(id+name,color,{side:THREE.DoubleSide,roughness:.56});
    const trim=finish('trim',{pool:0xd9ae5b,desk:0xffbd32,rack:0xffe6c6}[id]);
    const surface=finish('shelf',{pool:0x096544,desk:0xb17249,rack:0xc48350}[id]);
    for(const sign of [-1,1]){
      const line=(d,y)=>i=>edge(tr,i,sign*(tr.HW[i]+d),y);
      const band=(d1,y1,d2,y2,material,cast=false)=>mesh(strip(a,b,line(d1,y1),line(d2,y2),{uv:i=>i/8}),material,cast);
      const pool=id==='pool',cap=pool?finish('walnut',0x6a341d):mat.rail;
      band(0,-.55,0,.38,pool?finish('rubber',0x07523a):mat.rail,true);
      band(0,.38,.07,.45,trim);
      band(.07,.45,.48,.45,cap);
      if(pool)band(.48,.45,.48,.4,trim);
      band(.48,pool?.4:.45,.48,-.55,mat.under);
      band(.48,-.48,10,-.48,surface);
      band(10,-.48,10,9,mat.under);
      band(9.92,7.6,9.92,7.77,trim);
    }
  }

  function dress(group,tr,low,lin,bevel){
    const id=tr.world;
    const shapes={
      box:new THREE.BoxGeometry(1,1,1), soft:bevel(1,1,1,.08),
      lens:new THREE.SphereGeometry(1,low?12:20,low?8:14),
      tube:new THREE.CylinderGeometry(1,1,1,low?12:20),
      cone:new THREE.CylinderGeometry(.42,1,1,16),
      ring:new THREE.TorusGeometry(1,.17,6,18)
    };
    const batches = new Map(), frame = new THREE.Object3D(), part = new THREE.Object3D();
    function add(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      part.position.set(x,y,z);part.scale.set(w,h,d);
      part.rotation.set(rx,ry,rz,'YXZ');part.updateMatrix();
      if(!batches.has(shape)) batches.set(shape,[]);
      batches.get(shape).push([new THREE.Matrix4().multiplyMatrices(frame.matrix,part.matrix),lin(c)]);
    }
    const cream=0xffefcf,black=0x17192b,gold=0xd79836,red=0xe03c27;
    function pool(n){
      const palette=[0x12141f,0xf5b925,0x2970c6,0xdf3e32,0x703690,0xea7830];
      const number=[8,1,2,3,4,5][n%6];
      const r=1.73;
      add('tube',0x073929,0,.025,0,1.38,.05,1.38);
      add('lens',palette[n%6],0,r,0,r,r,r);
      add('lens',cream,0,r+.18,-1.62,.76,.76,.18);
      // Recessed seven-segment face on the glossy number spot.
      const segments=['abcdefg','bc','abdeg','abcdg','bcfg','acdfg'][number===8?0:number];
      for(const [key,x,y] of [['a',0,.39],['b',.23,.2],['c',.23,-.2],['d',0,-.39],['e',-.23,-.2],['f',-.23,.2],['g',0,0]]){
        if(segments.includes(key)) add('box',black,-x,r+.18+y,-1.798,x?.105:.54,x?.41:.1,.02);
      }
      add('soft',0x3369a0,1.87,.42,-1.9,.85,.85,.85,0,.24);
      add('tube',0xa9dce1,1.87,.85,-1.9,.23,.02,.23);
      if(n%2===0){
        add('tube',gold,0,7,0,.065,4,.065);
        add('cone',0x14745a,0,5.15,0,1.97,1.22,1.97);
        add('tube',gold,0,4.57,0,2,.14,2);
        add('tube',0xfff1af,0,4.48,0,1.91,.08,1.91);
      }else{
        add('tube',0xd6ac78,2.4,.69,0,.17,9,.17,1.43);
        add('tube',0x393038,2.4,1.27,4.27,.185,.6,.185,1.43);
      }
    }
    function desk(n){
      const body=[0x2d7891,0x9b3632,0xf2bc42][n%3];
      if(n%3===0){
        add('tube',body,0,1.85,0,1.68,3.7,1.68);
        add('tube',cream,0,3.72,0,1.7,.1,1.7);
        add('tube',0x39211b,0,3.78,0,1.52,.04,1.52);
        add('ring',body,1.67,1.98,0,1.02,1.17,1.24);
        add('box',cream,0,1.8,-1.68,.78,.28,.05);
        add('box',cream,0,1.8,-1.68,.28,.78,.05);
      }else if(n%3===1){
        add('tube',0x273b54,0,1.58,0,1.41,3.16,1.41);
        add('tube',gold,0,3.12,0,1.44,.14,1.44);
        for(let k=-1;k<=1;k++){
          add('tube',[red,0xeba921,0x4ab48e][k+1],k*.71,3.73,k*.32,.24,5.2,.24,0,0,-k*.19);
          add('cone',0xfed4a1,k*1.25,6.53,k*.32,.246,.61,.246,0,0,-k*.19);
          add('cone',black,k*1.33,6.89,k*.32,.11,.21,.11,0,0,-k*.19);
        }
      }else{
        for(let i=0;i<3;i++){
          add('soft',[red,0x32797c,0x242e50][i],0,.46+.93*i,0,4.46,.92,6,0,.12*i);
          add('box',cream,0,.46+.93*i,0,4.32,.68,6.03,0,.12*i);
        }
        add('soft',0xffcf4e,0,3.1,0,2.6,.6,2.6,0,.31);
      }
      add('tube',0xf4af23,0,.19,-4,.2,4.6,.2,0,.23,1.57);
      add('tube',0xe48785,2.32,.19,-4.54,.21,.5,.21,0,.23,1.57);
      add('cone',cream,-2.5,.19,-3.42,.206,.65,.206,0,.23,1.57);
      if(!low) for(let k=-1;k<=1;k++) add('soft',0xd2e5e6,k*1.32,.45,5,1.2,.84,1.2);
    }
    function rack(n){
      // High-top shoe, tongue, lacing and layered outsole. Toe points downtrack.
      const fabric=[0xbd342a,0x157e7e,0x364987,0xc17b18][n%4];
      add('soft',black,0,.21,0,3.6,.4,7.8);
      add('soft',cream,0,.59,0,3.72,.65,7.98);
      add('soft',fabric,0,1.37,.1,3.51,1.43,7.56);
      add('lens',cream,0,1.12,-2.69,1.77,.93,1.38);
      add('soft',fabric,0,2.64,2,3.44,2.81,3.54);
      add('soft',black,0,4,2.05,2.82,.38,2.74);
      add('soft',0x282842,0,2.79,-.12,1.72,.41,4.65,-.66);
      for(let j=0;j<5;j++){
        const z=-1.85+j*.67;
        add('soft',cream,0,1.87+j*.53,z,2.43,.155,.21,-.66,j%2?.13:-.13);
      }
      for(const sign of [-1,1]){
        add('box',cream,sign*1.754,1.72,.36,.08,.51,3.18,-.34);
        add('tube',cream,sign*1.73,2.97,2.21,.57,.11,.57,0,0,1.57);
        add('tube',fabric,sign*1.8,2.97,2.21,.33,.06,.33,0,0,1.57);
      }
      add('box',0x472e29,0,6.4,0,8.48,.46,15);
      add('box',0x9b6845,0,6.41,-7.51,8.49,.47,.12);
      add('box',black,3.88,3.2,0,.36,6.4,.36);
    }
    // Inlaid diamond sights on the walnut cushions, batched with the table props.
    if(id==='pool')for(let s=5;s<tr.endS-5;s+=5){
      const a=tr.get(s,{});
      if(!a.floor || (tr.split && s>tr.split.s0-10 && s<tr.split.s1+10))continue;
      for(const side of [-1,1]){
        const x=side*(a.hw+.27);
        frame.position.set(a.x+Math.cos(a.h)*x,a.y+.46,a.z-Math.sin(a.h)*x);
        frame.rotation.set(Math.atan(a.slope),a.h,0,'YXZ');frame.updateMatrix();
        add('box',cream,0,0,0,.145,.018,.145,0,Math.PI/4);
      }
    }
    const step=low?20:15;
    for(let s=12,n=0;s<tr.endS-5;s+=step,n++){
      const a=tr.get(s,{});
      // The two branches leave the original centreline. Keep props outside
      // both roadbeds and allow clearance for the chase camera on bends.
      if(!a.floor || (tr.split && s>tr.split.s0-11 && s<tr.split.s1+11))continue;
      for(const side of [-1,1]){
        const x=side*(a.hw+(id==='rack'?7.85:4.48));
        frame.position.set(a.x+Math.cos(a.h)*x,a.y-.47,a.z-Math.sin(a.h)*x);
        frame.rotation.set(Math.atan(a.slope),a.h,0,'YXZ');
        frame.updateMatrix();
        if(id==='rack') partShoe(side,n);
        else if(id==='desk')desk(n+(side>0?1:0));
        else pool(n+(side>0?2:0));
      }
    }
    function partShoe(side,n){
      frame.rotateY(side*.49);
      frame.updateMatrix();
      rack(n+(side>0?1:0));
    }
    for(const [shape,parts] of batches){
      const mat=new THREE.MeshStandardMaterial({roughness:shape==='lens'?.22:.57,metalness:.035});
      const mesh=new THREE.InstancedMesh(shapes[shape],mat,parts.length);
      parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.castShadow=!low;mesh.receiveShadow=true;mesh.userData.ownMat=true;
      group.add(mesh);
    }
  }
  return {surface,surround,dress};
})();
