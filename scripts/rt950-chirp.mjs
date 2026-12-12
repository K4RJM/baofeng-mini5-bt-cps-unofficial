import {sections} from './rt950-core.mjs';
const CHIRP_MAGIC=Uint8Array.of(0,255,99,104,105,114,112,238,105,109,103,0,1);

// PE1HVH standalone DEFAULT_SEGMENTS and the address-based RT950Pro fork.
const sizes={ch:0x8000,vfo:256,settings:256,dtmf:512,receiver:512,names:768,aprs:128,zn:256};
const offsets={ch:0,vfo:0x8000,settings:0x9000,dtmf:0xa000,receiver:0xb000,names:0xd000,aprs:0xd300,zn:0xc000};
const packed=Object.values(sizes).reduce((a,b)=>a+b,0);
export const possibleRtImage=size=>size>packed&&size<=0xd380+65536;
export function openRtImage(bytes){
 const size=[packed,0xd380].find(n=>CHIRP_MAGIC.every((v,i)=>bytes[n+i]===v));
 if(!size||!possibleRtImage(bytes.length))throw Error('Choose a complete RT-950 Pro CHIRP image with model metadata.');
 const meta=JSON.parse(atob(new TextDecoder().decode(bytes.subarray(size+CHIRP_MAGIC.length))));
 if(meta.vendor!=='Radtel'||meta.model!=='RT-950 Pro'||meta.variant)throw Error('This is not a Radtel RT-950 Pro image.');
 const image={model:'RT-950'},ranges={};
 let pos=0;
 for(const [key,width] of Object.entries(sizes)){
  const start=size===packed?pos:offsets[key],length=sections.find(s=>s.key===key)?.length??width;
  image[key]=bytes.slice(start,start+length);
  ranges[key]=start;
  pos+=width;
 }
 return {layout:'990',image,ranges,template:bytes};
}
export function saveRtImage(draft,layout,template){
 if(layout!=='990'||draft.overflow?.length)throw Error('CHIRP requires 10 zones of 99 channels with no overflow.');
 const {ranges,image}=openRtImage(template),out=template.slice();
 for(const key of Object.keys(ranges)){
  if(!draft[key])continue;
  if(draft[key].length!==image[key].length)throw Error('Invalid '+key+' size.');
  const used=key==='ch'?990*32:key==='zn'?160:image[key].length;
  out.set(draft[key].subarray(0,used),ranges[key]);
 }
 return out;
}
