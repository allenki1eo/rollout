// Rigid effects live on the track group. The marble itself keeps rolling.
const RaceEffects=(()=>{
  function cage(kind){
    const root=new THREE.Group();
    const solid=(color,options={})=>new THREE.MeshStandardMaterial({color,roughness:.28,metalness:.24,...options});
    const put=(geometry,material,x=0,y=0,z=0)=>{
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.set(x,y,z);mesh.userData.ownMat=true;root.add(mesh);return mesh;
    };
    if(kind==='freeze'){
      const slab=new THREE.DodecahedronGeometry(.605,0);
      const shell=put(slab,solid(0x86eeff,{transparent:true,opacity:.63,flatShading:true,depthWrite:false,emissive:0x116899}));
      shell.scale.set(.97,1.1,.93);shell.position.y=.11;
      const edges=new THREE.LineSegments(new THREE.EdgesGeometry(slab),new THREE.LineBasicMaterial({color:0xcfffff}));
      edges.userData.ownMat=true;shell.add(edges);
      const crystal=new THREE.ConeGeometry(.157,.54,5);
      const blue=solid(0x70defc,{emissive:0x165aa4,flatShading:true});
      for(let i=-2;i<=2;i++){
        const spike=put(crystal,blue,.215*i,.44-.055*Math.abs(i),i%2?.095:-.14);
        spike.rotation.z=-i*.29;spike.scale.y=i?.87:1.22;
      }
    }else if(kind==='chain'){
      const hoop=new THREE.TorusGeometry(.095,.029,6,12);
      const metal=solid(0xffc749,{metalness:.7,emissive:0x552801});
      const links=new THREE.InstancedMesh(hoop,metal,32);
      links.userData.ownMat=true;links.frustumCulled=false;
      const dummy=new THREE.Object3D();
      for(let i=0;i<32;i++){
        const t=i*Math.PI/8;
        dummy.position.set(.454*Math.sin(t),0,.454*Math.cos(t));
        dummy.rotation.set(i%2?1.12:-.22,t,0,'YXZ');
        dummy.scale.set(1.32,.84,1);dummy.updateMatrix();
        const tilt=new THREE.Matrix4().makeRotationZ(i<16?.61:-.61);
        links.setMatrixAt(i,tilt.multiply(dummy.matrix));
      }
      root.add(links);
      put(new THREE.BoxGeometry(.21,.19,.09),solid(0xe98212),0,-.04,-.482);
      put(new THREE.BoxGeometry(.047,.09,.02),solid(0x271603),0,-.04,-.535);
    }else{
      const pink=new THREE.MeshBasicMaterial({color:0xff5bb2});
      for(const d of [-1,1]){
        const arc=put(new THREE.TorusGeometry(.44,.036,6,22,2.26),pink,0,.54,0);
        arc.rotation.set(Math.PI/2,0,d>0?0:Math.PI);
        put(new THREE.ConeGeometry(.104,.24,6),pink,d*.44,.54,-d*.05).rotation.x=-d*Math.PI/2;
      }
    }
    return root;
  }
  function status(m,parent,time,reduce){
    const kind=m.stun && !m.broken && m.effect;
    if(!kind && !m.prison)return;
    if(!m.prison)m.prison={};
    if(kind && !m.prison[kind]){
      const group=m.prison[kind]=cage(kind);parent.add(group);
    }
    for(const key in m.prison){
      const obj=m.prison[key];
      obj.visible=m.mesh.visible && key===kind;
      if(!obj.visible)continue;
      obj.position.copy(m.mesh.position);
      obj.scale.setScalar(m.giant>0?1.55:1);
      if(key==='confusion'&&!reduce)obj.rotation.y=-time*6;
    }
  }
  // One instanced draw, in the same coordinate frame as the chase camera.
  // Separate lanes leave the centre, the landing zone and the next gate clear.
  function wake(scene){
    const streaks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
      new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}),64);
    streaks.frustumCulled=false;streaks.visible=false;scene.add(streaks);
    const v=new THREE.Vector3(),obj=new THREE.Object3D(),color=new THREE.Color();
    let mode='';
    return (m,camera,low,reduce,time)=>{
      streaks.visible=!!(m && m.surge>0 && !m.falling && !m.stun && !m.done && !reduce);
      if(!streaks.visible)return;
      const nitro=m.surgeType==='nitro';
      const left=Math.min(1,m.surge*4);
      streaks.count=low?30:nitro?64:58;
      streaks.material.opacity=.88*left;
      if(mode!==m.surgeType){
        mode=m.surgeType;
        for(let i=0;i<64;i++)streaks.setColorAt(i,color.setHex(i%3===0?0xffffff:nitro?i%2?0xffb70a:0xff4709:i%2?0x18daff:0x42fff2).convertSRGBToLinear());
        streaks.instanceColor.needsUpdate=true;
      }
      streaks.position.copy(m.mesh.position);streaks.quaternion.copy(camera.quaternion);
      for(let i=0;i<streaks.count;i++){
        const u=(i*.618034+time*(nitro?3.9:3.1)*(1+i%4*.12))%1,side=i%2?1:-1;
        const rail=i%5===0,dx=side*(.12+(i%9)*.046),dy=-.42+(i%7)*.077;
        v.set(rail?side*1.65:dx,rail?.22:dy,1);
        obj.position.set(side*(rail?1.19:.18+i%5*.042),rail?.1+i%4*.33:-.04,rail?-.95:.04);
        obj.position.addScaledVector(v,u*(rail?1.76:2.25));
        obj.quaternion.setFromUnitVectors(forward,v.normalize());
        const size=(1-u*.64)*(rail?.027:.041);
        obj.scale.set(size,size,(rail?1.25:(i%3?.45:.113))*(nitro?1.32:1));
        obj.updateMatrix();streaks.setMatrixAt(i,obj.matrix);
      }
      streaks.instanceMatrix.needsUpdate=true;
    };
  }
  const forward=new THREE.Vector3(0,0,1);
  function aura(m,parent,t,reduce,low,camera){
    const mode=m.shield?'shield':m.magnet>0?'magnet':m.surge>0&&!reduce?'dash':'';
    if(!mode&&!m.aura)return;
    const effects=m.aura??={};
    if(mode && !effects[mode]){
      const group=effects[mode]=new THREE.Group();parent.add(group);
      const ring=(color,r)=>{
        const obj=new THREE.Mesh(new THREE.TorusGeometry(r,.018,5,low?24:48),
          new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,toneMapped:false}));
        obj.userData.ownMat=true;group.add(obj);return obj;
      };
      if(mode==='shield'){
        const geo=new THREE.IcosahedronGeometry(.605,1);
        const shell=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x00afff,transparent:true,opacity:.21,depthWrite:false}));
        const seam=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0x67eaff,transparent:true,opacity:.48,depthWrite:false}));
        shell.userData.ownMat=seam.userData.ownMat=true;
        group.add(shell,seam);ring(0xc2faff,.604);
      }else{
        for(let i=0;i<(low?2:3);i++)ring(mode==='magnet'?0xffc525:0x67efff,.57);
      }
    }
    for(const key in effects){
      const group=effects[key];
      group.visible=key===mode&&m.mesh.visible&&!m.done&&!m.falling;
      if(!group.visible)continue;
      group.position.copy(m.mesh.position);group.scale.setScalar(m.giant>0?1.55:1);
      if(mode==='shield'){
        group.children[1].rotation.y=reduce?0:t*.92;
        group.children[2].quaternion.copy(camera.quaternion);
      }else{
        group.quaternion.copy(camera.quaternion);
        group.children.forEach((ring,i)=>{
          const pull=mode==='magnet',u=(i/group.children.length+(reduce?0:t*(pull?1.36:3.3)))%1;
          ring.rotation.x=pull?1.16:0;
          ring.position.set(0,pull?-.19:0,pull?0:1.52*u);
          ring.scale.setScalar(pull?1+2.52*(1-u):.94+u*.47);
          ring.material.opacity=pull?.17+u*.63:(1-u)*.68;
          if(!pull)ring.material.color.setHex(m.surgeType==='nitro'?0xffaa1b:0x67efff);
        });
      }
    }
  }
  return {wake,status,aura};
})();
