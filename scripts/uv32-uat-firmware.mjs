import {decodeDisplay,hasPowerDisplay} from './uv32-pictures.mjs';
import {keyCapable,decodeKeys,classicVersion} from './uv32-keys.mjs';
import {limitsKey,rangeCapable,decode as decodeRanges,exchange as rangeExchange} from './uv32-ranges.mjs';
// SPDX-License-Identifier: GPL-3.0-or-later
const releaseChannel='LIVE';
const basename='classic-'+releaseChannel.toLowerCase();
const BAUD=115200,manifest={version:'1.1.120'};
import {readUv32SerialImage} from './uat-uv32-serial.mjs';

// No persistent version cache. A different UV-32 can use the very same cable.
const versionPattern=/^\d{1,5}\.\d{1,5}\.\d{1,5}$/;

export function classicStatus(installed,offered=manifest.version){
 if(typeof installed!=='string'||typeof offered!=='string'||!versionPattern.test(installed)||!versionPattern.test(offered))return 'unknown';
 const a=installed.split('.').map(Number),b=offered.split('.').map(Number);
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]<b[i]?'available':'newer';
 return 'current';
}

// The cable is already open at the Classic baud rate. Keep this separate from
// the loader and leave the streams usable for the normal CPS handshake.
// The maintenance cable greeting uses 1.1.97 for protocol compatibility.
const maintenanceIds=new Set([
 '602cb26905cdd6af9fc2e0928a69e272',
 'ec4bc9fd3548bfb4fc40eaf88af85bc1',
 '85c140a182fa9d8df94a37e5c49ac762',
 '07126187c0ec79239b30a23070aee6dc',
 'd7d8cc75830253d163886966d3faca48',
 '488a3c6ddf579573fe5db39b3762f45b',
 'd4eaad7a5e54b6fe6da17d5379fa9b66',
 'f6dbfbe3eff2da4331b99f7ad9551310',
 'fb9129ba45feb4e4bf081640dae9a1ae',
 '4bdb2ce13e5feed12cdf3187196140c8',
 'b01d3af6ddf21723a83dcd61b96bb038',
 '1dd15bf2ead10547c5e50f874e843d3a',
 'a1294333f0bbfdd0cfb5186918b33f67',
 '1c73b2a446969b20000fec36cb0917dc',
 '9c98fb7c1ae8d3839cab387f91e70848',
 'c546a528314c211f88a12414faa2c691',
 '1feb43590b9f3d13723fd78640a6077e',
 '37f4ef1ef4eaafda062cb1574f131d97','bff7fd05e82d5d6a50269325251efbc3',
 '0ad1082d9246e6948f0155790b1e629f','3f818c4908ab433753f89c3967fdd0bc',
 '56a569f1f7a06917391e692dd09bec3e','bacc80504be5e32a64daa3bf49b6dcc6'
]);
export async function readClassicVersion(port,timeoutMs=550,checkMaintenance=false){
 const reader=port.readable.getReader();
 let writer,timer;
 try{
  writer=port.writable.getWriter();
  await writer.write(new TextEncoder().encode('?CLASSIC\n'));
  const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve({done:true}),timeoutMs);});
  const decode=new TextDecoder('utf-8',{fatal:false});
  let data='',checkingId=false;
  while(data.length<512){
   const {value,done}=await Promise.race([reader.read(),timeout]);
   if(done)break;
   data+=decode.decode(value);
   if(checkingId){
    const id=data.match(/(?:^|\n)#GL02 ([0-9a-f]{32})\r?\n/);
    if(id)return maintenanceIds.has(id[1])?'maintenance':'1.1.97';
    continue;
   }
   const reply=data.match(/(?:^|\n)#CLASSIC READY ([0-9.]+)\r?\n/);
   if(checkMaintenance && reply?.[1]==='1.1.97'){
    data='';checkingId=true;
    await writer.write(new TextEncoder().encode('?GL\n'));
    continue;
   }
   if(reply&&versionPattern.test(reply[1]))return reply[1];
   if(data.includes('#CLASSIC ERROR '))break;
  }
  return null;
 }finally{
  clearTimeout(timer);
  // releaseLock detaches any outstanding read without cancelling the stream.
  reader.releaseLock();
  writer?.releaseLock();
 }
}

