// Classic v1.0 answers a read-only identity query after native cloning finishes.
export const CLASSIC_QUERY='?CLASSIC\n';
export const BACKLIGHT=['Always on','5 s','10 s','15 s','20 s','30 s','60 s'];
export function classicVersion(line){
 return /^#CLASSIC READY (\d+\.\d+(?:\.\d+)?)$/.exec(line)?.[1]??null;
}
export async function identifyUv32Firmware(send,nextByte,timeoutMs=1500){
 const end=Date.now()+timeoutMs;
 await send(new TextEncoder().encode(CLASSIC_QUERY));
 let reply='';
 while(reply.length<48){
  const remaining=end-Date.now();if(remaining<=0)break;
  const b=await nextByte(remaining);
  if(b===10)return classicVersion(reply);
  if(!Number.isInteger(b)||b<32||b>126)break;
  reply+=String.fromCharCode(b);
 }
 return null;
}
export function bluetoothProfile(radio){
 const generation=radio.generation,device=radio.device,char=radio.char;
 const live=()=>!!char&&radio.connected&&radio.generation===generation&&radio.device===device&&radio.char===char;
 const check=()=>{if(!live())throw Error('The UV-32 Bluetooth connection changed.');};
 const send=async bytes=>{
  for(let i=0;i<bytes.length;i+=20){
   check();await radio.native('UV-32 Classic settings',()=>char.writeValueWithResponse(bytes.slice(i,i+20)),radio.deadlines.send);check();
  }
 };
 const next=async ms=>{check();const [byte]=await radio.wait(1,ms);check();return byte;};
 return {live,async identify(){check();if(radio.rx.length)return null;return identifyUv32Firmware(send,next);},
  async exchange(command){check();if(radio.rx.length)throw Error('Unexpected Bluetooth data. Read the radio again.');return classicLine(send,next,command);}
 };
}
export function editClassicBacklight(image,choice,version){
 if(!version||!(image instanceof Uint8Array)||image.length<=0x8043)throw Error('Read the Classic radio before editing its backlight.');
 const index=BACKLIGHT.indexOf(choice);if(index<0)throw Error('Unknown backlight choice.');
 const next=image.slice();next[0x8043]=index;return next;
}
export function editClassicScanRange(image,low,high){
 if(!Number.isInteger(low)||!Number.isInteger(high)||low<100||high>599||low>=high)throw Error('Enter two whole MHz values from 100 to 599, with the lower limit first.');
 const next=image.slice(),words=new DataView(next.buffer,next.byteOffset,next.byteLength);
 words.setUint16(0x806c,low,true);words.setUint16(0x806e,high,true);
 return next;
}

const PROFILE_BYTES=23;
export const hasClassicProfile=version=>typeof version==='string'&&/^1\.1(?:\.\d+)?$/.test(version);
export function crc16(bytes){
 let crc=0xffff;
 for(const byte of bytes){
  crc^=byte<<8;
  for(let bit=0;bit<8;bit++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff;
 }
 return crc;
}
const sameProfile=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
function decodeProfile(line){
 if(!/^#HR2 [A-F0-9]{50}$/.test(line))throw Error('Classic settings were unavailable or the radio rejected the change. Read the radio again.');
 const packet=Uint8Array.from(line.slice(5).match(/../g),x=>parseInt(x,16));
 const data=packet.slice(0,PROFILE_BYTES),sum=crc16(data);
 if(packet[23]!==sum>>>8||packet[24]!== (sum&255))throw Error('Classic settings checksum failed. Read the radio again.');
 return data;
}
export const readProfile=async exchange=>decodeProfile(await exchange('?HR2'));
export async function writeProfile(exchange,before,after){
 if(before?.length!==PROFILE_BYTES||after?.length!==PROFILE_BYTES)throw Error('Read the Classic settings first.');
 const fresh=await readProfile(exchange);
 if(!sameProfile(before,fresh))throw Error('Classic settings changed since the read. Read the radio again before saving.');
 const data=new Uint8Array(2*PROFILE_BYTES+2);
 data.set(before);data.set(after,PROFILE_BYTES);
 const sum=crc16(data.subarray(0,-2));data[data.length-2]=sum>>>8;data[data.length-1]=sum;
 const reply=decodeProfile(await exchange('?HW2 '+hex(data)));
 if(!sameProfile(after,reply)||!sameProfile(after,await readProfile(exchange)))throw Error('Classic settings read-back did not match. Read the radio again.');
 return reply;
}
export async function classicLine(send,nextByte,command){
 await send(new TextEncoder().encode(command+'\n'));
 const until=Date.now()+5000;let line='';
 while(line.length<64){
  const remaining=until-Date.now();if(remaining<=0)break;
  const b=await nextByte(remaining);
  if(b===10)return line;
  if(!Number.isInteger(b)||b<32||b>126)break;
  line+=String.fromCharCode(b);
 }
 throw Error('Incomplete Classic settings reply. Read the radio again.');
}

