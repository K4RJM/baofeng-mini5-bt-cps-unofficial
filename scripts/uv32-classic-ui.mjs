import {BACKLIGHT} from './uv32-classic.mjs';

export function renderClassicSettings(d,card,profile){
 const el=(tag,text)=>{const n=d.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 card.append(el('p',profile?.version?'Ham-Rx Classic v'+profile.version:profile?.checked?'Standard UV-32 settings. The radio did not identify itself as Ham-Rx Classic.':'Read the radio to identify its settings. A DAT file contains no verified firmware identity.'));
 const fieldset=el('fieldset');fieldset.id='uv32ClassicForm';fieldset.disabled=!profile?.version;fieldset.append(el('legend','Classic display'));
 const label=el('label');label.className='uv32-edit-field';label.append(el('span','Backlight timer'));
 const select=el('select');select.setAttribute('aria-label','Classic backlight timer');
 const display=profile?.version?BACKLIGHT[profile.backlight]:undefined;
 if(!display){const blank=el('option',profile?.version?'Unrecognized stored value':'—');blank.value='';select.append(blank);}
 for(const value of BACKLIGHT){const o=el('option',value);o.value=value;select.append(o);}
 select.value=display??'';select.onchange=()=>profile.edit(select.value);
 label.append(select);fieldset.append(label);card.append(fieldset);
 renderAdvancedClassic(d,card,profile,true);
}

const keyActions=['None','Monitor','Scan','Scan Skip',null,'FM Radio',null,'NOAA',null,'Emergency','TX Power','Squelch Level','VFO / Memory','Switch A/B','Reverse','Bluetooth','GPS On/Off','Keypad Lock','Frequency Search','Select Zone','VOX On/Off','Battery Voltage','Talkaround','Hide Sub Channel','CTCSS/DCS Scan','Quick Channel','GPS Position','GPS Coordinates','APRS Hide','APRS','Noise Reduction'];
export function classicKeyChoices(held){
 return [[255,'Factory Default'],...keyActions.map((text,v)=>[v,text]).filter(([v,text])=>text&&(held||v!==9))];
}
const keys=['SK1','SK2','P1','P2'];
export function renderAdvancedClassic(d,card,profile,beaconOnly=false){
 const base=profile?.values;
 const el=(tag,text)=>{const n=d.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const form=el('fieldset');form.id='uv32ClassicExtended';form.disabled=!base;
 form.append(el('legend',beaconOnly?'APRS beacon settings':'Classic programmable settings'));
 const group=title=>{const h=el('h4',title);form.append(h);};
 const row=(text,input)=>{
  const label=el('label');label.className='uv32-edit-field';input.setAttribute('aria-label',text);label.append(el('span',text),input);form.append(label);
 };
 const select=(title,at,items)=>{
  const input=el('select'),current=base?.[at];
  if(current===undefined||!items.some(([v])=>v===current)){
   const option=el('option',current===undefined?'—':'Stored value '+current);option.value='';option.disabled=true;input.append(option);
  }
  for(const [v,name] of items){const opt=el('option',name);opt.value=String(v);input.append(opt);}
  input.value=items.some(([v])=>v===current)?String(current):'';
  input.onchange=()=>profile.stage(at,[Number(input.value)]);row(title,input);
 };
 const numeric=(title,at,min,max,word=false)=>{
  const input=el('input');input.type='number';input.min=min;input.max=max;input.step=1;input.required=true;
  input.value=base?String(base[at]+(word?256*base[at+1]:0)):'';
  input.oninput=()=>{const n=input.valueAsNumber;profile.stage(at,input.validity.valid&&Number.isInteger(n)?(word?[n&255,n>>>8]:[n]):null,title);};row(title,input);
 };
 const indexed=labels=>labels.map((name,i)=>[i,name]);
 if(!beaconOnly){
  group('Short and long presses');
  for(const [k,name] of keys.entries())for(const [held,press] of ['short','long'].entries()){
   const choices=classicKeyChoices(held).filter(([id])=>id!==30||/^1\.1\.(?:7[5-9]|8[0-4])$/.test(profile?.version));
   select(name+' '+press+' press assignment',10+2*k+held,choices);
  }
  select('Long-press time',9,indexed(['500 ms','750 ms','1000 ms','1500 ms']));
  numeric('Quick Channel (0 = off)',18,0,1000,true);
  group('GPS, scanning and FM');
  select('GPS satellite systems',8,[[255,'No preference set'],...indexed(['US GPS','EU Galileo','China BeiDou','Russia GLONASS','US + EU','All four'])]);
  select('Time zone',20,Array.from({length:25},(_,i)=>[i-12&255,'UTC'+(i>12?'+':'')+(i-12)]));
  select('Scan resume delay',21,[[255,'Follow scan mode'],...indexed(['0.5 s','1 s','2 s','3 s','5 s','10 s','15 s','20 s','30 s'])]);
  select('FM Watch',22,indexed(['Off','On']));
  group('APRS beacon');
 }
 const call=el('input');call.type='text';call.maxLength=6;call.autocapitalize='characters';
 call.value=base?String.fromCharCode(...base.slice(0,6)).replace(/\0+$/,''):'';
 call.oninput=()=>{
  const value=call.value.toUpperCase();call.value=value;
  const valid=!value||/^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{1,6}$/.test(value);
  call.setCustomValidity(valid?'':'Use up to six letters and digits, including a letter and a digit.');
  profile.stage(0,valid?Array.from({length:6},(_,i)=>value.charCodeAt(i)||0):null,'APRS callsign');
 };row('APRS callsign',call);
 numeric('APRS SSID',6,0,15);numeric('Beacon interval (minutes)',7,1,60);
 const save=el('button','Save Classic settings');save.type='button';save.id='saveUv32Classic';save.disabled=!profile?.dirty||!!profile?.invalid;
 save.onclick=()=>profile.save();form.append(save);card.append(form);
 const message=!profile?.version?'Read a UV-32 running Classic v1.1 or later to edit these settings.':
  !base?(profile.version==='1.0'?'Classic v1.0 supports these settings on the radio. Update Classic to program them here.':'Read the radio again to load its Classic settings.'):
  'Save Classic settings writes these values to the radio and reads them back. The factory DAT format stores standard settings only. Automatic beaconing starts on the radio under APRS → Settings.';
 card.append(el('p',message));
 if(!base){
  card.append(el('p','For Classic updates, save a backup and open UV-32 firmware in the programmer.'));
 }
}

