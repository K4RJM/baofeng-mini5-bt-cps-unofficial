// SPDX-License-Identifier: GPL-3.0-or-later
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mountClassic} from '../scripts/uv32-uat-firmware.mjs';
import {webcrypto} from 'node:crypto';

test('Classic LIVE validates both files, rejects stale installations and protects USB transfers',async()=>{
 const elements=[];
 function element(){
  const parts=new Map();
  return {dataset:{},style:{},setAttribute(){},addEventListener(){},append(){},after(){},setAttribute(){},focus(){},remove(){},
   showModal(){this.open=true;},close(){this.open=false;},
   querySelector(s){if(!parts.has(s))parts.set(s,element());return parts.get(s);}};
 }
 globalThis.document={head:element(),body:{append(el){elements.push(el);}},getElementById(){},createElement:element};
 globalThis.window={addEventListener(){},isSecureContext:true};
 if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
 Object.defineProperty(globalThis,'navigator',{value:{serial:{requestPort(){assert.fail('USB opened');}}},configurable:true});
 const head=JSON.parse(await readFile(new URL('../classic-live.manifest.json',import.meta.url),'utf8'));
 const original=await readFile(new URL('../classic-live.html',import.meta.url));
 let bad=true, requests=0, offered=structuredClone(head);
 globalThis.fetch=async (url,opts)=>{
  assert.equal(opts.cache,'no-store');assert.equal(opts.redirect,'error');requests++;
  if(url.pathname.endsWith('classic-live.manifest.json'))return {ok:true,json:async()=>structuredClone(offered)};
  assert.ok(url.pathname.endsWith('classic-live-'+head.installer.sha256+'.json'));
  const data=Buffer.from(original);
  if(bad)data[500]^=1;
  return {ok:true,json:async()=>data.toString('base64')};
 };
 const {button}=mountClassic(element(),element(),()=>{});
 assert.equal(requests,0);button.hidden=false;button.disabled=false;
 async function open(){
  button.onclick();const d=elements.at(-1);
  for(let i=0;i<200&&/^Checking|^$/.test(d.querySelector('[role=status]').textContent||'');i++)await new Promise(r=>setTimeout(r,5));
  return d;
 }
 const damaged=await open();
 assert.match(damaged.querySelector('[role=status]').textContent,/files differ/);
 assert.equal(damaged.querySelector('iframe').srcdoc,undefined);
 bad=false;offered.channel='UAT';
 assert.match((await open()).querySelector('[role=status]').textContent,/has changed/);
 offered.channel='LIVE';
 const panel=await open(),frame=panel.querySelector('iframe');
 assert.equal(frame.classicChannel,'LIVE');assert.ok(frame.srcdoc===original.toString());
 assert.equal(await frame.classicReleaseHead(head.buildId),'1.1.120');
 offered.buildId='0'.repeat(32);
 await assert.rejects(frame.classicReleaseHead(head.buildId),/has changed/);
 let busy=true;
 frame.contentWindow={HamRxGPSLab:{getState:()=>({busy})}};
 panel.querySelector('[data-close]').onclick();assert.equal(panel.open,true);
 busy=false;panel.querySelector('[data-close]').onclick();assert.equal(panel.open,false);
});
