// Local, deterministic materials. Nothing here consumes race RNG or changes collisions.
function createCoast({canvasTex, std, lin, mulberry32, stripGeo, edge, DS}) {
  const rand = mulberry32(391);
  const wood = canvasTex(1024, 1024, (g,w,h) => {
    g.fillStyle = '#533426';
    g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=64) {
      g.fillStyle = ['#d59158','#cf8953','#dd9c65','#d99a60'][Math.floor(rand()*4)];
      g.fillRect(0,y+2,w,62);
      g.fillStyle = '#ffe4ae99';
      g.fillRect(0,y+2,w,2);
      const join = Math.floor(190+rand()*650);
      g.fillStyle = '#673f2c99';
      g.fillRect(join,y,2,64);
      for(let k=0;k<110;k++){
        const x=rand()*w, v=y+6+rand()*54;
        g.strokeStyle = rand()<.6?'#80361520':'#ffedd424';
        g.lineWidth = rand()*2+.4;
        g.beginPath(); g.moveTo(x,v); g.quadraticCurveTo(x+45,v+rand()*5-2,x+rand()*190,v); g.stroke();
      }
      for(const x of [87,join-10,join+10,w-87]){
        for(const v of [y+14,y+50]){
          g.fillStyle='#704737'; g.beginPath(); g.arc(x,v,3,0,Math.PI*2); g.fill();
        }
      }
      for(const x of [0,w-67]){
        g.fillStyle = '#09636a'; g.fillRect(x,y+2,67,62);
        g.fillStyle = '#fff3ce'; g.fillRect(x+ (x?4:51),y+2,12,62);
        for(let i=0;i<55;i++){
          g.fillStyle='#ffd2a856'; g.fillRect(x+rand()*60,y+rand()*63,rand()*8,1.5);
        }
      }
    }
    const shade=g.createLinearGradient(0,0,w,0);
    for(const [x,a] of [[0,.5],[.085,0],[.915,0],[1,.5]]) shade.addColorStop(x,'rgba(28,25,38,'+a+')');
    g.fillStyle=shade;g.fillRect(0,0,w,h);
  },true);
  const railTex=canvasTex(64,512,(g,w,h)=>{
    g.fillStyle='#faf3db'; g.fillRect(0,0,w,h);
    g.fillStyle='#ee4934'; g.fillRect(0,0,w,260);
    g.fillStyle='#0d4047'; g.fillRect(0,0,10,h); g.fillRect(60,0,4,h);
    for(let y=0;y<h;y+=128) {
      g.fillStyle='#43261788';g.fillRect(0,y,w,3);
      g.fillStyle='#fff5ddaa';g.fillRect(0,y+3,w,2);
    }
  },true);
  const timber=std(0xffffff,{map:wood,roughness:.82,side:THREE.DoubleSide,envMapIntensity:.22});
  const rail=std(0xffffff,{map:railTex,roughness:.6,side:THREE.DoubleSide,envMapIntensity:.25});
  function causeway(mesh,tr,a,b) {
    const at=(side,offset,height)=>i=>edge(tr,i,side*(tr.HW[i]+offset),height);
    mesh(stripGeo(a,b,at(-1,0,0),at(1,0,0),{uv:i=>i*DS/7.2}),timber);
    for(const s of [-1,1]){
      const foot=at(s,0,0),lip=at(s,0,.45),top=at(s,.26,.45);
      const uv=i=>i*DS/4.8;
      mesh(stripGeo(a,b,foot,lip,{uv}),rail,true);
      mesh(stripGeo(a,b,lip,top,{uv}),rail);
      mesh(stripGeo(a,b,top,at(s,.26,-.46)),railBase);
    }
  }
  const railBase=std(0x14434a,{side:THREE.DoubleSide});
  // Two scrolling wave scales, sunlight on the crests and a pale grazing angle.
  const waves=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#727272';g.fillRect(0,0,w,h);
    for(let i=0;i<3500;i++){
      const x=rand()*w,y=rand()*h,s=2+rand()*21;
      g.fillStyle=rand()<.48?'#12121248':'#ffffff65';
      for(const u of [x,x-w,x+w]){
        g.beginPath();g.ellipse(u,y,s,rand()*2.2+.65,rand()*.16-.08,0,Math.PI*2);g.fill();
      }
    }
  },true);
  const sea = new THREE.ShaderMaterial({
    uniforms:{time:{value:0},waves:{value:waves},simple:{value:false}},
    side:THREE.DoubleSide,
    vertexShader:`varying vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 world;
      uniform sampler2D waves;
      uniform float time;
      uniform bool simple;
      void main(){
        vec3 ray=world-cameraPosition;
        vec2 p=world.xz*.052;
        float a=texture2D(waves,p+vec2(time*.013,time*.009)).r;
        float b=simple?a:texture2D(waves,p*2.7+vec2(-time*.021,.031*time)).r;
        float crest=a*.65+b*.35;
        float fresnel=pow(1.-abs(normalize(ray).y),3.);
        vec3 sea=mix(vec3(.002,.19,.33),vec3(.015,.73,.68),smoothstep(.20,.84,crest));
        sea=mix(sea,vec3(.55,.93,1.),fresnel*.87);
        sea+=smoothstep(.63,.79,crest)*vec3(.88,.77,.56);
        gl_FragColor=vec4(mix(sea,vec3(.68,.90,.98),smoothstep(42.,135.,length(ray))),1.);
        #include <encodings_fragment>
      }`
  });
  const cloudMat = new THREE.MeshBasicMaterial({color:lin(0xfffcf6)});
  const sceneryMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  function shoreline(grp,tr,low){
    // Gently grade the ocean with the downhill course. Extend it past both gates.
    const rows=[[-410,0]];
    for(let i=0;i<tr.n;i+=10) rows.push([tr.Z[i],tr.Y[i]]);
    rows.push([tr.Z.at(-1)+410,tr.Y.at(-1)]);
    const point=(i,x)=>[x,rows[i][1]-3.6,rows[i][0]];
    const surface=stripGeo(0,rows.length-1,i=>point(i,-520),i=>point(i,520));
    grp.add(new THREE.Mesh(surface,sea));
    const rnd=mulberry32(192+tr.stage);
    const batches=new Map(), dummy=new THREE.Object3D();
    function add(shape,color,x,y,z,w,h,d,ry=0,rz=0){
      if(!batches.has(shape)) batches.set(shape,[]);
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz,'YXZ');dummy.updateMatrix();
      batches.get(shape).push([dummy.matrix.clone(),lin(color)]);
    }
    const rock=new THREE.DodecahedronGeometry(1), drum=new THREE.CylinderGeometry(1,1,1,16);
    const roof=new THREE.ConeGeometry(1,1,16), cloud=new THREE.SphereGeometry(1,10,7);
    const frond=new THREE.BufferGeometry();
    frond.setAttribute('position',new THREE.Float32BufferAttribute([
      0,0,0, .6,.28,.13, .6,.33,0, 0,0,0, .6,.33,0, .6,.28,-.13,
      .6,.28,.13, 1,-.13,0, .6,.33,0, .6,.33,0, 1,-.13,0, .6,.28,-.13
    ],3));frond.computeVertexNormals();
    function palm(x,y,z,h){
      add(drum,0x945431,x,y+h*.5,z,.14,h,.14,0,.16);
      for(let j=0;j<9;j++){
        const size=h*(.55+rnd()*.34);
        add(frond,[0x126951,0x47993c,0x90b83b][j%3],x-h*.16,y+h,z,size,size,size,j*.7,j%2*.34-.17);
      }
    }
    function beacon(x,y,z){
      // Scale the complete tower about the island, including the lantern.
      const tower=new THREE.Matrix4().makeTranslation(x,y,z)
        .multiply(new THREE.Matrix4().makeScale(.76,.64,.76))
        .multiply(new THREE.Matrix4().makeTranslation(-x,-y,-z));
      const first=batches.get(drum).length;
      add(drum,0x234351,x,y+.55,z,2.4,1.1,2.4);
      for(let b=0;b<5;b++){
        const r=1.83-b*.16;
        add(drum,b%2?0xef4024:0xfff3d9,x,y+2.25+b*2.5,z,r,2.52,r);
        add(drum,0x18394a,x,y+2.25+b*2.5,z-r,.15,.65,.09);
      }
      add(drum,0x103246,x,y+13.65,z,1.72,.35,1.72);
      add(drum,0xffcf61,x,y+14.6,z,.97,1.6,.97);
      for(let k of [-1,1]) add(drum,0x123445,x+k*.81,y+14.6,z-.6,.08,1.6,.08);
      add(roof,0xf43e21,x,y+16.1,z,1.55,1.5,1.55);
      add(drum,0x18394a,x,y+17.2,z,.06,1.6,.06);
      for(const [matrix] of batches.get(drum).slice(first)) matrix.premultiply(tower);
      batches.get(roof).at(-1)[0].premultiply(tower);
    }
    const spot={};
    for(let s=20,k=0;s<tr.endS+10;s+=22,k++){
      tr.get(s,spot);
      const side=k%2?-1:1, tower=k===2||k===10;
      const x=spot.x+side*(tower?8:10+rnd()*6),z=spot.z,y=spot.y-3.6;
      add(drum,0xb7f9e9,x,y+.02,z,5.6,.16,4.2);
      add(rock,0xffda90,x,y+.08,z,5.3,1.2,4.1);
      for(let j=0;j<(low?3:7);j++){
        const a=j*2.4;
        add(rock,j%2?0x9e664d:0x735550,x+3.8*Math.sin(a),y+.36,z+3*Math.cos(a),1.2,1.5*rnd()+.42,1.2,a);
      }
      if(tower) beacon(x,y+.9,z);
      else {
        palm(x,y+.7,z,5+rnd()*3);
        if(!low) palm(x+2,y+.55,z+1,4.3);
      }
      for(let j=0;j<(low?2:5);j++){
        const farX=spot.x-side*(32+rnd()*48);
        add(rock,0x39747a,farX,y-5,z,12,9+rnd()*15,14,j);
        add(rock,0x438661,farX,y+3,z,10,6,12,j);
      }
      if(k%3===0) for(let j=0;j<6;j++){
        add(cloud,0xffffff,x+side*12+(j-2.5)*5,y+12+Math.sin(j*.6)*3,z+85,7,2+rnd()*3,5);
      }
    }
    for(const [geo,items] of batches){
      const mesh=new THREE.InstancedMesh(geo,geo===cloud?cloudMat:sceneryMat,items.length);
      items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.frustumCulled=false;grp.add(mesh);
    }
  }
  return {causeway,shoreline,update(t,low){sea.uniforms.time.value=t;sea.uniforms.simple.value=low;}};
}
