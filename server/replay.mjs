import vm from 'node:vm';
import {physics} from './physics.mjs';
export const {verify,day}=vm.runInNewContext(physics+'\n({verify,day})');
