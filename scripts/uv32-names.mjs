// UV-32 Classic name suffix. Keep stock's 12-byte field at +20 intact.
// Only erased or recognized Classic padding can hold the other four letters.
import {limitsKey,exchange} from './uv32-ranges.mjs';
import {editUv32Channel} from './uat-uv32-edit.mjs?v=20.56';
export const supportsNames=report=>report?.kind==='uv32-cable-full-read-v1' && ['1.1.75','1.1.76','1.1.77','1.1.78','1.1.79','1.1.80','1.1.81','1.1.82','1.1.83','1.1.84','1.1.85','1.1.86','1.1.87','1.1.88','1.1.89','1.1.90','1.1.91','1.1.92','1.1.93','1.1.94','1.1.95','1.1.96','1.1.97','1.1.98','1.1.99','1.1.100','1.1.101','1.1.102','1.1.103','1.1.104','1.1.105','1.1.106','1.1.107','1.1.108','1.1.109','1.1.110','1.1.111','1.1.112','1.1.113','1.1.114','1.1.115','1.1.116','1.1.117','1.1.118','1.1.119','1.1.120'].includes(report[limitsKey]?.version);
export const nameLimit=report=>supportsNames(report)&&report[limitsKey].shortNames!==true?16:12;
export function suffix(image,at){
 if(image[at]===255 || image.length<at+32)return '';
 const n=at+16;
 if(image[n]<160||image[n]===255)return '';
 for(let i=at+20;i<at+32;i++)if(image[i]<32||image[i]>126)return '';
 let result='',end=false;
 for(let i=0;i<4;i++){
  const ch=image[n+i]^(i%2?0:128);
  if(!ch)end=true;
  else if(ch<32||ch>126||end)return '';
  else result+=String.fromCharCode(ch);
 }
 return result;
}
export function withNames(report,image){
 if(!supportsNames(report)||!image||!report.preview)return report;
 const channels=report.preview.channels.map(row=>{
  const at=(row.number-1)*32,tail=suffix(image,at);
  return tail?{...row,name:String.fromCharCode(...image.subarray(at+20,at+32))+tail}:row;
 });
 return {...report,hasClassicNames:hasNames(image),preview:{...report.preview,channels}};
}
export function editName(image,number,patch,report){
 if(patch.name===undefined||patch.delete)return editUv32Channel(image,number,patch);
 const value=String(patch.name),problem=whyInvalid(value,report);
 if(problem)throw Error(problem);
 const next=editUv32Channel(image,number,{...patch,name:value.slice(0,12)});
 const at=(number-1)*32,n=at+16;
 const old=suffix(image,at);
 if(old&&!supportsNames(report))throw Error('This channel has a Classic name. Use Read Cable with Classic 1.1.75 through 1.1.120 before renaming it.');
 if(value.length>12){
  if(!old&&!next.subarray(n,n+4).every(b=>b===255))throw Error('This channel has other data in the extra space. Use at most 12 characters.');
  for(let i=0;i<4;i++)next[n+i]=(value.charCodeAt(12+i)||0)^(i%2?0:128);
 }else if(old)next.fill(255,n,n+4);
 return next;
}
export function hasNames(image){
 if(image)for(let at=0;at<32000;at+=32)if(suffix(image,at))return true;
 return false;
}
export function stockCopy(image){
 const copy=image.slice();
 for(let at=0;at<32000;at+=32)if(suffix(copy,at))copy.fill(255,at+16,at+20);
 return copy;
}
export async function verifyNames(port,report){
 if(!supportsNames(report)||report[limitsKey].port!==port)throw Error('Use Read Cable with this Classic radio before writing longer names.');
 const answer=await exchange(port,ask=>ask('?CLASSIC'));
 if(answer!=='#CLASSIC READY '+report[limitsKey].version)throw Error('Long names require Classic 1.1.75 through 1.1.120. Read the radio again.');
}
const widths=[7, 7, 10, 16, 16, 22, 19, 6, 7, 7, 11, 16, 6, 10, 6, 12, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 7, 7, 16, 16, 16, 12, 23, 19, 18, 18, 21, 16, 15, 20, 21, 8, 12, 18, 14, 25, 21, 22, 16, 22, 17, 15, 16, 20, 19, 28, 18, 17, 16, 8, 12, 8, 16, 13, 11, 14, 15, 13, 15, 14, 10, 14, 15, 7, 7, 14, 7, 22, 15, 15, 15, 15, 10, 12, 10, 15, 14, 21, 14, 14, 12, 8, 7, 8, 16];
export function namePixels(value){
 return [...value.trim()].reduce((w,c)=>w+(widths[c.charCodeAt(0)-32]??0),0);
}
export function nameChoice(d,controls,report,render){
 const capable=supportsNames(report);
 const label=d.createElement('label'),select=d.createElement('select');
 label.append('Channel names ');
 for(const n of [12,16]){
  const option=d.createElement('option');option.value=String(n);option.textContent=n===16?'16 · Classic':'12 · Stock';
  option.disabled=n===16&&!capable;select.append(option);
 }
 select.value=String(nameLimit(report));select.disabled=!capable;
 select.title=capable?'Limit for new edits. Existing names are preserved. Use Write Cable to keep all 16 characters.':'Read Cable with Classic 1.1.75 through 1.1.120 to enable longer names.';
 select.onchange=()=>{report[limitsKey].shortNames=select.value==='12';render();};
 label.append(select);controls.append(label);
}
export function whyInvalid(value,report){
 const max=nameLimit(report);
 if(value.length>max)return 'Limit of '+max+' characters.';
 if(/[^\x20-\x7e]/.test(value))return 'Use plain text.';
 if(supportsNames(report)&&namePixels(value)>220)return 'Too wide for the radio.';
 return '';
}
export function nameHint(input,report,container){
 input.title='Up to '+nameLimit(report)+' characters'+(supportsNames(report)?' within the radio display.':'.');
 const hint=input.ownerDocument.createElement('small');
 hint.setAttribute('role','status');hint.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
 let last=input.value,start=last.length,end=start;
 let timer;
 function warn(reason){
  clearTimeout(timer);
  hint.textContent=reason;
  input.style.outline=reason?'2px solid #ec414b':'';
  if(reason)timer=setTimeout(()=>{input.style.outline='';hint.textContent='';},320);
 }
 input.addEventListener('beforeinput',e=>{
  start=input.selectionStart;end=input.selectionEnd;
  if(e.isComposing||!e.cancelable||!e.inputType.startsWith('insert')||e.data==null)return;
  const next=input.value.slice(0,start)+e.data+input.value.slice(end);
  const problem=whyInvalid(next,report);
  if(problem&&!(next.length<input.value.length&&whyInvalid(input.value,report))){
   e.preventDefault();warn(problem);
  }
 });
 function check(){
  const problem=whyInvalid(input.value,report);
  // Existing wide names can be shortened in stages without losing their text.
  if(problem&&!(input.value.length<last.length&&whyInvalid(last,report))){
   input.value=last;
   input.setSelectionRange(start,end);
  }else last=input.value;
  warn(problem);
 }
 input.addEventListener('input',e=>{if(!e.isComposing)check();});
 input.addEventListener('compositionend',check);
 container.append(hint);
}
