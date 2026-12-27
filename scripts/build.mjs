import { cp, mkdir, rm, stat, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
process.chdir(root);

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp('index.html', path.join(dist, 'index.html'));
const endpoint = process.env.ROLLOUT_BOARD_URL;
if (endpoint) {
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.pathname !== '/api/winter' || url.search || url.hash) throw Error('Expected HTTPS /api/winter endpoint');
  const file = path.join(dist, 'index.html');
  await writeFile(file,(await readFile(file,'utf8')).replace('name="rollout-board" content=""',
    'name="rollout-board" content="' + url.href + '"'));
}
const rooms=process.env.ROLLOUT_ROOMS_URL;
if(rooms){
  const url=new URL(rooms);
  if(url.protocol!=='wss:' || url.username || url.password || url.pathname!=='/rooms' || url.search || url.hash)
    throw Error('Expected a WSS /rooms endpoint');
  const file=path.join(dist,'index.html');
  await writeFile(file,(await readFile(file,'utf8')).replace('name="rollout-rooms" content=""',
    'name="rollout-rooms" content="'+url.href+'"'));
}
await cp('room-link.js',path.join(dist,'room-link.js'));
await cp('postrace.js', path.join(dist, 'postrace.js'));
for(const file of ['world-obstacles.js','world-models.js','detours.js','pack.js','race-effects.js','album.js','mayhem.js','mayhem-models.js','championship.js','glass.js','trophies.js','split-models.js'])await cp(file,path.join(dist,file));
await cp('hazards.js', path.join(dist, 'hazards.js'));
await cp('tabletop.js', path.join(dist, 'tabletop.js'));
await cp('snowfall.js', path.join(dist, 'snowfall.js'));
await cp('winter.js', path.join(dist, 'winter.js'));
await cp('coast.js', path.join(dist, 'coast.js'));
await cp('mobile-native.js', path.join(dist, 'mobile-native.js'));
await cp('race-program.css', path.join(dist, 'race-program.css'));
await cp('race-controls.css', path.join(dist, 'race-controls.css'));
await cp('race-expansion.css', path.join(dist, 'race-expansion.css'));
await cp('race-overhaul.css', path.join(dist, 'race-overhaul.css'));
await cp('art', path.join(dist, 'art'), { recursive: true });
await cp('vendor', path.join(dist, 'vendor'), { recursive: true });
await cp('fonts', path.join(dist, 'fonts'), { recursive: true });

const html = await stat(path.join(dist, 'index.html'));
const three = await stat(path.join(dist, 'vendor', 'three.min.js'));
console.log(`Built dist/ for Android & Web:`);
console.log(`  dist/index.html ${(html.size / 1024).toFixed(0)} KB`);
console.log(`  dist/vendor/three.min.js ${(three.size / 1024).toFixed(0)} KB`);
