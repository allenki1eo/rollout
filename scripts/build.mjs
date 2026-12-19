import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
process.chdir(root);

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp('index.html', path.join(dist, 'index.html'));
await cp('race-program.css', path.join(dist, 'race-program.css'));
await cp('race-controls.css', path.join(dist, 'race-controls.css'));
await cp('race-expansion.css', path.join(dist, 'race-expansion.css'));
await cp('race-overhaul.css', path.join(dist, 'race-overhaul.css'));
await cp('art', path.join(dist, 'art'), { recursive: true });
await cp('vendor', path.join(dist, 'vendor'), { recursive: true });
await cp('fonts', path.join(dist, 'fonts'), { recursive: true });

const zipPath = path.join(root, 'rollout-crazygames.zip');
await rm(zipPath, { force: true });
try {
  execSync('zip -r -9 -X ../rollout-crazygames.zip .', { cwd: dist, stdio: 'inherit' });
} catch {
  execSync(
    'python3 -c "import os, zipfile; z=zipfile.ZipFile(\'../rollout-crazygames.zip\', \'w\', zipfile.ZIP_DEFLATED, compresslevel=9); [z.write(os.path.join(r,f), os.path.relpath(os.path.join(r,f), \'.\')) for r,_,fs in os.walk(\'.\') for f in sorted(fs)]; z.close()"',
    { cwd: dist, stdio: 'inherit' }
  );
}

const zip = await stat(zipPath);
const html = await stat(path.join(dist, 'index.html'));
const three = await stat(path.join(dist, 'vendor', 'three.min.js'));
console.log(`dist/index.html ${(html.size / 1024).toFixed(0)} KB`);
console.log(`dist/vendor/three.min.js ${(three.size / 1024).toFixed(0)} KB`);
console.log(`rollout-crazygames.zip ${(zip.size / 1024 / 1024).toFixed(2)} MB`);
if (zip.size > 20 * 1024 * 1024) {
  console.error('Zip is over the 20 MB mobile-homepage initial-download guide.');
  process.exit(1);
}
