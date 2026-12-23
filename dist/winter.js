// Fixed-step trial protocol shared by the client and the score verifier.
const Winter = (() => {
  const day = () => new Date().toISOString().slice(0,10);
  const seed = date => Number(date.replaceAll('-',''));
  // This is a single earned-only event. Daily races remain available year-round.
  const season=date=>date>='2026-12-01' && date<'2027-01-07'?2026:null;
  const tiers=[
    {need:10,coins:40},{need:25,skin:'peppermint'},
    {need:50,coins:75},{need:80,skin:'evergreen'},
    {need:125,coins:120},{need:180,skin:'solstice'}
  ];
  const limit=120*120;
  const time=ticks=>(ticks/120).toFixed(3)+' s';
  function encode(m){
    const steer=Math.round(Math.max(-1,Math.min(1,m.input.steer))*100);
    return (steer+100)*16+(m.input.accel?1:0)+(m.input.brake?2:0)+(m.input.dash?4:0)+(m.jumpBuf===.15?8:0);
  }
  function apply(m,code){
    m.input.steer=((code>>4)-100)/100;
    m.input.accel=!!(code&1);
    m.input.brake=!!(code&2);
    m.input.dash=!!(code&4);
    if(code&8)m.jumpBuf=.15;
  }
  function position(m,tr){
    m.s=tr.startS;m.d=0;m.y=tr.get(m.s,{}).y;
  }
  return {day,seed,season,tiers,limit,time,encode,apply,position};
})();
