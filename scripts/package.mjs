import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
const files=['rdt-import.mjs','docs/RDT-IMPORT.md','csv-import.mjs','docs/CSV-IMPORT.md','image-files.mjs','docs/IMG-COMPATIBILITY.md','index.html','style.css','radio.svg','app.mjs','scripts/mini5-serial.mjs','connection-recovery.mjs','radio-help.mjs','channel-import.mjs','channel-import-ui.mjs','fields.mjs','channels.mjs','dat.mjs','validation.mjs','writer.mjs','radio-encoder.mjs','radio-decoder.mjs','schemas.json','function-options.json','editor-options.json','name-charset.json','defaults.json','read-test/reader.mjs','read-test/memory.mjs','LICENSE','docs/SAFETY.md','docs/KNOWN-LIMITATIONS.md'];
files.push('channel-workspace.mjs','channel-inline-ui.mjs','assets/mini5-blue.png','assets/uv32-blue.jpg','assets/uv32-front.webp','assets/uv32-hamrx.svg','assets/uv32-cps-defaults.dat','assets/bj9000.jpg','assets/rt950pro-controls.jpg','assets/favicon.svg');await mkdir('dist/assets',{recursive:true});
await mkdir('dist/scripts',{recursive:true});await mkdir('dist/read-test',{recursive:true});await mkdir('dist/docs',{recursive:true});
files.push('assets/Ham-Rx_Classic_Flasher_1.1.96.html','assets/Ham-Rx_Classic_1.1.96_Source.zip','assets/uv32-classic-screen.png','assets/uv32-stock-screen.svg');
files.push('help-layout.css','help-manuals.mjs','docs/document.css');
await mkdir('dist/docs/manuals',{recursive:true});files.push('docs/manuals/UV32-Classic-1.1.94.pdf','docs/manuals/UV32-Classic-1.1.78.pdf','docs/manuals/UV32-Classic-v1.0.pdf','docs/manuals/ham-rx-cps-user-guide-v20.27.pdf');
await mkdir('dist/vendor/pdfjs',{recursive:true});files.push('docs/manuals/viewer.html','docs/manuals/viewer.css','docs/manuals/viewer.mjs','vendor/pdfjs/pdf.min.mjs','vendor/pdfjs/pdf.worker.min.mjs','vendor/pdfjs/LICENSE','vendor/pdfjs/README.md');
// Only include reader-facing guides. Keep link text when a target is outside this site.
for(const file of files){
 if(file.startsWith('docs/')&&file.endsWith('.md')){
  const guide=await readFile(file,'utf8');
  await writeFile('dist/'+file,guide.replace(/\[([^\]\n]+)\]\(([^)\n]+)\)/g,(link,label,target)=>
   /^(?:https?:|mailto:|#)/i.test(target)||files.includes('docs/'+target.split('#')[0])?link:label));
 }else await copyFile(file,'dist/'+file);
}
await writeFile('dist/.nojekyll','');console.log('GitHub Pages artifact prepared: dist/ ('+files.length+' files)');

await mkdir('dist/manual/uv32',{recursive:true});
await copyFile('manual/uv32/index.html','dist/manual/uv32/index.html');
