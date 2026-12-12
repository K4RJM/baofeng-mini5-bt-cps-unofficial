export function chirpCsv(channels){
 const rows=[['Location','Name','Frequency','Duplex','Offset','Tone','rToneFreq','cToneFreq','DtcsCode','DtcsPolarity','RxDtcsCode','CrossMode','Mode','Skip','Power']];
 const kind=t=>t==='Off'?'':t.startsWith('D')?'DTCS':'Tone';
 for(const [n,c] of channels.entries()){
  if(!c.rx)continue;
  const rx=kind(c.rxTone),tx=kind(c.txTone);
  let mode='';
  if(tx||rx){
   if(tx==='Tone'&&!rx)mode='Tone';
   else if(tx==='Tone'&&rx==='Tone'&&c.txTone===c.rxTone)mode='TSQL';
   else if(tx==='DTCS'&&rx==='DTCS'&&c.txTone.slice(1,4)===c.rxTone.slice(1,4))mode='DTCS';
   else mode='Cross';
  }
  const duplex=!c.tx?'off':c.tx===c.rx?'':'split';
  rows.push([n+1,c.name,c.rx,duplex,duplex==='split'?c.tx:'0',mode,tx==='Tone'?c.txTone:'88.5',rx==='Tone'?c.rxTone:'88.5',
   tx==='DTCS'?c.txTone.slice(1,4):'023',(c.txTone.endsWith('I')?'R':'N')+(c.rxTone.endsWith('I')?'R':'N'),
   rx==='DTCS'?c.rxTone.slice(1,4):'023',tx+'->'+rx,c.mode,c.scan?'':'S',c.power]);
 }
 const escape=v=>'"'+String(v).replaceAll('"','""')+'"';
 return rows.map(row=>row.map(escape).join(',')).join('\r\n')+'\r\n';
}

export function baofengCsv(slots){
 const tone=value=>!value||value.toUpperCase()==='OFF'?'Off':value;
 return chirpCsv(slots.map(c=>({
  name:c.name||'',rx:c.rxFreq,tx:c.txFreq,rxTone:tone(c.strRxCtsDcs),txTone:tone(c.strTxCtsDcs),
  mode:c.bandwide?'NFM':'FM',scan:c.scanAdd,power:['High','Low','Medium'][c.txPower]??''
 })));
}

export function chooseCsvScope(label,count,current,exportRows){
 const dialog=document.createElement('dialog');
 const form=document.createElement('form');
 const heading=document.createElement('h2');
 heading.textContent='Export channels · CHIRP CSV';
 const select=document.createElement('select');
 select.setAttribute('aria-label','Channels to export');
 select.add(new Option('All channels','0'));
 for(let i=1;i<=count;i++)select.add(new Option(label+' '+i,String(i)));
 select.value=String(current||0);
 const actions=document.createElement('div');
 actions.className='dialog-actions';
 const cancel=document.createElement('button'),save=document.createElement('button');
 cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();
 save.className='primary';save.textContent='Export CSV';
 actions.append(cancel,save);form.append(heading,select,actions);
 form.onsubmit=event=>{event.preventDefault();exportRows(Number(select.value));dialog.close();};
 dialog.onclose=()=>dialog.remove();
 dialog.append(form);document.body.append(dialog);dialog.showModal();
}

export function encodeBytes(bytes){
 let data='';
 for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(data);
}
export function decodeBytes(data){
 if(typeof data!=='string')throw Error('Missing workspace data.');
 return Uint8Array.from(atob(data),c=>c.charCodeAt(0));
}
