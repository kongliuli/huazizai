import {writeFileSync} from 'node:fs';
import {bundle} from '../shared/pack.mjs';
writeFileSync(new URL('化自在工具箱.html',import.meta.url),bundle('tools'));
