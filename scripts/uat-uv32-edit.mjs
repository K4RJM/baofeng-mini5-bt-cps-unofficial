// UV-32 edits operate on a copy of a complete, decoded CHIRP-region image.
// All offsets are in image order, not physical radio addresses.
import {DCS,UV32_CONFIG_BLOCKS,UV32_BLUETOOTH_IMAGE_BYTES,UV32_CHANNEL_BYTES,decodeUv32Channels,uv32WireDecode} from './uv32-codec.mjs';
import {UV32_IMAGE_BYTES,decodeUv32Image,UV32_SETTING_OPTIONS} from './uat-uv32-image.mjs';

export {UV32_SETTING_OPTIONS};
const assertImage=image=>{if(!(image instanceof Uint8Array)||![UV32_IMAGE_BYTES,UV32_BLUETOOTH_IMAGE_BYTES].includes(image.length))throw Error('A complete UV-32 image is required');};
const assertChannelImage=image=>{if(!(image instanceof Uint8Array)||![UV32_CHANNEL_BYTES,UV32_BLUETOOTH_IMAGE_BYTES,UV32_IMAGE_BYTES].includes(image.length))throw Error('A complete UV-32 channel image is required');};
export function uv32ChannelCaptureImage(report){
 const blockBytes=report?.blockBytes??64,totalBlocks=UV32_CHANNEL_BYTES/blockBytes;
 if(![64,128].includes(blockBytes)||report?.kind!=='uv32-channel-read-v1'||report.model!=='UV32PRO'||report.completed!==true||report.completedBlocks!==totalBlocks||report.totalBlocks!==totalBlocks||report.bytes!==UV32_CHANNEL_BYTES||typeof report.wireHex!=='string'||report.wireHex.length!==UV32_CHANNEL_BYTES*2||!/^[0-9a-f]+$/i.test(report.wireHex))throw Error('A complete UV-32 Bluetooth read is required');
 const channels=Uint8Array.from(report.wireHex.match(/../g),x=>parseInt(x,16));
 if(report.settingsHex===undefined)return uv32WireDecode(channels);
 if(typeof report.settingsHex!=='string'||report.settingsHex.length!==2*(UV32_BLUETOOTH_IMAGE_BYTES-0x8000)||!/^[0-9a-f]+$/i.test(report.settingsHex))throw Error('Incomplete UV-32 settings blocks');
 const image=new Uint8Array(UV32_BLUETOOTH_IMAGE_BYTES);
 image.set(channels);image.set(Uint8Array.from(report.settingsHex.match(/../g),x=>parseInt(x,16)),0x8000);
 return uv32WireDecode(image);
}
const ascii=(value,max)=>{const s=String(value??'');if(s.length>max||/[^\x20-\x7e]/.test(s))throw Error(`Use at most ${max} plain-text characters`);return s;};
const integer=(value,min,max,label)=>{const n=Number(value);if(!Number.isInteger(n)||n<min||n>max)throw Error(`${label} must be ${min}–${max}`);return n;};
function decodeImageHex(hex,size){
 if(typeof hex!=='string'||hex.length!==size*2||!/^[0-9a-f]+$/i.test(hex))throw Error('A complete UV-32 capture is required');
 return uv32WireDecode(Uint8Array.from(hex.match(/../g),x=>parseInt(x,16)));
}
export const uv32ImageFromHex=hex=>decodeImageHex(hex,UV32_IMAGE_BYTES);
export function uv32WorkspaceImage(source){
 if(source?.kind==='uv32-bluetooth-file')return decodeImageHex(source.wireHex+'00'.repeat(0x8000-UV32_CHANNEL_BYTES)+source.settingsHex,UV32_BLUETOOTH_IMAGE_BYTES);
 if(source?.kind==='uv32-channel-file')return decodeImageHex(source.wireHex,UV32_CHANNEL_BYTES);
 if(source?.kind==='uv32-channel-read-v1')return uv32ChannelCaptureImage(source);
 return uv32ImageFromHex(source?.wireHex);
}
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
export const uv32ImageToHex=image=>{assertChannelImage(image);return hex(uv32WireDecode(image.length===UV32_BLUETOOTH_IMAGE_BYTES?image.subarray(0,UV32_CHANNEL_BYTES):image));};
export function uv32Preview(image){
 assertChannelImage(image);
 const wire=uv32WireDecode(image),preview=decodeUv32Channels(wire.subarray(0,UV32_CHANNEL_BYTES));
 if(image.length===UV32_BLUETOOTH_IMAGE_BYTES)return {preview,readout:decodeUv32Image(image),settingsHex:hex(wire.subarray(0x8000))};
 return {preview,readout:image.length===UV32_IMAGE_BYTES?decodeUv32Image(image):undefined};
}
export function uv32ChannelFrequencyError(value){
 const s=String(value).trim();
 if(!/^\d{3}(?:\.\d{1,5})?$/.test(s))return 'Enter an MHz frequency with up to five decimal places, for example 146.52';
 return Number(s)<108||Number(s)>520?'Frequency is outside the UV-32 range':null;
}
const freq=value=>{const error=uv32ChannelFrequencyError(value);if(error)throw Error(error);const digits=Number(value).toFixed(5).replace('.','').split('').reverse();const out=new Uint8Array(4);for(let i=0;i<4;i++)out[i]=Number(digits[i*2])+Number(digits[i*2+1])*16;return out;};
const tone=value=>{const s=String(value).trim().toUpperCase();if(s==='OFF')return 0;let code;if(/^\d{2,3}\.\d$/.test(s)){code=Math.round(Number(s)*10);if(code<600||code>2600)throw Error('CTCSS tone must be 60.0–260.0 Hz');}else{const match=s.match(/^D(\d{3})([NR])$/);if(!match)throw Error('Use Off, a CTCSS tone, or D023N/D023R');const index=DCS.indexOf(Number(match[1]));if(index<0)throw Error('DCS code is not supported');code=index+(match[2]==='R'?106:1);}return code;};
const set16=(b,offset,n)=>{b[offset]=n&255;b[offset+1]=n>>8;};
const choice=(value,options,label)=>{const n=options.indexOf(String(value));if(n<0)throw Error(`Choose a valid ${label}`);return n;};
const setName=(image,offset,length,value)=>{const s=ascii(value,length);image.fill(255,offset,offset+length);for(let i=0;i<s.length;i++)image[offset+i]=s.charCodeAt(i);};

