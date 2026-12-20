import {createHash} from 'node:crypto';
// Assemble either the UAT diagnostics build or the cable-only UV-32 LIVE build.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const replaceOnce=(s,a,b)=>{if(s.split(a).length!==2)throw Error('UAT protocol anchor changed: '+a.slice(0,80));return s.replace(a,b);};
const live=process.argv.includes('--live');
const environment=live?'LIVE':'UAT';
const repository='K4RJM/baofeng-mini5-bt-cps-unofficial'+(live?'':'-uat');
if(process.env.GITHUB_REPOSITORY && process.env.GITHUB_REPOSITORY!==repository)throw Error(environment+' packaging is restricted to the '+environment+' repository');
const sha=process.env.GITHUB_SHA||'local';
if(sha!=='local'&&!/^[a-f0-9]{40}$/.test(sha))throw Error('Invalid source revision');
const pkg=JSON.parse(await readFile('package.json','utf8'));
const base=pkg.version.replace(/^0\./,'');
const revision=sha==='local'?base:sha;
const version=live?base:base+'-UAT.'+sha.slice(0,7);
let html=await readFile('dist/index.html','utf8');
if(!html.includes('<body>')||!html.includes('Version '+base))throw Error('UAT branding anchors missing');
if(!html.includes('<h3>'+base+' ·'))throw Error('Add What’s new notes for version '+base);
if(!live)html=html.replace('<body>','<body>\n<div role="note" style="padding:4px 18px;background:#663d00;color:#fff3d4;display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:12px;line-height:1.15"><strong>UAT · DEVELOPMENT</strong><span>Build '+version+'</span><a style="color:inherit;margin-left:auto" href="https://k4rjm.github.io/baofeng-mini5-bt-cps-unofficial/" target="_blank" rel="noopener noreferrer">Open LIVE ↗</a></div>').replace('Version '+base,'UAT · build '+version);
if(live)html=html.replace(/<section class="release-entry"><h3>20\.(?:3[4-9]|4[0-6]|6[6-9]) ·[^<]*<\/h3><p>[^<]*<\/p><\/section>/g,'');
html=html.replace('href="https://github.com/K4RJM/baofeng-mini5-bt-cps-unofficial" target="_blank"','href="https://github.com/'+repository+'" target="_blank"');
const chooser='<div class="radio-picker"><span class="radio-brand-crop"><img id="brandRadioImage" src="assets/mini5-blue.png" width="1254" height="1254" alt=""></span><h1 id="brandTitle">CHOOSE RADIO</h1><select id="uatProtocol" aria-label="Choose radio" autocomplete="off" disabled><option value="" selected disabled>CHOOSE RADIO</option><option value="mini5">Ham-Rx Baofeng Mini-5</option><option value="uv32">Ham-Rx Baofeng UV-32</option><option value="rt950pro">Ham-Rx Radtel RT-950 Pro</option><option value="bj9000">Ham-Rx Bajeton BJ-9000</option></select></div>';
const actions='<div class="uat-uv32-actions"><button id="uatUv32Import" type="button" hidden>↥ Open UV-32 capture</button><input id="uatUv32ImportFile" type="file" accept=".json,application/json" hidden><button id="uatUv32Read" type="button" disabled hidden>↓ Read Bluetooth</button><button id="uatUv32CableRead" type="button" disabled hidden>↓ Read Cable</button><button id="uatUv32CableWrite" type="button" disabled hidden>↑ Write Cable</button><button id="uatUv32View" type="button" disabled hidden>View UV-32 read</button><button id="uatUv32Save" type="button" disabled hidden>↧ Save UV-32 capture</button><button id="uatUv32Cancel" type="button" hidden>Cancel operation</button></div>';
html=replaceOnce(html,'<span class="radio-brand-crop"><img src="assets/mini5-blue.png" width="1254" height="1254" alt="Blue Baofeng MINI-5"></span><div><h1>Ham-Rx Baofeng Mini-5</h1>','<div class="radio-heading">'+chooser);
html=replaceOnce(html,'<button id="connect" class="primary">','<button id="connect" class="primary" disabled>');
html=replaceOnce(html,'<nav id="tabs" aria-label="Workspace"></nav>','<nav id="tabs" aria-label="Workspace"></nav>'+'<output id="uatProtocolResult" hidden></output>');
html=replaceOnce(html,'<span class="eyebrow">FILE &amp; RADIO</span>','<span class="eyebrow">FILE &amp; RADIO</span>'+actions);
html=replaceOnce(html,'</head>','<style>#linkDot[hidden]{display:none!important}</style></head>');
if(live)html=html.replace('Choose UV-32 to open a capture, edit settings, and read or write by cable.','Choose UV-32 to read or write by Bluetooth or cable.');
html=replaceOnce(html,'</head>','<style>.uat-protocol-tools [hidden]{display:none!important}.uat-uv32-view{width:min(1250px,96vw);max-height:88dvh;padding:14px}.uv32-head,.uv32-foot{display:flex;align-items:center;gap:10px}.uv32-head h2{font-size:1.1rem;margin:0 auto 0 0}.uat-uv32-view p{margin:8px 0;font-size:.85rem}.uv32-scroll{max-height:58dvh;overflow:auto}.uv32-scroll table{width:100%;min-width:1150px;border-collapse:collapse;font-size:.82rem}.uv32-scroll th,.uv32-scroll td{padding:4px 6px;white-space:nowrap;border-bottom:1px solid var(--border)}.uv32-scroll tbody tr:nth-child(even){background:var(--panel)}.uv32-foot{margin-top:10px}.uat-protocol-tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding:8px 18px;border-bottom:1px solid var(--border)}.uat-protocol-tools select,.uat-protocol-tools button{min-height:32px;padding:4px 9px;font-size:.85rem}.uat-protocol-tools small{flex-basis:100%;opacity:.85}.uat-protocol-tools output{font-size:.85rem;overflow-wrap:anywhere}@media(max-width:600px){.uat-protocol-tools{padding:8px}.uat-protocol-tools output{flex-basis:100%}}</style></head>');
html=replaceOnce(html,'</style></head>','.uv32-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.uv32-tabs button[aria-selected="true"]{border-color:var(--accent);font-weight:700}.uv32-readout{max-height:58dvh;overflow:auto}.uv32-fields{display:grid;grid-template-columns:minmax(130px,1fr) minmax(100px,1fr);gap:2px 12px;max-width:760px}.uv32-fields dt,.uv32-fields dd{margin:0;padding:5px 7px;border-bottom:1px solid var(--border)}.uv32-fields dd{font-weight:600}.uv32-readout table{border-collapse:collapse;width:100%}.uv32-readout th,.uv32-readout td{padding:5px 8px;text-align:left;border-bottom:1px solid var(--border)}</style></head>');
html=replaceOnce(html,'</style></head>','.uv32-cps-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;max-width:1450px}.uv32-cps-column{display:grid;align-content:start;gap:8px;margin:0}.uv32-cps-field{display:grid;grid-template-columns:minmax(112px,1fr) minmax(120px,1.15fr);gap:9px;align-items:center}.uv32-cps-field dt{margin:0;text-align:right;font-size:12px;line-height:1.25}.uv32-cps-field dd{margin:0;min-width:0}.uv32-cps-value{display:block;box-sizing:border-box;width:100%;min-height:32px;padding:6px 9px;border:1px solid var(--border);border-radius:5px;background:var(--panel);font-size:12px;line-height:18px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.uv32-cps-extras{max-width:760px;margin-top:28px}.uv32-cps-extras summary{cursor:pointer;font-weight:600}.uv32-cps-extras .uv32-fields{margin-top:12px}@media(max-width:1100px){.uv32-cps-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.uv32-cps-grid{grid-template-columns:1fr}.uv32-cps-field{grid-template-columns:minmax(120px,1fr) minmax(140px,1.3fr)}}'+'</style></head>');
html=replaceOnce(html,'</style></head>','.uv32-cps-field select{width:100%;min-height:32px;padding:5px;font-size:12px}.uv32-edit-field{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:5px 0;max-width:500px}.uv32-edit-field span{min-width:130px}.uv32-edit-field input,.uv32-edit-field select{width:55%;min-height:32px}.uv32-channel-editor{margin-top:14px}.uv32-channel-editor form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 16px}.uv32-channel-editor .uv32-edit-field{margin:0;max-width:none}.uv32-channel-editor .toolbar{grid-column:1/-1;display:flex;gap:8px;margin-top:8px}.uv32-info-table input{width:100%;min-width:80px}.channel-row[title="Select to edit"]{cursor:pointer}.channel-row[title="Select to edit"]:focus{outline:2px solid var(--accent)}@media(max-width:1100px){.uv32-channel-editor form{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.uv32-channel-editor form{grid-template-columns:1fr}}'+'</style></head>');
html=replaceOnce(html,'</style></head>','.uat-diagnostics{border-top:1px solid var(--border);padding:8px 4px}.uat-diagnostics summary{cursor:pointer;font-size:12px;font-weight:700}.uat-protocol-tools{display:flex;flex-direction:column;align-items:stretch;gap:5px;padding:8px 0;border:0}.uat-protocol-tools label{font-size:12px}.uat-protocol-tools output{font-size:11px}.uat-uv32-actions{display:flex;flex-direction:column;gap:5px}.uat-uv32-actions [hidden],.uat-protocol-tools [hidden]{display:none!important}.uat-uv32-actions button{width:100%;text-align:left}.uat-uv32-actions #uatUv32ReadPaceControl{display:flex;flex-direction:column;gap:4px;margin:0 0 6px;font-size:12px}.uat-uv32-actions #uatUv32ReadPace{width:100%;padding:5px 7px;font-size:12px}.uv32-vfo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.uv32-zone-control{display:flex;flex-direction:row;align-items:center;gap:6px;font-size:12px;white-space:nowrap}.channel-card .table-bottom:has(.uv32-zone-control){gap:12px;flex-wrap:wrap}.uv32-zone-control select{padding:5px 8px;font-size:12px}.uv32-info-table{width:100%;border-collapse:collapse;margin-top:12px}.uv32-info-table th,.uv32-info-table td{padding:6px 10px;text-align:left;border-bottom:1px solid var(--border)}@media(max-width:800px){.uv32-vfo-grid{grid-template-columns:1fr}}</style></head>');
html=replaceOnce(html,'</style></head>','@media(min-width:751px){.topbar{min-height:48px;padding:4px 14px;gap:8px;flex-wrap:wrap}.brand{gap:8px}.brand>div{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.brand h1{margin:0;font-size:17px;white-space:nowrap}.brand-meta .build-badge{display:none}.top-actions{gap:7px}.top-actions button,.top-actions select{padding:5px 8px;font-size:12px}.risk-banner{padding:4px 14px;font-size:11px;line-height:1.2}}'+'</style></head>');
html=replaceOnce(html,'</style></head>','.uv32-row-actions button{min-width:auto;margin-right:3px;padding:3px 5px;font-size:11px}.channel-card .toolbar-actions{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}.channel-card .toolbar-actions button{white-space:nowrap}#channelTableWrap .uv32-channel-table :is(th,td){padding-left:4px;padding-right:4px}#channelTableWrap .uv32-channel-table th:last-child,#channelTableWrap .uv32-channel-table td:last-child{overflow:visible;text-overflow:clip}@media(max-width:950px){.channel-card .toolbar-actions{margin-left:0}}'+'</style></head>');
html=replaceOnce(html,'</style></head>','.uv32-channel-editor{width:min(950px,94vw)!important;max-height:90dvh;overflow:auto}.uv32-channel-editor form{grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:14px}.uv32-channel-editor .dialog-actions{align-items:center}.uv32-channel-editor .editor-navigation{margin-right:auto}#channelTableWrap .uv32-channel-table td input[type=checkbox],#channelTableWrap .uv32-channel-table th input[type=checkbox]{display:block;width:15px;height:15px;min-width:15px;min-height:15px;padding:0;margin:auto}'+'</style></head>');
html=replaceOnce(html,'</style></head>','.uv32-dtmf-local-id th{white-space:nowrap}.uv32-dtmf-settings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;max-width:950px;margin-top:18px}.uv32-dtmf-settings .uv32-edit-field{max-width:none}@media(max-width:700px){.uv32-dtmf-settings{grid-template-columns:1fr}}'+'</style></head>');
html=replaceOnce(html,`<script type="module" src="app.mjs?v=${base}"></script>`,
 `<script type="module">import('./app.mjs?v=${revision}').catch(error=>{console.error(error);document.getElementById('status').textContent='Editor files could not load. Refresh this page to try again.';});</script>`);
