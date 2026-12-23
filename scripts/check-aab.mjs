import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [bundle,tool,mode]=process.argv.slice(2);
if(!bundle||!tool)throw Error('Usage: node scripts/check-aab.mjs app.aab bundletool.jar [--unsigned-review]');
const run=(bin,args)=>execFileSync(bin,args,{encoding:'utf8'});
const bt=(...args)=>run('java',['-jar',tool,...args,'--bundle='+bundle]);
bt('validate');
const manifest=bt('dump','manifest','--module=base');
assert.match(manifest,/package="tz\.co\.hanki\.rollout"/);
assert.match(manifest,/android:minSdkVersion="24"/,'Play automatic protection requires at least API 24');
assert.match(manifest,/android:targetSdkVersion="36"/);
assert.match(manifest,/android:versionCode="3"/);
assert.doesNotMatch(manifest,/AD_ID|AD_SERVICES|com\.google\.android\.gms\.ads|APPLICATION_ID|android:debuggable="true"/i);
const files=run('jar',['tf',bundle]);
for (const name of ['index.html','winter.js','postrace.js','snowfall.js','vendor/three.min.js','art/worlds/snowfall.webp'])
  assert(files.includes('base/assets/public/'+name),'Missing '+name);
console.log('Bundletool validation passed. Rollout 1.0.0 (3), minimum 24, target 36, no ad declarations.');
if(mode==='--unsigned-review'){
  console.log('Review only. Upload signature not checked.');
} else {
  const status=run('jarsigner',['-J-Duser.language=en','-verify',bundle]);
  assert(status.includes('jar verified.') && !status.includes('unsigned entries'),'Upload signature required');
  assert.doesNotMatch(run('keytool',['-printcert','-jarfile',bundle]),/CN=Android Debug/i);
  console.log('Bundle signed. Compare the certificate fingerprint with the Play Console upload key.');
}
