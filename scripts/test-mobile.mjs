import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8766;
const DEBUG_PORT = 9333;
const outDir = process.env.ROLLOUT_SHOTS || '/tmp/rollout-mobile-shots';

await mkdir(outDir, { recursive: true });

function contentType(file){
  const ext = path.extname(file);
  return { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.css': 'text/css', '.webp': 'image/webp', '.md': 'text/plain' }[ext] || 'application/octet-stream';
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(root, 'dist', rel));
  if (!file.startsWith(root)){ res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err){ res.writeHead(404); res.end('missing ' + rel); return; }
    res.writeHead(200, { 'Content-Type': contentType(file), 'Cache-Control': 'no-store' });
    if(process.env.SPARSE_DRAW && rel==="/index.html"){
      data=data.toString().replace("renderer.render(scene, camera);",
        "if(!window.draw||now-window.draw>750){window.draw=now;renderer.render(scene, camera);}");
    }
    res.end(data);
  });
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const chrome = spawn(process.env.CHROME_BIN || 'chromium', [
  '--headless=new',
  '--no-sandbox',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--remote-debugging-port=' + DEBUG_PORT,
  '--user-data-dir=/tmp/rollout-chrome-' + Date.now(),
  '--window-size=1280,720',
  'about:blank',
], { stdio: 'ignore' });

function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

async function debuggerWs(){
  for (let i = 0; i < 40; i++){
    try {
      const res = await fetch('http://127.0.0.1:' + DEBUG_PORT + '/json/version');
      const j = await res.json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl;
    } catch (e) {}
    await sleep(150);
  }
  throw new Error('Chrome debugger did not open');
}

const browserWs = new WebSocket(await debuggerWs());
await new Promise((res, rej) => { browserWs.onopen = res; browserWs.onerror = rej; });

let nextId = 0;
const pending = new Map();
const sessions = new Map();
browserWs.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)){
    const p = pending.get(msg.id); pending.delete(msg.id);
    msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result);
    return;
  }
  if (msg.method === 'Target.attachedToTarget'){
    const sid = msg.params.sessionId;
    const bag = sessions.get(sid);
    if (bag) bag.onMessage(msg);
  }
  if (msg.sessionId && sessions.has(msg.sessionId)){
    sessions.get(msg.sessionId).onMessage(msg);
  }
};
function browserSend(method, params = {}){
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    browserWs.send(JSON.stringify({ id, method, params }));
  });
}

function makeSession(sessionId){
  const listeners = [];
  const bag = {
    onMessage(msg){
      if (msg.id && bag.pending.has(msg.id)){
        const p = bag.pending.get(msg.id); bag.pending.delete(msg.id);
        msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result);
        return;
      }
      if (msg.method) for (const fn of listeners) fn(msg);
    },
    pending: new Map(),
  };
  sessions.set(sessionId, bag);
  function send(method, params = {}){
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      bag.pending.set(id, { resolve, reject });
      browserWs.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  return { send, on: fn => listeners.push(fn) };
}

await browserSend('Target.setDiscoverTargets', { discover: true });
const { targetId } = await browserSend('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await browserSend('Target.attachToTarget', { targetId, flatten: true });
const page = makeSession(sessionId);

const errors = [];
const failedUrls = [];
page.on(msg => {
  if (msg.method === 'Runtime.exceptionThrown'){
    const d = msg.params.exceptionDetails;
    errors.push('exception: ' + (d.exception && d.exception.description || d.text));
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error'){
    const text = msg.params.args.map(a => a.value || a.description || '').join(' ');
    if (/crazygames|sdk/i.test(text)) return;
    errors.push('console: ' + text);
  } else if (msg.method === 'Network.loadingFailed'){
    const url = msg.params.errorText + ' ' + (msg.params.type || '');
    failedUrls.push(msg.params);
  } else if (msg.method === 'Network.responseReceived'){
    const { response } = msg.params;
    if (response.status >= 400 && !/crazygames/.test(response.url)) failedUrls.push(response.url + ' ' + response.status);
  }
});

await page.send('Runtime.enable');
await page.send('Page.enable');
await page.send('Network.enable');
await page.send('Network.setBlockedURLs', { urls: ['*crazygames.com*'] });
await page.send('Log.enable').catch(() => {});

async function go(url, width, height, mobile){
  await page.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: !!mobile,
  });
  if (mobile) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  else await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await page.send('Page.navigate', { url });
  
  for (let i = 0; i < 80; i++){
    const ready = await page.send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
    if (ready.result.value === 'complete') break;
    await sleep(100);
  }
}

