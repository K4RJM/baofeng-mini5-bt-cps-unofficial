// Classic-only settings, deliberately outside native DAT and CHIRP images.
export const limitsKey=Symbol.for('hamrx.uv32.limits');
export const rangeCapable=v=>/^1\.1\.(61|62|63|64|65|66|67|68|69|70|71|72|73|74|75|76|77|78|79|80|81|82|83|84|85|86|87|88|89|90|91|92|93|94|95|96|97|98|99|100|101|102|103|104|105|106|107|108|109|110|111|112|113|114|115|116|117|118|119|120)$/.test(v);
export const steps=['2.5','5','6.25','10','12.5','20','25','50'].map(s=>s+' kHz');
function crc(data){
 let c=65535;
 for(const b of data){c^=b<<8;for(let i=0;i<8;i++)c=((c<<1)^((c&32768)?4129:0))&65535;}
 return c;
}
const hex=data=>Array.from(data,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
export function packet(data){return hex(data)+crc(data).toString(16).padStart(4,'0').toUpperCase();}
export function decode(line){
 if(!/^#HR3 [A-F0-9]{36}$/.test(line))throw Error('Stop scanning and read the Classic radio again.');
 const data=Uint8Array.from(line.slice(5,37).match(/../g),s=>parseInt(s,16));
 if(packet(data)!==line.slice(5))throw Error('Scan limit checksum failed. Read again.');
 return data;
}
function mhz(text){
 const m=/^([1-5]\d\d)(?:\.(\d{1,5}))?$/.exec(text.trim());
 if(!m)throw Error('Enter 100.00000 to 599.99999 MHz with up to five decimal places.');
 return Number(m[1]+(m[2]||'').padEnd(5,'0'));
}
export function encode(pairs){
 const data=new Uint8Array(16),view=new DataView(data.buffer);
 for(let b=0;b<2;b++){
  if(!pairs[b])continue;
  const [lo,hi]=pairs[b].map(mhz);
  if(lo>=hi)throw Error('VFO '+(b?'B':'A')+' needs a lower start than end frequency.');
  view.setUint32(b*8,lo,true);view.setUint32(b*8+4,hi,true);
 }
 return data;
}
export async function exchange(port,action){
 let rd,wr,timer;
 try{
  rd=port.readable.getReader();wr=port.writable.getWriter();
  return await action(async cmd=>{
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Cable timeout. Read the radio again.')),4000);});
   try{
    await Promise.race([wr.write(new TextEncoder().encode(cmd+'\n')),timeout]);
    let line='';
    while(line.length<72){
     const {done,value}=await Promise.race([rd.read(),timeout]);
     if(done)break;
     line+=new TextDecoder().decode(value);
     if(line.includes('\n'))return line.replace(/\r?\n$/,'');
    }
    throw Error('Incomplete Classic response.');
   }finally{clearTimeout(timer);}
  });
 }finally{rd?.releaseLock();wr?.releaseLock();}
}
export async function save(ask,state,next){
 if(await ask('?CLASSIC')!=='#CLASSIC READY '+state.version)throw Error('Classic version changed. Read again.');
 const fresh=decode(await ask('?HR3'));
 if(hex(fresh)!==hex(state.data))throw Error('Ranges changed since reading. Read the radio again.');
 const bytes=new Uint8Array(32);bytes.set(fresh);bytes.set(next,16);
 if(hex(decode(await ask('?HW3 '+packet(bytes))))!==hex(next)||hex(decode(await ask('?HR3')))!==hex(next))
  throw Error('Scan limits unconfirmed. Read again.');
}
export function mountRanges(d,wrap,capture){
 const state=capture?.[limitsKey];
 const el=(tag,text)=>{const n=d.createElement(tag);if(text)n.textContent=text;return n;};
 const footer=el('div');footer.className='uv32-range-save';
 if(!state){
  footer.textContent='For separate A and B scan limits, use Read Cable with Classic 1.1.61 through 1.1.120. Other radios use shared limits.';
  wrap.append(footer);return;
 }
 const source=new DataView(state.data.buffer,state.data.byteOffset,16);
 const inputs=[];
 for(const b of [0,1]){
  const card=wrap.children[b],side=b?'B':'A';
  const group=el('fieldset');group.className='uv32-range';
  group.append(el('legend','VFO '+side+' scan limits'));
  const check=el('input');check.type='checkbox';
  const use=el('label');use.append(check,' Use shared limits');group.append(use);
  const fields=[0,1].map(i=>{
   const label=el('label'),input=el('input'),n=source.getUint32(8*b+4*i,true);
   label.className='uv32-edit-field';input.inputMode='decimal';input.placeholder=i?'Upper MHz':'Lower MHz';
   input.setAttribute('aria-label','VFO '+side+' '+input.placeholder);
   input.value=n?(n/100000).toFixed(5):'';
   label.append(el('span',i?'Upper MHz':'Lower MHz'),input);group.append(label);
   return input;
  });
  check.checked=!source.getUint32(8*b,true);
  check.onchange=()=>{for(const f of fields)f.disabled=check.checked;};
  if(state.draft){check.checked=state.draft[b]===null;if(!check.checked)fields.forEach((f,i)=>f.value=state.draft[b][i]);}
  check.onchange();card.append(group);
  inputs.push(()=>check.checked?null:fields.map(f=>f.value));
 }
 const btn=el('button','Save A/B limits to radio'),msg=el('span','USB · Saves both ranges separately from channel edits. Stop scanning first.');
 btn.type='button';msg.setAttribute('role','status');footer.append(btn,msg);wrap.append(footer);
 const groups=wrap.querySelectorAll('.uv32-range');
 const changed=()=>{state.draft=inputs.map(f=>f());msg.textContent='Unsaved scan limits. Save before leaving the programmer.';};
 if(state.draft)changed();for(const group of groups)group.oninput=changed;
 btn.onclick=async()=>{
  if(state.busy)return;
  state.busy=true;btn.disabled=true;for(const g of groups)g.disabled=true;
  const port=state.port;
  try{
   const next=encode(inputs.map(f=>f()));
   if(hex(next)===hex(state.data)){msg.textContent='No changes.';return;}
   msg.textContent='Saving and verifying both ranges…';
   await port.open({baudRate:115200});
   try{await exchange(port,ask=>save(ask,state,next));}finally{await port.close();}
   state.draft=null;state.data=next;msg.textContent='VFO A and B limits saved and verified.';
  }catch(e){msg.textContent=e.message;}
  finally{state.busy=false;btn.disabled=false;for(const g of groups)g.disabled=false;}
 };
}
