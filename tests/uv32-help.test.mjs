import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderUv32Help} from '../scripts/uat-uv32-help.mjs';

import {limitsKey} from '../scripts/uv32-ranges.mjs';
import {classicVersion} from '../scripts/uv32-keys.mjs';
class Element{
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.style={};this.classList={toggle(){},contains(){return false;}};}
 append(...items){this.children.push(...items);}replaceChildren(...items){this.children=items;}setAttribute(key,value){this[key]=value;}
 querySelectorAll(tag){return this.children.filter(x=>x instanceof Element).flatMap(x=>[...(x.tag===tag?[x]:[]),...x.querySelectorAll(tag)]);}
}
const textOf=node=>[node.textContent||'',...node.children.map(textOf)].join(' ');

test('UV-32 help distinguishes programmable SK1 from fixed SK2 actions',()=>{
 const document={createElement:tag=>new Element(tag),createElementNS:(_ns,tag)=>new Element(tag),createTextNode:text=>new Element('#text',text)};
 const root=new Element('main');renderUv32Help(document,root);
 const buttons=root.querySelectorAll('button'),panel=root.querySelectorAll('section').find(x=>x.id==='uv32RadioTutorialPanel');
 buttons.find(x=>x.dataset.radioKey==='sk1').onclick();
 assert.match(textOf(panel),/only UV-32 side-key action identified as customizable/i);
 assert.deepEqual(panel.querySelectorAll('strong').map(x=>x.textContent),['FM broadcast radio — ','Channel scan — ','Frequency search — ','VOX — ']);
 buttons.find(x=>x.dataset.radioKey==='sk2').onclick();
 assert.match(textOf(panel),/sweep function/i);assert.match(textOf(panel),/fixed/i);assert.match(textOf(panel),/opening the squelch/i);
 assert.doesNotMatch(textOf(root),/Skey2 Short|SK2 shortcut selector/);
});

test('UV-32 help puts the detected manual first and switches the screen and button guide together',()=>{
 const doc={createElement:tag=>new Element(tag),createElementNS:(_ns,tag)=>new Element(tag),createTextNode:text=>new Element('#text',text)};
 const root=new Element('main'),keys=new Uint8Array(23);
 keys[12]=2;keys[13]=26;
 renderUv32Help(doc,root,{[classicVersion]:'1.1.76',[limitsKey]:{version:'1.1.76',keys}});
 const first=()=>root.querySelectorAll('section')[0].className;
 const screen=()=>root.querySelectorAll('image').at(-1).href;
 assert.match(first(),/classic-manual/);
 assert.match(screen(),/uv32-classic-screen/);
 assert.match(textOf(root),/Open flipbook/);
 assert.doesNotMatch(textOf(root),/Open stock manual/);
 root.querySelectorAll('button').find(x=>x.dataset.radioKey==='sk2').onclick();
 const panel=root.querySelectorAll('section').find(x=>x.id==='uv32RadioTutorialPanel');
 assert.match(textOf(panel),/Scan.*GPS Position/);
 root.querySelectorAll('button').find(x=>x.textContent==='Stock UV-32').onclick();
 assert.match(first(),/stock-manual/);
 assert.match(screen(),/uv32-stock-screen/);
 assert.match(textOf(root),/Open stock manual/);
 assert.doesNotMatch(textOf(root),/Open flipbook/);
 root.querySelectorAll('button').find(x=>x.textContent==='Ham-Rx Classic').onclick();
 assert.match(first(),/classic-manual/);
 root.replaceChildren();renderUv32Help(doc,root,{[classicVersion]:null});
 assert.match(first(),/stock-manual/);
 assert.match(root.querySelectorAll('a')[0].href,/Baofeng_UV-32_User_Manual/);
});

