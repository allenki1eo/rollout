// Local, deterministic materials. Nothing here consumes race RNG or changes collisions.
function createCoast({canvasTex, std, lin, mulberry32, stripGeo, edge, DS}) {
  const rand = mulberry32(391);
  const wood = canvasTex(1024, 1024, (g,w,h) => {
    g.fillStyle = '#533426';
    g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=64) {
      g.fillStyle = ['#b7815e','#8d6249','#b68c6e','#aa7559'][Math.floor(rand()*4)];
      g.fillRect(0,y+3,w,60);
      const knot=100+rand()*820;
      for(let j=0;j<12;j++){
        g.strokeStyle=j%2?'#4c24143a':'#ffe6c343';
        g.beginPath();g.ellipse(knot,y+32,5+j*4,2+j*1.35,0,0,Math.PI*2);g.stroke();
      }
      g.fillStyle = '#ffe4ae99';
      g.fillRect(0,y+2,w,2);
      const join = Math.floor(190+rand()*650);
      g.fillStyle = '#673f2c99';
      g.fillRect(join,y,4,64);
      for(let k=0;k<230;k++){
        const x=rand()*w, v=y+6+rand()*54;
        g.strokeStyle = rand()<.6?'#5120112c':'#ffedd41f';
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
    const img=g.getImageData(0,0,w,h);
    for(let i=0;i<img.data.length;i+=4){
      const x=(i/4)%w, y=Math.floor(i/4/w);
      const wear=(rand()-.5)*24+6*Math.cos(y*2+Math.sin(x*.021))+6*Math.sin(x*.075+y*.5);
      for(let k=i;k<i+3;k++)img.data[k]+=wear;
    }
    g.putImageData(img,0,0);
    const shade=g.createLinearGradient(0,0,w,0);
    for(const [x,a] of [[0,.8],[.13,0],[.87,0],[1,.8]]) shade.addColorStop(x,'rgba(28,25,38,'+a+')');
    g.fillStyle=shade;g.fillRect(0,0,w,h);
  },true);
  const railTex=canvasTex(64,512,(g,w,h)=>{
    g.fillStyle='#e6ce9e'; g.fillRect(0,0,w,h);
    g.fillStyle='#bd452b'; g.fillRect(0,0,w,260);
    g.fillStyle='#0d4047'; g.fillRect(0,0,10,h); g.fillRect(60,0,4,h);
    for(let k=0;k<1100;k++){
      g.fillStyle=k%2?'#53342937':'#ffdcac39';g.fillRect(rand()*w,rand()*h,rand()*2,rand()*45);
    }
    for(let y=0;y<h;y+=128) {
      g.fillStyle='#43261788';g.fillRect(0,y,w,3);
      g.fillStyle='#fff5ddaa';g.fillRect(0,y+3,w,2);
    }
  },true);
  const timber=std(0xffffff,{map:wood,roughness:.58,side:THREE.DoubleSide,envMapIntensity:.22});
  const rail=std(0xffffff,{map:railTex,roughness:.6,side:THREE.DoubleSide,envMapIntensity:.25});
  function causeway(mesh,tr,a,b) {
    const at=(side,offset,height)=>i=>edge(tr,i,side*(tr.HW[i]+offset),height);
    mesh(stripGeo(a,b,at(-1,0,0),at(1,0,0),{uv:i=>i*DS/9.6}),timber);
    for(const s of [-1,1]){
      const foot=at(s,0,0),lip=at(s,0,.45),top=at(s,.26,.45);
      const uv=i=>i*DS/7.2;
      mesh(stripGeo(a,b,foot,lip,{uv}),rail,true);
      mesh(stripGeo(a,b,lip,top,{uv}),rail);
      mesh(stripGeo(a,b,top,at(s,.26,-.46)),railBase);
    }
  }
  const railBase=std(0x14434a,{side:THREE.DoubleSide});
  // Seamless octaves shared by the sky, sea, gate mist and worn surfaces.
  const noise = canvasTex(512,512,(g,w,h)=>{
    const layer=document.createElement('canvas');
    for(let n=4;n<=512;n*=2){
      layer.width=layer.height=n;
      const ctx=layer.getContext('2d'), pixels=ctx.createImageData(n,n);
      for(let i=0;i<pixels.data.length;i+=4){
        pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=rand()*255;
        pixels.data[i+3]=255;
      }
      ctx.putImageData(pixels,0,0);
      g.globalAlpha=n===4?1:1/Math.pow(n,.49);
      g.setTransform(w/n,0,0,h/n,0,0);
      g.fillStyle=g.createPattern(layer,'repeat');g.fillRect(0,0,n,n);
    }
  },true);
  noise.encoding=THREE.LinearEncoding;
  const patina=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#cccaca';g.fillRect(0,0,w,h);
    g.globalAlpha=.35;g.drawImage(noise.image,0,0);
    g.globalAlpha=.55;
    for(let y=0;y<h;y+=64){
      const offset=y%128?0:64;
      for(let x=offset-128;x<w;x+=128){
        g.fillStyle='#604b45';g.fillRect(x,y,128,2);g.fillRect(x,y,2,64);
        g.fillStyle='#eedac2';g.fillRect(x+2,y+2,126,2);g.fillRect(x+2,y+2,2,62);
      }
    }
  },true);
  const time={value:0}, simple={value:false}, field={value:noise};
  const sky=new THREE.ShaderMaterial({
    uniforms:{field,simple}, side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D field;uniform bool simple;
      void main(){
        vec3 d=normalize(dir);
        float h=clamp(d.y*3.1,0.,1.);
        vec3 c=mix(vec3(.55,.86,.94),vec3(.016,.29,.68),sqrt(h));
        vec2 p=d.xz*.19/max(.05,d.y+.13);
        float a=texture2D(field,p).r;
        if(!simple) a+=.24*(texture2D(field,p*3.).r-.5);
        float cloud=smoothstep(.49,.72,a)*smoothstep(.0,.11,d.y);
        float r=length(d-normalize(vec3(-.175,.126,1.)));
        c=mix(c,mix(vec3(1.,.99,.91),vec3(.53,.79,.95),smoothstep(.4,.79,a)),cloud*.87);
        c+=vec3(1.,.53,.17)*(.32*exp(-r*3.)+.72*exp(-r*13.));
        c+=vec3(1.,.96,.68)*(1.-smoothstep(.022,.026,r));
        gl_FragColor=vec4(c,1.);
        #include <encodings_fragment>
      }`
  });
  // Clip the sea only inside the submerged shortcut, in the local
  // coordinates of its straight. Other heats have a zero direction.
  const channel={value:new THREE.Vector4(0,0,0,0)};
  const sea = new THREE.ShaderMaterial({
    uniforms:{time,field,simple,channel},side:THREE.DoubleSide,
    vertexShader:`varying vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 world;
      uniform sampler2D field;uniform float time;uniform bool simple;
      uniform vec4 channel;
      void main(){
        vec2 q=world.xz-channel.xy;
        if(dot(channel.zw,channel.zw)>.5 && abs(dot(q,channel.zw))<3.15 &&
           abs(dot(q,vec2(-channel.w,channel.z)))<20.)discard;
        vec3 ray=world-cameraPosition,d=normalize(ray);
        vec2 p=world.xz*vec2(.26,.65);
        float a=texture2D(field,p+time*.027).r;
        float b=simple?a:texture2D(field,p*2.63-time*.04).r;
        float crest=a*.67+b*.33;
        float reflection=pow(1.-abs(d.y),3.);
        vec3 c=mix(vec3(.002,.12,.23),vec3(.018,.74,.68),smoothstep(.25,.95,crest));
        float gold=exp(-abs(d.x+.17)*4.);
        c=mix(c,mix(vec3(.14,.53,.78),vec3(.89,.94,.95),gold),reflection*.5);
        c+=smoothstep(.605,.78,crest)*vec3(1.,.81,.59)*(.24+gold);
        gl_FragColor=vec4(mix(c,vec3(.53,.85,.94),smoothstep(27.,90.,length(ray))),1.);
        #include <encodings_fragment>
      }`
  });
  // Each crosscurrent is marked by one open arch. Its centre has no fill,
  // so racers can always see the next section of road through the spray.
  const gate = new THREE.ShaderMaterial({
    uniforms:{time,field,simple}, transparent:true, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:`varying vec2 v;varying float depth;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);depth=gl_Position.w;}`,
    fragmentShader:`varying vec2 v;varying float depth;uniform sampler2D field;uniform float time;uniform bool simple;
      void main(){
        vec2 p=(v-vec2(.5,.0))*vec2(3.2,1.6);
        float r=length(p);
        if(r<.79||r>1.56) discard;
        float n=texture2D(field,p*.6-vec2(0.,time*.14)).r-.5;
        float e=abs(r-1.-n*.1);
        float mist=smoothstep(.98,1.27,r)*(1.-smoothstep(1.28,1.55,r));
        float a=exp(-e*14.)*.94+mist*(n+.45)*.7;
        vec3 c=mix(vec3(.028,.35,.36),vec3(.96,.99,.73),exp(-e*26.));
        if(!simple) a+=.6*step(.82,texture2D(field,p*5.+time*.17).r)*mist;
        a*=smoothstep(2.,6.,depth)*(1.-smoothstep(30.,54.,depth));
        gl_FragColor=vec4(c,clamp(a,0.,1.));
        #include <encodings_fragment>
      }`
  });
  const sceneryMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  const stone = new THREE.MeshLambertMaterial({map:noise,color:lin(0xffeed9)});
  // The red rim stays outboard. Only the gold paddles enter the racing line.
  const enamel=std(0xdc472b,{roughness:.42}), brass=std(0xffba37,{roughness:.4}),
    ivory=std(0xfff2c6), hub=std(0x164551);
  function waterwheel(grp,tr,o,spec){
    const at=tr.get(o.s,{}), frame=new THREE.Group(), rotor=o.rotor=new THREE.Group();
    frame.position.set(at.x,o.axle,at.z);
    frame.rotation.y=at.h;
    frame.scale.x=-o.side;
    grp.add(frame); frame.add(rotor);
    const box=new THREE.BoxGeometry(1,1,1);
    function part(parent,geo,mat,x,y,z,w=1,h=1,d=1){
      const m=new THREE.Mesh(geo,mat);
      m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);
      return m;
    }
    const x=o.outside+.2, r=spec.radius;
    part(frame,box,hub,x+.55,-2.8,0,.46,6.5,.64);
    part(frame,box,ivory,x+.55,-.8,0,.5,.27,.68);
    part(rotor,new THREE.CylinderGeometry(.42,.42,1.55,16),hub,x+.18,0,0).rotation.z=Math.PI/2;
    part(rotor,new THREE.CylinderGeometry(.29,.29,.1,16),brass,x-.6,0,0).rotation.z=Math.PI/2;
    const rim=new THREE.TorusGeometry(r,.16,8,40);
    for(const dx of [-.18,.18]) part(rotor,rim,enamel,x+dx,0,0).rotation.y=Math.PI/2;
    for(let i=0;i<spec.count;i++){
      const spoke=new THREE.Group();
      spoke.rotation.x=i*2*Math.PI/spec.count; rotor.add(spoke);
      part(spoke,box,ivory,x,-r*.5,0,.28,r,.19);
      part(spoke,box,brass,(o.inside+o.outside)/2,-r,0,o.outside-o.inside,spec.thickness,spec.depth);
      part(spoke,box,hub,o.inside+.15,-r,0,.15,spec.thickness+.01,spec.depth+.01);
    }
  }
  function shoreline(grp,tr,low){
    if(tr.split){
      const a=tr.get(tr.split.s,{}),d=tr.split.side*(Detours.shift+2.1);
      channel.value.set(a.x-Math.cos(a.h)*d,a.z+Math.sin(a.h)*d,Math.cos(a.h),-Math.sin(a.h));
    }else channel.value.set(0,0,0,0);
    // Gently grade the ocean with the downhill course. Extend it past both gates.
    const rows=[[-410,0]];
    for(let i=0;i<tr.n;i+=10) rows.push([tr.Z[i],tr.Y[i]]);
    rows.push([tr.Z.at(-1)+410,tr.Y.at(-1)]);
    const point=(i,x)=>[x,rows[i][1]-3.6,rows[i][0]];
    let west=0,east=0;
    for(const x of tr.X){west=Math.min(west,x);east=Math.max(east,x);}
    const surface=stripGeo(0,rows.length-1,i=>point(i,west-480),i=>point(i,east+480));
    grp.add(new THREE.Mesh(surface,sea));
    let last=-Infinity;
    for(const c of tr.currents){
      if(c.s0-last<=18) continue;
      last=c.s0;
      const at=tr.get(c.s0,{}), r=at.hw+.12;
      const arch=new THREE.Mesh(new THREE.PlaneGeometry(3.2*r,1.6*r),gate);
      arch.position.set(at.x,at.y+.8*r,at.z);
      arch.rotation.y=at.h;
      grp.add(arch); c.arch=arch;
    }
    const rnd=mulberry32(192+tr.stage);
    const batches=new Map(), dummy=new THREE.Object3D();
    function add(shape,color,x,y,z,w,h,d,ry=0,rz=0){
      if(!batches.has(shape)) batches.set(shape,[]);
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz,'YXZ');dummy.updateMatrix();
      batches.get(shape).push([dummy.matrix.clone(),lin(color)]);
    }
    const rock=new THREE.DodecahedronGeometry(1,low?0:1), drum=new THREE.CylinderGeometry(1,1,1,16);
    const roof=new THREE.ConeGeometry(1,1,16), post=new THREE.BoxGeometry(1,1,1);
    for(let i=1;i<tr.n;i+=8){
      if(!tr.F[i])continue;
      for(const sign of [-1,1]){
        const [x,y,z]=edge(tr,i,sign*(tr.HW[i]+.16),.23);
        add(post,0x293f41,x,y,z,.35,.93,.34,tr.H[i]);
        add(post,0xf4cb8a,x,y+.48,z,.37,.09,.36,tr.H[i]);
      }
    }
    const frond=new THREE.BufferGeometry();
    const leaves=[];
    function blade(t,side){
      const span=Math.sin(Math.PI*t)*.116;
      return [t, .39*Math.sin(3.15*t)-t*.22-Math.abs(side)*span*.55,side*span];
    }
    const slices=low?5:10;
    for(let k=0;k<slices;k++){
      const a=k/slices,b=(k+.97)/slices;
      for(let side of [-1,1]) leaves.push(...blade(a,0),...blade(b,0),...blade(Math.min(1,b+.05),side),
        ...blade(a,0),...blade(Math.min(1,b+.05),side),...blade(Math.min(1,a+.05),side));
    }
    frond.setAttribute('position',new THREE.Float32BufferAttribute(leaves,3));
    frond.computeVertexNormals();
    function palm(x,y,z,h){
      add(drum,0x945431,x,y+h*.5,z,.14,h,.14,0,.16);
      for(let j=0;j<(low?8:13);j++){
        const size=h*(.37+rnd()*.27);
        add(frond,[0x084234,0x126238,0x457726][j%3],x-h*.16,y+h,z,size,size,size,j*2.4,(j%4)*.12-.19);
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
    // Leave a recognisable sight line past the practice landing. Keep
    // the lighthouse off the racing line, including adjacent switchbacks.
    const lesson=tr.machines?.find(o=>o.kind==='hurdles');
    const landmark=lesson ? Math.round((lesson.s+14-20)/22) : -1;
    const spot={};
    for(let s=20,k=0;s<tr.endS+10;s+=22,k++){
      tr.get(s,spot);
      if(tr.split && s>tr.split.s0-4 && s<tr.split.s1+4)continue;
      const tower=k===landmark || (Math.abs(k-landmark)>2 && (k===2||k===10||k%14===12));
      const side=k===landmark?lesson.side:k%2?-1:1;
      const offset=side*(tower?9.6:10+rnd()*4);
      const x=spot.x+Math.cos(spot.h)*offset,z=spot.z-Math.sin(spot.h)*offset,y=spot.y-3.6;
      add(drum,0x479797,x,y+.02,z,5.6,.16,4.2);
      add(rock,0xefbb78,x,y+.08,z,5.3,1.2,4.1);
      for(let j=0;j<(low?3:7);j++){
        const a=j*2.4;
        add(rock,j%2?0x9e664d:0x735550,x+3.8*Math.sin(a),y+.36,z+3*Math.cos(a),1.2,1.5*rnd()+.42,1.2,a);
      }
      if(!tr.clearView(x,z,tower?2.45:4.7))continue;
      if(tower) beacon(x,y+.9,z);
      else {
        palm(x,y+.7,z,5+rnd()*3);
        if(!low) palm(x+2,y+.55,z+1,4.3);
      }
      for(let j=0;j<(low?2:5);j++){
        const farX=spot.x-side*(32+rnd()*48);
        const tall=9+rnd()*15;
        if(!tr.clearView(farX,z,15))continue;
        add(rock,0x39747a,farX,y-5,z,12,tall,14,j);
        add(rock,0x438661,farX,y+3,z,10,6,12,j);
      }
      if(!low) for(let j=0;j<12;j++){
        const a=j*2.39;
        add(rock,j%2?0x325337:0x688243,x+3*Math.sin(a),y+1,z+2*Math.cos(a),1.2,.35+rnd(),.95,a);
      }
    }
    for(const [geo,items] of batches){
      const mesh=new THREE.InstancedMesh(geo,geo===rock?stone:sceneryMat,items.length);
      items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.castShadow=geo===post || (!low && geo===frond);mesh.frustumCulled=false;grp.add(mesh);
    }
  }
  return {causeway,waterwheel,shoreline,sky,patina,timber,update(t,low){time.value=t;simple.value=low;}};
}