export function editUv32Channel(source,number,patch){
 assertChannelImage(source);integer(number,1,1000,'Channel');const b=new Uint8Array(source),at=(number-1)*32;
 writeUv32ChannelRecord(b,at,patch);
 return b;
}

export function writeUv32ChannelRecord(b,at,patch){
 if(patch.delete===true){b.fill(255,at,at+32);return;}
 if(b[at]===255){b.fill(0,at,at+16);b.fill(255,at+4,at+8);b.fill(255,at+16,at+32);b[at+12]=0;b[at+13]=0;b[at+15]=4;}
 for(const [key,value] of Object.entries(patch)){
  switch(key){
   case 'rx': b.set(freq(value),at);break;
   case 'tx': if(String(value).toLowerCase()==='off')b.fill(255,at+4,at+8);else b.set(freq(value),at+4);break;
   case 'rxTone':set16(b,at+8,tone(value));break;
   case 'txTone':set16(b,at+10,tone(value));break;
   case 'signal':b[at+12]=integer(value,1,20,'Signal')-1;break;
   case 'pttId':b[at+13]=choice(value,['Off','BOT','EOT','Both'],'PTT-ID');break;
   case 'power':b[at+14]=(b[at+14]&~3)|choice(value,['High','Low','Medium'],'power');break;
   case 'bandwidth':b[at+15]=value==='Narrow'?b[at+15]|64:value==='Wide'?b[at+15]&~64:(()=>{throw Error('Choose Wide or Narrow')})();break;
   case 'scan':b[at+15]=value==='Add'?b[at+15]|4:value==='Skip'?b[at+15]&~4:(()=>{throw Error('Choose Add or Skip')})();break;
   case 'squelch':b[at+15]=(b[at+15]&~48)|(integer(String(value).replace(/^Code /,''),0,3,'SQ mode')<<4);break;
   case 'busyLock':b[at+15]=value==='On'?b[at+15]|8:value==='Off'?b[at+15]&~8:(()=>{throw Error('Choose On or Off')})();break;
   case 'fhss':b[at+15]=value==='On'?b[at+15]|1:value==='Off'?b[at+15]&~1:(()=>{throw Error('Choose On or Off')})();break;
   case 'name':setName(b,at+20,12,value);break;
   default:throw Error('Unknown UV-32 channel field: '+key);
  }
 }
 if(b[at]===255)throw Error('Channel requires a valid RX frequency');
}

