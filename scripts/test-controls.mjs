import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8769;
const DEBUG_PORT = 9339;
const outDir = process.env.ROLLOUT_CONTROL_SHOTS || '/tmp/rollout-control-shots';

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
  await go(base,320,568,true);
  await waitSnap(s => s.mode === 'solo' && s.state === 'race','fresh solo');
  await evalJson("document.getElementById('coachSkip').click();true");
  let click = id => evalJson("document.getElementById("+JSON.stringify(id)+").click();true");
  let snap = () => evalJson('window.__rollout.snap()');
  let touch = async (id, check) => {
    const pt = await evalJson("(()=>{const el=document.getElementById("+JSON.stringify(id)+");const r=el.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};})()");
    assert(pt.hit, id+' is not obscured');
    delete pt.hit;
    await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
    try { return await waitSnap(check, id + ' action', 3500); }
    finally { await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); }
  };
  const corners=await evalJson("['btnGo','btnTouchJump','btnTouchDash','btnTouchBrake','steerPad','btnPower'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id,r.left,r.top,r.right,r.bottom,r.width,r.height]})");
  for (const [id,l,t,r,b,w,h] of corners) assert(l>=0&&t>=0&&r<=320&&b<=568&&w>=44&&h>=44,'Touch target '+id+JSON.stringify(corners));
  assert((await touch('btnGo',s=>s.accel)).accel,'accelerator holds');
  assert((await touch('btnTouchBrake',s=>s.brake)).brake,'brake holds');
  const before=await snap();
  assert((await touch('btnTouchJump',s=>s.jumps>before.jumps)).jumps>before.jumps,'jump fires');
  await waitSnap(()=>true,'after jump');
  assert((await touch('btnTouchDash',s=>s.dashT>0)).dashT>0,'dash spends charge');
  await shot('rollout-touch-buttons.png');
  await click('btnPause');
  await click('btnPauseSettings');
  assert(await evalJson("document.getElementById('scrSettings').classList.contains('on')"),'Settings available from pause');
  assert(await evalJson("(()=>{const p=document.querySelector('.settings-pit');return p.scrollWidth <= p.clientWidth + 1;})()"),'Settings has no horizontal clipping at 320px');
  await shot('rollout-race-settings.png');
  await evalJson("document.querySelector('[data-touch-layout=gestures]').click();document.querySelector('[data-joy=left]').click();true");
  assert(await evalJson("document.body.classList.contains('touch-gestures')&&document.body.classList.contains('joy-left')&&JSON.parse(localStorage.getItem('rollout_opts')).touchLayout==='gestures'"),'gesture and left steering choices persist');
  await click('btnSettingsBack');
  assert(await evalJson("document.getElementById('scrPause').classList.contains('on')"),'Done returns to pause');
  await click('btnResume');
  assert(!(await snap()).paused,'resume still works');
  await go(base,844,390,true);
  await waitSnap(s=>s.mode==='attract','reload returns to menu');
  assert(await evalJson("document.body.classList.contains('touch-gestures')&&document.body.classList.contains('joy-left')"),'saved choices retained after reload');
  assert(!errors.length && !failedUrls.some(e=>typeof e==='string'),JSON.stringify({errors,failedUrls}));
  console.log('PASS touch Go/Brake/Jump/Dash, 320px targets, pause settings, left-hand and gesture persistence');
} finally {browserWs.close();chrome.kill('SIGKILL');server.close();}
