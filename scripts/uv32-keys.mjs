// Classic writes 23 bytes in one compare-and-save transaction. Keep these
// outside the stock codeplug, backup JSON and CHIRP/DAT export paths.
import {packet,exchange,limitsKey} from './uv32-ranges.mjs';
export const classicVersion=Symbol.for('hamrx.uv32.version');
export const keyCapable=version=>version==='1.1.75'||version==='1.1.76'||version==='1.1.77'||version==='1.1.78'||version==='1.1.79'||version==='1.1.80'||version==='1.1.81'||version==='1.1.82'||version==='1.1.83'||version==='1.1.84'||version==='1.1.85'||version==='1.1.86'||version==='1.1.87'||version==='1.1.88'||version==='1.1.89'||version==='1.1.90'||version==='1.1.91'||version==='1.1.92'||version==='1.1.93'||version==='1.1.94'||version==='1.1.95'||version==='1.1.96'||version==='1.1.97'||version==='1.1.98'||version==='1.1.99'||version==='1.1.100'||version==='1.1.101'||version==='1.1.102'||version==='1.1.103'||version==='1.1.104'||version==='1.1.105'||version==='1.1.106'||version==='1.1.107'||version==='1.1.108'||version==='1.1.109'||version==='1.1.110'||version==='1.1.111'||version==='1.1.112'||version==='1.1.113'||version==='1.1.114'||version==='1.1.115'||version==='1.1.116'||version==='1.1.117'||version==='1.1.118'||version==='1.1.119'||version==='1.1.120';
const names=['None','Monitor','Scan','Scan Skip',null,'FM Radio',null,'NOAA',null,'Emergency',
 'TX Power','Squelch Lvl','VFO / Mem','Switch A/B','Reverse','Bluetooth','GPS On/Off','Keypad Lock',
 'Freq Search','Select Zone','VOX On/Off','Battery Voltage','Talkaround','Hide Sub Ch',
 'CTCSS/DCS Scan','Quick Channel','GPS Position','GPS Coordinates','APRS Hide','APRS','Noise Reduction'];
