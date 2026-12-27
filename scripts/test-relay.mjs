import {Rooms} from '../cloudflare/rooms.mjs';
import assert from 'node:assert/strict';
const rooms=new Rooms();
function open(packet){
  const ws=new EventTarget();
  ws.inbox=[];
  ws.send=data=>ws.inbox.push(JSON.parse(data));
  ws.close=()=>ws.dispatchEvent(new Event('close'));
  ws.emit=p=>ws.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(p)}));
  rooms.attach(ws);ws.emit(packet);return ws;
}
const host=open({op:'create'});
const {code}=host.inbox.shift();
assert.match(code,/^[A-Z2-9]{6}$/);
const guest=open({op:'join',code});
const {token}=guest.inbox.shift();
assert.equal(host.inbox.shift().op,'add');
guest.emit({op:'data',id:6,data:{t:'in'}});
assert.equal(host.inbox.shift().id,1);
guest.close();
host.emit({op:'data',id:1,data:{t:'roster'}});
const rejoin=open({op:'resume',token});
assert.equal(rejoin.inbox[1].data.t,'roster');
assert.equal(open({op:'resume',token}).inbox[0].op,'deny');
for(let i=0;i<6;i++)open({op:'join',code});
assert.equal(open({op:'join',code}).inbox[0].full,true);
host.emit({op:'leave'});
assert.equal(rooms.sessions.size+rooms.rooms.size,0);
console.log('PASS relay admission, seat binding, resume, capacity and cleanup');
