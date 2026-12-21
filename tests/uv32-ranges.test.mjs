import test from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode,packet,save,steps,rangeCapable} from '../scripts/uv32-ranges.mjs';
test('Classic VFO independent limits, fallback, precision and step labels',()=>{
 const bytes=encode([['146.61001','146.97'],['442','449.99999']]);
 assert.deepEqual([...new Uint32Array(bytes.buffer)],[14661001,14697000,44200000,44999999]);
 assert.deepEqual(decode('#HR3 '+packet(bytes)),bytes);
 assert.deepEqual([...encode([null,['445','447']]).slice(0,8)],Array(8).fill(0));
 for(const a of ['99','145.000001','145e0','','-1','600','149'])assert.throws(()=>encode([[a,'148'],null]));
 for(const v of ['1.1.61','1.1.62','1.1.63','1.1.64','1.1.75','1.1.76','1.1.77','1.1.78','1.1.79','1.1.80','1.1.81','1.1.82','1.1.83','1.1.84','1.1.85','1.1.86','1.1.94','1.1.96','1.1.104','1.1.105','1.1.106','1.1.107','1.1.108','1.1.109','1.1.110','1.1.111','1.1.112','1.1.113','1.1.114','1.1.115','1.1.116','1.1.117','1.1.118','1.1.119','1.1.120'])assert.equal(rangeCapable(v),true);
 assert.equal(steps.length,8);assert.equal(rangeCapable('1.1.58'),false);
 assert.equal(packet(new TextEncoder().encode('123456789')).slice(-4),'29B1');
});
test('Classic VFO compare, write and readback guard',async()=>{
 const data=encode([null,null]),next=encode([['145','147'],null]),state={version:'1.1.61',data};
 let live=data,writes=0;
 const ask=async cmd=>{
  if(cmd==='?CLASSIC')return '#CLASSIC READY 1.1.61';
  if(cmd.startsWith('?HW3 ')){assert.equal(cmd,'?HW3 '+packet([...data,...next]));writes++;live=next;}
  else assert.equal(cmd,'?HR3');
  return '#HR3 '+packet(live);
 };
 await save(ask,state,next);
 await assert.rejects(save(ask,state,next),/changed/);
 await assert.rejects(save(ask,{...state,version:'1.1.62'},next),/version/);
 assert.equal(writes,1);
 assert.throws(()=>decode('#HR3 '+'0'.repeat(36)),/checksum/);
});