// Move channel records within a zone. Zone boundaries are fixed in the UV-32 image.
export function moveUv32Channel(source,from,to){
 assertChannelImage(source);integer(from,1,1000,'Source channel');integer(to,1,1000,'Destination channel');
 if(Math.floor((from-1)/100)!==Math.floor((to-1)/100))throw Error('Move channels within the same zone');
 const b=new Uint8Array(source),start=(from-1)*32,end=(to-1)*32,record=b.slice(start,start+32);
 if(record[0]===255)throw Error('Choose a populated channel to move');
 if(from<to)for(let at=start;at<end;at+=32)b.copyWithin(at,at+32,at+64);
 else for(let at=start;at>end;at-=32)b.copyWithin(at,at-32,at);
 b.set(record,end);return b;
}

export function insertUv32Channel(source,number){
 assertChannelImage(source);integer(number,1,1000,'Channel');const b=new Uint8Array(source),at=(number-1)*32,zoneEnd=(Math.floor((number-1)/100)+1)*100;
 let empty=number;while(empty<=zoneEnd&&b[(empty-1)*32]!==255)empty++;
 if(empty>zoneEnd)throw Error('This zone has no empty channel slot for insertion');
 for(let n=empty;n>number;n--)b.copyWithin((n-1)*32,(n-2)*32,(n-1)*32);
 b.fill(255,at,at+32);return b;
}

export function editUv32ZoneName(source,number,value){assertChannelImage(source);integer(number,1,10,'Bank');
 const start=0x8280;
 if(source.length<start+160)throw Error('Open a UV-32 file or read the bank names before renaming a bank');
 const b=source.slice();setName(b,start+(number-1)*16,16,value);return b;}
const DTMF='0123456789ABCD*#';
const setDtmf=(b,at,length,value)=>{const s=String(value??'').toUpperCase();if(s.length>length||[...s].some(c=>!DTMF.includes(c)))throw Error(`DTMF code must use 0-9, A-D, * or # and fit ${length} characters`);b.fill(255,at,at+length);for(let i=0;i<s.length;i++)b[at+i]=DTMF.indexOf(s[i]);};
export function editUv32Dtmf(source,{number,field,value}){assertImage(source);const b=new Uint8Array(source);if(field==='localId')setDtmf(b,0x8080,5,value);else if(field==='codeTime'||field==='idleTime'){const n=choice(value,['50 ms','100 ms','200 ms','300 ms','500 ms'],field);b[0x8080+(field==='codeTime'?7:8)]=n;}else if(field==='hangUp')b[0x8040+57]=choice(value,Array.from({length:8},(_,i)=>`${i+3} s`),field);else{integer(number,1,20,'DTMF entry');const at=0x80a0+(number-1)*16;if(field==='code')setDtmf(b,at,5,value);else if(field==='name')setName(b,at+5,10,value);else throw Error('Unknown DTMF field');}return b;}

// Factory CPS and CHIRP agree on these direct settings offsets and options.

export function editUv32Setting(source,name,value){assertImage(source);const spec=UV32_SETTING_OPTIONS[name];if(!spec)throw Error('This setting is not mapped for editing');const b=new Uint8Array(source),n=choice(value,spec.values,name),at=0x8040+spec.offset;if(spec.nibble==='low')b[at]=(b[at]&240)|n;else if(spec.nibble==='high')b[at]=(b[at]&15)|(n<<4);else b[at]=n;return b;}

export function editUv32Vfo(source,side,field,value){
 assertImage(source);if(!['A','B'].includes(side))throw Error('Choose VFO A or B');
 const b=new Uint8Array(source),at=0x8000+(side==='B'?32:0);
 if(field==='Frequency MHz'){const s=String(value).trim();freq(s);b.set([...s.replace('.','')].map(Number),at);}
 else if(field==='RX tone code'||field==='TX tone code')set16(b,at+(field==='RX tone code'?8:10),/^\d+$/.test(String(value).trim())?integer(value,0,65535,'Tone code'):tone(value));
 else if(field==='Busy Lock')b[at+13]=choice(value,['Off','On'],'Busy Lock');
 else if(field==='Power code')b[at+16]=choice(value,['High','Low','Medium'],'power');
 else if(field==='Bandwidth')b[at+17]=value==='Narrow'?b[at+17]|64:value==='Wide'?b[at+17]&~64:(()=>{throw Error('Choose Wide or Narrow')})();
 else if(field==='FHSS')b[at+17]=value==='On'?b[at+17]|1:value==='Off'?b[at+17]&~1:(()=>{throw Error('Choose On or Off')})();
 else if(field==='Signalling code')b[at+14]=(b[at+14]&224)|integer(value,0,19,'Signalling');
 else if(field==='Offset direction code')b[at+14]=(b[at+14]&31)|(integer(value,0,2,'Offset direction')<<5);
 else if(field==='Step code')b[at+19]=integer(value,0,7,'Step');
 else if(field==='Offset MHz'){const s=String(value).trim();if(!/^\d{1,3}\.\d{3}$/.test(s)||Number(s)>999.999)throw Error('Offset must be 0.000–999.999 MHz');b.set([...s.replace('.','').padStart(6,'0')].map(Number),at+20);}
 else if(field==='SQ Mode code')b[at+28]=integer(value,0,3,'SQ Mode');
 else throw Error('This VFO field is not mapped for editing');
 return b;
}

