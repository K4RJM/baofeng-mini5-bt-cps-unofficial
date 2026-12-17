// Entries are ordered newest first. Each summary describes the change in that release.
const releases=[
  ['1.1.96','FM and narrow FM now soften noisy squelch tails during normal listening and scanning. No setup required. AM and scan timing are unchanged. Keep USB connected until all 38 blocks verify.'],
  ['1.1.94','Screen & Sound now groups Speaker Gain, Noise Reduction, Display and Clock. Use Menu → 4 → 5 → 4 for P1/P2 labels. Scan shortcuts stay fixed with No Resume. Keep USB connected until all 38 blocks verify.'],
  ['1.1.86','Power Display and the other choice lists now have keypad shortcuts. Use Menu → 4 Screen & Sound → 2 Power Display. Pick 1 Ham-Rx, 2 Voltage, 3 Baofeng, 4 Custom 1 or 5 Custom 2, then press OK. Use 1–9 and 0 for the first ten choices, then the knob or arrows. Back cancels a choice. APRS station and message lists also have shortcuts. Direct tone and frequency entry still work.'],
  ['1.1.85','Menu → 4 Screen & Sound → 5 Channel Display now lets you choose Name, Frequency or Channel Number independently for A and B. Auto Lock moves to Menu → 5 Program Keys → 0. Existing preferences are preserved. New blank Classic profiles default to Name. Menu → 1 → 2 → 1 still edits a channel name. The Theme list now supports keys 1–6. This release also improves quick key presses during screen redraws.'],
  ['1.1.84','Daylight, Paper and Mint now use 20% darker background and footer colors. Text, active icons and the three dark themes keep their original colors. Press Menu → 4 → 0 to select a theme.'],
  ['1.1.83','Disabled icons now match Classic’s contrast across all six themes. The status row has even spacing. A taller five-second waveform replaces the separate audio bar and graph heading. The S-meter stays visible. Press Menu → 4 → 0 to select a theme.'],
  ['1.1.82','Menu → 4 → 0 opens Theme. Choose Classic, Phosphor or Violet for a dark screen, or Daylight, Paper or Mint for a lighter one. Use the knob or arrows and press OK to save. The light themes have stronger tints and darker small print. Hide the subchannel with Menu → 4 → 7. Choose Waveform or Signal History for calls under Menu → 3 → 1 → 7 RX Graph. Between calls you see signal history or, while scanning, Last heard. Keep USB connected through all 36 display blocks.'],
  ['1.1.78','Read Cable, then open Optional settings → Power Display. Switch between Ham-Rx, Baofeng, Custom 1 and Custom 2 or show battery voltage. Save the choice and restart. You can also use Menu → 4 → 2. This release includes numbered menus, editable keys, faster frequency redraws and up to 16 characters for Classic names that fit the screen. Keep USB connected until the display checks finish.'],
  ['1.1.63','Larger zone, channel, audio profile, TX and meter labels. The power badge aligns with MAIN and W. Lettering activates automatically after verification.'],
  ['1.1.61','VFO A and B have independent scan limits. Use Read Cable and open VFO A / B. VFO scanning shows the tuned frequency. Updated lettering and frequency digits. Keep the cable connected until installation finishes.'],
  ['1.1.58','Scanning requires Squelch Level 1–5. If it is Off, the radio prompts you to set it. The S-meter is slightly narrower and centered. The battery, MAIN and A/B line up on the left.'],
  ['1.1.57','Experimental APRS on 144.390 MHz with GPS, station and weather reports, texts, acknowledgments, gateway replies and USB KISS. Centered frequencies, a wider meter, quieter screen updates during scanning, AM reception and selectable audio profiles.'],
  ['1.1.4','Larger secondary channel readout, with its text and bank row higher on the screen.'],
  ['1.1.3','More space between the upper S-meter and the yellow divider during reception.'],
  ['1.1.2','The active frequency is centered between the channel name and the bank/channel row.'],
  ['1.1.1','Shorter active channel-name lettering and higher frequency and bank rows.'],
  ['1.1','Program the eight key assignments, GPS systems, scan resume delay and APRS beacon settings from Ham-Rx.']
];
export const latestVersion=releases[0][0];
const installer='assets/Ham-Rx_Classic_Flasher_'+latestVersion+'.html?v=135b863c59ea';

function versionParts(version){
  if(typeof version!=='string'||!/^\d{1,6}\.\d{1,6}(?:\.\d{1,6})?$/.test(version))return null;
  const [major,minor,patch=0]=version.split('.').map(Number);
  return [major,minor,patch];
}
export function firmwareChanges(version){
  const installed=versionParts(version);
  if(!installed)return [];
  return releases.filter(([release])=>{
    const parts=versionParts(release);
    for(let i=0;i<3;i++)if(parts[i]!==installed[i])return parts[i]>installed[i];
    return false;
  });
}

