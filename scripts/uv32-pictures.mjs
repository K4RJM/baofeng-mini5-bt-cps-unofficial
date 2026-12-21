// All decoding, quantization and transfer stay in the programmer tab.
import {limitsKey,exchange,packet} from './uv32-ranges.mjs';
import {supportsNames} from './uv32-names.mjs';
const pixels=240*320,bytes=pixels+512;
export function crc32(data){
 let c=0xffffffff;
 for(const v of data){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}
 return ~c>>>0;
}
const rgb=n=>[(n>>11)*255/31,(n>>5&63)*255/63,(n&31)*255/31].map(Math.round);
const color=(r,g,b)=>((r&248)<<8)|((g&252)<<3)|(b>>3);
export function encode(data){
 if(data.length!==4*pixels)throw Error('Expected a 240 × 320 picture.');
 const codes=new Uint16Array(pixels),hist=new Uint32Array(65536),points=[];
 for(let i=0;i<pixels;i++){
  const j=i*4,n=color(data[j],data[j+1],data[j+2]);codes[i]=n;
  if(!hist[n]++)points.push([ ...rgb(n), n ]);
 }
 // Split the widest high-population colour box at its weighted median.
 function box(list){
  const lo=[255,255,255],hi=[0,0,0];let count=0;
  for(const p of list){
   count+=hist[p[3]];
   for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
  }
  const spans=hi.map((v,i)=>v-lo[i]),extent=Math.max(...spans);
  return {list,count,axis:spans.indexOf(extent),score:extent*Math.sqrt(count)};
 }
 const boxes=[box(points)];
 while(boxes.length<Math.min(256,points.length)){
  let index=0;for(let i=1;i<boxes.length;i++)if(boxes[i].score>boxes[index].score)index=i;
  const {list,axis,count}=boxes[index];list.sort((a,b)=>a[axis]-b[axis]);
  let cut=0,weight=0;
  while(cut<list.length-1&&weight<count/2)weight+=hist[list[cut++][3]];
  boxes[index]=box(list.slice(0,cut));boxes.push(box(list.slice(cut)));
 }
 const out=new Uint8Array(bytes),view=new DataView(out.buffer),map=new Uint8Array(65536);
 boxes.forEach(({list,count},id)=>{
  const sum=[0,0,0];
  for(const p of list){
   map[p[3]]=id;
   for(let k=0;k<3;k++)sum[k]+=p[k]*hist[p[3]];
  }
  view.setUint16(2*id,color(...sum.map(v=>Math.round(v/count))),true);
 });
 for(let i=0;i<pixels;i++)out[512+i]=map[codes[i]];
 return out;
}
export function preview(data){
 const out=new Uint8ClampedArray(4*pixels);
 const palette=Array.from({length:256},(_,i)=>[...rgb(data[i*2]+data[i*2+1]*256),255]);
 for(let i=0;i<pixels;i++)out.set(palette[data[512+i]],4*i);
 return out;
}
export function frame(slot,seq,data){
 if(![1,2].includes(slot)||!Number.isInteger(seq)||seq<0||seq>bytes/32||data?.length!==bytes)throw Error('Invalid picture slot or data.');
 const chunk=new Uint8Array(35);chunk.set([slot,seq>>8,seq]);
 if(seq)chunk.set(data.subarray((seq-1)*32,seq*32),3);
 else{chunk.set([72,82,80,49],3);new DataView(chunk.buffer).setUint32(7,crc32(data),true);}
 return '?PI'+packet(chunk);
}
export async function upload(ask,slot,data,progress=()=>{},version="1.1.75"){
 const header=frame(slot,0,data);
 if(!['1.1.75','1.1.76','1.1.77','1.1.78','1.1.79','1.1.80','1.1.81','1.1.82','1.1.83','1.1.84','1.1.85','1.1.86','1.1.87','1.1.88','1.1.89','1.1.90','1.1.91','1.1.92','1.1.93','1.1.94','1.1.95','1.1.96','1.1.97','1.1.98','1.1.99','1.1.100','1.1.101','1.1.102','1.1.103','1.1.104','1.1.105','1.1.106','1.1.107','1.1.108','1.1.109','1.1.110','1.1.111','1.1.112','1.1.113','1.1.114','1.1.115','1.1.116','1.1.117','1.1.118','1.1.119','1.1.120'].includes(version)||await ask('?CLASSIC')!=='#CLASSIC READY '+version)throw Error('Use Read Cable with Classic 1.1.75 through 1.1.120.');
 for(let i=0;i<=bytes/32;i++){
  const reply=await ask(i?frame(slot,i,data):header);
  if(reply!==(i===bytes/32?'#PIY':'#PIK'))throw Error('Picture unconfirmed. Restart the radio, stay on Home and use Read Cable. If refused again, the slot may contain other data.');
  if(i%16===0)progress(i,bytes/32);
 }
}
const displayNames=['Ham-Rx','Voltage','Baofeng','Custom 1','Custom 2'];
const knownDisplay=value=>Number.isInteger(value)&&value>=0&&value<displayNames.length;
export function decodeDisplay(line){
 if(/^#HR4 0[0-4][0-9A-F]{4}$/.test(line)){
  const value=Number(line[6]);
  if(line==='#HR4 '+packet(Uint8Array.of(value)))return value;
 }
 throw Error('Power Display could not be verified. Use Read Cable again.');
}
export const hasPowerDisplay=version=>version==='1.1.78'||version==='1.1.79'||version==='1.1.80'||version==='1.1.81'||version==='1.1.82'||version==='1.1.83'||version==='1.1.84'||version==='1.1.85'||version==='1.1.86'||version==='1.1.87'||version==='1.1.88'||version==='1.1.89'||version==='1.1.90'||version==='1.1.91'||version==='1.1.92'||version==='1.1.93'||version==='1.1.94'||version==='1.1.95'||version==='1.1.96'||version==='1.1.97'||version==='1.1.98'||version==='1.1.99'||version==='1.1.100'||version==='1.1.101'||version==='1.1.102'||version==='1.1.103'||version==='1.1.104'||version==='1.1.105'||version==='1.1.106'||version==='1.1.107'||version==='1.1.108'||version==='1.1.109'||version==='1.1.110'||version==='1.1.111'||version==='1.1.112'||version==='1.1.113'||version==='1.1.114'||version==='1.1.115'||version==='1.1.116'||version==='1.1.117'||version==='1.1.118'||version==='1.1.119'||version==='1.1.120';
export async function saveDisplay(ask,state,next){
 const saved=state.powerDisplay;
 if(!hasPowerDisplay(state.version)||!knownDisplay(saved)||!knownDisplay(next))
  throw Error('Use Read Cable with Classic 1.1.78 through 1.1.120.');
 if(await ask('?CLASSIC')!=='#CLASSIC READY '+state.version)
  throw Error('Classic version changed. Use Read Cable again.');
 if(decodeDisplay(await ask('?HR4'))!==saved)
  throw Error('Power Display changed on the radio. Use Read Cable again.');
 if(saved===next)return saved;
 const answer=await ask('?HW4 '+packet(Uint8Array.of(saved,next)));
 if(answer==='#HR4 ERR')throw Error('Radio declined the change. Stop scanning, return to Home and use Read Cable again.');
 if(decodeDisplay(answer)!==next||decodeDisplay(await ask('?HR4'))!==next)
  throw Error('Could not confirm Power Display. Use Read Cable again.');
 return next;
}
function displaySelector(el,card,state){
 const enabled=hasPowerDisplay(state?.version)&&knownDisplay(state.powerDisplay)&&state.port;
 let selected=enabled?state.powerDisplay:null,writing=false;
 const grid=el('div'),choices=[],bar=el('div'),save=el('button','Save display to radio'),status=el('span');
 grid.setAttribute('role','radiogroup');grid.setAttribute('aria-label','Power Display');
 grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:.5rem;max-width:64rem;margin:.8rem 0';
 bar.style.cssText='display:flex;gap:.9rem;align-items:center;flex-wrap:wrap';
 save.type='button';save.className='primary';status.setAttribute('role','status');
 const refresh=()=>{
  for(const {input,label,id} of choices){
   input.disabled=!enabled||writing;input.checked=selected===id;
   label.style.borderColor=input.checked?'var(--accent,#2587e8)':'var(--line,#8090a0)';
   label.style.background=input.checked?'rgba(45,138,247,.13)':'transparent';
   label.style.cursor=input.disabled?'default':'pointer';
  }
  save.disabled=!enabled||writing||selected===state.powerDisplay;
 };
 for(const [id,hint] of [[0,'Built in'],[2,'Factory image'],[3,'Picture slot 1'],[4,'Picture slot 2'],[1,'Battery reading']]){
  const label=el('label'),input=el('input'),caption=el('span'),note=el('small',hint);
  input.type='radio';input.name='uv32-power-display';input.value=String(id);
  input.setAttribute('aria-label',displayNames[id]);
  input.style.cssText='width:1rem;height:1rem;min-height:0;margin:0;flex:none;accent-color:var(--accent,#2587e8)';
  label.style.cssText='display:flex;flex-direction:row;align-items:center;gap:.6rem;border:1px solid;border-radius:8px;padding:.65rem .75rem';
  caption.style.cssText='display:grid;gap:.15rem;text-align:left;font-size:1rem;color:var(--text,inherit)';note.style.cssText='font-weight:normal;font-size:.85rem;color:var(--muted,inherit)';
  caption.append(el('strong',displayNames[id]),note);label.append(input,caption);grid.append(label);
  input.onchange=()=>{
   if(!input.checked||writing||!enabled)return;
   selected=id;refresh();
   status.textContent='On radio · '+displayNames[state.powerDisplay]+(selected===state.powerDisplay?'':'   →   '+displayNames[selected]+' (unsaved)');
  };
  choices.push({input,label,id});
 }
 status.textContent=enabled?'On radio · '+displayNames[selected]:hasPowerDisplay(state?.version)?
  'Power Display unavailable. Return to Home and use Read Cable again.':
  'To switch here, use Read Cable with Classic 1.1.78 through 1.1.120. On Classic 1.1.75–77, switch on the radio under Menu → 4 → 2.';
 save.onclick=async()=>{
  if(save.disabled||state.busy||!card.isConnected)return;
  writing=state.busy=true;refresh();status.textContent='Checking the radio…';
  try{
   await state.port.open({baudRate:115200});
   try{state.powerDisplay=await exchange(state.port,ask=>saveDisplay(ask,state,selected));}
   finally{await state.port.close();}
   status.textContent='Saved and verified · '+displayNames[selected]+'. Restart the radio to see it.';
  }catch(err){status.textContent=err.message;}
  finally{state.busy=writing=false;refresh();}
 };
 refresh();bar.append(save,status);card.append(grid,bar);
}
export function mountPictures(d,content,report){
 const el=(tag,text='')=>{const n=d.createElement(tag);n.textContent=text;return n;};
 const card=el('section');card.className='card';card.style.padding='1rem';
 card.append(el('h3','Power Display'),el('p','Switch pictures without uploading again, or show battery voltage. You can also switch on the radio under Menu → 4 → 2.'));
 const state=report?.[limitsKey];
 displaySelector(el,card,supportsNames(report)?state:null);
 if(!supportsNames(report)){
  content.append(card);return;
 }
 const uploads=el('details'),summary=el('summary','Upload a custom picture');
 uploads.style.cssText='margin-top:1rem;padding-top:.75rem;border-top:1px solid var(--line,#8090a0)';
 summary.style.cssText='font-weight:600;cursor:pointer';
 uploads.append(summary,el('p','Use a PNG, JPEG or WebP up to 16 MiB on your computer. The converted picture uses 75.5 KiB in an 80 KiB slot. Uploading replaces only the chosen slot. To use it at startup, select it under Power Display.'));
 card.append(uploads);
 const row=el('div'),canvas=el('canvas'),controls=el('div');
 row.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:1.25rem';
 controls.style.cssText='display:grid;gap:.65rem;justify-items:start;flex:1 1 16rem;min-width:0';
 canvas.width=240;canvas.height=320;canvas.style.cssText='background:black;width:150px;max-width:100%;border-radius:6px';
 canvas.setAttribute('aria-label','Startup picture preview');
 const file=el('input'),select=el('select'),btn=el('button','Upload to Custom 1'),status=el('div'),bar=el('progress');
 select.setAttribute('aria-label','Picture slot');btn.type='button';btn.disabled=true;
 for(const i of [1,2]){const option=el('option','Custom '+i);option.value=String(i);select.append(option);}
 select.onchange=()=>{btn.textContent='Upload to Custom '+select.value;};
 if(state.powerDisplay===4){select.value='2';select.onchange();}
 file.type='file';file.accept='image/png,image/jpeg,image/webp';file.style.maxWidth='100%';file.setAttribute('aria-label','Choose startup picture');
 status.setAttribute('role','status');bar.hidden=true;
 let data,revision=0;
 file.onchange=async()=>{
  const current=++revision,src=file.files[0];btn.disabled=true;data=null;bar.hidden=true;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,240,320);status.textContent='';
  if(!src)return;
  try{
   if(!['image/png','image/webp','image/jpeg'].includes(src.type)||src.size>16*1024*1024)throw Error();
   const image=await createImageBitmap(src);
   try{
    if(revision!==current)return;
    const k=Math.min(240/image.width,320/image.height),w=image.width*k,h=image.height*k;
    ctx.fillStyle='black';ctx.fillRect(0,0,240,320);ctx.drawImage(image,(240-w)/2,(320-h)/2,w,h);
    data=encode(ctx.getImageData(0,0,240,320).data);
    ctx.putImageData(new ImageData(preview(data),240,320),0,0);
    btn.disabled=false;status.textContent='Preview ready. Uploading replaces only the selected slot.';
   }finally{image.close();}
  }catch{if(current===revision)status.textContent='Choose a PNG, JPEG or WebP file up to 16 MiB on your computer.';}
 };
 btn.onclick=async()=>{
  if(state.busy||!data||!card.isConnected)return;
  const slot=Number(select.value);
  if(!d.defaultView.confirm('Replace Custom '+slot+' on the connected UV-32? Keep the radio on Home and leave USB connected until verification finishes.'))return;
  state.busy=file.disabled=select.disabled=btn.disabled=true;
  const busy=el('dialog'),label=el('p','Checking the radio…');busy.setAttribute('aria-label','Uploading startup picture');
  busy.oncancel=e=>e.preventDefault();bar.hidden=false;bar.value=0;
  const guard=e=>{e.preventDefault();e.returnValue='';};
  d.defaultView.addEventListener('beforeunload',guard);
  try{
   busy.append(label,bar);d.body.append(busy);busy.showModal();
   await state.port.open({baudRate:115200});
   try{await exchange(state.port,ask=>upload(ask,slot,data,(i,total)=>{
    bar.max=total;bar.value=i;label.textContent='Writing Custom '+slot+' · '+Math.floor(i*100/total)+'% · Keep USB connected';
   },state.version));}finally{await state.port.close();}
   status.textContent='Custom '+slot+' verified. '+(hasPowerDisplay(state.version)?'Select it under Power Display above.':'On the radio choose Menu → 4 → 2, then press OK.');
  }catch(e){status.textContent='Upload incomplete. '+e.message;}
  finally{
   d.defaultView.removeEventListener('beforeunload',guard);busy.remove();
   state.busy=file.disabled=select.disabled=btn.disabled=false;
  }
 };
 controls.append(el('div','PNG, JPEG or WebP · 240 × 320 · 256 colors. Images fit without cropping. Files stay on this computer.'),file,select,btn,status,el('small','Use USB and stop scanning. If you opened APRS, restart the radio before uploading. Save your original picture separately. DAT and CHIRP backups omit startup pictures.'));
 row.append(canvas,controls);uploads.append(row);content.append(card);
}
