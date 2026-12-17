// UAT UV-32 controls live in the existing Ham-Rx header and left sidebar.
// A UV-32 read populates its own main workspace without loading MINI-5 data.
import {baofengCsv,chooseCsvScope,encodeBytes,decodeBytes} from './file-tools.mjs';
import {pendingEntry} from './uv32-files.mjs';
import {UV32_IMAGE_BYTES} from './uat-uv32-image.mjs';
import {UV32_BLUETOOTH_IMAGE_BYTES} from './uv32-codec.mjs';
import {rt950Models} from './rt950-models.mjs';
import {createRt950Workspace} from './rt950-workspace.mjs';
import {installFirmwareUpdates} from './uv32-firmware.mjs?v=20.138';
import {withNames,editName,hasNames,supportsNames,stockCopy} from './uv32-names.mjs';
import {limitsKey} from './uv32-ranges.mjs';
import {classicVersion} from './uv32-keys.mjs';
import {installRadioBookmark} from './radio-bookmark.mjs';
import {readUv32SerialImage,writeUv32SerialImage,withClassicCable} from './uat-uv32-serial.mjs?v=20.138';
import {hasClassicProfile,readProfile,writeProfile,bluetoothProfile,editClassicBacklight,editClassicScanRange} from './uv32-classic.mjs';
import {openUv32Capture} from './uat-uv32-capture.mjs?v=20.70';
import {createUv32Workspace} from './uat-uv32-workspace.mjs?v=20.138';
import {readUv32ChirpImage,saveUv32ChirpImage,planUv32Import,stageUv32Import,editPendingUv32Channel,removeUv32Channels,uv32ChannelList} from './uv32-files.mjs';
import {readUv32Dat,writeUv32Dat} from './uv32-dat.mjs';
import {applyUv32Dat,datChannelsForUv32,updateUv32Dat,uv32DatSettings} from './uv32-dat-image.mjs';
import {UV32_CHANNEL_BYTES} from './uv32-codec.mjs';
import {uv32ChannelFrequencyError,uv32WorkspaceImage,uv32ChannelCaptureImage,uv32ImageFromHex,uv32ImageToHex,uv32Preview,moveUv32Channel,insertUv32Channel,editUv32ZoneName,editUv32Dtmf,editUv32Setting,editUv32Vfo,uv32BluetoothFieldChanges,changedUv32Blocks} from './uat-uv32-edit.mjs?v=20.56';

