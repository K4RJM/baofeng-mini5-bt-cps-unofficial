import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {firmwareChanges,latestVersion} from '../scripts/uv32-firmware.mjs';

test('offer only changes newer than the identified Classic version',()=>{
  for(const value of [null,undefined,'','stock','1.1.x','1.1.4','1.1.10','2.0']){
    assert.deepEqual(firmwareChanges(value),[]);
  }
  assert.deepEqual(firmwareChanges('1.1.3').map(([v])=>v),['1.1.4']);
  assert.deepEqual(firmwareChanges('1.1'),firmwareChanges('1.1.0'));
  assert.equal(firmwareChanges('1.0').length,5);
});
test('integrated installer matches the checked release file',async()=>{
  const path=new URL('../assets/Ham-Rx_Classic_Flasher_'+latestVersion+'.html',import.meta.url);
  const bytes=await readFile(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'d0c8145bcb41813da1e875691924d1b6cd538fbd9c05304186677d293a5995b2');
});