async function evalJson(expr){
  const r = await page.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

async function waitSnap(pred, label, ms = 65000){
  const start = Date.now();
  let last = null;
  while (Date.now() - start < ms){
    last = await evalJson('window.__rollout ? window.__rollout.snap() : null');
    if (last && pred(last)) return last;
    await sleep(200);
  }
  throw new Error(label + ' timed out. last=' + JSON.stringify(last) + ' errors=' + errors.join(' | '));
}

async function shot(name, dir = outDir){
  const r = await page.send('Page.captureScreenshot', { format: 'png' });
  const file = path.join(dir, name);
  await writeFile(file, Buffer.from(r.data, 'base64'));
  return file;
}

async function key(code, type){
  await page.send('Input.dispatchKeyEvent', { type, key: code, code, windowsVirtualKeyCode: 0 });
}

const assert = (ok, expected) => { if (!ok) throw new Error(expected); };
const base = 'http://127.0.0.1:' + PORT + '/index.html?debug=1';

try {
  await go(base, 390, 844, true);
  await waitSnap(s => s.mode === 'solo' && s.racers === 30, 'first-run solo');
  const routes = await evalJson('window.__rollout.courseCheck().filter(t=>t.valid).length');
  assert(routes === 60, '60 valid authored heats and multiplayer generator unchanged');
  await waitSnap(s => s.coach === 'steer', 'practice is ready');
  await evalJson("document.getElementById('coachSkip').click();true");
  await waitSnap(s => s.state === 'race', 'race starts');
  const before = await evalJson('window.__rollout.snap()');
  const tap = () => Promise.all([
    page.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:220,y:515}]}),
    page.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]})
  ]);
  await waitSnap(s=>s.accel && s.s>before.s,'automatic touch acceleration');
  await shot('rollout-race-mobile.png');

  await evalJson("localStorage.setItem('rollout_coach','1'); localStorage.setItem('rollout_world','toy'); localStorage.setItem('rollout_prog',JSON.stringify({xp:450})); true");
  for (const [w,h] of [[320,568],[390,844],[844,390]]) {
    await go(base,w,h,true);
    await waitSnap(s => s.mode === 'attract', 'menu returns');
    const viewport = await evalJson(`(() => {
      return ['btnPlay','btnZen','btnCourse','btnWorlds','btnSettings'].every(id => {
        const r = document.getElementById(id).getBoundingClientRect();
        return r.width > 40 && r.height > 40 && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1;
      });
    })()`);
    assert(viewport, 'all first actions fit at ' + w + 'x' + h);
    if(w===390) await shot('rollout-menu-mobile.png');
  }
  await go(base,390,844,true);
  await waitSnap(s => s.mode === 'attract','menu for world picker');
  await evalJson("document.getElementById('btnCourse').click();document.getElementById('wNext').click();true");
  const picker = await evalJson(`(() => {
    const r = document.getElementById('worldCard').getBoundingClientRect();
    return {name:document.getElementById('wName').textContent, line:document.querySelector('#heatList li').textContent, art:getComputedStyle(document.querySelector('.world-art')).backgroundImage, open:!document.getElementById('btnWorldPlay').disabled, inside:r.top>=0&&r.bottom<=innerHeight};
  })()`);
  assert(picker.name === 'Jungle Temple' && picker.line.includes('Baobab Run') && picker.art.includes('savanna.webp') && picker.open && picker.inside, 'Jungle Temple ticket, progression and locally packed image');
  await shot('rollout-worlds-mobile.png');
  await evalJson("document.getElementById('btnWorldPlay').click();true");
  await waitSnap(s => s.mode === 'solo' && s.racers === 30, 'Jungle Temple starts');
  assert(await evalJson("window.__rollout.snap().route === 'Baobab Run' && window.__rollout.snap().terrainPatches >= 6"), 'Jungle Temple uses authored mud course');
  await evalJson("document.getElementById('btnPause').click(); true");
  assert(await evalJson('window.__rollout.snap().paused'), 'pause works');
  await evalJson("document.getElementById('btnResume').click(); true");
  assert(!(await evalJson('window.__rollout.snap().paused')), 'resume works');
  await waitSnap(s => s.state === 'race', 'Jungle Temple running');
  // Wait for the simulation to see the contact, including on software WebGL.
  const twoFrames = () => evalJson("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))");
  const warpToOrb = kind => evalJson(`(() => {const a=window.__rollout;const o=a.orbs().find(v=>v.kind==='${kind}');return !!o&&a.warp(o.s,o.d,0);})()`);
  assert(await warpToOrb('shield'), 'shield spawned');
  await twoFrames();
  assert(await evalJson("window.__rollout.power().slot === 'shield' && window.__rollout.power().shield === 0"), 'pickup is stored, not active');
  assert(await warpToOrb('magnet'), 'magnet spawned');
  await twoFrames();
  assert(await evalJson("window.__rollout.power().slot === 'shield' && !window.__rollout.orbs().find(o=>o.kind==='magnet').taken"), 'full slot cannot consume another pickup');
  await tap();
  await sleep(350);
  assert(await evalJson("window.__rollout.power().active === 'shield' && window.__rollout.power().shield === 1"), 'single tap arms one-hit shield');
  await shot('rollout-power-mobile.png');

  await evalJson("localStorage.setItem('rollout_coins','250');localStorage.setItem('rollout_world','coast');true");
  await go(base,390,844,true);
  await waitSnap(s => s.mode === 'attract' && s.coins === 250, 'garage budget loaded');
  await evalJson("document.getElementById('btnSkins').click();document.querySelector('[data-skin=reef]').click();document.getElementById('skinAct').click();true");
  assert(await evalJson("!document.getElementById('skinConfirm').hidden && document.getElementById('skinBalancePreview').textContent.includes('70 coins left') && window.__rollout.snap().coins===250"), 'balance preview precedes debit');
  await evalJson("document.getElementById('skinCancel').click();true");
  assert(await evalJson("window.__rollout.snap().coins===250 && !JSON.parse(localStorage.getItem('rollout_owned')||'[]').includes('reef')"), 'cancel spends nothing');
  await evalJson("document.getElementById('skinAct').click();document.getElementById('skinBuy').click();document.getElementById('skinBuy').click();true");
  assert(await evalJson("window.__rollout.snap().coins===70 && localStorage.getItem('rollout_skin')!=='reef' && JSON.parse(localStorage.getItem('rollout_owned')).includes('reef')"), 'purchase once, equip separately');
  await evalJson("document.getElementById('skinOwned').click();document.getElementById('skinAct').click();true");
  assert(await evalJson("localStorage.getItem('rollout_skin')==='reef' && document.querySelectorAll('#skinGrid .skin').length===8 && !!document.querySelector('[data-skin=sunburst]')"), 'equip and owned filter persist');
  await shot('rollout-garage-mobile.png');
  await go(base,390,844,true);
  await waitSnap(s=>s.mode==='attract'&&s.coins===70,'purchase survived reload');
  await evalJson("document.getElementById('btnSkins').click();true");
  assert(await evalJson("document.querySelector('[data-skin=reef]').classList.contains('eq')"), 'equipped skin survived reload');
  await evalJson("document.getElementById('btnSkinsBack').click();true");
  await evalJson("document.getElementById('btnCourse').click();true");
  assert(await evalJson("document.getElementById('wName').textContent==='Coral Coast' && getComputedStyle(document.querySelector('.world-art')).backgroundImage.includes('coast.webp')"), 'Coast world and local art');
  await shot('rollout-coast-picker.png');
  await evalJson("document.getElementById('btnWorldPlay').click();true");
  await waitSnap(s=>s.mode==='solo'&&s.route==='Breakwater'&&s.state==='race','Coast starts');
  assert(await warpToOrb('nitro'), 'nitro spawned');
  await twoFrames();
  assert(await evalJson("window.__rollout.power().slot === 'nitro'"), 'Nitro stored');
  await Promise.all([tap(),tap()]);
  await waitSnap(s=>s.dashT>0,'dash with power held');
  await sleep(350);
  assert(await evalJson("window.__rollout.power().slot === 'nitro'"), 'double tap preserves the held pickup');
  // The pickup sits in a peg field. Isolate the burst from collisions on a clear straight.
  await evalJson('window.__rollout.warp(42,0,1)');
  const speedBefore = await evalJson('window.__rollout.snap().vs');
  await tap();
  const postTap = await evalJson(`new Promise(resolve=>{
    const start=performance.now();
    function check(){
      const api=window.__rollout, slot=api.power().slot;
      if(slot===null || performance.now()-start>3000) resolve({slot,speed:api.snap().vs});
      else requestAnimationFrame(check);
    }
    check();
  })`);
  assert(postTap.speed > speedBefore+5 && postTap.slot === null, 'Nitro adds a one-shot speed burst '+JSON.stringify({speedBefore,postTap}));
  await shot('rollout-coast-race.png');

  await evalJson("localStorage.setItem('rollout_world','copper');true");
  await go(base,390,844,true);
  await waitSnap(s=>s.mode==='attract','Copperworks menu');
  await evalJson("document.getElementById('btnPlay').click();true");
  await waitSnap(s=>s.mode==='solo'&&s.route==='Shift Change'&&s.state==='race','Copperworks starts');
  await shot('rollout-copper-race.png');
  // Exercise the real qualification transition from just before the finish.
  await evalJson("(()=>{const a=window.__rollout;const run=a.snap();a.armCut();return a.warp(run.finish-1.6,0,15);})()");
  await waitSnap(s=>s.state==='perk'&&s.stage===1,'qualified for next heat');
  assert(await evalJson("!document.getElementById('perkNextHeat').hidden && document.getElementById('perkNextHeat').textContent.includes('Copper Coils')"), 'next course appears on upgrade screen');
  await shot('rollout-next-heat.png');

  assert(!errors.length && !failedUrls.some(e => typeof e === 'string'), JSON.stringify({errors,failedUrls}));
  console.log(JSON.stringify({routes, sizes:['320x568','390x844','844x390'], tested:'fresh solo, touch throttle, art/unlock, authored Jungle Temple/Coast/Copperworks, pause/resume, shield and Nitro, garage purchase/equip/reload, next-heat transition', screenshots:outDir}));
} finally {
  browserWs.close();
  chrome.kill('SIGKILL');
  server.close();
}
