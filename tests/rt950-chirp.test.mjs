import test from 'node:test';
import assert from 'node:assert/strict';
import {openRtImage,saveRtImage} from '../scripts/rt950-chirp.mjs';
import {CHIRP_MAGIC} from '../image-files.mjs';
for(const size of [0x8a80,0xd380])test('CHIRP RT-950 Pro '+size+' preserves unknown bytes and validates identity',()=>{
 const meta=new TextEncoder().encode(btoa(JSON.stringify({vendor:'Radtel',model:'RT-950 Pro',variant:''})));
 const bytes=new Uint8Array(size+CHIRP_MAGIC.length+meta.length).fill(255);
 bytes.set(CHIRP_MAGIC,size);bytes.set(meta,size+CHIRP_MAGIC.length);
 const {image}=openRtImage(bytes);
 image.ch[989*32+20]=65;image.zn[144]=66;image.aprs[4]=67;image.settings[1]=68;
 const out=saveRtImage(image,'990',bytes);
 const expected=bytes.slice();
 expected[989*32+20]=65;expected[(size===0x8a80?0x8980:0xc000)+144]=66;
 expected[(size===0x8a80?0x8900:0xd300)+4]=67;expected[size===0x8a80?0x8101:0x9001]=68;
 assert.deepEqual(out,expected);
 assert.throws(()=>saveRtImage(image,'960',bytes));
 bytes.set(new TextEncoder().encode(btoa('{"vendor":"Bajeton","model":"BJ-9000","variant":""}')),size+CHIRP_MAGIC.length);
 assert.throws(()=>openRtImage(bytes));
});
