import assert from 'node:assert/strict';
import {once} from 'node:events';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {board} from '../server/board.mjs';
import {day,verify} from '../server/replay.mjs';

const {season,limit}=vm.runInNewContext(readFileSync(new URL('../winter.js',import.meta.url),'utf8')+'\nWinter');
assert.equal(season('2026-11-30'),null);
assert.equal(season('2026-12-01'),2026);
assert.equal(season('2027-01-06'),2026);
assert.equal(season('2027-01-07'),null);
assert.equal(season('2027-12-01'),null);
assert.equal(season('2026-01-01'),null);
assert.equal(season('2028-01-02'),null);

const server=board(':memory:').listen(0,'127.0.0.1');
await once(server,'listening');
try {
  const url=process.env.TEST_BOARD_URL || 'http://127.0.0.1:'+server.address().port+'/api/winter';
  const date=day(),key='a'.repeat(32);
  const post=async(fields,status=200)=>{
    const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({date,key,...fields})});
    assert.equal(res.status,status);
    return res.json();
  };
  await post({date:'2000-01-01'},400);
  await post({key:'bad'},400);
  await post({ticks:1,codes:[1601]},422);
  await post({codes:[-1]},422);
  await post({codes:[3216]},422);
  await post({codes:[1.2]},422);
  await post({codes:new Array(limit+1).fill(1601)},422);
  const runs=[1600,1601,1605].map(code=>{
    const codes=new Array(limit).fill(code);
    const ticks=verify(date,codes);
    assert(ticks>0);
    return codes.slice(0,ticks);
  }).sort((a,b)=>a.length-b.length);
  const fast=runs[0],slow=runs.at(-1);
  assert(fast.length<slow.length);
  await post({codes:[...fast,1601]},422);
  assert.deepEqual((await (await fetch(url)).json()).rows,[]);
  await post({codes:slow});
  await post({codes:fast});
  const first=await post({codes:slow});
  assert.equal(first.rows.length,1);
  assert.equal(first.rows[0].ticks,fast.length);
  assert.equal((await post({key:'b'.repeat(32),codes:fast})).me.place,1);
  assert.equal((await post({key:'c'.repeat(32),codes:slow})).me.place,3);
  const result=await (await fetch(url)).json();
  assert.equal(result.me,null);
  assert.deepEqual(result.rows.map(row=>row.place),[1,1,3]);
  assert(!JSON.stringify(result).includes(key));
  for (const row of result.rows) assert.match(row.name,/^Racer [A-F0-9]{6}$/);
  console.log('PASS season boundaries, invalid replays, best-only, ties, daily aliases');
} finally { server.close(); }