// Treat the version probe during Read Cable as provisional. A canceled, failed
// or superseded transfer must never make an update appear in the sidebar.
export function createClassicReader(showVersion){
 let generation=0;
 function reset(){
  generation++;
  showVersion(null);
 }
 async function inspect(port){
  reset();
  const id=generation,found=await readClassicVersion(port,550,true);
  if(id!==generation)return null;
  showVersion(found==='maintenance'?null:found);
  return found;
 }
 async function readImage(port,options={}){
  reset();
  const id=generation;
  let version=null,ranges=null,keys=null,powerDisplay=null;
  const report=await readUv32SerialImage(port,{...options,beforeIdentify:async p=>{
   version=await readClassicVersion(p);
   if(rangeCapable(version))await rangeExchange(p,async ask=>{
    ranges=decodeRanges(await ask('?HR3'));
    if(keyCapable(version)){
     const reply=await ask('?HR2');
     try{keys=decodeKeys(reply);}catch{keys=null;}
     if(hasPowerDisplay(version)){
      const display=await ask('?HR4');
      try{powerDisplay=decodeDisplay(display);}catch{powerDisplay=null;}
     }
    }
   });
  }});
  if(id===generation&&!options.signal?.aborted&&report.completed&&report.completedBlocks===report.totalBlocks){
   report[classicVersion]=version;
   if(ranges)report[limitsKey]={version,port,data:ranges,keys,powerDisplay,savedChannels:report.preview.channels};
   showVersion(version);
  }
  return report;
 }
 return {inspect,readImage,reset};
}

