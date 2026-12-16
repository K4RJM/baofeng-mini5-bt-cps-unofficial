// SPDX-License-Identifier: GPL-3.0-or-later
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packet} from '../scripts/uv32-ranges.mjs';
import {saveDisplay,decodeDisplay} from '../scripts/uv32-pictures.mjs';
const response=n=>'#HR4 '+packet(Uint8Array.of(n));
const state=n=>({version:'1.1.78',powerDisplay:n});
const ready='#CLASSIC READY 1.1.78';
test('Power Display switches in both directions without writing picture data',async()=>{
 for(let from=0;from<=4;from++)for(let to=0;to<=4;to++){
  const calls=[],replies=[ready,response(from),response(to),response(to)];
  const result=await saveDisplay(async cmd=>{calls.push(cmd);return replies.shift()},state(from),to);
  assert.equal(result,to);
  const expected=['?CLASSIC','?HR4'];
  if(from!==to)expected.push('?HW4 '+packet(Uint8Array.of(from,to)),'?HR4');
  assert.deepEqual(calls,expected);
 }
});
test('Power Display rejects incomplete, stale, corrupt or unconfirmed writes',async()=>{
 for(const raw of ['#HR4 ERR',response(5),response(0)+'0','#HR4 010000',response(1).toLowerCase(),response(3)+'\n'])
  assert.throws(()=>decodeDisplay(raw));
 for(const value of [null,5,-1,1.5,'0',undefined]){
  await assert.rejects(saveDisplay(()=>assert.fail(),state(1),value),/Read Cable/);
  await assert.rejects(saveDisplay(()=>assert.fail(),state(value),1),/Read Cable/);
 }
 await assert.rejects(saveDisplay(()=>assert.fail(),{version:'1.1.77',powerDisplay:0},1),/Read Cable/);
 for(const replies of [['#CLASSIC READY 1.1.77'],[ready,response(2)],[ready,'#HR4 ERR'],
   [ready,response(0),'#HR4 ERR'],[ready,response(0),response(3),response(4)]]){
  const expectedCount=replies.length,local=state(0);let count=0;
  await assert.rejects(saveDisplay(async()=>{count++;return replies.shift()},local,3));
  assert.equal(count,expectedCount);
  assert.equal(local.powerDisplay,0);
 }
});
