// UV-32 button guide checked against the supplied Baofeng UV-32 user manual.
const manual='https://baofeng.s3.amazonaws.com/Baofeng_UV-32_User_Manual_20250210.pdf';
const instructions={
 power:{name:'Power / Volume',turn:'Turn clockwise until the knob clicks to switch on; continue turning to raise volume. Turn counterclockwise to lower volume or switch off.'},
 encoder:{name:'Channel selector',turn:'Turn the top encoder to select another stored channel in channel mode.'},
 ptt:{name:'PTT',hold:'Hold while speaking to transmit on the selected channel or frequency. Release to receive.'},
 sk1:{name:'Side key SK1',short:'Choose Optional settings → Skey1 Short. This is the only UV-32 side-key action identified as customizable in the manufacturer manual.',shortOptions:[
  ['FM broadcast radio','Turn broadcast FM reception on or off.'],
  ['Channel scan','Start or stop scanning saved channels or VFO frequencies. Scan resume settings apply.'],
  ['Frequency search','Detect a nearby transmitting frequency and attempt to identify its CTCSS or DCS tone.'],
  ['VOX','Turn voice-triggered transmission on or off. VOX sensitivity and release delay are separate settings.']
 ],hold:'Hold about three seconds to sound the emergency alarm and flash the light. Press SK1 again to exit.',combo:'Hold PTT and press SK1 to send the repeater access tone set by Pilot Tone.'},
 sk2:{name:'Side key SK2',short:'Start the UV-32 sweep function. This action is fixed; the manufacturer manual does not identify SK2 as programmable.',hold:'Hold to monitor the frequency by opening the squelch. This lets you hear weak signals or signals with a mismatched receive tone. Noise is normal when no signal is present; release SK2 to resume normal reception.'},
 menu:{name:'MENU / OK',short:'Open the menu, select the highlighted item, or confirm a value. In broadcast FM, switch between the 65–75 MHz and 76–108 MHz bands.',hold:'In standby, switch between direct frequency entry (VFO) and stored channels (MR).'},
 home:{name:'EXIT / Back',short:'Leave the current menu or function.',hold:'Start frequency sweep to search a range for a nearby transmitter.'},
 up:{name:'Up',short:'Move to the next stored channel, raise a VFO frequency by one tuning step, or move up one menu choice. During scanning, set the direction upward.',hold:'Hold more than two seconds to move rapidly upward through channels or frequencies.'},
 down:{name:'Down',short:'Move to the previous stored channel, lower a VFO frequency by one tuning step, or move down one menu choice. During scanning, set the direction downward.',hold:'Hold more than two seconds to move rapidly downward through channels or frequencies.'},
 p1:{name:'P1',short:'Open the GPS position text screen (“My Place”) to view, share, or request location information.',hold:'No separate P1 long-press function or programmable choices are documented in the UV-32 manual or exposed by the UV32PRO stock CPS.'},
 p2:{name:'P2',short:'Open the GPS position coordinates screen. Position information requires GPS to be enabled and a location fix.',hold:'No separate P2 long-press function or programmable choices are documented in the UV-32 manual or exposed by the UV32PRO stock CPS.'},
 star:{name:'* / Lock',short:'With different receive and transmit frequencies, press once for Reverse, which swaps them so you can hear the repeater input. Press again for Talkaround, which transmits on the receive frequency. Press again for normal operation.',hold:'Hold about two seconds to lock or unlock the keypad. Side keys remain available.'},
 zero:{name:'0 / Weather',short:'Enter 0 during frequency, channel, or menu entry.',hold:'Open NOAA weather reception on supported North American weather channels.'},
 hash:{name:'# / Scan',short:'In broadcast FM, search for the next active station. During one-touch frequency Search, switch between VHF and UHF search bands.',hold:'Hold about two seconds to start or stop scanning. VFO scanning follows the tuning step; MR scanning uses stored channels.'}
};
const numeric=['1','2','3','4','5','6','7','8','9'];
for(const digit of numeric)instructions[digit]={name:digit,short:'Enter '+digit+' as part of a VFO frequency, stored channel number, or numbered menu choice.'};
// Coordinates use the supplied 633 × 1254 blue radio image. Both
// views share this geometry. The four middle actions share one physical rocker.
function keyFace(x,y,w,h,leftRadius,rightRadius){
 const l=leftRadius,r=rightRadius;
 return `M ${x+l} ${y} H ${x+w-r} Q ${x+w} ${y} ${x+w} ${y+r} V ${y+h-r} Q ${x+w} ${y+h} ${x+w-r} ${y+h} H ${x+l} Q ${x} ${y+h} ${x} ${y+h-l} V ${y+l} Q ${x} ${y} ${x+l} ${y} Z`;
}
const faces={
 encoder:'M268 45 Q269 29 305 28 Q343 29 348 44 L352 160 H265 Z',
 power:'M407 127 Q412 109 463 118 Q513 126 516 143 L507 195 L398 172 Z',
 menu:keyFace(183,639,49,108,20,3),home:keyFace(392,639,48,108,3,20),
 up:'M249 639 H374 L332 675 H290 Z',down:'M290 712 H332 L374 747 H249 Z',
 p1:'M248 643 L288 677 H311 V710 H288 L248 743 Z',
 p2:'M375 643 V743 L334 710 H313 V677 H334 Z'
};
for(const [row,keys] of [['1','2','3'],['4','5','6'],['7','8','9'],['star','zero','hash']].entries()){
 for(const [column,key] of keys.entries()){
  faces[key]=keyFace([181,273,366][column],[778,833,887,942][row],76,39,column===0?19:3,column===2?19:3);
 }
}
const svgNode=(d,tag,attributes)=>{
 const node=d.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [name,value] of Object.entries(attributes))node.setAttribute(name,value);
 return node;
};
const el=(d,tag,cls,text)=>{const node=d.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
import {mountBook} from './uv32-book.mjs?v=20.147';
import {classicVersion,assignment,assignedId,keyChoices,keyName,keyCapable,buttons as keyButtons,times} from './uv32-keys.mjs';
import {limitsKey} from './uv32-ranges.mjs';

// Group the same numeric functions that Optional settings offers. IDs match Classic.
export const keyGroups=[
 ['Scanning & reception',[
  [1,'Temporarily opens squelch while you press the key. Release to return to normal reception.'],
  [2,'Starts or stops a memory or VFO scan. Set squelch above Off first.'],
  [3,'Skips the current memory for this scan. Restart scanning to clear the temporary list of up to eight channels.'],
  [11,'Moves to the next squelch level. DX sits between Off and level 1.'],
  [18,'Searches for the frequency of a nearby transmitter. Use Scan to check a list of saved channels.'],
  [24,'Opens the tone search choices. Select CTCSS or DCS and confirm with OK while a signal is present.'],
  [30,'Switches receive noise reduction on or off from Home. It does not change transmit audio.']
 ]],
 ['Channels & repeaters',[
  [12,'Switches the selected side between a saved channel and direct frequency entry. Holding OK on Home also does this.'],
  [13,'Selects A or B as the main side. Subsequent tuning changes apply to that side.'],
  [19,'Opens the zone list. Select a zone and press OK to go to its first saved channel.'],
  [25,'Jumps to one saved channel and ends scanning. Select its number under Quick Channel before saving the shortcut.'],
  [10,'Cycles through the available transmit power levels for the selected channel.'],
  [14,'Swaps the receive and transmit frequencies so you can listen on the repeater input. Press again to restore them.'],
  [22,'Uses the repeater output frequency for both directions so nearby stations can talk directly. Press again to restore the offset.']
 ]],
 ['Controls & sound',[
  [0,'Leaves this press unassigned. The other press on the same key keeps its own function.'],
  [17,'Toggles the keypad lock. You can also hold the star key on Home to unlock it.'],
  [23,'Hides or shows the second channel. Dual Watch pauses while it is hidden and keeps its previous setting.'],
  [5,'Opens the broadcast FM receiver. This is separate from FM voice channels.'],
  [7,'Opens the NOAA weather radio channels. Use the arrows to choose a local broadcast.'],
  [20,'Turns voice-activated transmission on or off. When enabled, sound can key the transmitter without pressing PTT.'],
  [9,'Long press only. Hold for three seconds to start the configured alarm. It may transmit. The normal hold time does not apply.']
 ]],
 ['GPS & connections',[
  [15,'Turns Bluetooth on or off. Switching it off disconnects a Bluetooth session.'],
  [16,'Turns the GPS receiver on or off. After switching it on, allow time for a position fix.'],
  [26,'Opens the text view of your position. GPS needs a fix to show your current location.'],
  [27,'Opens latitude and longitude. A GPS time or date alone does not confirm a position fix.'],
  [29,'Opens APRS from Home. Press again in APRS to leave it and return to Home.'],
  [28,'Exits APRS and returns to Home. APRS reception stops when you leave the APRS screen.'],
  [21,'Displays the current battery voltage. Press Back to return.']
 ]]
];
const descriptions=new Map(keyGroups.flatMap(([,items])=>items));
descriptions.set(255,'Restores the default for this key and press. SK1 Short follows the stock Skey1 Short setting. None disables the press instead.');
function keyReference(d){
 const card=el(d,'section','card uv32-key-library');
 const head=el(d,'div','uv32-library-head'),count=el(d,'span','muted');
 count.setAttribute('role','status');
 head.append(el(d,'h3','','Key functions'),count);
 const filters=el(d,'div','uv32-library-filters'),search=el(d,'input'),type=el(d,'select');
 search.type='search';search.placeholder='Find a function';search.setAttribute('aria-label','Search key functions');
 type.setAttribute('aria-label','Press type');
 for(const [value,title] of [['all','Both types'],['short','Short press'],['long','Long press']]){
  const option=el(d,'option','',title);option.value=value;type.append(option);
 }
 type.value='all';filters.append(search,type);
 const list=el(d,'div','uv32-library-list');
 list.tabIndex=0;list.setAttribute('role','region');list.setAttribute('aria-label','Programmable key functions');
 const groups=[...keyGroups,['Reset',[[255,descriptions.get(255)]]]];
 const short=new Set(keyChoices(0)),long=new Set(keyChoices(1));
 function refresh(){
  let found=0;
  const words=(search.value||'').trim().toLowerCase().split(/\s+/);
  list.replaceChildren();
  for(const [title,items] of groups){
   const rows=el(d,'dl');
   let used=0;
   for(const [id,description] of items){
    if(type.value==='short'?!short.has(id):type.value==='long'?!long.has(id):!short.has(id)&&!long.has(id))continue;
    const label=keyName(id);
    const haystack=[title,label,description].join(' ').toLowerCase();
    if(!words.every(word=>haystack.includes(word)))continue;
    rows.append(el(d,'dt','',label),el(d,'dd','',description));
    found++;used++;
   }
   if(used)list.append(el(d,'h4','',title),rows);
  }
  count.textContent=found+(found===1?' choice':' choices');
  if(!found)list.append(el(d,'p','muted','No match. Clear the search or change the press type.'));
  list.scrollTop=0;
 }
 search.oninput=type.onchange=refresh;
 card.append(head,filters,list);refresh();
 return card;
}

function keySummary(d,report,show){
 const state=report?.[limitsKey],saved=state?.keys?.length===23;
 const section=el(d,'section','uv32-key-summary');
 section.append(el(d,'h3','',saved?'Saved assignments':'Program Keys'));
 const grid=el(d,'div','uv32-assignment-grid');
 grid.append(el(d,'span','','Key'),el(d,'span','','Short press'),el(d,'span','','Long press'));
 const controls=keyButtons.map((label,i)=>{
  const key=label.toLowerCase(),button=el(d,'button','',label);
  button.type='button';button.setAttribute('aria-controls','uv32RadioTutorialPanel');
  button.onclick=()=>show(key);
  grid.append(button);
  for(const slot of [2*i,2*i+1]){
   const name=saved?assignment(report,slot):'Menu 5 → '+(slot+1);
   grid.append(el(d,'span','',name));
  }
  return button;
 });
 section.append(grid);
 if(saved){
  const quick=state.keys[18]+256*state.keys[19];
  const channel=state.savedChannels?.find(c=>c.number===quick);
  section.append(el(d,'p','muted','Hold time '+times[state.keys[9]]+'  ·  Quick Channel '+(quick?(String(quick).padStart(3,'0')+(channel?.name?' · '+channel.name:'')):'Off')));
  if(state.keyDraft)section.append(el(d,'p','muted','Unsaved edits are in Optional settings. This table shows the saved settings.'));
 }else{
  section.append(el(d,'p','muted',state?.version&&keyCapable(state.version)?'Assignments unavailable. Stop scanning and use Read Cable again.':'Use Read Cable with Classic 1.1.75–1.1.94 to see saved assignments. These are menu shortcuts.'));
 }
 section.append(el(d,'p','','To change a key, use Menu → 5 Program Keys or Optional settings → Programmable Keys → Save Classic settings.'));
 return {section,select:key=>controls.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent.toLowerCase()===key)))};
}