export function changedUv32Blocks(original,edited){assertChannelImage(original);assertChannelImage(edited);if(original.length!==edited.length)throw Error('UV-32 images cover different memory regions');const addresses=[];let index=0;const regions=original.length===UV32_CHANNEL_BYTES?[[0,UV32_CHANNEL_BYTES]]:original.length===UV32_BLUETOOTH_IMAGE_BYTES?[[0,0x8040],[0x9000,0x40],[0xa000,0x2c0]]:[[0,0x8040],[0x9000,0x40],[0xa000,0x2c0],[0xd000,0x40]];for(const [start,size] of regions)for(let at=start;at<start+size;at+=64){let changed=false;for(let i=0;i<64;i++)if(original[index+i]!==edited[index+i]){changed=true;break;}if(changed)addresses.push({address:at,imageOffset:index});index+=64;}return addresses;}

// A change programs the entire edited field. Packed options preserve unrelated
// bits, and the transport preserves every other byte of the target block.
const writableFields=[];
function addField(at,length=1,mask=255){if(!writableFields.some(f=>f.at===at&&f.length===length&&f.mask===mask))writableFields.push({at,length,mask});}
for(const base of [0x8000,0x8020]){
 for(const [offset,length,mask] of [[0,8],[8,2],[10,2],[13,1],[14,1,31],[14,1,224],[16,1],[17,1,64],[17,1,1],[19,1],[20,6],[28,1]])addField(base+offset,length,mask);
}
for(const {offset,nibble} of Object.values(UV32_SETTING_OPTIONS))addField(0x8040+offset,1,nibble==='low'?15:nibble==='high'?240:255);
for(const offset of [3,7,12,18,21,22,32,33,40,57])addField(0x8040+offset);
addField(0x8040+44,2);addField(0x8040+46,2);
addField(0x8080,5);addField(0x8087);addField(0x8088);
for(let i=0;i<20;i++){addField(0x80a0+i*16,5);addField(0x80a5+i*16,10);}
for(let i=0;i<10;i++)addField(0x8280+i*16,16);

export function uv32BluetoothFieldChanges(original,edited,fileFields=null,classicBluetoothEdit=false){
 const changed=changedUv32Blocks(original,edited);
 if(!fileFields&&!changed.some(b=>b.address>=UV32_CHANNEL_BYTES))return [];
 const patches=[],allowed=new Uint8Array(edited.length);
 // Classic's Bluetooth switch is absent from factory DAT. Include it only
 // for an explicit edit on an identified Classic radio, even for IMG imports.
 const fields=classicBluetoothEdit&&original[0x8062]!==edited[0x8062]
  ?[...writableFields,{at:0x8062,length:1,mask:255}]:writableFields;
 for(const {at,length,mask} of fields){
  const bytes=edited.subarray(at,at+length);
  if(bytes.length!==length)continue;
  const fromFile=fileFields&&(at<0x8040||at>=0x8080||fileFields.has(at-0x8040));
  if(!fromFile&&!bytes.some((v,i)=>(v^original[at+i])&mask))continue;
  const [address,start]=UV32_CONFIG_BLOCKS.find(([,base,size])=>at>=base&&at+length<=base+size);
  patches.push({address,offset:at-start,bytes,mask,bank:at>=0x8280});
  for(let i=at;i<at+length;i++)allowed[i]|=mask;
 }
 for(const {address,imageOffset} of changed){
  if(address<UV32_CHANNEL_BYTES)continue;
  for(let i=imageOffset;i<imageOffset+64;i++)if((original[i]^edited[i])&~allowed[i])throw Error('Write changes outside the mapped UV-32 settings by cable.');
 }
 return patches;
}
