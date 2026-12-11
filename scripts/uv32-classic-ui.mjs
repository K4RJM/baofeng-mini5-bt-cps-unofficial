import {BACKLIGHT} from './uv32-classic.mjs';

export function renderClassicSettings(d,card,profile){
 const el=(tag,text)=>{const n=d.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 card.append(el('p',profile?.version?'Ham-Rx Classic v'+profile.version:profile?.checked?'Standard UV-32 settings. The radio did not identify itself as Ham-Rx Classic.':'Read the radio to identify its settings. A DAT file contains no verified firmware identity.'));
 const fieldset=el('fieldset');fieldset.id='uv32ClassicForm';fieldset.disabled=!profile?.version;fieldset.append(el('legend','Classic display'));
 const label=el('label');label.className='uv32-edit-field';label.append(el('span','Backlight timer'));
 const select=el('select');select.setAttribute('aria-label','Classic backlight timer');
 const display=profile?.version?BACKLIGHT[profile.backlight]:undefined;
 if(!display){const blank=el('option',profile?.version?'Unrecognized stored value':'—');blank.value='';select.append(blank);}
 for(const value of BACKLIGHT){const o=el('option',value);o.value=value;select.append(o);}
 select.value=display??'';select.onchange=()=>profile.edit(select.value);
 label.append(select);fieldset.append(label);card.append(fieldset);
 const beacon=el('fieldset');beacon.disabled=true;beacon.append(el('legend','APRS Beacon'));
 const details=el('p',profile?.version?'Set these on the radio under APRS → Settings. Classic v1.0 keeps them outside the channel and settings file.':'Available on a UV-32 running Ham-Rx Classic.');
 beacon.append(details);
 for(const name of ['Callsign','SSID','Beacon mode','Beacon interval']){
  const row=el('label');row.className='uv32-edit-field';const input=el('input');input.setAttribute('aria-label',name);input.placeholder='Set on radio';row.append(el('span',name),input);beacon.append(row);
 }
 card.append(beacon);
 if(profile?.version)card.append(el('p','The Classic GPS system selection and SK1, SK2, P1 and P2 assignments are also set on the radio.'));
}