function classicGuide(report){
 const guide={...instructions,
  menu:{name:'Menu / OK',short:'Open the menu or confirm. Press a numbered shortcut to open a setting.',hold:'From Home, hold OK for Memory/VFO. Classic 1.1.76 and later recover a missing channel in the same zone. For an empty zone choose Menu → 1 → 1.'},
  home:{name:'Back / A/B',short:'Switch A and B on Home. In menus, go back one level.'},
  up:{name:'Up',short:'Move up a channel, VFO step or menu item.',hold:'Repeat while held.'},
  down:{name:'Down',short:'Move down a channel, VFO step or menu item.',hold:'Repeat while held.'},
  star:{name:'Star / Lock',short:'Toggle reverse on Home.',hold:'Lock or unlock the keypad.'},
  hash:{name:'# / Scan',hold:'Start or stop scanning. Select a nonzero squelch level first.'},
  zero:{name:'0 / Weather',short:'Enter 0.',hold:'Open weather radio.'}};
 for(const [i,name] of keyButtons.entries()){
  guide[name.toLowerCase()]={name,slot:2*i,short:assignment(report,i*2),hold:assignment(report,i*2+1)};
 }
 return guide;
}

export function renderUv32Help(d,target,report){
 const detected=report?.[classicVersion]||report?.[limitsKey]?.version;
 const wrap=el(d,'div','uv32-guide'),bar=el(d,'div','uv32-guide-bar'),body=el(d,'div');
 const buttons=['Stock UV-32','Ham-Rx Classic'].map((title,i)=>{
  const b=el(d,'button','',title);b.type='button';b.onclick=()=>choose(!!i);return b;
 });
 bar.append(...buttons,el(d,'span','muted',detected?'Read Classic '+detected:'Choose Ham-Rx Classic for SK1, SK2, P1 and P2 functions.'));
 wrap.append(bar,body);target.append(wrap);
 function choose(classic){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===classic)));
  body.replaceChildren();
  renderGuide(d,body,classic,report);
 }
 choose(!!detected);
}
function renderGuide(d,target,classic,report){
 const guide=classic?classicGuide(report):instructions;
 const workspace=el(d,'div','help-workspace uv32-help-workspace');
 if(classic)mountBook(d,target);
 else{
  const stock=el(d,'section','card uv32-stock-manual');
  const intro=el(d,'div');
  intro.append(el(d,'h3','','Baofeng UV-32 · Stock'),el(d,'p','muted','Manufacturer’s user manual'));
  const link=el(d,'a','','Open stock manual ↗');link.href=manual;link.target='_blank';link.rel='noopener noreferrer';
  stock.append(intro,link);target.append(stock);
 }
 const host=el(d,'div','help-tutorial-host'),card=el(d,'section','card radio-tutorial-card');
 const heading=el(d,'div','uv32-tutorial-head');card.append(heading);
 heading.append(el(d,'h3','', classic?'Classic button guide':'Stock radio button tutorials'),el(d,'p','muted','Hover, focus or tap a button for its instructions.'));
 const zoom=el(d,'button','uv32-keypad-zoom','Zoom into keypad');zoom.type='button';zoom.setAttribute('aria-pressed','false');heading.append(zoom);
 const layout=el(d,'div','radio-tutorial-layout'),drawing=el(d,'div','radio-drawing uv32-radio-drawing');
 drawing.setAttribute('role','group');drawing.setAttribute('aria-label','UV-32 radio graphic with button tutorials');
 const sideKeys=svgNode(d,'g',{class:'uv32-side-keys'}),photo=svgNode(d,'svg',{'aria-label':'Front of the Baofeng UV-32',viewBox:'-48 0 588 1230'});
 photo.append(svgNode(d,'image',{href:'assets/uv32-hamrx.svg',width:633,height:1254,'aria-hidden':'true'}));// Keep the photo and hit areas intact. Use the firmware-specific display above the startup screen.
 photo.append(svgNode(d,'rect',{x:211,y:341,width:201,height:266,fill:'#000'}),
  svgNode(d,'image',{x:213,y:342,width:198,height:264,href:classic?'assets/uv32-classic-screen.png?v=20.147':'assets/uv32-stock-screen.svg','aria-label':classic?'Classic home screen example':'Stock UV-32 analog screen example'}));
 photo.append(sideKeys);drawing.append(photo);
 const panel=el(d,'section','radio-tutorial-panel');panel.id='uv32RadioTutorialPanel';panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
 const buttons=[];
 let summary;
 const show=key=>{const info=guide[key];panel.replaceChildren(el(d,'h3','tutorial-key-title',`Key: ${info.name}`));panel.scrollTop=0;
  summary?.select(key);
  if(info.slot!==undefined){
   for(const side of [0,1]){
    const slot=info.slot+side,id=assignedId(report,slot),label=side?'Long press':'Short press';
    const title=id===undefined?label:label+' · '+assignment(report,slot);
    const message=descriptions.get(id)??(id===undefined?'Menu → 5 → '+(slot+1)+' opens '+info.name+(side?' Long.':' Short.'):'Check the assignment on the radio under Menu → 5.');
    panel.append(el(d,'h4','tutorial-action-title',title),el(d,'p','',message));
   }
   if(key==='p1'||key==='p2')panel.append(el(d,'p','muted','On Home, Menu → 4 → 5 → 4 shows short-press labels. In editors, P1 and P2 can move the cursor.'));
   else panel.append(el(d,'p','muted','Menu → 5 → 9 changes the hold time. Emergency always requires three seconds.'));
  }else for(const [field,heading] of [['turn','Turn'],['short','Short press'],['hold','Press and hold'],['combo','PTT + SK1']])if(info[field]){
   panel.append(el(d,'h4','tutorial-action-title',heading),el(d,'p','',info[field]));
   if(field==='short'&&info.shortOptions){const list=el(d,'ul','tutorial-options');for(const [label,description] of info.shortOptions){const item=el(d,'li'),name=el(d,'strong','',label+' — ');item.append(name,d.createTextNode?d.createTextNode(description):el(d,'span','',description));list.append(item);}panel.append(list);}
  }
  for(const b of buttons)b.classList.toggle('tutorial-active',b.dataset.radioKey===key);
 };
 const bind=(node,key)=>{
  node.dataset.radioKey=key;node.setAttribute('aria-label','Key: '+guide[key].name);node.setAttribute('aria-controls',panel.id);
  node.onmouseenter=()=>show(key);node.onfocus=()=>show(key);node.onclick=()=>show(key);buttons.push(node);
 };
 for(const [key,shape] of Object.entries(faces)){
  const path=svgNode(d,'path',{d:shape,class:'uv32-key-face',role:'button',tabindex:0,'vector-effect':'non-scaling-stroke'});
  bind(path,key);path.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();show(key);}};photo.append(path);
 }
 for(const [key,y] of [['ptt',515],['sk1',696],['sk2',772]]){
  const label=svgNode(d,'foreignObject',{x:-44,y:y-29,width:121,height:58});
  const button=el(d,'button','',key.toUpperCase());button.type='button';bind(button,key);label.append(button);
  sideKeys.append(svgNode(d,'line',{x1:77,y1:y,x2:116,y2:y,'aria-hidden':'true'}),label);
 }
 zoom.onclick=()=>{
  const close=zoom.getAttribute('aria-pressed')!=='true';zoom.setAttribute('aria-pressed',String(close));zoom.textContent=close?'Show full radio':'Zoom into keypad';
  drawing.classList.toggle('keypad-zoom',close);photo.setAttribute('viewBox',close?'166 626 290 373':'-48 0 588 1230');
  sideKeys.style.display=close?'none':'';
  for(const key of ['power','encoder'])photo.querySelector('[data-radio-key="'+key+'"]').style.display=close?'none':'';
 };
 if(classic){
  workspace.className+=' uv32-classic-help';
  summary=keySummary(d,report,show);
  const detail=el(d,'div','uv32-key-detail');detail.append(summary.section,panel);
  layout.append(drawing,detail);show('sk1');
 }else{
  panel.append(el(d,'span','tag','Interactive guide'),el(d,'h3','','Choose a radio button'),el(d,'p','','Choose a control on the graphic to see its short press, hold, and combined actions.'));
  layout.append(drawing,panel);
 }
 card.append(layout);
 const source=el(d,'p','muted radio-tutorial-source',classic?'Example display. SK1, SK2, P1 and P2 show saved assignments after Read Cable.':'Illustrative stock screen. Button functions follow the Baofeng UV-32 user manual.');card.append(source);host.append(card);workspace.append(host);
 const reference=el(d,'div','help-reference'),manualCard=el(d,'section','card');
 if(classic){
  reference.append(keyReference(d));
  manualCard.append(el(d,'h3','','Classic shortcuts'),
   el(d,'p','','Menu → 4 → 2 → Baofeng selects the factory picture in external memory. Only Custom 1 and Custom 2 need an upload.'),
   el(d,'p','','Classic 1.1.94 · Power Display and the other choice lists now have keypad shortcuts. Use Menu → 4 Screen & Sound → 2 Startup Screen. Pick 1 Ham-Rx, 2 Voltage, 3 Baofeng, 4 Custom 1 or 5 Custom 2, then press OK. Use 1–9 and 0 for the first ten choices, then the knob or arrows. Back cancels a choice. APRS station and message lists also have shortcuts. Direct tone and frequency entry still work.'),
   el(d,'p','','Classic 1.1.85–94 · Menu → 4 Screen & Sound → 5 Display now lets you choose Name, Frequency or Channel Number independently for A and B. Auto Lock moves to Menu → 5 Program Keys → 0. Existing preferences are preserved. New blank Classic profiles default to Name. Menu → 1 → 2 → 1 still edits a channel name. The Theme list now supports keys 1–6. This release also improves quick key presses during screen redraws.'),
   el(d,'p','','Classic 1.1.84–94 · Daylight, Paper and Mint now use 20% darker background and footer colors. Text, active icons and the three dark themes keep their original colors.'),
   el(d,'p','','Classic 1.1.83–94 · Disabled icons now match Classic’s contrast across all six themes. The status row has even spacing. A taller five-second waveform replaces the separate audio bar and graph heading. The S-meter stays visible.'),
   el(d,'p','','Classic 1.1.82–94 · Menu → 4 → 0 opens Theme. Choose Classic, Phosphor or Violet for a dark screen, or Daylight, Paper or Mint for a lighter one. Use the knob or arrows and press OK to save. Back cancels. The 0 key selects item 10 in numbered menus. In Select Zone, press OK to confirm the zone.'),
   el(d,'p','','Glacier becomes Phosphor and Amber becomes Violet. On 1.1.80–81, scroll to Theme under Menu → 4 instead.'),
   el(d,'p','','Classic 1.1.81–94 · Hide the subchannel with Menu → 4 → 5 → 3. Choose Waveform or Signal History for calls under Menu → 4 → 5 → 5 RX Graph. Between calls you see signal history or, while scanning, Last heard. The S-meter remains visible.'),
   el(d,'p','','Classic 1.1.78–94 · Read Cable → Optional settings → Power Display. Select Ham-Rx, Baofeng, Custom 1, Custom 2 or Voltage, then Save display to radio. To switch on the radio, use Menu → 4 → 2 and press OK.'),
   el(d,'p','','Hold OK for Memory/VFO. Menu → 4 → 9 → 1 selects Local 24h, Local 12h (A/P) or UTC (Z).'),
   el(d,'p','','GPS · Amber means no position fix. The count is satellites used for a fix. Press 3 to see their IDs.'));
 }else{
  manualCard.append(el(d,'h3','','Stock side keys'),el(d,'p','','Stock firmware lets you change Skey1 Short under Optional settings. SK1 hold and both SK2 actions are fixed.'));
 }
 const testCard=el(d,'section','card');testCard.append(el(d,'h3','','Cable programming'));
 const steps=el(d,'ol');for(const instruction of [
  'Close the stock CPS. Turn on the UV-32 and connect its programming cable.',
  'Open a complete UV-32 CHIRP image or cable capture, or choose Read Cable.',
  'Choose Write Cable and select the programming cable.',
  'Keep the cable connected until all blocks are acknowledged.'
 ])steps.append(el(d,'li','',instruction));testCard.append(steps);
 if(classic){
  const more=el(d,'div','uv32-help-notes');more.append(manualCard,testCard);
  workspace.append(reference,more);
 }else{
  reference.append(manualCard,testCard);workspace.append(reference);
 }
 target.append(workspace);
}