export function mountClassic(anchor,backup,onChange,existing){
 const button=existing||document.createElement('button');
 if(!existing)button.id='uv32UatFirmware';
 else button.textContent='';
 button.type='button';
 button.hidden=true;
 const label=document.createElement('span'),version=document.createElement('span');
 button.append(label,version);
 if(!existing)anchor.after(button);
 let installed=null;
 function render(){
  const state=classicStatus(installed);
  const text={unknown:'Check version',available:'Update to',current:'Current',newer:'Newer installed'}[state];
  const display=state==='newer'?installed:manifest.version;
  label.textContent=text;
  version.textContent=state==='unknown'?'':display;
  button.dataset.state=state;
  button.setAttribute('aria-label','Firmware Update · '+text+(state==='unknown'?'':' · Classic '+display));
  button.title=state==='unknown'?'Use Read Cable or check the installed version by USB.':
   'Last checked on USB: Classic '+installed+'. '+releaseChannel+' offers Classic '+manifest.version+'.';
 }
 function showVersion(value){
  installed=classicStatus(value)==='unknown'?null:value;
  render();
 }
 const {inspect,readImage,reset}=createClassicReader(showVersion);
 window.addEventListener('pagehide',reset);
 navigator.serial?.addEventListener?.('disconnect',reset);
 render();
 const style=document.createElement('style');
 style.textContent=`
  .hamrx-sidebar #uv32UatFirmware:not([hidden]){
    display:inline-flex;gap:.35rem;flex-wrap:wrap;align-items:baseline;justify-content:flex-start;
    padding:2px 6px;margin:0 0 1px 2px;max-width:calc(100% - 2px);border-radius:6px;
    text-align:left;color:var(--text);background:transparent;border-color:transparent;
  }
  #uv32UatFirmware span:last-child{font-variant-numeric:tabular-nums;font-size:12px;white-space:nowrap}
  #uv32UatFirmware:not([data-state=available]) span:last-child{color:var(--muted)}
  #uv32UatFirmware span:empty{display:none}
  .hamrx-sidebar #uv32UatFirmware:enabled:hover{border-color:var(--border);color:var(--blue)}
  .hamrx-sidebar #uv32UatFirmware[data-state=available]:enabled{
    color:#001907;background:#32ff71;border-color:#008838;font-weight:700;
    box-shadow:0 0 6px #00ed5d99;
  }
  /* Fade the color only. Keep the size and text steady even at peak brightness. */
  @keyframes classicUpdate{
    0%,100%{background-color:#00a442}
    45%,55%{background-color:#42ff7b}
  }
  @media (forced-colors:none){
    .hamrx-sidebar #uv32UatFirmware[data-state=available]:enabled{
      animation:classicUpdate 1.6s ease-in-out infinite;
    }
  }
  @media (prefers-reduced-motion:reduce) and (forced-colors:none){
    .hamrx-sidebar #uv32UatFirmware[data-state=available]:enabled{
      animation-duration:3s;box-shadow:none;
    }
  }
 `;
 document.head.append(style);
 button.onclick=()=>{
  if(button.hidden||button.disabled||document.getElementById('uv32UatDialog'))return;
  const dialog=document.createElement('dialog');
  dialog.id='uv32UatDialog';
  dialog.setAttribute('aria-labelledby','classicTitle');
  dialog.style.cssText='width:min(960px,96vw);height:min(830px,94vh);padding:0;border:0;border-radius:12px';
  dialog.innerHTML='<header style="display:flex;align-items:center;gap:12px;padding:10px"><strong id="classicTitle">UV-32 firmware · '+releaseChannel+'</strong><span role="status" style="flex:1"></span><button type="button" data-check>Check version</button><button type="button" data-copy hidden>Download backup</button><button type="button" data-close>Close</button></header><iframe title="Classic installer" style="border:none;width:100%;height:calc(100% - 70px)"></iframe>';
  const frame=dialog.querySelector('iframe'),status=dialog.querySelector('[role=status]');
  const check=dialog.querySelector('[data-check]'),copy=dialog.querySelector('[data-copy]');
  let checking=false;
  const state=()=>frame.contentWindow?.HamRxGPSLab;
  const busy=()=>checking||state()?.getState().busy;
  const warn=e=>{if(busy()){e.preventDefault();e.returnValue='';}};
  window.addEventListener('beforeunload',warn);
  dialog.addEventListener('cancel',e=>{if(busy())e.preventDefault();});
  dialog.addEventListener('close',()=>{
   window.removeEventListener('beforeunload',warn);
   const last=state()?.getReport();
   if(last?.transfers?.length){reset();onChange();if(last.completed)showVersion(manifest.version);}
   dialog.remove();
  });
  dialog.querySelector('[data-close]').onclick=()=>{if(!busy())dialog.close();};
  copy.disabled=!!backup.disabled;
  copy.onclick=()=>{if(!busy())backup.click();};
  check.onclick=async()=>{
   if(busy()||button.disabled||button.hidden)return;
   checking=true;check.disabled=true;
   let port,opened=false;
   try{
    port=await navigator.serial.requestPort();await port.open({baudRate:BAUD});opened=true;
    const version=await inspect(port);
    status.textContent=version==='maintenance'?'Maintenance ready · use Install or resume':version?'Installed Classic '+version:'No version received';
   }catch(e){status.textContent=e.message;}
   finally{
    if(opened)try{await port.close();}catch(e){status.textContent=e.message;}
    checking=false;check.disabled=false;
   }
  };
  const readHead=async()=>{
   const r=await fetch(new URL('./'+basename+'.manifest.json',import.meta.url),{cache:'no-store',redirect:'error'});
   if(!r.ok)throw Error(releaseChannel+' release list is unavailable.');
   const head=await r.json();
   if(head.channel!==releaseChannel||head.version!==manifest.version||head.installer?.filename!==basename+'.html'||
      !/^[0-9a-f]{64}$/.test(head.installer.sha256))throw Error(releaseChannel+' has changed. Refresh the programmer.');
   return head;
  };
  document.body.append(dialog);dialog.showModal();
  status.textContent='Checking '+releaseChannel+' package…';
  (async()=>{
   const head=await readHead();
   const r=await fetch(new URL('./'+basename+'-'+head.installer.sha256+'.json',import.meta.url),{cache:'no-store',redirect:'error'});
   if(!r.ok)throw Error(releaseChannel+' package unavailable.');
   // Transport the exact file as data, preserving line endings and byte count.
   const encoded=await r.json();
   if(typeof encoded!=='string'||encoded.length!==4*Math.ceil(head.installer.bytes/3))
    throw Error(releaseChannel+' files differ. Refresh the programmer.');
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(hash!==head.installer.sha256||bytes.byteLength!==head.installer.bytes)throw Error(releaseChannel+' files differ. Refresh the programmer. Received '+bytes.byteLength+' bytes, checksum '+hash.slice(0,12)+'.');
   if(!dialog.open)return;
   frame.classicChannel=releaseChannel;
   if(!backup.disabled)frame.classicDownloadBackup=()=>{
    if(!dialog.open||busy()||backup.disabled||button.disabled||button.hidden)return false;
    backup.click();return true;
   };
   frame.classicReleaseHead=async(id)=>{
    if(!dialog.open||checking||button.disabled||button.hidden||head.buildId!==id)throw Error('The programmer is busy or the selected radio changed.');
    const fresh=await readHead();
    if(fresh.buildId!==id||fresh.installer.sha256!==hash)throw Error(releaseChannel+' has changed. Refresh the programmer.');
    return fresh.version;
   };
   frame.srcdoc=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   status.textContent='Classic '+head.version;
  })().catch(error=>{status.textContent=error.message;});
 };
 return {button,readImage,reset};
}
