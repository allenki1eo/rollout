// A single bounded, ephemeral room directory for a small private beta.
// Socket admission is checked at the Worker edge. No D1 records or player names.
export class Rooms {
  constructor(){
    this.rooms=new Map();
    this.sessions=new Map();
  }
  fetch(){
    const pair=new WebSocketPair();
    const ws=pair[1];
    ws.accept();
    this.attach(ws);
    return new Response(null,{status:101,webSocket:pair[0]});
  }
  send(peer,packet){
    if(!peer)return;
    if(!peer.ws){
      if(packet.data?.t!=='s' && peer.queue.length<24)peer.queue.push(packet);
      return;
    }
    try{peer.ws.send(JSON.stringify(packet));}catch{peer.ws.close();}
  }
  remove(peer){
    if(!peer || !this.sessions.delete(peer.token))return;
    clearTimeout(peer.expiry);
    const r=peer.room;
    r.members.delete(peer.id);
    this.send(peer,{op:'end'});
    peer.ws?.close(1000,'Left');
    if(peer.id)this.send(r.members.get(0),{op:'drop',id:peer.id});
    else {
      this.rooms.delete(r.code);
      clearTimeout(r.timer);
      for(const guest of r.members.values())this.remove(guest);
    }
  }
  attach(ws){
    let peer,start=Date.now(),count=0;
    const timeout=setTimeout(()=>ws.close(1008,'Handshake'),8000);
    const deny=(full=false)=>{ws.send(JSON.stringify({op:'deny',full}));ws.close(1008,'Unavailable');};
    ws.addEventListener('close',()=>{
      clearTimeout(timeout);
      if(peer && peer.ws===ws && this.sessions.has(peer.token)){
        peer.ws=null;
        peer.expiry=setTimeout(()=>this.remove(peer),8500);
      }
    });
    ws.addEventListener('message',({data})=>{
      if(typeof data!=='string'||data.length>(peer?.id===0?16384:1024))return ws.close(1009,'Size');
      if(Date.now()-start>=1000){start=Date.now();count=0;}
      if(++count>(peer?.id===0?420:90))return ws.close(1008,'Rate');
      let m;
      try{m=JSON.parse(data);}catch{return deny();}
      if(!m||typeof m!=='object')return deny();
      if(!peer){
        clearTimeout(timeout);
        if(m.op==='resume'){
          const old=this.sessions.get(m.token);
          if(!old || old.ws)return deny();
          clearTimeout(old.expiry);peer=old;peer.ws=ws;
        }else{
          let room,id=0;
          if(m.op==='create' && this.rooms.size<128){
            let code;
            do{code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');}while(this.rooms.has(code));
            room={code,members:new Map(),next:1};
            this.rooms.set(code,room);
            room.timer=setTimeout(()=>this.remove(room.members.get(0)),7200000);
          }else if(m.op==='join'){
            room=this.rooms.get(m.code);
            if(!room?.members.get(0)?.ws)return deny();
            if(room.members.size>=8)return deny(true);
            id=room.next++;
          }else return deny();
          peer={id,room,ws,queue:[],token:crypto.randomUUID()};
          room.members.set(id,peer);this.sessions.set(peer.token,peer);
          if(id)this.send(room.members.get(0),{op:'add',id});
        }
        this.send(peer,{op:'ready',code:peer.room.code,token:peer.token});
        for(const queued of peer.queue.splice(0))this.send(peer,queued);
        return;
      }
      if(peer.ws!==ws||!this.sessions.has(peer.token))return;
      if(m.op==='leave')return this.remove(peer);
      if(m.op==='ping')return this.send(peer,{op:'pong',at:m.at});
      const target=peer.room.members.get(peer.id?0:m.id);
      if(!target||target===peer)return;
      if(m.op==='drop')return this.remove(peer.id?peer:target);
      if(m.op!=='data'||!m.data || typeof m.data!=='object')return;
      if(peer.id && !['hello','in','perk'].includes(m.data.t))return;
      this.send(target,{op:'data',id:peer.id,data:m.data});
    });
  }
}
