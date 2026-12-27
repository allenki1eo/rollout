// Bundle the same WebGL build into one file for local review without a web server.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = file => readFileSync(new URL('../dist/' + file, import.meta.url));
const script = file => '<script>' + read(file).toString().replaceAll(/<\/script/gi, '<\\/script') + '</script>';
const url = file => 'data:' + (file.endsWith('.woff2') ? 'font/woff2' : 'image/webp') +
  ';base64,' + read(file).toString('base64');

const html = read('index.html').toString()
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => '<style>' + read(file) + '</style>')
  .replace(/url\(['"]?((?:fonts|art)\/[\w./-]+)['"]?\)/g, (_, file) => 'url(' + url(file) + ')')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => script(file))
  .replace('<script>\n(() =>', () => script('vendor/peerjs.min.js') + '\n<script>\n(() =>');

const target = resolve(process.argv[2] || 'Rollout-Preview.html');
let bundle=html;
const splits=process.argv.includes('--splits');
const bosses=process.argv.includes('--bosses');
const mayhem=process.argv.includes('--mayhem');
if(mayhem || bosses || splits || process.argv.includes('--tour')){
  const tour=readFileSync(new URL(mayhem?'./mayhem-tour.js':bosses?'./boss-tour.js':splits?'./split-tour.js':'./obstacle-tour.js',import.meta.url),'utf8');
  const boot='(async function boot(){';
  const menu="else { startAttract(); showScreen('scrMenu'); }";
  if(!bundle.includes(boot)||!bundle.includes(menu))throw Error('Missing tour insertion point');
  bundle=bundle.replace(boot,()=>tour+'\n'+boot)
    .replace(menu,"else { startAttract(); renderWorldPick(); showScreen('scrWorlds'); }")
    .replace("G.zen ? 'End Zen' : 'Quit to menu'",mayhem?"'Mayhem tour'":bosses?"'Boss tour'":splits?"'Shortcuts'":"'Obstacle tour'");
}
writeFileSync(target, bundle);
console.log(target);
