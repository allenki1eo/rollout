// Both transports expose one ordered channel per guest. The host still runs
// the simulation, validates slots and decides when a heat can start.
const RoomLink = (() => {
  const endpoint = document.querySelector('meta[name=rollout-rooms]')?.content;
  const cancelled = () => new DOMException('Room closed', 'AbortError');
  const brokerError = 'Room service unreachable. Try Wi-Fi or mobile data, then retry.';
  const channelError = 'Could not connect to the host. Keep both games open and try another network.';
  const missing = 'Room not found. Check the code and ask the host to keep the lobby open.';
  const random = (size, alphabet) => Array.from(crypto.getRandomValues(new Uint8Array(size)),
    n => alphabet[n % alphabet.length]).join('');
  function wait(signal, ms, reason, setup){
    return new Promise((resolve,reject) => {
      if(signal.aborted)return reject(cancelled());
      let settled=false;
      function finish(error,value){
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        signal.removeEventListener('abort',abort);
        if(error)reject(error);else resolve(value);
      }
      const abort=()=>finish(cancelled());
      const timer=setTimeout(()=>finish(new Error(reason)),ms);
      signal.addEventListener('abort',abort,{once:true});
      try {setup(finish);} catch(e){finish(e);}
    });
  }

  // Keep the bundled PeerJS TURN relays available for restrictive NATs.
  // Generating the guest ID locally also removes the cross-origin /id request.
  async function openPeer(id,signal){
    for(let attempt=0;attempt<2;attempt++){
      let peer;
      try{
        return await wait(signal,9000,brokerError,finish=>{
          const config=window.peerjs?.util?.defaultConfig;
          const options={secure:true,debug:0};
          if(config?.iceServers) options.config={...config,iceServers:[
            ...config.iceServers,{urls:'stun:global.stun.twilio.com:3478'}
          ]};
          peer=new window.Peer(id || 'rollout-guest-'+random(22,'abcdefghijklmnopqrstuvwxyz012345'),options);
          peer.on('open',()=>finish(null,peer));
          peer.on('error',e=>finish(e));
          peer.on('disconnected',()=>finish(new Error(brokerError)));
        });
      }catch(e){
        peer?.destroy();
        if(signal.aborted)throw cancelled();
        if(e.type==='unavailable-id')throw e;
        if(e.type==='browser-incompatible')throw new Error('This browser needs WebRTC. Try Chrome or Firefox.');
        if(attempt)throw new Error(brokerError);
        await wait(signal,2000,brokerError,done=>setTimeout(done,650));
      }
    }
  }

  // Relay codes use six characters. Five-character invites always use PeerJS.
  function relay(code,signal,accept,lost,status=()=>{}){
    const hosting=!code;
    const channels=new Map();
    let socket,ready=false,closed=false,token,attempt=0,retry,heartbeat;
    function destroy(){
      closed=true;
      clearTimeout(retry);clearInterval(heartbeat);
      if(token && socket?.readyState===WebSocket.OPEN)send({op:'leave'});
      for(const channel of channels.values())channel.remoteClose();
      socket?.close();
    }
    function send(packet){
      if(socket.readyState!==WebSocket.OPEN)return;
      if(socket.bufferedAmount>96000 && packet.data?.t==='s')return;
      socket.send(JSON.stringify(packet));
    }
    function channel(id){
      const handlers=new Map();
      const c={
        connectionId:id, open:true,
        on(event,fn){
          if(!handlers.has(event))handlers.set(event,[]);
          handlers.get(event).push(fn);
        },
        emit(event,value){for(const fn of handlers.get(event)||[])fn(value);},
        send(data){if(c.open)send({op:'data',id,data});},
        close(){if(c.open)send({op:'drop',id});c.remoteClose();},
        remoteClose(){
          if(!c.open)return;
          c.open=false;channels.delete(id);
          if(!closed)c.emit('close');
        }
      };
      channels.set(id,c);
      return c;
    }
    return wait(signal,10000,'Room relay timed out. Reopen the host’s game link.',finish=>{
      if(!endpoint)return finish(new Error('Open the same game link as the host to join a six-character room.'));
      const url=new URL(endpoint,location.href);
      if(url.protocol==='https:')url.protocol='wss:';
      if(url.protocol==='http:' && url.origin===location.origin)url.protocol='ws:';
      if(url.protocol!=='wss:' && !(url.protocol==='ws:' && location.protocol==='http:' && url.host===location.host))
        return finish(new Error('Invalid room service address.'));
      function open(){
      if(closed || signal.aborted)return;
      socket=new WebSocket(url);
      socket.onopen=()=>send(token?{op:'resume',token}:{op:hosting?'create':'join',code});
      socket.onclose=()=>{
        if(closed)return;
        clearInterval(heartbeat);
        if(ready && token && attempt<3){
          status('Reconnecting…');retry=setTimeout(open,400*++attempt);return;
        }
        if(ready)lost();else finish(new Error('Room relay unavailable. Check your connection and retry.'));
      };
      socket.onmessage=e=>{
        if(closed || signal.aborted)return;
        let packet;
        try{packet=JSON.parse(e.data);}catch{return;}
        const {op,id,data}=packet;
        if(op==='pong'){
          if(performance.now()-packet.at>450)status('Slow connection');
          return;
        }
        if(ready && (op==='deny'||op==='end')){token=null;lost();return;}
        if(op==='ready' && packet.token){
          token=packet.token;
          clearInterval(heartbeat);
          heartbeat=setInterval(()=>send({op:'ping',at:performance.now()}),10000);
          if(ready){attempt=0;status('Reconnected');return;}
        }
        if(!ready){
          if(op==='deny')return finish(new Error(packet.full?'This room is full.':missing));
          if(op!=='ready' || !/^[A-Z2-9]{6}$/.test(packet.code))return;
          ready=true;
          finish(null,{code:packet.code,client:hosting?null:channel(0),destroy});
          return;
        }
        if(op==='add' && hosting && !channels.has(id))accept(channel(id));
        if(op==='drop')channels.get(id)?.remoteClose();
        if(op==='data')channels.get(id)?.emit('data',data);
      };
      }
      open();
    }).catch(err=>{destroy();throw err;});
  }

  // An open WebRTC channel does not mean that the host accepted this guest.
  // Wait for welcome or deny, with listeners attached before sending hello.
  function join(c,peer,signal,hello,receive,lost){
    return wait(signal,20000,channelError,finish=>{
      let welcomed=false,sent=false;
      function greet(){
        if(!sent && !signal.aborted){sent=true;c.send(hello);}
      }
      const drop=()=>{
        if(signal.aborted)return;
        if(welcomed)lost();else finish(new Error(channelError));
      };
      c.on('error',drop);c.on('close',drop);
      peer?.on('error',e=>{if(!welcomed)finish(new Error(e.type==='peer-unavailable'?missing:channelError));});
      c.on('data',msg=>{
        if(signal.aborted)return;
        if(!welcomed){
          if(msg?.t==='deny')return finish(new Error(String(msg.why||'Room unavailable.').slice(0,120)));
          if(msg?.t!=='welcome' || !Number.isInteger(msg.slot) || msg.slot<1 || msg.slot>7)return;
          welcomed=true;
          finish();
        }else if(msg?.t==='welcome')return;
        receive(msg);
      });
      c.on('open',greet);
      if(c.open)greet();
    });
  }
  return {endpoint,random,openPeer,relay,join};
})();
