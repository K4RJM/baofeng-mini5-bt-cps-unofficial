import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readUv32Serial,readUv32SerialImage,UV32_SERIAL_BAUD} from '../scripts/uat-uv32-serial.mjs';

function fakePort({badAt=-1,identity='UV32PRO',firmware=''}={}){
 const replies=[],writes=[];let closed=false,locked=false;
 const port={
  async open(options){assert.equal(options.baudRate,115200);locked=true;},
  readable:{getReader(){return {async read(){if(!replies.length)throw Error('No simulated reply');return {done:false,value:replies.shift()};},async cancel(){},releaseLock(){}};}},
  writable:{getWriter(){return {async write(bytes){
   const b=Uint8Array.from(bytes);writes.push(b);
   if(b.length===1&&b[0]===0x45)replies.push(Uint8Array.of(6));
   else if(b[0]===0x3f)replies.push(firmware?new TextEncoder().encode(firmware+'\n'):Uint8Array.of(21));
   else if(writes.length===1)replies.push(Uint8Array.of(6));
   else if(writes.length===2)replies.push(new Uint8Array(16));
   else if(writes.length===3)replies.push(new TextEncoder().encode(identity));
   else if(writes.length===4)replies.push(Uint8Array.of(6));
   else{const address=b[1]*256+b[2],block=address/64;assert.deepEqual([...b],[0x52,b[1],b[2],64]);
    replies.push(Uint8Array.of(block===badAt?0:0x52,b[1],b[2],64,...new Array(64).fill(255)));}
  },releaseLock(){}};}},
  async close(){closed=true;locked=false;}
 };
 return {port,writes,get closed(){return closed;},get locked(){return locked;}};
}

test('UV-32 cable reads 500 validated blocks, closes port, never writes memory',async()=>{
 const f=fakePort(),report=await readUv32Serial(f.port);
 assert.equal(UV32_SERIAL_BAUD,115200);assert.equal(report.completedBlocks,500);
 assert.equal(report.memoryReads,500);assert.equal(report.memoryWrites,0);
 assert.equal(report.bytes,32000);assert.equal(report.preview.empty,1000);
 assert.equal(f.writes.length,504);assert.equal(f.writes.some(b=>b[0]===0x57),false);
 assert.equal(f.closed,true);assert.equal(f.locked,false);
});

test('UV-32 cable profile query follows a full ordinary read for Classic and stock',async()=>{
 for(const [firmware,expected] of [['#CLASSIC READY 1.0','1.0'],['',null]]){
  const f=fakePort({firmware});let version;
  const capture=await readUv32SerialImage(f.port,{onProfile:v=>{version=v;}});
  assert.equal(capture.completedBlocks,526);assert.equal(version,expected);
  assert.equal(capture.memoryWrites,0);assert.deepEqual([...f.writes.at(-2)],[0x45]);
  assert.equal(new TextDecoder().decode(f.writes.at(-1)),'?CLASSIC\n');
 }
});

test('UV-32 cable rejects wrong model before memory access',async()=>{
 const f=fakePort({identity:'OTHER  '});
 await assert.rejects(readUv32Serial(f.port),error=>{assert.match(error.message,/model mismatch/);assert.equal(error.uv32ReadReport.memoryReads,0);return true;});
 assert.equal(f.closed,true);
});

test('UV-32 cable rejects a malformed block and never continues reading',async()=>{
 const f=fakePort({badAt:3});
 await assert.rejects(readUv32Serial(f.port),error=>{assert.match(error.message,/header/);assert.equal(error.uv32ReadReport.completedBlocks,3);assert.equal(error.uv32ReadReport.memoryReads,4);return true;});
 assert.equal(f.writes.length,8);assert.equal(f.closed,true);
});

test('UV-32 full cable read covers all CHIRP regions without writes',async()=>{
 const f=fakePort(),trace=[],report=await readUv32SerialImage(f.port,{onTrace:event=>trace.push(event)});
 assert.equal(report.completedBlocks,526);assert.equal(report.bytes,0x8380);
 assert.equal(report.memoryWrites,0);assert.deepEqual(Array.from(f.writes.slice(-1)[0]),[0x52,0xd0,0,64]);
 assert.deepEqual(Array.from(f.writes[4]),[0x52,0,0,64]);
 assert.deepEqual(Array.from(f.writes[516]),[0x52,0x80,0,64]);
 assert.deepEqual(Array.from(f.writes[517]),[0x52,0x90,0,64]);
 assert.deepEqual(Array.from(f.writes[518]),[0x52,0xa0,0,64]);
 assert.deepEqual(Array.from(f.writes[529]),[0x52,0xd0,0,64]);
 assert.equal(report.readout.dtmf.entries.length,20);
 assert.equal(report.readout.zones.length,10);
 assert.equal(trace.filter(event=>event.direction==='tx'&&event.hex.startsWith('52')).length,526);
 assert.equal(trace.filter(event=>event.direction==='rx-frame'&&event.length===68).length,526);
 assert.equal(trace[0].hex,Buffer.from('PROGRAMCOLORPROU').toString('hex'));
 assert.equal(trace[0].phase,'read');
 assert.equal(trace.at(-1).hex.slice(0,8),'52d00040');
 assert.equal(f.closed,true);
});
