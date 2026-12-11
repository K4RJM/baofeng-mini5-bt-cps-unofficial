import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bluetoothProfile,hasClassicProfile,readProfile,writeProfile,crc16} from '../scripts/uv32-classic.mjs';
import {withClassicCable} from '../scripts/uat-uv32-serial.mjs';
import {renderAdvancedClassic} from '../scripts/uv32-classic-ui.mjs';

function mockRadio(){
 let saved=new Uint8Array(23);saved.set([1,255,2],7);saved.fill(255,10,18);
 const reply=()=>{const crc=crc16(saved);return '#HR2 '+Buffer.from([...saved,crc>>>8,crc&255]).toString('hex').toUpperCase();};
 const commands=[];
 return {commands,answer(cmd){
  commands.push(cmd);
  if(cmd==='?CLASSIC')return '#CLASSIC READY 1.1';
  if(cmd==='?HR2')return reply();
  const bytes=Buffer.from(cmd.slice(5),'hex');
  if(!cmd.startsWith('?HW2 ')||bytes.length!==48||bytes.readUInt16BE(46)!==crc16(bytes.subarray(0,46))||
    !Buffer.from(saved).equals(bytes.subarray(0,23)))return '#HR2 ERR';
  saved=bytes.subarray(23,46);return reply();
 }};
}
test('Classic profile reads, writes and independently verifies over fragmented Bluetooth',async()=>{
 const mock=mockRadio(),sizes=[],incoming=[];let line='';
 const radio={connected:true,generation:1,device:{},rx:[],deadlines:{send:1000},native:(_,fn)=>fn(),wait:async()=>[incoming.shift()]};
 radio.char={writeValueWithResponse(bytes){sizes.push(bytes.length);line+=Buffer.from(bytes).toString();
  if(line.endsWith('\n')){incoming.push(...Buffer.from(mock.answer(line.trimEnd())+'\n'));line='';}}};
 const link=bluetoothProfile(radio);assert.ok(hasClassicProfile(await link.identify()));assert.equal(hasClassicProfile('1.0'),false);
 const old=await readProfile(link.exchange),draft=old.slice();draft.set(Buffer.from('W1TEST'));draft.set([9,60,5,3],6);draft.set([5,9,1,2,25,29,3,255,232,3,251,8,1],10);
 assert.deepEqual(await writeProfile(link.exchange,old,draft),draft);assert.ok(Math.max(...sizes)<=20);
 assert.deepEqual(mock.commands.map(c=>c.split(' ')[0]),['?CLASSIC','?HR2','?HR2','?HW2','?HR2']);
 await assert.rejects(writeProfile(link.exchange,old,draft),/changed/);
 await assert.rejects(readProfile(async()=>mock.answer('?HR2').slice(0,-4)+'FFFF'),/checksum/);
 radio.generation++;await assert.rejects(link.exchange('?HR2'),/changed/);
});
test('USB profile uses same verified exchange, releases port and refuses old firmware',async()=>{
 const mock=mockRadio();let closed=0,controller,legacy=false;
 const port={async open(){this.readable=new ReadableStream({start(c){controller=c;}});
  this.writable=new WritableStream({write(bytes){const cmd=Buffer.from(bytes).toString().trimEnd(),reply=legacy?'#CLASSIC READY 1.0':mock.answer(cmd);
   for(const c of [reply.slice(0,5),reply.slice(5)+'\n'])controller.enqueue(Buffer.from(c));}});},close(){closed++;}};
 await withClassicCable(port,async exchange=>{const original=await readProfile(exchange),draft=original.slice();draft[7]=42;
  assert.deepEqual(await writeProfile(exchange,original,draft),draft);});
 legacy=true;await assert.rejects(withClassicCable(port,()=>assert.fail()),/did not identify/);assert.equal(closed,2);
});
test('Optional settings exposes all eight keys and correctly encodes quick channel, time zone and callsign',()=>{
 class E{constructor(tag){this.tag=tag;this.children=[];}append(...c){this.children.push(...c);}setAttribute(k,v){this[k]=v;}setCustomValidity(v){this.error=v;}get flat(){return [this,...this.children.flatMap(x=>x.flat)];}}
 const root=new E('section'),values=new Uint8Array(23),staged=[];
 renderAdvancedClassic({createElement:t=>new E(t)},root,{version:'1.1',values,stage:(...x)=>staged.push(x)});
 const control=name=>root.flat.find(x=>x['aria-label']===name);
 for(const key of ['SK1','SK2','P1','P2'])for(const press of ['short','long']){
  const select=control(key+' '+press+' press assignment');assert.ok(select);assert.equal(select.children.some(x=>x.textContent==='Emergency'),press==='long');
 }
 const quick=control('Quick Channel (0 = off)');quick.valueAsNumber=1000;quick.validity={valid:true};quick.oninput();assert.deepEqual(staged.pop().slice(0,2),[18,[232,3]]);
 const zone=control('Time zone');zone.value='251';zone.onchange();assert.deepEqual(staged.pop(),[20,[251]]);
 const call=control('APRS callsign');call.value='w1test';call.oninput();assert.deepEqual(staged.pop().slice(0,2),[0,[...Buffer.from('W1TEST')]]);
 call.value='INVALID';call.oninput();assert.equal(staged.pop()[1],null);
 for(const name of ['GPS satellite systems','Long-press time','Scan resume delay','FM Watch','APRS SSID','Beacon interval (minutes)'])assert.ok(control(name));
});
