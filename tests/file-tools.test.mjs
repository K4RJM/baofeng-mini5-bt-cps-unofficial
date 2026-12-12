import {test} from 'node:test';
import assert from 'node:assert/strict';
import {baofengCsv,encodeBytes,decodeBytes} from '../scripts/file-tools.mjs';
import {uv32Preview,uv32ImageToHex,uv32WorkspaceImage} from '../scripts/uat-uv32-edit.mjs';
import {importChannelCsv} from '../csv-import.mjs';
import {options,charset} from './fixtures.mjs';

test('Baofeng CHIRP CSV preserves split, tones, bandwidth and scan',()=>{
 const channel={rxFreq:'145.50000',txFreq:'144.90000',name:'CSV TEST',strRxCtsDcs:'110.9',strTxCtsDcs:'110.9',txPower:0,bandwide:1,scanAdd:0};
 const result=importChannelCsv(baofengCsv([{rxFreq:''},channel]),{options,charset});
 assert.equal(result.channels.length,1,JSON.stringify(result.rows));
 for(const [k,v] of Object.entries(channel))assert.equal(result.channels[0][k],v,k);
});
test('UV-32 Bluetooth workspace reopens with channel and settings bytes offline',()=>{
 const image=new Uint8Array(0x8340).fill(255);
 image[0x8002]=7;
 const next=decodeBytes(JSON.parse(JSON.stringify(encodeBytes(image))));
 assert.deepEqual(next,image);
 const restored=uv32WorkspaceImage({kind:'uv32-bluetooth-file',...uv32Preview(next),wireHex:uv32ImageToHex(next)});
 assert.deepEqual(restored.slice(0,32000),image.slice(0,32000));
 assert.deepEqual(restored.slice(0x8000),image.slice(0x8000));
});
