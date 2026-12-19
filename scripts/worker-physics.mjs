// Bundle the same verifier as static source. Workers don't need a JS evaluator.
import {writeFileSync} from 'node:fs';
import {physics} from '../server/physics.mjs';
writeFileSync(new URL('../cloudflare/physics.generated.mjs',import.meta.url),
  physics+'\nexport {verify,day};\n');
