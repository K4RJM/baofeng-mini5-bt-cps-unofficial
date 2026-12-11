import test from 'node:test';
import assert from 'node:assert/strict';
import {classicVersion,identifyUv32Firmware,bluetoothProfile,editClassicBacklight,editClassicScanRange,BACKLIGHT} from '../scripts/uv32-classic.mjs';
import {uv32BluetoothFieldChanges} from '../scripts/uat-uv32-edit.mjs';
import {renderClassicSettings} from '../scripts/uv32-classic-ui.mjs';
test('UV-32 programming recognizes an exact Classic readiness reply; channel names and DAT bytes grant no capability',async()=>{
 const sent=[],bytes=[...Buffer.from('#CLASSIC READY 1.0\n')];
 assert.equal(await identifyUv32Firmware(cmd=>sent.push(Buffer.from(cmd).toString()),()=>bytes.shift()),'1.0');
 assert.deepEqual(sent,['?CLASSIC\n']);
 for(const id of ['APRS','UV32PRO','#CLASSIC ERROR INITIALIZATION','#CLASSIC READY 1.0junk'])assert.equal(classicVersion(id),null);
 assert.equal(await identifyUv32Firmware(()=>{},()=>21),null);
});
test('Classic display edit stages one native CPS byte and uses the ordinary settings writer',()=>{
 const original=new Uint8Array(0x8340).fill(255);original[0x8043]=4;
 const edited=editClassicBacklight(original,'60 s','1.0');
 assert.equal(original[0x8043],4);assert.equal(edited[0x8043],6);
 assert.deepEqual([...edited.keys()].filter(i=>edited[i]!==original[i]),[0x8043]);
 const fields=uv32BluetoothFieldChanges(original,edited);assert.equal(fields.length,1);
 assert.deepEqual([fields[0].address,fields[0].offset,...fields[0].bytes],[0x9000,3,6]);
 assert.throws(()=>editClassicBacklight(original,'60 s',null));assert.throws(()=>editClassicBacklight(original,'8 s','1.0'));
});
test('Stock and v1.0 keep extended fields disabled while Classic display controls follow detection',()=>{
 class Element{constructor(tag){this.tag=tag;this.children=[];}append(...nodes){this.children.push(...nodes);}setAttribute(){}}
 const render=profile=>{const card=new Element('section');renderClassicSettings({createElement:t=>new Element(t)},card,profile);return card.children.filter(e=>e.tag==='fieldset');};
 for(const profile of [undefined,{checked:true}]){
  const [display,beacon]=render(profile);assert.equal(display.disabled,true);assert.equal(beacon.disabled,true);
 }
 const [display,beacon]=render({version:'1.0',backlight:5});assert.equal(display.disabled,false);assert.equal(beacon.disabled,true);assert.equal(BACKLIGHT[5],'30 s');
});
test('Bluetooth identity is tied to this connected device and characteristic',async()=>{
 let incoming=[],queries=0;
 const radio={connected:true,generation:1,device:{},rx:[],deadlines:{send:1000},native:(_name,f)=>f(),wait:async()=>[incoming.shift()]};
 radio.char={writeValueWithResponse(bytes){assert.equal(Buffer.from(bytes).toString(),'?CLASSIC\n');queries++;incoming=[...Buffer.from('#CLASSIC READY 1.0\n')];}};
 const profile=bluetoothProfile(radio);assert.equal(await profile.identify(),'1.0');radio.generation++;
 assert.equal(profile.live(),false);await assert.rejects(profile.identify(),/changed/);assert.equal(queries,1);
});
test('Classic scan limits stage both MHz words together and reject invalid pairs',()=>{
 const original=new Uint8Array(0x8340).fill(170),edited=editClassicScanRange(original,144,445);
 assert.deepEqual([...edited.slice(0x806b,0x8071)],[170,144,0,189,1,170]);
 assert.deepEqual(uv32BluetoothFieldChanges(original,edited).map(p=>p.offset),[44,46]);
 for(const pair of [[99,145],[144,144],[500,450],[144,600],[144.5,445],[NaN,445]])assert.throws(()=>editClassicScanRange(original,...pair));
 assert.equal(original[0x806c],170);
});
test('Classic Bluetooth power is patched only for an explicit edit',()=>{
 const base=new Uint8Array(0x8340),edited=base.slice();edited[0x8062]=1;
 assert.throws(()=>uv32BluetoothFieldChanges(base,edited),/outside the mapped/);
 assert.deepEqual(uv32BluetoothFieldChanges(base,edited,null,true).map(p=>[p.address,p.offset,...p.bytes]),[[0x9000,34,1]]);
 assert.ok(!uv32BluetoothFieldChanges(base,base,new Set([34]),true).some(p=>p.address===0x9000&&p.offset===34));
});
