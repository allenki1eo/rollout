// A unit-sphere lens. The refracted ray travels in the rolling marble's own
// coordinates, while the environment and highlights remain in world space.
const MarbleGlass=(()=>{
  const categories={
    glass:'Classic Glass',eye:"Cat’s Eye",cosmic:'Galaxy',magma:'Molten',
    gem:'Precious Stones',metal:'Liquid Metal'
  };
  // Existing finishes keep their original prices and IDs.
  const recipes=[
    ['sunburst','Sunburst',0,'glass',0xf14302,0xffa508,0xffedb4],
    ['reef',null,null,'glass',0x079d9c,0xff624e,0xd5fff4],
    ['lagoon','Lagoon',90,'glass',0x006edc,0x01daba,0xeaffff],
    ['hibiscus','Hibiscus',145,'glass',0xeb144c,0xff8ca7,0xffeecc],
    ['tigerEye','Tiger Eye',120,'eye',0xffae16,0xde360c,0xfff6ba],
    ['seaEye','Sea Glass',165,'eye',0x08b59c,0x1250ad,0xb4fff7],
    ['irisEye','Iris',215,'eye',0xab4cfe,0x4015b8,0xffabe9],
    ['galaxy',null,null,'cosmic',0x130d42,0x8f41f6,0x5cefff],
    ['equinox','Equinox',360,'cosmic',0x0f183e,0xf24a80,0xffbc57],
    ['lava',null,null,'magma',0x251826,0xff3200,0xffdc51],
    ['blueFire','Blue Fire',335,'magma',0x071639,0x1c76ff,0x81fff4],
    ['emerald','Emerald',255,'gem',0x047a54,0x06e894,0xacffd8],
    ['ruby','Ruby',295,'gem',0x96022e,0xff2658,0xffb994],
    ['sapphire','Sapphire',330,'gem',0x072ca1,0x077cf1,0x7de4ff],
    ['fireOpal','Opal',420,'gem',0x89bae2,0x37fcc7,0xff9f79],
    ['chrome','Chrome',380,'metal',0xc5daea,0x8394ac,0xe6fbff],
    ['gold',null,null,'metal',0xffc14a,0xbb520c,0xffec87],
    ['mercury','Mercury',490,'metal',0x7da7da,0x6921a7,0x62f9ff]
  ];
  function register(skins){
    for(const [id,name,price,cat,a,b,c] of recipes){
      let sk=skins.find(s=>s.id===id);
      if(!sk){
        sk={id,name,price,color:'#'+a.toString(16).padStart(6,'0')};
        skins.push(sk);
      }
      Object.assign(sk,{cat,lens:{kind:Object.keys(categories).indexOf(cat),a,b,c}});
    }
  }
  const vertexShader=`
    varying vec3 localNormal,eyeLocal,eyeWorld,worldNormal;
    #include <fog_pars_vertex>
    void main(){
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      localNormal=normal;
      worldNormal=mat3(modelMatrix)*normal;
      eyeWorld=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
      // Uniformly scaled spheres only. Normalization removes the scale.
      eyeLocal=eyeWorld*mat3(modelMatrix);
      #include <fog_vertex>
    }`;
  const fragmentShader=`
    #include <common>
    #include <fog_pars_fragment>
    varying vec3 localNormal,eyeLocal,eyeWorld,worldNormal;
    uniform vec3 pigment,secondary,pearl,horizon,road;
    uniform float finish,energy,alpha;
    uniform bool economy;
    // An inexpensive sky, rail and deck reflection derived from each world's
    // palette. Avoid a scene capture, screen-space refraction or transparency sorting.
    vec3 surround(vec3 r){
      float y=r.y+.05*sin(r.x*7.+r.z*3.);
      vec3 sky=mix(horizon,vec3(.20,.48,.92),smoothstep(.04,.86,y));
      vec3 ground=mix(road*.34,road*.87,smoothstep(-.64,-.1,y));
      vec3 env=mix(ground,sky,smoothstep(-.04,.035,y));
      float rail=1.-smoothstep(.010,.045,abs(y+.085));
      env+=rail*vec3(.75,.84,.87);
      env*=.43+.57*smoothstep(.01,.18,abs(y-.066));
      float windows=smoothstep(.65,.83,cos(16.*r.x+5.*r.z));
      env+=vec3(.27,.36,.43)*windows*smoothstep(.08,.11,y)*(1.-smoothstep(.32,.38,y));
      return env;
    }
    float grain(vec3 p){
      p=fract(p*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yxz+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float flow(vec3 p){
      vec3 f=sin(4.*p+1.35*sin(p.zxy*3.1));
      return dot(f,vec3(.46,.34,.2))+.12*sin(12.*p.y+7.*p.x+4.*p.z);
    }
    vec3 inclusions(vec3 origin,vec3 ray,float chord,vec3 back){
      // Composite thin folded pigment sheets back to front. A second harmonic
      // gives the glass veins irregular edges. The eye has a single tapered vane.
      float count=economy?6.:11.;
      for(int j=0;j<11;j++){
        if(float(j)>=count)break;
        float z=1.-(float(j)+.5)/count;
        vec3 p=origin+ray*(z*chord);
        float a=p.y*(finish<.5?2.65:1.22)+.52;
        float cs=cos(a),sn=sin(a);
        vec2 d=mat2(cs,sn,-sn,cs)*p.xz;
        float width=sqrt(max(.001,1.-p.y*p.y));
        float line=d.y-.13*sin(5.*p.y+2.*d.x);
        float dist=abs(line);
        float band=dist/(width+.055);
        vec3 tone;
        float weight;
        if(finish<.5){
          float curl=band+.038*sin(12.*d.x+4.*p.y);
          float stripe=1.-smoothstep(.018,.068,abs(curl-.235));
          float thin=1.-smoothstep(.006,.025,abs(curl-.375));
          weight=(1.-smoothstep(.24,.37,curl))+.6*thin;
          tone=mix(pigment,secondary,smoothstep(-.07,.09,line+.08*d.x));
          tone=mix(tone,pearl,.70*stripe+thin*.50);
        }else{
          float taper=length(vec2(d.x/.38,p.y/.79));
          weight=(1.-smoothstep(.87,1.,taper))*(1.-smoothstep(.065,.145,band));
          tone=mix(secondary,pigment,smoothstep(-.09,.07,d.x));
          tone=mix(tone,pearl,1.-smoothstep(.018,.082,abs(d.x-.04)));
        }
        float depth=.41+.69*(1.-z);
        back=mix(back,tone*depth,clamp(weight*(economy?1.:.85),0.,1.));
      }
      return back;
    }
    void main(){
      vec3 n=normalize(worldNormal),v=normalize(eyeWorld),p=normalize(localNormal);
      float facing=clamp(dot(n,v),0.,1.);
      vec3 r=reflect(-v,n);
      vec3 ray=refract(-normalize(eyeLocal),p,.675);
      float chord=-2.*dot(p,ray);
      vec3 inner=p+ray*chord*.40;
      vec3 farWall=p+ray*chord;
      vec3 reflection=surround(r);
      vec3 transmitted=surround(refract(-v,n,.675));
      vec3 body;
      if(finish<1.5){
        vec3 clearGlass=mix(transmitted,vec3(.47,.68,.73),.53);
        clearGlass*=mix(vec3(1.),pigment,finish<.5?.23:.18);
        clearGlass+=.14*(1.+sin(14.*farWall.y+farWall.z*5.))*pearl;
        if(finish>.5)clearGlass*=.46+.42*facing;
        body=inclusions(p,ray,chord,clearGlass);
      }else if(finish<2.5){
        float nebula=flow(3.*inner)+.32*flow(5.*farWall);
        body=mix(pigment,secondary,.78*smoothstep(-.14,.52,nebula));
        body=mix(body,pearl,.88*smoothstep(.52,.92,nebula));
        vec3 cells=farWall*13.;
        float stars=step(.78,grain(floor(cells)))*(1.-smoothstep(.06,.27,length(fract(cells)-.5)));
        body+=stars*2.;
      }else if(finish<3.5){
        float fissure=abs(flow(p*1.6)+.11*flow(p*4.));
        body=pigment*(.65+.6*flow(p*5.));
        body+=secondary*(1.-smoothstep(.025,.19,fissure));
        body+=pearl*(1.-smoothstep(.002,.042,fissure));
      }else if(finish<4.5){
        float facet=flow(inner*2.)+.42*flow(3.*farWall);
        float cut=floor(6.*facet)/6.;
        body=mix(pigment*.25,secondary,smoothstep(-.72,.66,cut));
        body=mix(body,pearl,smoothstep(.28,.86,facet+.26*flow(p*8.)));
        body+=.32*pearl*smoothstep(.65,.98,flow(4.*farWall));
      }else{
        vec3 alloy=mix(pigment,secondary,.28+.23*sin(p.x*8.+4.*p.y));
        body=alloy*(.08+1.25*reflection)+pearl*.16*smoothstep(.2,.4,r.y);
      }
      // The internal light band is opposite the small hard reflection.
      vec3 lamp=normalize(vec3(.52,.80,-.30));
      float edge=1.-facing;
      float ring=1.-smoothstep(.016,.072,abs(facing-.30));
      float fresnel=.045+.93*pow(edge,4.);
      body*=.62+.45*smoothstep(-.8,.58,n.y);
      body*=1.-.53*smoothstep(.44,.89,edge);
      if(finish<4.5){
        body+=.22*ring*(.4+pearl);
        body+=(.08+body)*.60*pow(max(0.,dot(n,normalize(v*.79-lamp*.57))),12.);
      }
      vec3 color=mix(body,reflection*1.45,fresnel);
      color+=vec3(.94,.98,1.)*(2.45*pow(max(0.,dot(lamp,r)),120.)+.17*pow(max(0.,dot(lamp,r)),12.));
      vec3 boxRay=normalize(vec3(-.62,.61,-.48));
      float pane=dot(r,boxRay);
      color+=vec3(.91,.96,1.)*(1.28*smoothstep(.976,.987,pane)+.13*smoothstep(.89,.98,pane));
      color+=energy*(.14+.56*pigment);
      gl_FragColor=vec4(color,alpha);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #include <fog_fragment>
    }`;
  const color=v=>new THREE.Color(v).convertSRGBToLinear();
  function make(){
    const uniforms=THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
    for(const k of ['pigment','secondary','pearl','horizon','road'])uniforms[k]={value:color(0xffffff)};
    for(const k of ['finish','energy','economy'])uniforms[k]={value:0};
    uniforms.alpha={value:1};
    return new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,fog:true});
  }
  function coat(mat,recipe,world,low){
    const u=mat.uniforms;
    u.finish.value=recipe.kind;
    u.pigment.value.copy(color(recipe.a));u.secondary.value.copy(color(recipe.b));u.pearl.value.copy(color(recipe.c));
    u.horizon.value.copy(color(world.sky[1]));u.road.value.copy(color(world.deck[0]));
    u.economy.value=low;u.energy.value=0;u.alpha.value=1;
    return mat;
  }
  return {register,categories,make,coat};
})();
