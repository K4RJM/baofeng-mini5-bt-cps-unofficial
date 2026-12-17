// UV-32 Radio & help. The manual and PDF renderer ship with the programmer.
const manual='docs/manuals/UV32-Classic-1.1.94.pdf?v=20.147.1';
const chapters=["Ham-Rx Classic", "Meet the UV-32", "Controls by number", "Home keys & shortcuts", "First listening session", "Read the Home screen", "Status icons & signal strength", "Numbered navigation", "Memory or VFO?", "Before you transmit", "Channels", "Select Zone", "Program Channel", "Enter a channel name", "RX & TX frequencies", "Power & bandwidth", "How repeater tones work", "CTCSS by direction", "DCS codes & polarity", "Scan Add & Busy Lockout", "Save or delete a memory", "Quick Channel", "Scan stored channels", "Scan Resume", "Resume Delay", "Set a VFO range", "Scan Memory & tone results", "Tone Search", "Scan Skip & Last Heard", "Frequency Search", "Radio Setup & Step", "Squelch & DX", "Dual Watch", "Speaker Gain", "Noise Reduction", "RX Mode", "RX Graph", "Transmit timers", "Roger, Tail & Alert", "Voice operation", "Power Save", "Receive checklist", "Screen & Sound", "Startup Screen", "Voice Prompts & Key Sounds", "Show names on A and B", "Menu Timeout", "Show or hide SUB", "P1/P2 labels", "Time Format", "Choose a theme", "Dark themes", "Light themes", "Menu legibility", "Program Keys", "SK1 Short & Long", "SK2 Short & Long", "P1 Short & Long", "P2 Short & Long", "Hold Time", "Auto Lock", "Key actions · listening", "Key actions · tuning", "Key actions · shortcuts", "Key actions · station tools", "Factory Default or None", "Build a listening layout", "My key card", "Bluetooth & GPS", "Enable GPS", "Satellite systems", "Time Zone", "My Place & coordinates", "Fix and clock checks", "APRS on the UV-32", "Listen first", "Station settings", "Callsign", "Select an SSID", "My Position", "Send a beacon", "Automatic beacons", "APRS transmit power", "Read beacon status", "Stations", "Read a station report", "Weather", "Messages", "Address a message", "Write text", "Review, send or cancel", "Reply or acknowledge", "Missing replies", "KISS TNC", "USB packet connection", "Bluetooth packets", "Host transmit gate", "If packets disappear", "End an APRS session", "Tools & Info", "FM Radio", "FM Watch", "NOAA weather radio", "Alarm Mode & Alarm Tone", "Radio Info", "Reset without surprises", "A channel shows only a number", "Scan stops immediately", "Keys seem unresponsive", "Audio cuts out", "Handheld field check", "Radio menu directory", "APRS-4U companion", "Connect a radio", "Stations & map", "Radio messaging", "Internet messaging", "Hybrid & retries", "Read packet evidence", "Save a session", "Web programmer", "Read & back up", "Edit channels & banks", "Optional settings", "VFO A and B", "Startup pictures", "Write a custom picture", "Write, verify & recover", "U.S. amateur bands on the UV-32", "Band plan or rule?", "Two meters", "Seventy centimeters", "1.25 meters", "Repeater field notes", "Call signs and conduct", "Other radio services", "Public packets and privacy", "Emergencies and shared use", "Sources & further reading", "A/B – APRS", "APRS-4U – Bandwidth", "Bank – Call sign", "Carrier – CTCSS", "CW – Display A", "Display B – FM", "FM Radio – Home", "Host – kHz", "KISS – MAIN", "Memory – None", "NR – PEP", "Polarity – Reset", "Resume Active – Scan Add", "Scan Skip – SSID", "Startup Screen – TOA", "Tone Search – Zone", "Channels by number", "Scan & Search by number", "Radio Setup by number", "Screen & Sound by number", "Keys and GPS by number", "APRS and tools by number", "Topic index   /   1. – EN", "Topic index   /   EN – ME", "Topic index   /   MI – RE", "Topic index   /   RE – SK", "Topic index   /   SO – WR", "How do I…?", "Troubleshooting by symptom", "Pocket shortcuts"];
const routes={"1": 11, "1-1": 12, "1-2": 13, "1-2-1": 14, "1-2-2": 15, "1-2-3": 15, "1-2-4": 16, "1-2-5": 16, "1-2-6": 17, "1-2-6-1": 18, "1-2-6-3": 18, "1-2-6-2": 19, "1-2-6-4": 19, "1-2-7": 20, "1-2-7-1": 20, "1-2-7-2": 20, "1-2-8": 21, "1-2-9": 21, "1-3": 22, "2": 23, "2-1": 23, "2-2": 24, "2-3": 25, "2-4": 26, "2-5": 27, "2-6": 28, "2-6-1": 28, "2-6-2": 28, "2-7": 29, "2-8": 30, "3": 31, "3-1": 31, "3-1-1": 31, "3-1-2": 32, "3-1-3": 33, "4-3": 34, "4-4": 35, "3-1-4": 36, "4-5-5": 37, "3-2": 38, "3-2-1": 38, "3-2-2": 38, "3-2-3": 39, "3-2-4": 39, "3-2-5": 39, "3-3": 40, "3-3-1": 40, "3-3-2": 40, "3-3-3": 40, "3-4": 41, "4": 43, "4-1": 43, "4-2": 44, "4-7": 45, "4-8": 45, "4-5": 46, "4-5-1": 46, "4-5-2": 46, "4-6": 47, "4-5-3": 48, "4-5-4": 49, "4-9": 50, "4-9-1": 50, "4-0": 51, "4-0-1": 52, "4-0-4": 52, "4-0-6": 52, "4-0-2": 53, "4-0-3": 53, "4-0-5": 53, "5": 66, "5-1": 56, "5-2": 56, "5-3": 57, "5-4": 57, "5-5": 58, "5-6": 58, "5-7": 59, "5-8": 59, "5-9": 60, "5-0": 61, "6": 69, "6-1": 69, "6-2": 70, "6-3": 71, "4-9-2": 72, "7": 75, "7-7": 77, "7-7-1": 78, "7-7-2": 79, "7-6": 80, "7-6-3": 80, "7-2": 81, "7-7-3": 82, "7-7-4": 82, "7-7-5": 83, "7-3": 85, "7-5": 87, "7-4": 88, "7-4-1": 89, "7-1": 94, "7-7-6": 94, "8": 100, "8-1": 101, "8-2": 102, "8-3": 103, "8-4": 104, "8-5": 104, "8-6": 105, "8-7": 106};
const synonyms={
 'startup screen':44,'boot logo':44,'power on display':44,'splash screen':44,'startup logo':44,
 'channel names':46,'ch 001':46,'channel number':46,'fm watch':102,'program keys':55,'programmable keys':55,
 'no sound':110,'scan limits':26,'simplex':15,'license':129,'licence':129,'aprs 4u':113,'theme':51,'violet':52,'phosphor':52,'mint':53,'daylight':53,'paper':53,'classic theme':52,'tones':17,
 's meter':7,'screen brightness':43,'amateur bands':129,'2m':131,'2 m':131,'2 meters':131,'70cm':132,'70 cm':132,'1 25 m':133,'1 25m':133,'1 25 meters':133,'222 mhz':133,'side keys':55,'last heard':29,'gps fix':74
};
function norm(s){return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();}
export function lookup(input,body){
 const q=norm(input);
 if(!q)return [];
 const path=q.replace(/^menu /,'').replaceAll(' ','-');
 const direct=routes[path]||synonyms[q],parts=q.split(' ');
 if(routes[path]&&/^\d+(?: \d+)*$/.test(q.replace(/^menu /,'')))return [routes[path]];
 const result=[];
 for(let i=0;i<chapters.length;i++){
  const title=norm(chapters[i]),text=body[i]||'';
  const pos=text.indexOf(' '+q+' ');
  const rank=i+1===direct?0:title===q?1:title.includes(q)?2:pos>=0?3:parts.every(word=>text.includes(' '+word+' '))?4:text.includes(q)?5:6;
  if(rank<6)result.push({page:i+1,rank});
 }
 return result.sort((a,b)=>a.rank-b.rank).map(x=>x.page);
}
function finder(d,dialog,go){
 const bar=el(d,'div'),q=el(d,'input'),status=el(d,'span'),excerpt=el(d,'div'),results=el(d,'select');
 const button=(s,cb)=>{const b=el(d,'button',s);b.type='button';b.onclick=cb;return b;};
 const back=button('‹',()=>move(-1)),forward=button('›',()=>move(1)),clear=button('Clear',()=>{q.value='';find();q.focus();});
 bar.className='uv-bar uv-find';excerpt.className='uv-excerpt';status.setAttribute('aria-live','polite');
 back.setAttribute('aria-label','Previous match');forward.setAttribute('aria-label','Next match');
 results.setAttribute('aria-label','Matching pages');q.setAttribute('aria-label','Search manual');
 q.type='search';q.placeholder='Search pages or enter 5-2';q.autocomplete='off';
 bar.append(q,back,status,forward,results,clear,excerpt);
 const body=[],raw=[];
 let hits=[],at=0,timer,ready=false;
 function update(){
  const page=hits[at],query=q.value.trim();
  status.textContent=query?(hits.length?(at+1)+' / '+hits.length:ready?'No matches':'Searching…'):ready?'':'Indexing…';
  back.disabled=forward.disabled=hits.length<2;
  results.hidden=!page;clear.hidden=!query;excerpt.hidden=!query;
  excerpt.replaceChildren();
  if(!page){if(query)excerpt.textContent=ready?'Try a shorter word, a menu number or another spelling.':'Reading PDF text…';return;}
  results.value=String(page);
  const text=raw[page-1]||chapters[page-1],index=text.toLowerCase().lastIndexOf(query.toLowerCase());
  if(index<0)excerpt.textContent='Page '+page+' · '+chapters[page-1]+'   '+text.slice(0,95);
  else excerpt.append((index>40?'…':'')+text.slice(Math.max(0,index-40),index),el(d,'mark',text.slice(index,index+query.length)),text.slice(index+query.length,index+query.length+95));
 }
 function move(step){
  clearTimeout(timer);
  if(!hits.length)return;
  at=(at+step+hits.length)%hits.length;update();go(hits[at]);
 }
 function find(){
  clearTimeout(timer);at=0;hits=lookup(q.value,body);
  results.replaceChildren(...hits.map(p=>{const o=el(d,'option',p+' · '+chapters[p-1]);o.value=String(p);return o;}));
  update();go(hits[0]);
 }

 results.onchange=()=>{at=hits.indexOf(+results.value);move(0);};
 q.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();if(timer){clearTimeout(timer);timer=null;find();}else move(e.shiftKey?-1:1);}
  if(e.key==='Escape'&&q.value){e.preventDefault();clear.click();}
 };
 
 q.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{timer=null;find();},135);};
 update();
 return {bar,q,stop:()=>clearTimeout(timer),query:()=>q.value.trim().toLowerCase(),async index(pdf){
   for(let i=1;i<=pdf.numPages;i++){
    if(!dialog.open)return;
    const p=await pdf.getPage(i);
    raw.push((await p.getTextContent()).items.filter(v=>v.str&&v.transform[5]>45&&v.transform[5]<744).map(v=>v.str).join(' ').replace(/\s+/g,' '));
    body.push(' '+norm(raw.at(-1))+' ');
   }
   ready=true;
   if(q.value)find();else update();
 }};
}