export function installUv32Reader({radio,run,connect,message,refresh,renderMini5,workspaceStatus,bluetooth,fileTools}){
 const d=document,$=id=>d.getElementById(id),select=$('uatProtocol');
 const read=$('uatUv32Read'),cableRead=$('uatUv32CableRead'),cableWrite=$('uatUv32CableWrite'),view=$('uatUv32View'),save=$('uatUv32Save'),cancel=$('uatUv32Cancel'),importButton=$('uatUv32Import'),importInput=$('uatUv32ImportFile'),output=$('uatProtocolResult');
 const bluetoothControls=[read];
 if([select,cableRead,cableWrite,view,save,cancel,importButton,importInput,output,...(bluetooth?bluetoothControls:[])].some(x=>!x))throw Error('UV-32 controls missing');
 let capture=null,preview=null,editedImage=null,controller=null,undo=[],pending=[];
 let readBackup=null,fileOnly=false,datOnly=false,datTemplate=null;
 let writeDevice=null,importedSettings=null;
 let classic=null,detachedProfile=null;
 const classicEdits=new Set();
 const currentClassic=()=>classic?.live()?classic:null;
 const needsClassicCheck=()=>{
  if(!classicEdits.size)return false;
  const baseline=originalImage();return [...classicEdits].some(at=>editedImage[at]!==baseline[at]);
 };
 const stageClassic=(label,offsets,makeImage)=>{
  if(!currentClassic()?.version||!editedImage)throw Error('Read the Classic radio before editing '+label+'.');
  const next=makeImage(editedImage);
  const changed=offsets.filter(at=>next[at]!==editedImage[at]);
  if(!changed.length)return;
  remember();for(const at of changed)classicEdits.add(at);
  editedImage=next;preview={...capture,...uv32Preview(next),wireHex:uv32ImageToHex(next)};
  workspace.render();refresh();note(label+' staged. Use Write Bluetooth or Write Cable to save it.');
 };
 const attachClassic=(link,version,values)=>({...link,version,values,draft:values?.slice(),errors:new Map()});
 const profileDirty=p=>!!p?.draft&&p.draft.some((v,i)=>v!==p.values[i]);
 const persistProfile=async (p,expectedPort)=>{
  if(p?.errors.size)throw Error('Correct '+[...p.errors.values()].join(', ')+' before writing.');
  if(!profileDirty(p))return false;
  if(!p.live()||(expectedPort&&p.port!==expectedPort))throw Error('Use the same connected radio and cable that supplied the Classic settings.');
  const after=p.draft.slice();
  const saved=await p.transact(exchange=>writeProfile(exchange,p.values,after));
  p.values=saved;p.draft=saved.slice();return true;
 };
 const classicPanel=()=>({
  saved:currentClassic()?.values,values:currentClassic()?.draft,dirty:profileDirty(currentClassic()),invalid:currentClassic()?.errors.size,
  stage:(offset,bytes,title)=>{
   const p=currentClassic();if(!p?.draft)return;
   if(bytes){p.draft.set(bytes,offset);p.errors.delete(offset);}else p.errors.set(offset,title);
   note(p.errors.size?'Check '+[...p.errors.values()].join(', '):'Classic settings staged. Choose Save Classic settings.');refresh();
  },
  save:()=>run(async()=>{
   const p=currentClassic();if(!p?.draft)throw Error('Read the Classic radio again.');
   if(await persistProfile(p)){note('Classic settings saved and verified on the radio.');workspace.render();}
  }),
  version:currentClassic()?.version,checked:!!currentClassic(),backlight:editedImage?.[0x8043],bluetooth:editedImage?.[0x8062],
  edit:value=>stageClassic('Backlight timer',[0x8043],image=>editClassicBacklight(image,value,currentClassic().version)),
  setScanRange:(low,high)=>stageClassic('VFO scan limits',[0x806c,0x806d,0x806e,0x806f],image=>editClassicScanRange(image,low,high)),
  setBluetooth:value=>stageClassic('Bluetooth',[0x8062],image=>{
   if(value!=='On'&&value!=='Off')throw Error('Choose On or Off for Bluetooth.');
   const next=image.slice();next[0x8062]=Number(value==='On');return next;
  })
 });
 const imageSettings=new Set(Array.from({length:64},(_,i)=>i));
 const topConnect=$('connect');
 const family=new Map(Object.values(rt950Models).map(profile=>[profile.id,createRt950Workspace({run,refresh,message,fileTools,profile})]));
 const selectedFamily=()=>family.get(select.value);
 const hasWriteConnection=()=>radio.connected&&writeDevice===radio.device;
 if(bluetooth){
  const defaultConnect=topConnect.onclick;
  topConnect.onclick=()=>{
   if(selectedFamily())return selectedFamily().connect();
   if(select.value!=='uv32')return defaultConnect();
   if(radio.connected){
    writeDevice=null;
    return defaultConnect();
   }
   return run(async()=>{classic=null;await connect();writeDevice=radio.device;});
  };
 }
 const channelOnly=()=>capture?.kind==='uv32-bluetooth-file'||capture?.kind==='uv32-channel-read-v1'||capture?.kind==='uv32-channel-file';
 const originalImage=()=>uv32WorkspaceImage(capture);
 const capacityMessage=()=>pending.length?'Remove '+pending.length+' channel'+(pending.length===1?'':'s')+' before writing. The UV-32 holds 1,000.':'';
 const remember=()=>{undo.push({image:editedImage,pending});if(undo.length>30)undo.shift();};
 const currentView=()=>{
  if(!preview)return preview;
  const live=currentClassic(),report={...preview,[classicVersion]:live?.version};
  // Never carry a cable link into an offline workspace or across a firmware update.
  if(!live?.port||report[limitsKey]?.port!==live.port)delete report[limitsKey];
  if(report[limitsKey]){
   report[limitsKey].keys=live.values;
   report[limitsKey].keyDraft=profileDirty(live)?live.draft:null;
  }
  const display=withNames(report,editedImage);
  if(!pending.length)return display;
  const extra=pending.map(({row},i)=>({...row,number:1001+i}));
  return {...display,overCapacity:pending.length,preview:{...display.preview,channels:display.preview.channels.concat(extra)}};
 };
 const workspace=createUv32Workspace({document:d,select,getCapture:currentView,getClassic:classicPanel,canEditSetting:offset=>!datTemplate||!importedSettings||importedSettings.has(offset),canUndo:()=>undo.length>0,onUndo:()=>{
  if(!undo.length)return;({image:editedImage,pending}=undo.pop());preview={...capture,...uv32Preview(editedImage),wireHex:uv32ImageToHex(editedImage)};note(`UV-32 edits: ${changedUv32Blocks(originalImage(),editedImage).length} memory blocks changed`);refresh();
 },onError:text=>note(text),onEdit:(kind,payload)=>{
  if(!editedImage||!capture)throw Error('Read the UV-32 before editing');
  let next=editedImage,nextPending=pending;
  if(kind==='deleteMany'||kind==='channel'&&payload.patch.delete){
   ({image:next,pending:nextPending}=removeUv32Channels(editedImage,pending,payload.numbers??[payload.number]));
  }else if(kind==='channel'&&payload.number>1000){
   nextPending=editPendingUv32Channel(pending,payload.number,payload.patch);
  }else{
   const actions={channel:()=>editName(editedImage,payload.number,payload.patch,currentView()),move:()=>moveUv32Channel(editedImage,payload.from,payload.to),insert:()=>insertUv32Channel(editedImage,payload.number),zone:()=>editUv32ZoneName(editedImage,payload.number,payload.value),dtmf:()=>editUv32Dtmf(editedImage,payload),setting:()=>editUv32Setting(editedImage,payload.name,payload.value),vfo:()=>editUv32Vfo(editedImage,payload.side,payload.field,payload.value)};
   if(!actions[kind])throw Error('Unknown UV-32 edit');
   next=actions[kind]();
  }
  if(nextPending!==pending||next.some((value,index)=>value!==editedImage[index]))remember();
  editedImage=next;pending=nextPending;
  const decoded=uv32Preview(editedImage);preview={...capture,...decoded,wireHex:uv32ImageToHex(editedImage)};
  note(`UV-32 edits: ${changedUv32Blocks(originalImage(),editedImage).length} memory blocks changed`);refresh();
 }});
 const note=text=>{output.textContent=text;message(text);};
 const exportImage=(image,name)=>fileTools.save(saveUv32ChirpImage(image),name,'application/octet-stream');
 const addFileButton=(id,label,before)=>{
  const button=d.createElement('button');button.type='button';button.id=id;button.textContent=label;button.hidden=true;
  before.insertAdjacentElement('beforebegin',button);return button;
 };
 const appendFile=addFileButton('uv32AppendFile','＋ Append channels',read);
 const saveDat=addFileButton('uv32SaveDat','↧ Save .dat copy',read);
 const csv=addFileButton('channelCsv','↧ Export channels .csv',read);
 const bundle=addFileButton('radioWorkspace','↧ Save Ham-Rx workspace',read);
 csv.onclick=()=>{
  if(select.value==='mini5'){
   fileTools.save(baofengCsv(fileTools.miniChannels()),fileTools.radioFilename('MINI-5','csv'),'text/csv');
   return;
  }
  const slots=uv32ChannelList(editedImage);
  chooseCsvScope('Bank',10,workspace.selectedBank(),bank=>{
   const rows=bank?slots.slice((bank-1)*100,bank*100):slots;
   fileTools.save(baofengCsv(rows),fileTools.radioFilename('UV-32','csv',bank?'Bank'+bank:''),'text/csv');
  });
 };
 function saveWorkspace({image,profile},scope=''){
  const saved={format:'Ham-Rx/1',model:'UV-32',image:encodeBytes(image),profile:profile&&encodeBytes(profile)};
  if(!scope){
   saved.pending=pending.map(c=>encodeBytes(c.uv32Record));
   saved.dat=datTemplate&&encodeBytes(writeUv32Dat(datTemplate));
   saved.datOnly=datOnly;
  }
  fileTools.save(JSON.stringify(saved),fileTools.radioFilename('UV-32','json',scope),'application/json');
 }
 bundle.onclick=()=>{
  try{
   if(select.value==='mini5'){
    const dat=encodeBytes(fileTools.miniWorkspace());
    fileTools.save(JSON.stringify({format:'Ham-Rx/1',model:'MINI-5',dat}),fileTools.radioFilename('MINI-5','json'),'application/json');
   }else{
    if(classic?.errors.size)throw Error('Correct the Classic settings before saving.');
    saveWorkspace({image:editedImage,profile:detachedProfile??classic?.draft});
   }
  }catch(error){note(error.message);}
 };
 function restoreWorkspace(saved){
  if(saved.model!=='UV-32')throw Error('Select the matching radio before opening this workspace.');
  const next=decodeBytes(saved.image),decoded=uv32Preview(next);
  const profile=saved.profile==null?null:decodeBytes(saved.profile);
  if(profile&&profile.length!==23)throw Error('Invalid Classic profile.');
  const template=saved.dat?readUv32Dat(decodeBytes(saved.dat)):null;
  const extra=(saved.pending??[]).map(data=>{
   const record=decodeBytes(data);
   if(record.length!==32)throw Error('Invalid overflow channel.');
   return pendingEntry(record);
  });
  const kind=next.length===UV32_IMAGE_BYTES?'uv32-chirp-image':next.length===UV32_BLUETOOTH_IMAGE_BYTES?'uv32-bluetooth-file':'uv32-channel-file';
  const source={kind,...decoded,wireHex:uv32ImageToHex(next)};
  const live=currentClassic();
  if(editedImage&&!window.confirm('Replace the current UV-32 workspace? '+(profile&&live?.draft?'Classic settings will be staged for review. ': '')+'No radio write will occur.'))return;
  detachedProfile=profile;
  if(live?.draft){
   live.draft=profile??live.values.slice();live.errors.clear();detachedProfile=null;
  }else classic=null;
  classicEdits.clear();
  capture=preview=source;editedImage=next;pending=extra;undo=[];fileOnly=true;
  datTemplate=template;datOnly=!!saved.datOnly;
  importedSettings=template?uv32DatSettings(template):decoded.readout?imageSettings:null;
  workspace.reset();refresh();
  note(detachedProfile?'Classic settings retained offline. Read a Classic radio and reopen this workspace to stage them.':'UV-32 workspace opened. Review before writing.');
 }
 const firmwareButton=addFileButton('uv32FirmwareMenu','UV-32 firmware',view);
 const backupFile=addFileButton('uv32ReadBackup','↧ Save read backup',view);
 let firmwareNeedsRead=false;
 const firmware=installFirmwareUpdates({
  document:d,menu:firmwareButton,backup:saveDat,original:backupFile,getVersion:()=>currentClassic()?.version,
  // A file, lost connection or previous installation cannot identify this radio.
  hasRead:()=>!!readBackup&&!fileOnly&&!firmwareNeedsRead&&!!currentClassic(),
  releaseBluetooth:()=>{if(radio.connected)radio.disconnect();},
  afterWrite:()=>{firmwareNeedsRead=true;classic=null;writeDevice=null;workspace.render();refresh();note('Read the UV-32 again to check the installed firmware before writing settings.');}
 });
 const bluetoothWrite=bluetooth&&addFileButton('uatUv32BluetoothWrite','↑ Write Bluetooth',cableWrite);
 const gpsWarning=bluetooth&&d.createElement('p');
 if(gpsWarning){
  gpsWarning.style.color='light-dark(#d00000, #ff4545)';
  gpsWarning.textContent='Stock: Turn GPS off before using Bluetooth.';
  gpsWarning.hidden=true;
  read.insertAdjacentElement('beforebegin',gpsWarning);
 }
 const blockedBluetoothWrite=()=>{
  if(pending.length)return capacityMessage();
  if(!navigator.bluetooth||!window.isSecureContext)return 'Use a browser with Web Bluetooth.';
  if(radio.connected&&!hasWriteConnection())return 'Disconnect the other radio first.';
  if(!radio.connected&&profileDirty(classic))return 'Save Classic settings using the original connection first.';
  if(detachedProfile)return 'Read a Classic radio and reopen this workspace before writing.';
  if(!(channelOnly()||capture?.readout)||!editedImage)return 'Open a UV-32 file or read the radio before writing.';
  try{uv32BluetoothFieldChanges(originalImage(),editedImage,importedSettings,classicEdits.has(0x8062));}catch(error){return error.message;}
  return '';
 };
 const loadDat=async file=>{
  if(file.size>=2000000)throw Error('UV-32 CPS DAT must be smaller than 2 MB.');
  return readUv32Dat(new Uint8Array(await file.arrayBuffer()));
 };
 saveDat.onclick=async ()=>{
  if(!editedImage)return;
  try{
   if(pending.length)throw Error(capacityMessage());
   const image=editedImage,original=datTemplate;
   let template=original;
   if(!template){
    const response=await fetch('assets/uv32-cps-defaults.dat');
    if(!response.ok)throw Error('Could not load UV-32 CPS defaults. Try Save again.');
    template=readUv32Dat(new Uint8Array(await response.arrayBuffer()));
    if(editedImage!==image||select.value!=='uv32')return;
   }
   const bytes=writeUv32Dat(updateUv32Dat(template,stockCopy(image)));
   readUv32Dat(bytes);
   fileTools.saveDatCopy(bytes,'UV-32');
   note(original?'Saved UV-32 DAT with settings from the original DAT.':'Saved UV-32 DAT. Fields unavailable from this workspace use stock CPS defaults.');
  }catch(error){note(error.message);}
 };
 (gpsWarning||read).insertAdjacentElement('beforebegin',save);
 backupFile.onclick=()=>{
  if(!readBackup)return;
  if(!readBackup.profile&&readBackup.image.length===UV32_IMAGE_BYTES)exportImage(readBackup.image,fileTools.radioFilename('UV-32','img','backup'));
  else saveWorkspace(readBackup,'backup');
 };
 const stageImage=(next,keepUndo=true,nextPending=[],bank=1)=>{
  if(keepUndo)remember();
  else undo=[];
  editedImage=next;pending=nextPending;preview={...capture,...uv32Preview(next),wireHex:uv32ImageToHex(next)};
  workspace.reset(bank);refresh();
 };
 const loadImg=async file=>{
  if(file.size>100000)throw Error('CHIRP image is larger than expected.');
  return readUv32ChirpImage(new Uint8Array(await file.arrayBuffer()));
 };
 const openChannels=(replacing,initialFile)=>{
  const startingImage=editedImage;
  const base=startingImage??new Uint8Array(UV32_CHANNEL_BYTES).fill(255);
  const startingPending=pending;
  const current={channelList:[uv32ChannelList(base)],pending};
  fileTools.openChannelAppend({
   mode:replacing?'replace':'append',initialFile,capacity:1000,
   getData:()=>current,bankImport:{start:workspace.selectedBank(),plan:planUv32Import},
   readFile:async (file,settings)=>{
    const target={...settings,model:'UV-32',validateFrequency:uv32ChannelFrequencyError,charset:[[32,126,1]]};
    if(file.zoneFiles)return fileTools.readZoneFiles(file.zoneFiles,target);
    if(/\.(img|dat)$/i.test(file.name)){
     const isDat=/\.dat$/i.test(file.name);
     const template=isDat?await loadDat(file):null;
     const source=isDat?datChannelsForUv32(template):await loadImg(file);
     const names=template?.root.areaName??uv32Preview(source).readout?.zones?.map(z=>z.name);
     const channels=uv32ChannelList(source).flatMap((channel,i)=>channel.rxFreq?[{...channel,sourceZone:'Bank '+(Math.floor(i/100)+1)+(names?.[Math.floor(i/100)]?' · '+names[Math.floor(i/100)]:''),sourceMemberOrder:i%100}]:[]);
     return {kind:'csv',format:isDat?'UV-32 factory CPS DAT':'UV-32 CHIRP image',channels,rows:channels.map((channel,i)=>({line:i+1,channel,sourceName:channel.name,notes:[]})),emptyRows:0,notes:['Populated UV-32 channel records are copied. Current radio settings stay in place.']};
    }
    return fileTools.readChannelFile(file,target);
   },
   onApply:(_data,plan)=>{
    if(select.value!=='uv32')throw Error('Switch to the UV-32 workspace to apply this import.');
    if(editedImage!==startingImage||pending!==startingPending)throw Error('The workspace changed. Reopen the channel import.');
    const staged=stageUv32Import(base,pending,plan,replacing);
    if(!startingImage){
     capture={kind:'uv32-channel-file',wireHex:uv32ImageToHex(base)};
     editedImage=base;fileOnly=true;datOnly=false;importedSettings=null;datTemplate=null;readBackup=null;undo=[];
    }
    stageImage(staged.image,true,staged.pending,replacing?1:Math.ceil((plan.slots[0]??1001)/100));
    note([plan.channels.length+' channels '+(replacing?'imported':'appended')+' into the UV-32 workspace.',capacityMessage()].filter(Boolean).join(' '));
   }
  });
 };
 appendFile.onclick=()=>{try{openChannels(false);}catch(error){note(error.message);}};
 {
  importButton.textContent='↥ Import file';
  importButton.title='Open a UV-32 DAT, CHIRP image or capture, or import channels from CSV, TSV, HMK or supported AnyTone RDT files.';
  appendFile.title='Append channels from UV-32 DAT, IMG, CSV, TSV, HMK or supported AnyTone RDT files.';
  importInput.accept='.dat,.img,.csv,.tsv,.hmk,.rdt,.json';importInput.multiple=true;
 }
 importButton.onclick=()=>importInput.click();
 importInput.onchange=async()=>{const files=Array.from(importInput.files??[]),file=files[0];importInput.value='';if(!file)return;
  try{
   if(files.length>1){if(files.length!==2||files.some(f=>!/\.csv$/i.test(f.name)))throw Error('Select one radio file or the channel and zone CSVs from the same export.');openChannels(true,files);return;}
   if(/\.(csv|tsv|hmk|rdt)$/i.test(file.name)){openChannels(true,file);return;}
   if(/\.(img|dat)$/i.test(file.name)){
    const template=/\.dat$/i.test(file.name)?await loadDat(file):null;
    if(select.value!=='uv32')return;
    const format=template?'CPS DAT':'CHIRP image';
    const next=template?applyUv32Dat(template,channelOnly()?null:editedImage):await loadImg(file);
    if(select.value!=='uv32')return;
    if(editedImage&&channelOnly()&&!window.confirm('Replace the current UV-32 channel workspace with this file?'))return;
    if(editedImage&&!channelOnly()){
     if(!window.confirm('Replace the UV-32 workspace with this '+format+'?'))return;
     classic=null;readBackup=null;detachedProfile=null;classicEdits.clear();stageImage(next,false);
     if(!template)datOnly=false;
    }
    else{
     classic=null;readBackup=null;detachedProfile=null;classicEdits.clear();const decoded=uv32Preview(next);capture={...decoded,wireHex:uv32ImageToHex(next)};editedImage=next;preview=capture;fileOnly=true;datOnly=!!template;pending=[];undo=[];
     workspace.reset();refresh();
    }
    importedSettings=template?uv32DatSettings(template):imageSettings;
    datTemplate=template;
    refresh();
    note('Opened UV-32 '+format+'. Channels and radio settings are ready.');
    return;
   }
   if(file.size>4000000)throw Error('Workspace is too large.');
   const text=await file.text();
   if(select.value!=='uv32')return;
   const saved=JSON.parse(text);
   if(saved?.format==='Ham-Rx/1'){restoreWorkspace(saved);return;}
   if(file.size>250000)throw Error('UV-32 capture is larger than expected');const loaded=openUv32Capture(text);
   if(select.value!=='uv32')return;
   if(editedImage&&!window.confirm('Replace the UV-32 workspace with this capture?'))return;
   classic=null;readBackup=null;detachedProfile=null;classicEdits.clear();capture=loaded.sourceWireHex?openUv32Capture({...loaded,wireHex:loaded.sourceWireHex}):loaded;
   editedImage=uv32ImageFromHex(loaded.wireHex);importedSettings=imageSettings;fileOnly=false;datOnly=false;pending=[];undo=[];preview=loaded;workspace.reset();note('Opened full UV-32 cable capture: '+loaded.preview.channels.length+' populated channels');refresh();
  }
  catch(error){note(error.message);refresh();}
 };
 view.onclick=()=>workspace.render();
 save.onclick=()=>{if(!pending.length&&editedImage&&capture?.readout&&!channelOnly()&&!datOnly)exportImage(stockCopy(editedImage),fileTools.radioFilename('UV-32','img'));};
 cancel.onclick=()=>{controller?.abort();cancel.disabled=true;note('Stopping UV-32 operation after the current request…');};
 if(bluetooth)read.onclick=()=>run(async()=>{
  classic=null;readBackup=null;detachedProfile=null;
  controller=new AbortController();note('Reading UV-32 channels…');refresh();
  try{
   writeDevice=null;
   const result=await bluetooth.captureUv32Channels(radio,{connect,includeSettings:true,blockBytes:128,readSendMode:'without-response',signal:controller.signal,stage:note,
    progress:(n,total)=>{const p=$('progress');p.max=total;p.value=n;note(`Reading UV-32 channels · block ${n}/${total}`);}
   });
   editedImage=uv32ChannelCaptureImage(result);capture={...result,...uv32Preview(editedImage)};preview=capture;importedSettings=null;datTemplate=null;fileOnly=false;datOnly=false;pending=[];undo=[];
   if(radio.connected&&!result.closeError){
    writeDevice=radio.device;
    const link=bluetoothProfile(radio);
    note('Identifying the UV-32 settings profile…');
    let version=null;try{version=await link.identify();}catch{/* Stock may leave the query unanswered. */}
    let values=null;if(hasClassicProfile(version)){try{values=await readProfile(link.exchange);}catch(error){result.classicProbeError=error.message;}}
    classic=attachClassic({live:link.live,transact:fn=>fn(link.exchange)},version,values);if(radio.rx.length)radio.disconnect();
   }
   readBackup={image:editedImage.slice(),profile:classic?.values?.slice()};
   firmwareNeedsRead=false;classicEdits.clear();workspace.reset();note(classic?.version?'UV-32 read complete · Ham-Rx Classic v'+classic.version:radio.connected?'UV-32 channel read complete.':'UV-32 channel read complete. Bluetooth disconnected.');
  }catch(error){note(error.message);throw error;}
  finally{controller=null;refresh();}
 });
 cableRead.onclick=()=>run(async()=>{
  classic=null;readBackup=null;detachedProfile=null;
  if(!navigator.serial||!window.isSecureContext)throw Error('Cable reading requires Web Serial in a secure browser');
  if(radio.connected)throw Error('Disconnect Bluetooth before starting a cable read');
  controller=new AbortController();note('Choose the UV-32 programming cable…');refresh();
  try{const port=await navigator.serial.requestPort();note('Reading UV-32 through the cable…');
   let version=null,values=null;
   capture=await readUv32SerialImage(port,{signal:controller.signal,onProfile:(v,data)=>{version=v;values=data;},progress:(n,total)=>{const p=$('progress');p.max=total;p.value=n;note(`UV-32 cable: block ${n}/${total} · read only`);}});
   classic=attachClassic({live:()=>!radio.connected,port,transact:fn=>withClassicCable(port,fn)},version,values);datTemplate=null;classicEdits.clear();editedImage=uv32ImageFromHex(capture.wireHex);readBackup={image:editedImage.slice(),profile:values?.slice()};importedSettings=null;fileOnly=false;datOnly=false;pending=[];undo=[];preview=capture;firmwareNeedsRead=false;workspace.reset();note('UV-32 cable read complete: '+capture.preview.channels.length+' populated channels');
  }catch(error){classic=null;output.textContent=error.message;throw error;}
  finally{controller=null;refresh();}
 });
 if(bluetooth){
  bluetoothWrite.onclick=()=>run(async()=>{
   const blocked=blockedBluetoothWrite();
   if(blocked)throw Error(blocked);
   if(!radio.connected){
    await connect();
    if(!radio.connected||!radio.device)throw Error('Bluetooth connection failed.');
    writeDevice=radio.device;
    if(!window.confirm('Write the current workspace to '+(radio.device.name||'the selected UV-32')+' over Bluetooth?'))return;
   }
   if(!hasWriteConnection())throw Error('Bluetooth connection changed. Select Write Bluetooth again.');
   const baseline=capture,staged=editedImage;let profileSaved=false;
   controller=new AbortController();
   note('Starting UV-32 Bluetooth channel write…');refresh();
   try{
    if(classic?.port&&(classic.errors.size||profileDirty(classic)))throw Error('Use the original cable to save the staged Classic settings.');
    profileSaved=await persistProfile(classic);
    if(profileSaved&&!changedUv32Blocks(originalImage(),staged).length){
     note('Classic settings saved and verified on the radio.');workspace.render();return;
    }
    if(hasNames(staged))throw Error('Use Write Cable for Classic names over 12 characters.');
    if(needsClassicCheck()&&!await bluetoothProfile(radio).identify())throw Error('Read a Ham-Rx Classic radio to write these Classic settings.');
    const report=await bluetooth.writeUv32Bluetooth(radio,baseline,staged,{
     signal:controller.signal,stage:note,fileSettings:importedSettings,classicBluetoothEdit:classicEdits.has(0x8062),
     progress:(stage,n,total)=>{const p=$('progress');p.max=total;p.value=n;note(`UV-32 Bluetooth ${stage}: block ${n}/${total}`);}
    });
    const updated={...baseline,...uv32Preview(staged),wireHex:uv32ImageToHex(staged)};
    capture=channelOnly()||fileOnly?updated:openUv32Capture(updated);preview=capture;undo=[];
    const connection=report.connected?'Bluetooth connected.':'Bluetooth disconnected.';
    note(`UV-32 Bluetooth write complete. All ${report.acknowledged} blocks acknowledged.${report.renamedBanks?' Bank names written.':''} ${connection}`);
    workspace.render();
   }catch(error){
    if(profileSaved)throw Error('Classic settings were saved and verified. Channel/settings write stopped. '+error.message);
    note(error.message);throw error;
   }finally{controller=null;refresh();}
  });
 }
 cableWrite.onclick=()=>{
  if(pending.length){note(capacityMessage());return;}
  if(!navigator.serial||!window.isSecureContext){note('Cable writing requires Web Serial in a secure browser');return;}
  if(radio.connected){note('Disconnect Bluetooth before starting a cable write');return;}
  if(detachedProfile){note('Read a Classic radio and reopen this workspace first.');return;}
  if(!capture?.readout||!editedImage||channelOnly()||datOnly){note('Open a complete UV-32 CHIRP image or cable capture to write by cable.');return;}
  // Web Serial must be requested directly in the button's user activation.
  const portPromise=navigator.serial.requestPort();
  return run(async()=>{
  controller=new AbortController();note('Choose the UV-32 programming cable…');refresh();let profileSaved=false;
  try{const port=await portPromise;
   const extended=hasNames(editedImage);
   if(extended&&(!supportsNames(currentView())||currentClassic()?.port!==port))
    throw Error('Use Read Cable with the same Classic radio before writing longer names.');
   profileSaved=await persistProfile(classic,port);
   if(profileSaved&&!changedUv32Blocks(originalImage(),editedImage).length){
    note('Classic settings saved and verified on the radio.');workspace.render();return;
   }
   note('Writing the complete UV-32 image…');const report=await writeUv32SerialImage(port,fileOnly?{kind:'uv32-chirp-image',wireHex:capture.wireHex}:capture,editedImage,{requireClassic:needsClassicCheck(),namesVersion:extended?classic.version:null,signal:controller.signal,progress:(stage,n,total)=>{const p=$('progress');p.max=total;p.value=n;note(`UV-32 ${stage}: block ${n}/${total}`);}});
   const updated={...capture,...uv32Preview(editedImage),wireHex:uv32ImageToHex(editedImage)};
   capture=fileOnly?updated:openUv32Capture(updated);preview=capture;undo=[];note(`UV-32 cable write complete. All ${report.completedBlocks} blocks acknowledged.`);workspace.render();
  }catch(error){if(profileSaved)throw Error('Classic settings were saved and verified. Channel/settings write stopped. '+error.message);
    note(error.message);throw error;}
  finally{controller=null;refresh();}
  });
 };
 const showSelectedWorkspace=()=>{
  const current=selectedFamily();
  for(const model of family.values())if(model!==current)model.select(false);
  if(current){current.select(true);refresh();return;}
  if(select.value==='uv32'){workspace.reset();refresh();note('UV-32 · Ready to read or open a capture');}
  else{workspace.restoreBrand();renderMini5();refresh();workspaceStatus();}
 };
 const sidebar=installSidebar(d,gpsWarning);
 installRadioBookmark(select);
 select.addEventListener('change',()=>{
  writeDevice=null;classic=null;readBackup=null;detachedProfile=null;
  if(bluetooth&&radio.connected)radio.disconnect();
  showSelectedWorkspace();
 });
 if(select.value)showSelectedWorkspace();
 return {openHelp(){if(selectedFamily()){selectedFamily().help();return true;}if(select.value!=='uv32')return false;workspace.openHelp();return true;},sync(busy){const uv=select.value==='uv32';
  firmware.sync(uv,busy);
  csv.hidden=bundle.hidden=!uv&&select.value!=='mini5';
  bundle.disabled=busy||(uv?!editedImage:$('save').disabled);
  csv.disabled=bundle.disabled||(uv&&!!pending.length);
  if(!radio.connected&&!controller)writeDevice=null;
  for(const id of ['uatUv32CableRead','uatUv32CableWrite','uatUv32View','uatUv32Save','uatUv32Import'])$(id).hidden=!uv;
  view.hidden=true;
  for(const button of [appendFile,saveDat,backupFile])button.hidden=!uv;
  appendFile.disabled=busy;backupFile.disabled=busy||!readBackup;
  saveDat.disabled=busy||!!pending.length||!editedImage;
  saveDat.title=datTemplate?'Save a UV-32 factory CPS DAT copy':'Download the current UV-32 workspace as a DAT. Unavailable fields use stock CPS defaults.';
  if(bluetooth){
   read.hidden=!uv;
   read.disabled=busy||!navigator.bluetooth||!window.isSecureContext;
   gpsWarning.hidden=!uv;
   const writeBlocked=firmwareNeedsRead?'Read the radio after firmware installation.':uv?blockedBluetoothWrite():'';
   bluetoothWrite.hidden=!uv;
   if(uv)topConnect.textContent=radio.connected?'Disconnect':'Connect';
   bluetoothWrite.disabled=busy||!!writeBlocked;
   bluetoothWrite.title=writeBlocked||'Write channels and edited settings over Bluetooth.';
  }
  for(const id of ['open','appendChannels','save','saveImg','readRadio','writeRadio','readMini5Cable','writeMini5Cable','verify','backup'])$(id).hidden=uv||!!selectedFamily();
  if(!select.value){
   for(const id of ['connect','readRadio','writeRadio','readMini5Cable','writeMini5Cable','verify'])$(id).disabled=true;
  }
  select.disabled=busy;importButton.disabled=busy;
  $('connect').hidden=uv&&!bluetooth&&!radio.connected;
  $('linkDot').toggleAttribute('hidden',uv&&!bluetooth);
  cableRead.disabled=busy||!!radio.connected||!navigator.serial||!window.isSecureContext;
  cableWrite.disabled=!!detachedProfile||firmwareNeedsRead||busy||!!pending.length||!!radio.connected||!navigator.serial||!window.isSecureContext||!editedImage||!capture?.readout||channelOnly()||datOnly;
  cableWrite.title=capacityMessage()||'Write the current image by cable.';
  view.disabled=busy||!preview;save.disabled=busy||!!pending.length||!editedImage||!capture?.readout||channelOnly()||datOnly;
  save.title=datOnly?'Open a complete UV-32 CHIRP image or read the radio before exporting a CHIRP image.':'Save a complete UV-32 CHIRP image';
  save.textContent='Export CHIRP .img';
  cancel.hidden=!controller;cancel.disabled=!controller||controller.signal.aborted;
  if(uv){
   const extended=$('uv32ClassicExtended'),saveClassic=$('saveUv32Classic'),p=currentClassic();
   if(extended)extended.disabled=busy||!p?.draft;
   if(saveClassic)saveClassic.disabled=busy||!profileDirty(p)||!!p?.errors.size;
   const classicForm=$('uv32ClassicForm');
   if(classicForm)classicForm.disabled=busy||!currentClassic()?.version;
   for(const id of ['readRadio','writeRadio','verify'])$(id).disabled=true;
   $('sourceTag').textContent=preview?(capture?.kind==='uv32-channel-file'?'UV-32 channel file':channelOnly()?'UV-32 Bluetooth read':fileOnly?(datOnly?'UV-32 DAT':'UV-32 image'):'UV-32 full read'):'Blank UV-32 workspace';
   $('connectionHint').textContent=bluetooth?'Bluetooth programming':radio.connected?'Disconnect MINI-5 to use the UV-32 cable':'UV-32 cable programming';
   if(currentClassic()?.version)$('sourceTag').textContent+=' · Classic v'+classic.version+' · APRS Beacon';
   if(!bluetooth&&!radio.connected)$('connection').textContent=navigator.serial&&window.isSecureContext?'USB programming cable':'Cable unavailable in this browser';
  }
  for(const [id,model] of family)model.sync(select.value===id,busy);
  sidebar(select.value,busy);
 }};
}

