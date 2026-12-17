import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {firmwareChanges,installFirmwareUpdates,latestVersion} from '../scripts/uv32-firmware.mjs';

test('offer only changes newer than the identified Classic version',()=>{
  for(const value of [null,undefined,'','stock','1.1.x','1.1.96','1.1.97','2.0']){
    assert.deepEqual(firmwareChanges(value),[]);
  }
  assert.deepEqual(firmwareChanges('1.1.82').map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83']);
  assert.deepEqual(firmwareChanges('1.1.83').map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84']);
  assert.deepEqual(firmwareChanges('1.1.84').map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85']);
  assert.deepEqual(firmwareChanges('1.1.85').map(([x])=>x),['1.1.96','1.1.94','1.1.86']);
  for(const v of ['1.1.78','1.1.79','1.1.80','1.1.81'])assert.deepEqual(firmwareChanges(v).map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83','1.1.82']);
  for(const v of ['1.1.63','1.1.77'])assert.deepEqual(firmwareChanges(v).map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83','1.1.82','1.1.78']);
  assert.deepEqual(firmwareChanges('1.1.3').map(([v])=>v),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83','1.1.82','1.1.78','1.1.63','1.1.61','1.1.58','1.1.57','1.1.4']);
  for(const v of ['1.1.4','1.1.10','1.1.47','1.1.56'])assert.deepEqual(firmwareChanges(v).map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83','1.1.82','1.1.78','1.1.63','1.1.61','1.1.58','1.1.57']);
  for(const prev of ['1.1.61','1.1.62'])assert.deepEqual(firmwareChanges(prev).map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83','1.1.82','1.1.78','1.1.63']);
  assert.deepEqual(firmwareChanges('1.1.58').map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83','1.1.82','1.1.78','1.1.63','1.1.61']);
  assert.deepEqual(firmwareChanges('1.1.57').map(([x])=>x),['1.1.96','1.1.94','1.1.86','1.1.85','1.1.84','1.1.83','1.1.82','1.1.78','1.1.63','1.1.61','1.1.58']);
  assert.deepEqual(firmwareChanges('1.1.94').map(([x])=>x),['1.1.96']);
  assert.deepEqual(firmwareChanges('1.1'),firmwareChanges('1.1.0'));
  assert.equal(firmwareChanges('1.0').length,17);
  assert.match(firmwareChanges('1.1.57').find(([version])=>version==='1.1.58')[1],/requires Squelch Level/);
});
test('UV-32 release dialog offers the matching packaged Classic source',async()=>{
  const file='assets/Ham-Rx_Classic_'+latestVersion+'_Source.zip';
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const pack=await readFile(new URL('../scripts/package.mjs',import.meta.url),'utf8');
  const source=await readFile(new URL('../'+file,import.meta.url));
  const key=createHash('sha256').update(source).digest('hex').slice(0,12);
  assert.ok(pack.includes(file));
  assert.ok(html.includes('href="'+file+'?v='+key+'" download>Classic v'+latestVersion+' source</a>'));
  assert.ok(html.includes('Using APRS and USB KISS in Classic '+latestVersion+'</summary>'));
});
test('integrated installer matches the checked release file',async()=>{
  const path=new URL('../assets/Ham-Rx_Classic_Flasher_'+latestVersion+'.html',import.meta.url);
  const bytes=await readFile(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'135b863c59ea9657ef0cec7f2436046153d3cd39c33d4666fedfd627777b2f45');
});

test('UV-32 offers a confirmed install only after a real unidentified read, without changing Classic updates',t=>{
  for(const [key,value] of Object.entries({navigator:{serial:{}},window:{isSecureContext:true,addEventListener(){},removeEventListener(){}}})){
    const prior=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>prior?Object.defineProperty(globalThis,key,prior):delete globalThis[key]);
  }
  const nodes=new Map();
  const node=()=>({addEventListener(){},showModal(){},close(){},append(child){this.child=child;},replaceChildren(){this.child=null;}});
  const byId=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
  let read=false,version=null,released=0,originals=0,copies=0;
  const menu=node(),banner=byId('uv32FirmwareUpdate'),start=byId('uv32FirmwareInstall');
  const consent=byId('uv32FirmwareConsent'),warning=byId('uv32FirmwareWarning'),loader=byId('uv32FirmwareLoader');
  const fw=installFirmwareUpdates({
    document:{getElementById:byId,createElement:node},menu,hasRead:()=>read,getVersion:()=>version,
    original:{click:()=>originals++},backup:{click:()=>copies++},releaseBluetooth:()=>released++,
    afterWrite(){assert.fail('Opening the installer did not flash a radio');}
  });
  fw.sync(true,false);assert.ok(banner.hidden);
  menu.onclick();assert.ok(!warning.hidden&&start.disabled&&byId('uv32FirmwareOriginal').hidden);
  byId('uv32FirmwareClose').onclick();
  read=true;fw.sync(true,false);
  assert.equal(banner.textContent,'Install Ham-Rx Classic');assert.ok(!banner.hidden&&!loader.child);
  banner.onclick();start.onclick();
  assert.ok(!warning.hidden&&start.disabled&&!loader.child);assert.equal(released,0);
  assert.ok(!byId('uv32FirmwareOriginal').hidden);
  byId('uv32FirmwareOriginal').onclick();byId('uv32FirmwareBackup').onclick();
  assert.deepEqual([originals,copies,released],[1,1,0]);
  consent.checked=true;consent.onchange();assert.ok(!start.disabled);
  byId('uv32FirmwareClose').onclick();banner.onclick();
  assert.ok(!consent.checked&&start.disabled);
  consent.checked=true;consent.onchange();start.onclick();
  assert.equal(released,1);assert.equal(loader.child.src,'assets/Ham-Rx_Classic_Flasher_'+latestVersion+'.html?v=135b863c59ea');
  assert.match(byId('uv32FirmwareMessage').textContent,/factory firmware/);
  byId('uv32FirmwareClose').onclick();
  fw.sync(false,false);assert.ok(banner.hidden&&menu.hidden);
  fw.sync(true,true);assert.ok(banner.disabled&&menu.disabled);
  version='1.1.3';fw.sync(true,false);assert.ok(!banner.hidden);
  assert.equal(banner.textContent,'Firmware update available');
  banner.onclick();assert.ok(warning.hidden&&!start.disabled);
  byId('uv32FirmwareClose').onclick();
  for(version of [latestVersion,'1.1.97']){fw.sync(true,false);assert.ok(banner.hidden);}
  version=latestVersion;menu.onclick();assert.match(byId('uv32FirmwareVersions').textContent,/Current$/);
  assert.ok(start.hidden);byId('uv32FirmwareClose').onclick();
  version=null;read=false;fw.sync(true,false);assert.ok(banner.hidden);
  delete navigator.serial;
  menu.onclick();assert.ok(consent.disabled&&start.disabled);
});