export function spread(number,total,wide){
 const page=Math.min(total,Math.max(1,number));
 if(!wide||page===1)return [page];
 const start=page-page%2;
 return start<total?[start,start+1]:[start];
}
function el(d,tag,text=''){const n=d.createElement(tag);n.textContent=text;return n;}
export function mountBook(d,workspace){
 const shelf=el(d,'section'),intro=el(d,'div'),open=el(d,'button','Open flipbook'),pdf=el(d,'a','Printable PDF ↗');
 shelf.className='card uv32-classic-manual';shelf.style.cssText='grid-column:1/-1;display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:16px 18px;border-left:4px solid #1386ed';
 intro.style.flex='1 1 17rem';intro.append(el(d,'h3','Ham-Rx Classic · UV-32'),el(d,'p','Searchable owner’s manual · 1.1.94 · 169 pages'));
 open.className='primary';open.type='button';open.onclick=()=>openBook(d);
 pdf.href=manual;pdf.target='_blank';pdf.rel='noopener';
 shelf.append(intro,open,pdf);workspace.append(shelf);
}
export async function openBook(d){
 const win=d.defaultView,dialog=el(d,'dialog'),header=el(d,'div'),footer=el(d,'div'),stage=el(d,'div');
 dialog.setAttribute('aria-label','UV-32 Classic manual');dialog.className='uv-book';dialog.id='uv32ClassicBook';
 const style=el(d,'style',[
 'dialog#uv32ClassicBook.uv-book{box-sizing:border-box;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;padding:0;overflow:hidden;border:1px solid #38516a;border-radius:0;color:#eff8ff;background:#102339}',
 '.uv-book[open]{display:flex;flex-direction:column}.uv-book::backdrop{background:#05111edb}',
 '.uv-book .uv-bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:1px;justify-content:center}.uv-book .uv-bar strong{margin-right:auto}',
 '.uv-book .uv-bar :is(button,select,a){height:auto;min-height:34px;padding:5px 10px;border:1px solid #486887;border-radius:6px;font:600 14px system-ui;background:#18344e;color:white;text-decoration:none;cursor:pointer;max-width:100%}',
 '.uv-book .uv-bar button:disabled{opacity:.45;cursor:default}.uv-book .uv-bar :focus-visible{outline:2px solid #3ce3e6}',
 '.uv-book .uv-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:2px;background:#061524;overflow:auto;overflow-x:hidden;scrollbar-gutter:stable both-edges;min-width:0;overscroll-behavior:contain;touch-action:pan-x pan-y pinch-zoom;perspective:1900px}',
 '.uv-book .uv-stage>div{position:relative;flex:none;box-shadow:0 10px 40px #030e1999}.uv-book canvas{display:block;width:100%;height:100%}',
 '.uv-book .uv-link{position:absolute;border:0;border-radius:0;background:transparent;min-height:0;padding:0;cursor:pointer}.uv-book .uv-link:focus-visible,.uv-book .uv-link:hover{outline:2px solid #0889ec;background:#1491f021}',
 '@media(max-width:620px){.uv-book .uv-bar{padding:1px;gap:3px}.uv-book .uv-bar strong{display:none}.uv-book .uv-bar :is(button,a,select){font-size:13px;padding:5px 7px}.uv-book .uv-bar select{max-width:45vw}}'
 ].join(''));
 const btn=(text,go)=>{const node=el(d,'button',text);node.type='button';node.onclick=go;return node;};
 const select=el(d,'select'),counter=el(d,'span'),link=el(d,'a','PDF ↗');
 select.setAttribute('aria-label','Contents');counter.setAttribute('role','status');
 chapters.forEach((name,i)=>{const option=el(d,'option',(i+1)+' · '+name);option.value=String(i+1);select.append(option);});
 link.href=manual;link.target='_blank';link.rel='noopener';
 const prev=btn('← Previous',()=>go(shown[0]-1)),next=btn('Next →',()=>go(shown.at(-1)+1));
 const size=btn('Fit page',()=>{percent=100;fit=!fit;go(current);});
 const zoom=btn('One page',()=>{single=!single;go(current);});
 header.className=footer.className='uv-bar';stage.className='uv-stage';stage.tabIndex=-1;
 header.append(el(d,'strong','UV-32  /  Classic 1.1.94'),select,zoom,size,link,btn('Close',()=>dialog.close()));
 let percent=100;
 const adjust=value=>{
  if(!pdf)return;
  const x=(stage.scrollLeft+stage.clientWidth/2)/stage.scrollWidth;
  const y=(stage.scrollTop+stage.clientHeight/2)/stage.scrollHeight;
  percent=Math.max(50,Math.min(250,value));
  go(current,{x,y});
 };
 const minus=btn('−',()=>adjust(percent-25)),reset=btn('100%',()=>adjust(100)),plus=btn('+',()=>adjust(percent+25));
 minus.setAttribute('aria-label','Zoom out');plus.setAttribute('aria-label','Zoom in');reset.title='Reset zoom';
 footer.append(prev,counter,next,minus,reset,plus);stage.textContent='Opening manual…';
 const search=finder(d,dialog,p=>go(p||current));
 style.textContent+='.uv-book .uv-find{padding-top:0;gap:6px}.uv-find input{min-width:0;flex:1 1 180px;max-width:360px;border:1px solid #6c8cb1;border-radius:6px;padding:7px 10px;font:16px system-ui;background:white;color:#102339}.uv-book .uv-find select{max-width:min(300px,65vw)}.uv-find [hidden]{display:none!important}.uv-excerpt{width:100%;font:13px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}.uv-book mark{background:#ffed74;color:black}.uv-book .uv-match{position:absolute;pointer-events:none;background:#ffcb0059;outline:1px solid #df8900}.uv-book .uv-bar button{flex:0 0 auto}@media(max-width:620px){.uv-book .uv-find input{flex-basis:122px}.uv-book .uv-bar{gap:4px;padding:4px}.uv-book .uv-bar select{min-width:0}}';
 style.textContent+='@media(min-width:1250px){.uv-book[open]{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}.uv-book .uv-stage,.uv-book .uv-bar:last-child{grid-column:1/-1}.uv-book .uv-find{min-width:0}}';
 dialog.append(style,header,search.bar,stage,footer);d.body.append(dialog);dialog.showModal();
 let task,pdf,current=1,shown=[1],rev=0,single=false,fit=false,touch,resizeTimer;
 prev.disabled=next.disabled=select.disabled=zoom.disabled=true;
 const active=new Set();
 const cancel=()=>{for(const job of active)job.cancel();active.clear();};
 const resize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>go(current),100);};
 win.addEventListener('resize',resize);
 dialog.onclose=()=>{search.stop();rev++;cancel();clearTimeout(resizeTimer);win.removeEventListener('resize',resize);d.removeEventListener('keydown',navigate);task?.destroy();dialog.remove();};
 const navigate=e=>{
  if(dialog.open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();search.q.focus();search.q.select();return;}
  if(!dialog.open||e.target.closest?.('input,select')||e.target===select||e.altKey||e.metaKey||e.ctrlKey)return;
  const actions={ArrowLeft:()=>prev.click(),ArrowRight:()=>next.click(),Home:()=>go(1),End:()=>go(pdf.numPages)};
  if(pdf&&Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
 };
 d.addEventListener('keydown',navigate);
 let drag=null,blockClick=false;
 stage.onpointerdown=e=>{
  blockClick=false;
  if(e.pointerType!=='mouse'||e.button!==0||percent<=100)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};
 };
 stage.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!(e.buttons&1)){drag=null;return;}
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
  if(!blockClick&&Math.abs(dx)+Math.abs(dy)<5)return;
  if(!blockClick)stage.setPointerCapture(e.pointerId);
  blockClick=true;stage.style.cursor='grabbing';
  stage.scrollLeft=drag.left+dx;stage.scrollTop=drag.top+dy;
 };
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=()=>{
  drag=null;stage.style.cursor=percent>100?'grab':'';
 };
 stage.addEventListener('click',e=>{
  if(blockClick&&e.detail){e.preventDefault();e.stopPropagation();blockClick=false;}
 },true);
 stage.ondragstart=()=>!drag;
 stage.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null;};
 stage.ontouchend=e=>{
  const end=e.changedTouches[0];
  if(!touch||!end||stage.scrollWidth>stage.clientWidth)return;
  const delta=end.clientX-touch.clientX;
  if(Math.abs(delta)>55&&Math.abs(delta)>2*Math.abs(end.clientY-touch.clientY))(delta>0?prev:next).click();
  touch=null;
 };
 select.onchange=()=>go(+select.value);
 async function go(page,anchor){
  if(!pdf||!dialog.open)return;
  const id=++rev,dir=Math.sign(page-current);
  cancel();current=page;
  const width=stage.clientWidth-2,height=stage.clientHeight-2;
  const wide=width>=970;
  minus.disabled=percent===50;plus.disabled=percent===250;reset.textContent=percent+'%';
  stage.style.cursor=percent>100?'grab':'';stage.style.overflowX=percent>100?'auto':'hidden';
  stage.style.justifyContent='safe center';
  const cover=page===1;size.hidden=cover;zoom.disabled=cover;
  size.textContent=fit?'Fit width':'Fit page';
  stage.style.alignItems='safe center';
  zoom.hidden=!wide;zoom.textContent=single?'Two pages':'One page';
  shown=spread(page,pdf.numPages,wide&&!single);
  prev.disabled=shown[0]===1;next.disabled=shown.at(-1)===pdf.numPages;
  select.value=String(current);counter.textContent=shown.join('–')+' / '+pdf.numPages;
  const count=shown.length;
  try{
   const leaves=await Promise.all(shown.map(async n=>{
    const p=await pdf.getPage(n);
    if(id!==rev)return;
    const v=p.getViewport({scale:1}),scale=Math.min((width-2)/count/v.width,(fit||cover)?height/v.height:Infinity)*percent/100;
    const vp=p.getViewport({scale:Math.max(0.1,scale)*Math.min(2,win.devicePixelRatio||1.5,3800/(v.height*scale))});
    const sheet=el(d,'div'),canvas=el(d,'canvas');
    sheet.style.width=Math.floor(v.width*scale)+'px';sheet.style.height=Math.floor(v.height*scale)+'px';
    canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    canvas.setAttribute('aria-label','Page '+n+' · '+chapters[n-1]);sheet.append(canvas);
    const job=p.render({canvasContext:canvas.getContext('2d'),viewport:vp});active.add(job);
    try{await job.promise;}finally{active.delete(job);}
    const term=search.query();
    if(term)for(const part of (await p.getTextContent()).items){
     if(!part.str)continue;
     const str=part.str.toLowerCase(),h=Math.hypot(part.transform[2],part.transform[3]);
     for(let k=str.indexOf(term);k>=0;k=str.indexOf(term,k+term.length)){
      const mark=el(d,'span');mark.className='uv-match';
      Object.assign(mark.style,{left:100*(part.transform[4]+part.width*k/str.length)/v.width+'%',top:100*(v.height-part.transform[5]-h*.82)/v.height+'%',width:100*part.width*term.length/str.length/v.width+'%',height:110*h/v.height+'%'});
      sheet.append(mark);
     }
    }
    for(const annotation of await p.getAnnotations()){
     if(annotation.subtype!=='Link')continue;
     if(!annotation.dest&&annotation.url?.startsWith('https://')){
      const a=el(d,'a'),[x1,y1,x2,y2]=v.convertToViewportRectangle(annotation.rect);
      a.className='uv-link';a.href=annotation.url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','Open '+annotation.url);
      Object.assign(a.style,{left:100*Math.min(x1,x2)/v.width+'%',top:100*Math.min(y1,y2)/v.height+'%',width:100*Math.abs(x1-x2)/v.width+'%',height:100*Math.abs(y1-y2)/v.height+'%'});sheet.append(a);continue;
     }
     if(!annotation.dest)continue;
     const dest=typeof annotation.dest==='string'?await pdf.getDestination(annotation.dest):annotation.dest;
     if(!dest)continue;
     const target=(Number.isInteger(dest[0])?dest[0]:await pdf.getPageIndex(dest[0]))+1;
     const [x1,y1,x2,y2]=v.convertToViewportRectangle(annotation.rect);
     const jump=btn('',()=>go(target));jump.className='uv-link';jump.setAttribute('aria-label','Open '+chapters[target-1]);
     Object.assign(jump.style,{left:100*Math.min(x1,x2)/v.width+'%',top:100*Math.min(y1,y2)/v.height+'%',width:100*Math.abs(x1-x2)/v.width+'%',height:100*Math.abs(y1-y2)/v.height+'%'});
     sheet.append(jump);
    }
    return sheet;
   }));
   if(id!==rev)return;
   stage.replaceChildren(...leaves);
   stage.scrollLeft=anchor?anchor.x*stage.scrollWidth-stage.clientWidth/2:(stage.scrollWidth-stage.clientWidth)/2;
   stage.scrollTop=anchor?anchor.y*stage.scrollHeight-stage.clientHeight/2:0;
   const hit=stage.querySelector('.uv-match');
   if(hit&&!anchor)stage.scrollTop=Math.max(0,hit.getBoundingClientRect().top-stage.getBoundingClientRect().top-stage.clientHeight/3);
   if(!dialog.contains(d.activeElement)||d.activeElement===select)stage.focus({preventScroll:true});
   if(dir&&!win.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const leaf=dir>0?leaves.at(-1):leaves[0];
    leaf.style.transformOrigin=dir>0?'left':'right';
    leaf.animate?.([{transform:'rotateY('+(dir*65)+'deg)',opacity:.4},{transform:'rotateY(0deg)',opacity:1}],{duration:260,easing:'ease-out'});
   }
  }catch{if(id===rev)stage.textContent='Could not display this page. Open the PDF above.';}
 }
 try{
  const lib=await import(new URL('vendor/pdfjs/pdf.min.mjs',d.baseURI).href);
  if(!dialog.open)return;
  lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',d.baseURI).href;
  task=lib.getDocument({url:new URL(manual,d.baseURI).href,isEvalSupported:false});
  pdf=await task.promise;
  select.disabled=zoom.disabled=false;await go(1);search.index(pdf).catch(()=>{if(dialog.open)search.q.placeholder='Search titles or numbers';});
 }catch{if(dialog.open)stage.textContent='Could not open the flipbook. Use the PDF link above.';}
}
