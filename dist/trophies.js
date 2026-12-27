// Cosmetic rewards for personal feats. The existing ownership list is the
// unlock record, so re-opening results or a saved run never pays twice.
const Trophies=(()=>{
  const roster=[
    ['kito','Kito','Clean line','Clear three machines in a row.', '#f6ad32',r=>r.cleanBest>=3],
    ['mako','Mako','Passing lane','Overtake four different rivals.', '#249ad5',r=>r.passed?.size>=4],
    ['pip','Pip','Treasure run','Collect 25 track coins in one knockout.', '#d74b24',r=>r.gems>=25],
    ['relay','Relay','Podium club','Finish in the top three.', '#31d9b5',(_,place)=>place<=3]
  ];
  function noteGate(run,o,hit){
    if(hit){run.missed=o;run.clean=0;return;}
    if(run.missed===o)return;
    run.clean=(run.clean||0)+1;
    run.cleanBest=Math.max(run.cleanBest||0,run.clean);
  }
  function unlock(run,place,owned){
    const won=[];
    for(const [id,name,title,,,test] of roster){
      if(!owned.includes(id) && test(run,place)){
        owned.push(id);
        won.push({id,name,title});
      }
    }
    return won;
  }
  // Painted at twice the resolution of the classic wraps. Centre a face
  // on each hemisphere. The two outer copies meet across the UV seam.
  function paint(g,w,h,id,coat,mood){
    const ink='#10233a', ivory='#fff2cf', ice='#a9effa';
    function oval(c,x,y,a,b,r=0){
      g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();
    }
    function poly(c,...xy){
      g.fillStyle=c;g.beginPath();
      for(let i=0;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
      g.closePath();g.fill();
    }
    function grin(y){
      g.strokeStyle=ink;g.lineCap='round';g.lineWidth=3;g.beginPath();
      g.moveTo(-10,y);g.quadraticCurveTo(0,y+10,11,y-2);g.stroke();
    }
    function eye(sign,x,y){
      if(mood==='hit'||mood==='cheer'){
        const x0=sign*x;
        oval(ink,x0,y,11,3,.6);oval(ink,x0,y,11,3,-.6);
        if(mood==='cheer')oval(ivory,x0,y+6,12,6);
        return;
      }
      oval(ink,sign*x,y,11,14,sign*.22);
      oval('#fffff3',sign*x,y-1,9,11,sign*.22);
      oval(ink,sign*(x-2),y,mood==='air'?3:5.8,mood==='air'?4:8);
      oval('#fff',sign*(x-2)-1,y-4,2,2.5);
    }
    g.save();g.scale(w/256,h/128);g.fillStyle=coat;g.fillRect(0,0,256,128);
    for(const cx of [0,128,256]){
      g.save();g.translate(cx,64);
      if(id==='relay'){
        for(const sign of [-1,1]){
          oval(ink,sign*44,0,10,19);oval('#ffaf43',sign*44,0,7,13);
        }
        oval(ivory,0,0,44,46);oval(ink,0,1,40,36);
        poly('#20455a',-36,-10,-24,-25,23,-26,35,-12);
        for(const sign of [-1,1]){
          oval('#6effd1',sign*16,-3,7,mood==='hit'?3:mood==='air'?16:mood==='cheer'?6:12,sign*(mood==='hit'?-.6:.25));
          oval('#fff',sign*16-1,-8,2.5,4);
          for(let i=0;i<3;i++)oval('#ffaf43',sign*(21+i*4),11,1.3,2.5);
        }
        poly('#71ffdd',-10,12,0,16,10,10,6,18,0,20,-7,18);
        poly(ink,-14,-44,0,-54,14,-44,0,-38);
      }else if(id==='mako'){
        oval('#12649a',0,-11,44,41);oval(coat,0,-3,42,38);
        oval(ivory,0,29,45,29);
        for(const sign of [-1,1]){
          eye(sign,20,-6);
          for(let i=0;i<3;i++)oval(ink,sign*(35+i*4),6-i,1.1,6,sign*.28);
        }
        poly(ink,-29,10,-14,15,0,16,18,13,30,7,19,26,4,36,-10,34,-23,24);
        for(let j=-2;j<=2;j++){
          const x=9*j,y=16-Math.abs(j)*2;
          poly('white',x-4,y,x+4,y,x,y+9);
        }
        oval('#ed6763',2,30,10,3,-.15);
      }else{
        const red=id==='pip';
        for(const sign of [-1,1]){
          oval(ink,sign*32,-30,15,16);
          oval(red?ivory:'#c97523',sign*32,-30,12,13);
          oval(red?'#602734':ink,sign*32,-28,8,9);
        }
        oval(coat,0,-1,42,41);
        if(red){
          for(const sign of [-1,1]){
            oval(ivory,sign*26,7,16,28,sign*.47);
            oval('#742534',sign*17,0,14,19,sign*.5);
            oval(ivory,sign*17,-22,8,4,sign*.33);
          }
        }else{
          for(const sign of [-1,1]){
            poly(ink,sign*14,1,sign*34,24,sign*25,6);
            for(const [x,y] of [[32,-15],[37,-6],[35,3],[24,-26],[11,-29],[7,-19]])oval('#78401b',sign*x,y,3,3.6);
          }
        }
        for(const sign of [-1,1]){
          eye(sign,16,-4);
          oval(ivory,sign*9,18,16,13);
        }
        oval(ink,0,10,8,5);oval('#70606a',-2,8,3,1.2);grin(18);
      }
      g.restore();
    }
    g.restore();
  }
  const skins=roster.map(([id,name,title,goal,color])=>({
    id,name,color,cat:'awards',face:true,award:title,goal,price:Infinity,rough:.16,
    draw:(g,w,h,mood)=>paint(g,w,h,id,color,mood)
  }));
  return {skins,noteGate,unlock};
})();