export function installFirmwareUpdates({document:d,menu,backup,original,getVersion,hasRead,releaseBluetooth,afterWrite}){
  const $=id=>d.getElementById(id);
  const banner=$('uv32FirmwareUpdate'),dialog=$('uv32FirmwareDialog');
  const start=$('uv32FirmwareInstall'),close=$('uv32FirmwareClose');
  const review=$('uv32FirmwareReview'),loader=$('uv32FirmwareLoader'),message=$('uv32FirmwareMessage');
  const warning=$('uv32FirmwareWarning'),consent=$('uv32FirmwareConsent'),saveOriginal=$('uv32FirmwareOriginal');
  let frame=null;
  const api=()=>frame?.contentWindow?.HamRxClassicFlash;
  function preventUnload(event){
    if(api()?.getState().busy){event.preventDefault();event.returnValue='';}
  }
  function openReview(){
    const version=getVersion(),changes=firmwareChanges(version);
    const manual=!versionParts(version);
    $('uv32FirmwareTitle').textContent=manual?'Install Ham-Rx Classic':changes.length?'Firmware update available':'UV-32 firmware';
    $('uv32FirmwareVersions').textContent=(manual?'Firmware unidentified':'Installed Classic v'+version)+(manual||changes.length?' · Classic v'+latestVersion+' available':version===latestVersion?' · Current':' · Newer than public v'+latestVersion);
    $('uv32ChangesTitle').hidden=!manual&&!changes.length;
    $('uv32ChangesTitle').textContent=manual?'Classic release highlights':'Changes since v'+version;
    $('uv32Changes').replaceChildren(...(manual?releases:changes).map(([v,text])=>{
      const li=d.createElement('li');li.textContent='v'+v+' · '+text;return li;
    }));
    const supported=!!navigator.serial&&window.isSecureContext;
    const canInstall=manual||changes.length>0;
    warning.hidden=!manual;
    consent.checked=false;consent.disabled=!supported;
    const updateStart=()=>{start.disabled=!supported||!canInstall||(manual&&!consent.checked);};
    consent.onchange=updateStart;updateStart();
    start.hidden=!canInstall;
    start.textContent=(manual?'Install Classic v':'Update to v')+latestVersion;
    $('uv32FirmwareHint').textContent=!canInstall?'Your reported version is current or newer.':
      (supported?'Back up your settings first. Installation requires a UV-32 USB programming cable.':'For USB installation, open Ham-Rx in desktop Chrome or Edge with Web Serial support.');
    $('uv32FirmwareBackup').disabled=backup.disabled;
    saveOriginal.hidden=original.disabled||!hasRead();
    saveOriginal.disabled=saveOriginal.hidden;
    review.hidden=false;message.textContent='';close.textContent='Back to programmer';dialog.showModal();
  }
  menu.onclick=banner.onclick=openReview;
  $('uv32FirmwareBackup').onclick=()=>backup.click();
  saveOriginal.onclick=()=>original.click();
  start.onclick=()=>{
    if(start.disabled||start.hidden||frame||(!warning.hidden&&!consent.checked))return;
    releaseBluetooth();
    review.hidden=true;$('uv32FirmwareTitle').textContent='Install Classic v'+latestVersion;
    message.textContent=(warning.hidden?'':'You can’t restore the original Baofeng factory firmware. ')+
      'Select Flash Ham-Rx Classic in the installer and choose the UV-32 programming cable.';
    frame=d.createElement('iframe');frame.title='Ham-Rx Classic USB firmware installer';
    frame.allow='serial';frame.src=installer;
    frame.onload=()=>{if(!api())message.textContent='Installer unavailable. Close this window and reload the programmer before trying again.';};
    loader.append(frame);window.addEventListener('beforeunload',preventUnload);
  };
  function dismiss(){
    const flasher=api();
    if(flasher?.getState().busy){
      message.textContent='The installer is using the cable. Wait for it to finish or use Stop inside the installer.';return;
    }
    const report=flasher?.getReport();
    window.removeEventListener('beforeunload',preventUnload);
    loader.replaceChildren();frame=null;dialog.close();
    if(report&&(report.attemptedBlock!=null||report.completed))afterWrite();
  }
  close.onclick=dismiss;
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  return {sync(isUv32,busy){
    menu.hidden=!isUv32;menu.disabled=busy;
    const version=getVersion();
    const offer=isUv32&&hasRead()&&version==null;
    const label=offer?'Install Ham-Rx Classic':'Firmware update available';
    if(banner.textContent!==label)banner.textContent=label;
    banner.hidden=!isUv32||(!offer&&!firmwareChanges(version).length);banner.disabled=busy;
  }};
}
