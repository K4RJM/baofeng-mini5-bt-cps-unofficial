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
 return {live,async identify(){
  const check=()=>{if(!live())throw Error('The UV-32 Bluetooth connection changed.');};
  check();if(radio.rx.length)return null;
  return identifyUv32Firmware(async bytes=>{
   check();await radio.native('Identifying Classic settings',()=>char.writeValueWithResponse(bytes),radio.deadlines.send);
  },async ms=>{const [byte]=await radio.wait(1,ms);check();return byte;});
 }};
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