export const buttons=['SK1','SK2','P1','P2'];
export const times=['0.5 s','0.75 s','1 s','1.5 s'];
export function factory(report,slot){
 const settings=new Map(report?.readout?.functionFields);
 const sk1={FM:5,Scan:2,Search:18,Vox:20}[settings.get('Skey1 Short')]??5;
 return [sk1,9,1,1,26,0,27,0][slot];
}
export function keyChoices(slot){
 return names.flatMap((name,i)=>name&&(i!==9||slot%2)?[i]:[]).concat(255);
}
export function keyName(id){
 return id===255?'Default':names[id]??'Existing assignment';
}
export function assignedId(report,slot){
 const id=report?.[limitsKey]?.keys?.[10+slot];
 return id===255?factory(report,slot):id;
}
export function assignment(report,slot){
 const id=report?.[limitsKey]?.keys?.[10+slot];
 if(id===undefined)return 'See Menu → 5 Program Keys on the radio.';
 return keyName(assignedId(report,slot))+(id===255?' (default)':'');
}
export function decodeKeys(line){
 if(!/^#HR2 [0-9A-F]{50}$/.test(line))throw Error('Could not read keys. Stop scanning and use Read Cable again.');
 const data=Uint8Array.from(line.slice(5,51).match(/../g),x=>parseInt(x,16));
 if(packet(data)!==line.slice(5)||data[9]>3||data[18]+256*data[19]>1000)
  throw Error('Invalid key settings. Use Read Cable again.');
 return data;
}
export function editKeys(original,{slots,hold,quick}){
 if(original?.length!==23||slots?.length!==8||!Number.isInteger(hold)||hold<0||hold>3)
  throw Error('Check the long press time.');
 if(!Number.isInteger(quick)||quick<0||quick>1000)throw Error('Choose a saved Quick Channel or Off.');
 const next=original.slice();
 for(let i=0;i<8;i++){
  if(slots[i]!==original[i+10]&&!keyChoices(i).includes(slots[i]))throw Error('Invalid key assignment.');
  next[i+10]=slots[i];
 }
 if(!quick&&slots.some((id,i)=>id===25&&(original[i+10]!==25||original[18]||original[19])))
  throw Error('Choose a saved channel for the Quick Channel shortcut.');
 next[9]=hold;next[18]=quick&255;next[19]=quick>>8;
 return next;
}
export async function saveKeys(ask,state,edits){
 const next=editKeys(state.keys,edits);
 if(!keyCapable(state.version)||await ask('?CLASSIC')!=='#CLASSIC READY '+state.version)
  throw Error('Classic version changed. Use Read Cable again.');
 const fresh=decodeKeys(await ask('?HR2'));
 if(packet(fresh)!==packet(state.keys))throw Error('Settings changed on the radio. Use Read Cable again.');
 if(packet(fresh)===packet(next))return fresh;
 const pair=new Uint8Array(46);pair.set(fresh);pair.set(next,23);
 const result=await ask('?HW2 '+packet(pair));
 if(result!=='#HR2 '+packet(next)||await ask('?HR2')!=='#HR2 '+packet(next))
  throw Error('Key save unconfirmed. Use Read Cable again before retrying.');
 return next;
}
export function mountKeys(d,parent,report){
 const state=report?.[limitsKey],live=report?.kind==='uv32-cable-full-read-v1'&&keyCapable(state?.version);
 const make=(tag,text='',cls='')=>{const n=d.createElement(tag);n.textContent=text;n.className=cls;return n;};
 const card=make('section','','card uv32-keys');
 card.append(make('h3','Programmable Keys'));
 parent.append(card);
 if(!live||!state.keys){
  card.append(make('p',live?'Key settings unavailable. Stop scanning and use Read Cable again.':'For SK1, SK2, P1 and P2, use Read Cable with Classic 1.1.75 through 1.1.120. Stock radios use Skey1 Short under Radio Function.','muted'));
  return live;
 }
 const group=make('fieldset'),table=make('div','','uv32-key-grid'),extras=make('div','','uv32-key-extras');
 group.setAttribute('aria-label','Classic button assignments');
 const controls=[];
 function dropdown(label,entries){
  const select=make('select');select.setAttribute('aria-label',label);
  for(const [id,title] of entries){const option=make('option',title);option.value=String(id);select.append(option);}
  controls.push(select);return select;
 }
 table.append(make('span','Key'),make('span','Short press'),make('span','Long press'));
 for(const [i,key] of buttons.entries()){
  table.append(make('strong',key));
  for(const side of [0,1]){
   const slot=2*i+side,ids=keyChoices(slot),now=state.keys[10+slot];
   if(!ids.includes(now))ids.unshift(now);
   table.append(dropdown(key+(side?' Long':' Short'),ids.map(id=>[id,id===255?'Default · '+names[factory(report,slot)]:keyName(id)])));
  }
 }
 const hold=make('label','Hold time'),quick=make('label','Quick Channel');
 hold.append(dropdown('Hold time',times.map((t,i)=>[i,t])));
 const channels=state.savedChannels??report.preview?.channels??[];
 const list=[[0,'Off'],...channels.map(c=>[c.number,String(c.number).padStart(3,'0')+' · '+(c.name||c.rx)])];
 const saved=state.keys[18]+256*state.keys[19];
 if(!list.some(([n])=>n===saved))list.push([saved,saved+' · Missing']);
 quick.append(dropdown('Quick Channel',list));extras.append(hold,quick);
 group.append(table,extras);
 const actions=make('div','','uv32-key-actions'),save=make('button','Save keys to radio','primary'),discard=make('button','Discard changes');
 const note=make('span');note.setAttribute('role','status');
 save.type=discard.type='button';
 actions.append(save,discard,note);
 const hint=make('p','USB saves these settings separately. Hold OK for Memory/VFO (0.72 s). Emergency requires a 3-second hold. Radio & help → Ham-Rx Classic explains each function.','muted');
 card.append(group,hint,actions);
 const current=()=>[...state.keys.slice(10,18),state.keys[9],state.keys[18]+256*state.keys[19]];
 const refresh=()=>{
  const original=current(),values=state.keyDraft??original;
  controls.forEach((n,i)=>n.value=String(values[i]));
  const dirty=values.some((v,i)=>v!==original[i]);
  save.disabled=discard.disabled=!!state.busy||!dirty;
  group.disabled=!!state.busy;
  if(dirty)note.textContent='Unsaved key changes.';
  else state.keyDraft=null;
 };
 controls.forEach(control=>control.onchange=()=>{note.textContent='';state.keyDraft=controls.map(n=>Number(n.value));refresh();});
 discard.onclick=()=>{state.keyDraft=null;note.textContent='Changes discarded.';refresh();};
 save.onclick=async()=>{
  if(state.busy||!state.keyDraft)return;
  const values=state.keyDraft,edits={slots:values.slice(0,8),hold:values[8],quick:values[9]};
  try{
   editKeys(state.keys,edits);
   if(edits.quick&&!channels.some(ch=>ch.number===edits.quick)&&edits.slots.some((v,i)=>v===25&&state.keys[10+i]!==25))
    throw Error('Choose an existing saved channel.');
   state.busy=true;refresh();note.textContent='Saving and checking keys…';
   await state.port.open({baudRate:115200});
   try{state.keys=await exchange(state.port,ask=>saveKeys(ask,state,edits));}
   finally{await state.port.close();}
   state.keyDraft=null;state.busy=false;refresh();note.textContent='Keys saved and verified.';
  }catch(e){state.busy=false;refresh();note.textContent=e.message;}
 };
 refresh();return true;
}
