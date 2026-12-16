import test from 'node:test';
import assert from 'node:assert/strict';
import {limitsKey,packet} from '../scripts/uv32-ranges.mjs';
import {nameLimit,namePixels,whyInvalid,editName,withNames,stockCopy,hasNames,nameHint,verifyNames} from '../scripts/uv32-names.mjs';
import {encode,preview,frame,upload,crc32} from '../scripts/uv32-pictures.mjs';
import {spread} from '../scripts/uv32-book.mjs';
import {uv32WireDecode} from '../scripts/uv32-codec.mjs';
import {uv32ImageFromHex,uv32ImageToHex} from '../scripts/uat-uv32-edit.mjs';
const report=()=>({kind:'uv32-cable-full-read-v1',[limitsKey]:{version:'1.1.75'},preview:{channels:[]}});
const blank=()=>new Uint8Array(33664).fill(255);
test('stock, file, Bluetooth and older Classic keep 12 characters',()=>{
 const r=report(),b=blank();
 for(const c of [null,{}, {...r,kind:'uv32-channel-read-v1'}, {...r,[limitsKey]:{version:'1.1.74'}}]){
  assert.equal(nameLimit(c),12);assert.throws(()=>editName(b,1,{name:'Palm Beach North'},c));
  assert.equal(whyInvalid('WWWWWWWWWWWW',c),'');
 }
 r[limitsKey].shortNames=true;assert.equal(nameLimit(r),12);
});
test('all 1000 Classic records and stock wire round trips preserve first 12 bytes and RF fields',()=>{
 const r=report();let b=blank();
 for(let i=1;i<=1000;i++){
  b=editName(b,i,{rx:'146.52000',name:'Palm Beach North'},r);r.preview.channels.push({number:i});
 }
 assert.equal(nameLimit(r),16);
 assert.deepEqual(uv32ImageFromHex(uv32ImageToHex(b)),b);
 assert.deepEqual(uv32WireDecode(uv32WireDecode(b)),b);
 assert.ok(withNames(r,b).preview.channels.every(row=>row.name==='Palm Beach North'));
 const stock=stockCopy(b);assert.equal(hasNames(stock),false);
 for(let i=0;i<32000;i+=32){
  assert.deepEqual(stock.slice(i,i+16),b.slice(i,i+16));
  assert.equal(String.fromCharCode(...stock.slice(i+20,i+32)),'Palm Beach N');
  assert.deepEqual(Array.from(stock.slice(i+16,i+20)),[255,255,255,255]);
 }
 assert.ok(hasNames(b));assert.throws(()=>editName(b,1,{name:'New'},{}));
});
test('rename, deletion and unknown padding',()=>{
 const r=report();r.preview.channels=[{number:1}];
 let b=editName(blank(),1,{rx:'146.52000',name:'Palm Beach North'},r);
 for(const name of ['Palm Beach No','Palm Beach Nor','Palm Beach Nort','West Palm Beach','Palm Beach South']){
  b=editName(b,1,{name},r);assert.equal(withNames(r,b).preview.channels[0].name,name);
 }
 assert.ok(!hasNames(editName(b,1,{delete:true},r)));
 b=editName(b,1,{name:'Local'},r);assert.ok(!hasNames(b));
 b[18]=2;assert.throws(()=>editName(b,1,{name:'Palm Beach North'},r),/other data/);
 assert.equal(editName(b,1,{name:'Other'},r)[18],2);
});
test('Classic typing and paste retain the last valid name and reject by width or length',()=>{
 const r=report(),events={},field={ownerDocument:{createElement:()=>({style:{},setAttribute(){}})},style:{},value:'Palm Beach North',addEventListener:(k,v)=>events[k]=v,setSelectionRange(){}};
 assert.equal(namePixels('West Palm Beach'),211);assert.equal(namePixels('Palm Beach North'),218);
 assert.throws(()=>editName(blank(),1,{name:'WWWWWWWW'},r),/wide/);
 nameHint(field,r,{append(){}});
 for(const bad of ['Palm Beach NorthX','WWWWWWWW','aaaaaaaaaaaaaaaaa']){
  field.value=bad;events.input({});assert.equal(field.value,'Palm Beach North');assert.match(field.style.outline,/ec414b/);
 }
 field.value='Local';events.input({});assert.equal(field.style.outline,'');
});
test('over-width character is blocked before insertion and red clears without another keystroke',async()=>{
 const events={},field={ownerDocument:{createElement:()=>({style:{},setAttribute(){}})},style:{},value:'WWWWWWW',selectionStart:3,selectionEnd:3,addEventListener:(k,v)=>events[k]=v};
 nameHint(field,report(),{append(){}});
 let prevented=false;
 events.beforeinput({inputType:'insertText',data:'W',cancelable:true,preventDefault(){prevented=true;}});
 assert.ok(prevented);assert.equal(field.value,'WWWWWWW');assert.match(field.style.outline,/ec414b/);
 await new Promise(resolve=>setTimeout(resolve,350));assert.equal(field.style.outline,'');
 field.selectionEnd=4;prevented=false;
 events.beforeinput({inputType:'insertText',data:'i',cancelable:true,preventDefault(){prevented=true;}});
 assert.equal(prevented,false);
});
test('a wrong cable or version cannot write extended names',async()=>{
 const r=report(),p={readable:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('#CLASSIC READY 1.1.74\n'));}}),writable:new WritableStream()};
 r[limitsKey].port=p;
 await assert.rejects(verifyNames({},r));await assert.rejects(verifyNames(p,r),/require Classic/);
});
test('picture conversion preserves solid colours, handles gradients, and returns 77312 bytes',()=>{
 const data=new Uint8Array(4*76800);
 for(let i=0;i<76800;i++)data.set([255,0,0,255],i*4);
 assert.deepEqual(preview(encode(data)),new Uint8ClampedArray(data));
 for(let i=0;i<76800;i++)data.set([i,i>>4,i>>8,255],i*4);
 const image=encode(data);assert.equal(image.length,77312);assert.equal(new Set(image.subarray(512)).size,256);
 assert.throws(()=>encode(data.slice(1)));
});
test('both picture slots, CRC and final verification',async()=>{
 assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
 const data=new Uint8Array(77312);
 for(const slot of [1,2]){
  let seq=0;
  await upload(async line=>{
   if(line==='?CLASSIC')return '#CLASSIC READY 1.1.75';
   const msg=Buffer.from(line.slice(3,-4),'hex');
   assert.equal(line,'?PI'+packet(msg));assert.equal(msg[0],slot);assert.equal(msg.readUInt16BE(1),seq);
   if(!seq){assert.equal(msg.subarray(3,7).toString(),'HRP1');assert.equal(msg.readUInt32LE(7),crc32(data));}
   return ++seq===2417?'#PIY':'#PIK';
  },slot,data);
  assert.equal(seq,2417);
 }
});
test('bad slot, wrong version, interruption or missing final verification fail closed',async()=>{
 const data=new Uint8Array(77312);assert.throws(()=>frame(3,0,data));assert.throws(()=>frame(2,2417,data));
 for(const reply of ['#PIX','#PIK',null]){
  let count=0;
  await assert.rejects(upload(async q=>{count++;if(q==='?CLASSIC')return '#CLASSIC READY 1.1.75';if(!reply)throw Error('lost');return reply;},2,data));
  assert.equal(count,reply==='#PIK'?2418:2);
 }
 await assert.rejects(upload(async()=>'#CLASSIC READY 1.1.74',1,data));
});
test('manual opens at cover, shows facing pages on wide screens, single on narrow',()=>{
 assert.deepEqual(spread(1,24,true),[1]);assert.deepEqual(spread(7,24,true),[6,7]);
 assert.deepEqual(spread(7,24,false),[7]);assert.deepEqual(spread(24,24,true),[24]);
});