// Move the existing controls once. Each radio still owns its handlers and availability.
function installSidebar(d,gpsWarning){
 const byId=id=>d.getElementById(id);
 const aside=d.querySelector('aside');
 const files=aside.querySelector('.side-section');
 for(const id of ['save','uv32SaveDat'])byId(id).textContent='↧ Save CPS .dat';
 for(const id of ['backup','uv32ReadBackup'])byId(id).textContent='↧ Save original read backup';
 for(const id of ['saveImg','uatUv32Save'])byId(id).textContent='↧ Export CHIRP .img';
 const mark=d.createElement('div');
 mark.className='hamrx-mark';
 mark.innerHTML='<span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>Ham-<b>Rx</b>';
 d.querySelector('.brand').prepend(mark);
 const group=(title,...controls)=>{
  const section=d.createElement('details');
  section.open=true;
  const summary=d.createElement('summary');
  summary.textContent=title;
  section.append(summary);
  for(const control of controls){
   const node=typeof control==='string'?byId(control):control;
   if(node&&title==='File'){
    const icon=node.textContent.trim().match(/^[↥↧↑↓＋+]/u)?.[0];
    if(icon){
     node.dataset.fileIcon=icon==='＋'?'+':icon;
     node.textContent=node.textContent.trim().slice(1).trim();
    }
   }
   if(node)section.append(node);
  }
  files.before(section);
  return section;
 };
 const family=suffix=>['rt950','bj9000'].map(prefix=>prefix+suffix);
 group('Workspace','tabs');
 const connection=group('Connection',d.querySelector('.header-connect'),gpsWarning);
 if(gpsWarning)gpsWarning.className='gps-reminder';
 group('Read radio','readRadio','uatUv32Read',...family('Read'),'readMini5Cable','uatUv32CableRead',...family('CableRead'));
 group('Write radio','writeRadio','uatUv32BluetoothWrite',...family('Write'),'writeMini5Cable','uatUv32CableWrite',...family('CableWrite'),'verify');
 group('File','open','uatUv32Import',...family('Open'),'appendChannels','uv32AppendFile',...family('Append'),
       'save','uv32SaveDat',...family('SaveDat'),'saveImg','uatUv32Save','rt950Img','channelCsv',...family('Csv'),
       'radioWorkspace',...family('Save'),
       'backup','uv32ReadBackup',...family('Backup'));
 const firmware=group('Firmware','uv32FirmwareMenu');
 const news=d.createElement('a');
 news.href='https://k4rjm.github.io/#articles';
 news.target='_blank';news.rel='noopener';
 news.textContent='Project News ↗';
 news.style.cssText='display:block;padding:3px 8px;font-size:13px;color:var(--blue)';
 const help=group('Help','help','whatsNew',news);
 byId('help').textContent='ⓘ  Radio & help';
 byId('uv32FirmwareMenu').textContent='↻  Check / Install firmware';
 connection.after(byId('uatUv32Cancel'));
 files.querySelector('.eyebrow').hidden=true;
 files.classList.add('radio-inputs');
 aside.classList.add('hamrx-sidebar');
 let cable=false;
 function showConnection(){
  const method=cable?'Cable':byId('linkDot').classList.contains('online')?'Bluetooth':'';
  connection.classList.toggle('is-online',!!method);
  byId('connection').textContent=method?'Connected':'Not connected';
  byId('connectionHint').textContent=method;
  byId('connectionHint').classList.toggle('bluetooth-method',method==='Bluetooth');
  byId('connectionHint').hidden=!method;
 }
 window.addEventListener('hamrx-cable-open',()=>{cable=true;showConnection();});
 window.addEventListener('hamrx-cable-close',()=>{cable=false;showConnection();});
 return (model,busy)=>{
  firmware.hidden=model!=='uv32';
  help.inert=busy;
  const online=byId('linkDot').classList.contains('online');
  showConnection();
  byId('connect').hidden=!online;
  byId('help').disabled=!model||busy;

 };
}