import {keyGroups} from '../scripts/uat-uv32-help.mjs';
import {keyChoices,keyName} from '../scripts/uv32-keys.mjs';
function helpFixture(report){
 const doc={createElement:tag=>new Element(tag),createElementNS:(_ns,tag)=>new Element(tag),createTextNode:text=>new Element('#text',text)};
 const root=new Element('main');
 renderUv32Help(doc,root,report);
 const all=tag=>root.querySelectorAll(tag);
 const byClass=cls=>[...all('div'),...all('section')].find(x=>x.className===cls);
 const select=label=>all('button').find(b=>b.textContent===label).onclick();
 return {root,all,byClass,select};
}
test('Classic key guide explains each available action with no cable or writes',()=>{
 const {root,all,select,byClass}=helpFixture();
 assert.equal(all('dt').length,0);
 select('Ham-Rx Classic');
 assert.equal(all('dt').length,29);
 assert.equal(all('dd').length,29);
 assert.match(textOf(root),/Read Cable.*saved assignments/);
 assert.match(textOf(root),/169 pages/);
 assert.match(textOf(root),/Baofeng selects the factory picture/);
 assert.equal(all('a').find(x=>x.href?.includes('Classic')).href,'docs/manuals/UV32-Classic-1.1.94.pdf?v=20.147.1');
 const ids=keyGroups.flatMap(([,items])=>items.map(([id,msg])=>{assert.ok(msg.length>24);return id;}));
 assert.equal(new Set(ids).size,28);
 assert.deepEqual([...ids,255].sort((a,b)=>a-b),keyChoices(1));
 const filter=all('select')[0],search=all('input')[0];
 for(const type of ['short','long']){
  filter.value=type;filter.onchange();
  for(let key=0;key<4;key++)assert.deepEqual(all('dt').map(n=>n.textContent).sort(),keyChoices(key*2+Number(type==='long')).map(keyName).sort());
 }
 search.value='EmERgeNcY';search.oninput();assert.equal(all('dt').length,1);assert.match(textOf(root),/three seconds/);
 filter.value='short';filter.onchange();assert.equal(all('dt').length,0);assert.match(textOf(root),/No match/);
 search.value='CTCSS';search.oninput();assert.equal(all('dt')[0].textContent,'CTCSS/DCS Scan');
 select('P2');assert.match(textOf(byClass('radio-tutorial-panel')),/Menu → 5 → 7.*Menu → 5 → 8/);
 select('Stock UV-32');assert.equal(all('dt').length,0);assert.equal(byClass('uv32-key-summary'),undefined);
});
test('Classic help describes eight saved actions, hold time and Quick Channel without showing draft values',()=>{
 const keys=new Uint8Array(23);keys[9]=1;keys.set([255,9,1,3,25,26,27,30],10);keys[18]=12;
 const report={[classicVersion]:'1.1.77',[limitsKey]:{version:'1.1.77',keys,keyDraft:[5,9,1,3,25,26,27,30,3,0],savedChannels:[{number:12,name:'Sample Rpt'}]},readout:{functionFields:[['Skey1 Short','Scan']]}};
 const before=keys.slice();
 const {all,byClass,select}=helpFixture(report);
 const summary=textOf(byClass('uv32-key-summary')),panel=byClass('radio-tutorial-panel');
 assert.match(summary,/Scan \(default\).*Emergency.*Monitor.*Scan Skip.*Quick Channel.*GPS Position.*GPS Coordinates.*Noise Reduction/);
 assert.match(summary,/0.75 s.*012 · Sample Rpt/);assert.match(summary,/Unsaved edits/);
 assert.match(textOf(panel),/Scan \(default\).*three seconds/);
 select('SK2');assert.match(textOf(panel),/squelch.*temporary list/);
 select('P1');assert.match(textOf(panel),/Jumps to one saved channel.*text view/);
 all('path').find(x=>x.dataset.radioKey==='p2').onfocus();
 assert.match(textOf(panel),/latitude and longitude.*receive noise reduction/);
 assert.deepEqual(keys,before);
});
test('unavailable assignments keep the Classic reference and never invent a saved key',()=>{
 const {root,all,byClass}=helpFixture({[limitsKey]:{version:'1.1.77',keys:null}});
 assert.match(textOf(root),/Assignments unavailable/);
 assert.equal(all('dt').length,29);
 assert.doesNotMatch(textOf(byClass('uv32-key-summary')),/Saved assignments|default\)/);
});

test('Classic book accepts keypad paths, aliases and document text',async()=>{
 const {lookup}=await import('../scripts/uv32-book.mjs');
 for(const [q,page] of [['Menu 5-2',56],['4 0',51],['FM Watch',102],['startup screen',44],['CH 001',46],['7-7-6',94],['VIOLET',52],['2m',131],['70 cm',132],['1.25 m',133]])assert.equal(lookup(q,[])[0],page,q);
 assert.deepEqual(lookup('special phrase',[' test special phrase in body ']),[1]);
 assert.deepEqual(lookup('   ',[]),[]);
});