// Only the old public entry page forwards. The canonical page loads this same build.
if(live){
 html=replaceOnce(html,'<head>',`<head><script>
 if(location.hostname==='k4rjm.github.io' && ['/baofeng-mini5-bt-cps-unofficial/','/baofeng-mini5-bt-cps-unofficial/index.html'].includes(location.pathname)){
   location.replace('/ham-rx/'+location.search+location.hash);
 }
 </script>`);
}
await writeFile('dist/index.html',html);
let app=await readFile('dist/app.mjs','utf8');
const bluetoothImports="import {captureUv32Channels} from './uat-uv32-read.mjs';\nimport {writeUv32Bluetooth} from './uat-uv32-write.mjs';\n";
app=bluetoothImports+"import {installUv32Reader} from './uat-uv32-ui.mjs?v=20.149';\nlet uatUv32Reader;\n"+app;

app=replaceOnce(app,"$('content').inert=busy;$('tabs').inert=busy;","$('content').inert=busy;$('tabs').inert=busy;uatUv32Reader?.sync(busy);");
app=replaceOnce(app,"$('help').onclick=()=>{tab='Radio & help';render();};","$('help').onclick=()=>{if(uatUv32Reader?.openHelp())return;tab='Radio & help';render();};");
app+="\n{\n";
app="import {readUv32ZoneFiles} from './csv-import.mjs';\n"+app;
app+="const fileTools={save,saveDatCopy,radioFilename,miniChannels:()=>data.channelList[0].slice(0,999),miniWorkspace:()=>{checked();return writeDat(data,schemas);},openChannelAppend,readMiniFile:async file=>/\\.img$/i.test(file.name)?(await readImageFile(file)).data:readDatFile(file,schemas),readZoneFiles:(files,settings)=>readUv32ZoneFiles(files,{options,charset,...settings}),readChannelFile:(file,settings)=>/\\.rdt$/i.test(file.name)?readRdtFile(file,{options,charset,...settings}):readCsvFile(file,{options,charset,...settings})};\n";
app+="uatUv32Reader=installUv32Reader({radio,run,connect,message,refresh:sync,renderMini5:render,workspaceStatus,fileTools,bluetooth:{captureUv32Channels,writeUv32Bluetooth}});sync();\n}\n";
app=app.replace(/<li><strong>Save diagnostic report<\/strong>.*?<\/li>/g,'')
 .replace(/<p><a href="docs\/testing-compatibility.html".*?<\/p>/,'')
 .replace('<button id="report">Save diagnostic report</button>','')
 .replace(/<details><summary>Connection log<\/summary>.*?<\/details>/,'')
 .replace(/\$\('connectionLog'\)\.textContent=log\.join\(.*?\);/,'')
 .replace(/\$\('report'\)\.onclick=\(\)=>save\(JSON\.stringify\(\{build:[^\r\n]*(?=\r?\n)/,'');
await writeFile('dist/app.mjs',app);
const bluetoothModules=['uat-protocols.mjs','uat-uv32-read.mjs','uat-uv32-write.mjs'];
for(const file of [...bluetoothModules,'cps-nrbf.mjs','rt950-native-defaults.mjs','rt950-native.mjs','rt950-models.mjs','rt950-serial.mjs','rt950-import.mjs','rt950-core.mjs','rt950-channels.mjs','rt950-chirp.mjs','rt950-workspace.mjs','rt950-factory.mjs','rt950-forms.mjs','rt950-help.mjs','rt950-sections.mjs','radio-bookmark.mjs','file-tools.mjs','uv32-classic.mjs','uv32-classic-ui.mjs','uv32-firmware.mjs','uv32-codec.mjs','uv32-files.mjs','uv32-dat.mjs','uv32-dat-image.mjs','uat-uv32-image.mjs','uat-uv32-serial.mjs','uat-uv32-capture.mjs','uat-uv32-edit.mjs','uat-uv32-help.mjs','uat-uv32-tones.mjs','uv32-ranges.mjs','uv32-keys.mjs','uv32-names.mjs','uv32-pictures.mjs','uv32-book.mjs','uat-uv32-workspace.mjs','uat-uv32-ui.mjs'])await writeFile('dist/'+file,await readFile('scripts/'+file,'utf8'));
{
 // Both programmers use the same recovery checks and only their own package.
 const release='classic-'+environment.toLowerCase();
 const head=JSON.parse(await readFile(release+'.manifest.json','utf8'));
 const installer=await readFile(release+'.html');
 if(head.channel!==environment||head.version!=='1.1.115'||head.installer?.filename!==release+'.html'||
    head.installer.bytes!==installer.length||head.installer.sha256!==createHash('sha256').update(installer).digest('hex'))
  throw Error('Missing or mismatched '+environment+' package.');
 await writeFile('dist/docs/UI-OFL.txt',await readFile('docs/UI-OFL.txt'));
 await writeFile('dist/uv32-uat-firmware.mjs',await readFile('scripts/uv32-uat-firmware.mjs','utf8'));
 await writeFile('dist/'+release+'-'+head.installer.sha256+'.json',JSON.stringify(installer.toString('base64')));
 await writeFile('dist/'+release+'.manifest.json',JSON.stringify(head));
 await writeFile('dist/assets/Ham-Rx_Classic_1.1.115_Source.zip',await readFile('assets/Ham-Rx_Classic_1.1.115_Source.zip'));
}
// A page and its dependencies must all use the same browser cache key.
for(const file of [...(await readdir('dist')).filter(name=>name.endsWith('.mjs')),'scripts/mini5-serial.mjs','read-test/reader.mjs','read-test/memory.mjs']){
 const path='dist/'+file;
 const source=await readFile(path,'utf8');
 const updated=source.replace(/\bfrom (['"])(\.{1,2}\/[^'"?]+\.mjs)(?:\?[^'"]*)?\1/g,(_match,quote,url)=>`from ${quote}${url}?v=${revision}${quote}`);
 if(updated!==source)await writeFile(path,updated);
}
execFileSync(process.execPath,['--check','dist/app.mjs'],{stdio:'inherit'});
await writeFile('dist/deployment.json',JSON.stringify({environment,version,sourceSha:sha,repository,protocolProfiles:['mini5','uv32','rt950pro','bj9000']},null,2)+'\n');
console.log('Packaged '+version+' for '+repository);
