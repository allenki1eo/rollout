// A postcard has four fragments. Five is a completed, paid-out picture.
// Kept in the existing mission record, independent of the daily rotation.
const RaceAlbum=(()=>{
  const fresh=()=>({pages:{},turns:{},gift:''});
  function load(raw,worlds){
    const data=fresh();
    if(!raw)return data;
    if(/^\d{4}-\d{2}-\d{2}$/.test(raw.gift))data.gift=raw.gift;
    for(const {id} of worlds){
      const count=raw.pages?.[id],tiles=raw.turns?.[id];
      if(Number.isInteger(count)&&count>0&&count<=5)data.pages[id]=count;
      if(count===4 && Array.isArray(tiles) && tiles.length===4 &&
        tiles.every(n=>Number.isInteger(n)&&n>=0&&n<4))data.turns[id]=tiles.slice();
    }
    return data;
  }
  function collect(data,id){
    const count=data.pages[id]||0;
    if(count>=4)return false;
    data.pages[id]=count+1;
    return count+1;
  }
  function turns(data,id){
    const n=id.charCodeAt(0)+id.length;
    return data.turns[id]??=[1+n%3,1+(n>>2)%3,1+(n>>3)%3,1+(n>>1)%3];
  }
  function rotate(data,id,i){
    if(data.pages[id]!==4 || !Number.isInteger(i) || i<0 || i>3)return 0;
    const tile=turns(data,id);
    tile[i]=(tile[i]+1)%4;
    if(tile.some(Boolean))return 0;
    data.pages[id]=5;
    delete data.turns[id];
    return 120;
  }
  function gift(data,day,done){
    if(done!==3 || data.gift===day)return 0;
    data.gift=day;
    return 100;
  }
  function layout(tr,orbs){
    const list=[];
    const zones=[...tr.gaps,...tr.dividers,...tr.launch,...tr.bridges,...tr.currents,...tr.honey,...tr.pads];
    const avoid=[...orbs,...tr.machines,...tr.spinners,...tr.sliders,...tr.hazards,...(tr.paddles||[])];
    for(const f of [.14,.37,.63,.86]){
      const target=tr.startS+(tr.finishS-tr.startS)*f;
      for(let k=0;k<200;k++){
        const s=target+Math.ceil(k/2)*(k%2?1:-1),at=tr.get(s,{});
        if(!at.floor || s<tr.startS+20 || s>tr.finishS-16 ||
           Math.abs(at.bank)>.1 || (tr.split && s>tr.split.s0-10 && s<tr.split.s1+10) ||
           tr.events?.some(o=>s>o.s0-8&&s<o.s1+8) ||
           zones.some(o=>s>o.s0-7&&s<o.s1+7) ||
           avoid.some(o=>Math.abs(o.s-s)<8) ||
           tr.pegs.some(o=>Math.abs(o.s-s)<3)||tr.bumpers.some(o=>Math.abs(o.s-s)<3))continue;
        const d=list.length===0?0:(list.length%2?1:-1)*Math.min(at.hw-1.1,1.55);
        const item={s,d,y:at.y+at.bank*d+.58,taken:false};
        list.push(item);avoid.push(item);break;
      }
    }
    return list;
  }
  function mount(tr,orbs,parent,data){
    tr.fragments=[];
    if(!tr.expedition || data.pages[tr.world]>=4)return;
    tr.fragments=layout(tr,orbs);
    const shape=new THREE.Shape();
    shape.moveTo(-.31,-.31);shape.lineTo(.31,-.31);shape.lineTo(.31,-.10);
    shape.bezierCurveTo(.08,-.2,.08,.20,.31,.10);
    shape.lineTo(.31,.31);shape.lineTo(.10,.31);shape.bezierCurveTo(.20,.55,-.20,.55,-.10,.31);
    shape.lineTo(-.31,.31);shape.lineTo(-.31,.10);shape.bezierCurveTo(-.55,.20,-.55,-.20,-.31,-.10);shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.11,bevelSegments:1,bevelThickness:.028,bevelSize:.027,curveSegments:5});
    const foil=new THREE.MeshStandardMaterial({color:0xffb222,roughness:.26,metalness:.43,emissive:0x884400});
    const rim=new THREE.MeshBasicMaterial({color:0x562597});
    const ring=new THREE.TorusGeometry(.59,.048,6,32);
    for(const [i,item] of tr.fragments.entries()){
      const at=tr.get(item.s,{}),mesh=item.mesh=new THREE.Mesh(geometry,foil);
      mesh.position.set(at.x-Math.cos(at.h)*item.d,item.y,at.z+Math.sin(at.h)*item.d);mesh.rotation.y=at.h;
      mesh.castShadow=true;item.heading=at.h;
      const halo=new THREE.Mesh(ring,rim);mesh.add(halo);
      if(i===0)mesh.userData.ownMat=halo.userData.ownMat=true;
      parent.add(mesh);
    }
  }
  return {fresh,load,collect,turns,rotate,gift,layout,mount};
})();
