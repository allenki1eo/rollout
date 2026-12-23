// The winter set shares snowbanks, trees and buildings across 4 heats and Zen.
const SnowVillage=(()=>{
  function rails(mesh,tr,a,b,strip,edge,material){
    const white=material('snowcap',0xe8f7ff,{side:THREE.DoubleSide});
    const stripe=material('peppermint',0xffffff,{vertexColors:true,side:THREE.DoubleSide});
    const scarlet=new THREE.Color(0xbf123c).convertSRGBToLinear(), cream=new THREE.Color(0xffefd7).convertSRGBToLinear();
    for(const sign of [-1,1]){
      const line=(d,y)=>i=>edge(tr,i,sign*(tr.HW[i]+d),y);
      mesh(strip(a,b,line(0,-.52),line(0,.41),{col:i=>i%5<3?scarlet:cream}),stripe,true);
      mesh(strip(a,b,line(0,.41),line(.2,.48)),white);
      mesh(strip(a,b,line(.2,.48),line(.44,.36)),white);
      mesh(strip(a,b,line(.44,.36),line(.44,-.58),{col:i=>i%5<3?scarlet:cream}),stripe);
    }
  }

  function dress(group,tr,low,lin,strip,edge){
    const snow=0xe6f3ff, ink=0x202c44, warm=0xffc258;
    const mats=new Map(), dummy=new THREE.Object3D();
    const shapes={
      cone:new THREE.ConeGeometry(1,1,9),
      box:new THREE.BoxGeometry(1,1,1),
      light:new THREE.BoxGeometry(1,1,1),
      globe:new THREE.SphereGeometry(1,8,6)
    };
    function part(shape,color,x,y,z,w,h,d,yaw=0,tilt=0){
      if(!mats.has(shape)) mats.set(shape,[]);
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
      dummy.rotation.set(0,yaw,tilt,'YXZ');dummy.updateMatrix();
      mats.get(shape).push([dummy.matrix.clone(),lin(color)]);
    }
    const bank=strip(0,tr.n-1,i=>edge(tr,i,-40,-3.3),i=>edge(tr,i,40,-3.3));
    const base=new THREE.Mesh(bank,new THREE.MeshStandardMaterial({color:lin(0xbad2ed),side:THREE.DoubleSide}));
    base.receiveShadow=true;base.userData.ownMat=true;group.add(base);
    function tree(x,y,z,k,decorated){
      part('box',0x56362c,x,y+1,z,.45,2,.45);
      for(let j=0;j<3;j++){
        const w=k*(2.45-j*.48), top=y+k*(2.5+j*1.65);
        part('cone',j===0?0x0b443c:0x146052,x,top,z,w,k*3.6,w);
        part('cone',snow,x,top+.51*k,z,w*.84,3.04*k,w*.84);
        if(decorated) for(let m=0;m<6;m++){
          const a=m*Math.PI/3+j*.62;
          part('globe',m%2?warm:0xff5845,x+.96*w*Math.sin(a),top-1.42*k,z+.96*w*Math.cos(a),.16,.16,.16);
        }
      }
      if(decorated) part('light',warm,x,y+7.65*k,z,.57,.57,.57,0,.79);
    }
    function house(x,y,z,yaw){
      const dx=Math.cos(yaw),dz=-Math.sin(yaw);
      part('box',0x7c4031,x,y+2.55,z,5.6,5.1,5.4,yaw);
      for(const sign of [-1,1]){
        const a=sign*1.67;
        part('box',0x522333,x+a*dx,y+5.23,z+a*dz,4.4,.62,6.6,yaw,-sign*.62);
        part('box',snow,x+a*dx,y+5.6,z+a*dz,4.46,.39,6.65,yaw,-sign*.62);
        for(const row of [1.32,3.66]){
          const u=sign*1.52;
          for(const j of [-.29,.29]) part('light',warm,x+dx*(u+j)+dz*2.72,y+row,z+dz*(u+j)-dx*2.72,.46,1.14,.08,yaw);
        }
      }
      part('box',0x88473e,x+dx*1.8,y+6.32,z+dz*1.8,.72,2.4,.77,yaw);
      part('box',snow,x+dx*1.8,y+7.56,z+dz*1.8,.9,.18,.94,yaw);
    }
    for(let s=5,n=0;s<tr.endS;s+=low?12:9,n++){
      const a=tr.get(s,{});
      for(const sign of [-1,1]){
        const gap=(n+(sign>0?1:0))%4;
        const margin=tr.split && s>tr.split.s0 && s<tr.split.s1 ? 6.2 : 0;
        const d=sign*(a.hw+margin+4.5+gap*.85);
        const x=a.x+Math.cos(a.h)*d,z=a.z-Math.sin(a.h)*d;
        if(gap===1 && tr.clearView(x,z,3)) house(x,a.y-3.3,z,a.h+sign*.49);
        else tree(x,a.y-3.3,z,.9+.2*gap,gap===0);
        if(!low && gap===2) tree(x+sign*7,a.y-3.3,z,1.9,false);
        if(n%4===0 && tr.clearView(x+sign*34,z,13)) part('cone',0x95b5de,x+sign*34,a.y-2,z,19,30+(n%3)*9,20);
        if(a.floor && !margin && gap%2===0){
          const l=sign*(a.hw+.7),u=a.x+Math.cos(a.h)*l,v=a.z-Math.sin(a.h)*l;
          part('box',ink,u,a.y-.45,v,.14,5.35,.14);
          part('box',ink,u,a.y+2.27,v,.58,.11,.58);
          part('light',warm,u,a.y+2.68,v,.4,.72,.4);
          part('cone',ink,u,a.y+3.16,v,.57,.42,.57);
          part('cone',snow,u,a.y+3.26,v,.5,.37,.5);
        }
      }
    }
    for(const [shape,parts] of mats){
      const lit=shape==='light'||shape==='globe';
      const material=lit?new THREE.MeshBasicMaterial({toneMapped:false}):new THREE.MeshStandardMaterial({roughness:.78});
      const mesh=new THREE.InstancedMesh(shapes[shape],material,parts.length);
      parts.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,col);});
      mesh.castShadow=!low&&!lit;mesh.receiveShadow=!lit;mesh.userData.ownMat=true;
      group.add(mesh);
    }
  }
  return {rails,dress};
})();
