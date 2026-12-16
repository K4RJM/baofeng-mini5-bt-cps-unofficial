// UV-32 Radio & help. The manual and PDF renderer ship with the programmer.
const manual='docs/manuals/UV32-Classic-1.1.78.pdf';
const chapters=['Cover','Contents','Radio controls','Home','Receive','Channels','Channel names','Program Channel','Tones & options','Memory scan','VFO scan','Screen & Sound','Power Display','Upload pictures','Picture recovery','Program Keys','P1/P2 labels','Bluetooth & GPS','Radio Info','APRS','Station settings','USB KISS','Backups','Quick reference','Scanning & reception','Channels & repeaters','Controls & sound','GPS & connections'];
export function spread(number,total,wide){
 const page=Math.min(total,Math.max(1,number));
 if(!wide||page===1)return [page];
 const start=page-page%2;
 return start<total?[start,start+1]:[start];
}
function el(d,tag,text=''){const n=d.createElement(tag);n.textContent=text;return n;}
export function mountBook(d,workspace){
 const shelf=el(d,'section'),intro=el(d,'div'),open=el(d,'button','Open flipbook'),pdf=el(d,'a','Printable PDF ↗');
 shelf.className='card uv32-classic-manual';shelf.style.cssText='grid-column:1/-1;display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:16px 18px;border-left:4px solid #1386ed';
 intro.style.flex='1 1 17rem';intro.append(el(d,'h3','Ham-Rx Classic · UV-32'),el(d,'p','Illustrated owner’s manual · 1.1.78 · 28 pages'));
 open.className='primary';open.type='button';open.onclick=()=>openBook(d);
 pdf.href=manual;pdf.target='_blank';pdf.rel='noopener';
 shelf.append(intro,open,pdf);workspace.append(shelf);
}
async function openBook(d){
 const win=d.defaultView,dialog=el(d,'dialog'),header=el(d,'div'),footer=el(d,'div'),stage=el(d,'div');
 dialog.setAttribute('aria-label','UV-32 Classic manual');dialog.className='uv-book';dialog.id='uv32ClassicBook';
 const style=el(d,'style',[
 'dialog#uv32ClassicBook.uv-book{box-sizing:border-box;width:min(96vw,1600px);max-width:96vw;height:92dvh;max-height:96dvh;padding:0;overflow:hidden;border:1px solid #38516a;border-radius:12px;color:#eff8ff;background:#102339}',
 '.uv-book[open]{display:flex;flex-direction:column}.uv-book::backdrop{background:#05111edb}',
 '.uv-book .uv-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;justify-content:center}.uv-book .uv-bar strong{margin-right:auto}',
 '.uv-book .uv-bar :is(button,select,a){height:auto;min-height:34px;padding:5px 10px;border:1px solid #486887;border-radius:6px;font:600 14px system-ui;background:#18344e;color:white;text-decoration:none;cursor:pointer;max-width:100%}',
 '.uv-book .uv-bar button:disabled{opacity:.45;cursor:default}.uv-book .uv-bar :focus-visible{outline:2px solid #3ce3e6}',
 '.uv-book .uv-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:2px;background:#061524;overflow:auto;touch-action:pan-y pinch-zoom;perspective:1900px}',
 '.uv-book .uv-stage>div{position:relative;flex:none;box-shadow:0 10px 40px #030e1999}.uv-book canvas{display:block;width:100%;height:100%}',
 '.uv-book .uv-link{position:absolute;border:0;border-radius:0;background:transparent;min-height:0;padding:0;cursor:pointer}.uv-book .uv-link:focus-visible,.uv-book .uv-link:hover{outline:2px solid #0889ec;background:#1491f021}',
 '@media(max-width:620px){.uv-book .uv-bar{padding:6px;gap:5px}.uv-book .uv-bar strong{display:none}.uv-book .uv-bar :is(button,a,select){font-size:13px;padding:5px 7px}.uv-book .uv-bar select{max-width:45vw}}'
 ].join(''));
 const btn=(text,go)=>{const node=el(d,'button',text);node.type='button';node.onclick=go;return node;};
 const select=el(d,'select'),counter=el(d,'span'),link=el(d,'a','PDF ↗');
 select.setAttribute('aria-label','Contents');counter.setAttribute('role','status');
 chapters.forEach((name,i)=>{const option=el(d,'option',(i+1)+' · '+name);option.value=String(i+1);select.append(option);});
 link.href=manual;link.target='_blank';link.rel='noopener';
 const prev=btn('← Previous',()=>go(shown[0]-1)),next=btn('Next →',()=>go(shown.at(-1)+1));
 const zoom=btn('One page',()=>{single=!single;go(current);});
 header.className=footer.className='uv-bar';stage.className='uv-stage';stage.tabIndex=-1;
 header.append(el(d,'strong','UV-32  /  Classic 1.1.78'),select,zoom,link,btn('Close',()=>dialog.close()));
 footer.append(prev,counter,next);stage.textContent='Opening manual…';
 dialog.append(style,header,stage,footer);d.body.append(dialog);dialog.showModal();
 let task,pdf,current=1,shown=[1],rev=0,single=false,touch,resizeTimer;
 prev.disabled=next.disabled=select.disabled=zoom.disabled=true;
 const active=new Set();
 const cancel=()=>{for(const job of active)job.cancel();active.clear();};
 const resize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>go(current),100);};
 win.addEventListener('resize',resize);
 dialog.onclose=()=>{rev++;cancel();clearTimeout(resizeTimer);win.removeEventListener('resize',resize);d.removeEventListener('keydown',navigate);task?.destroy();dialog.remove();};
 const navigate=e=>{
  if(!dialog.open||e.target===select||e.altKey||e.metaKey||e.ctrlKey)return;
  const actions={ArrowLeft:()=>prev.click(),ArrowRight:()=>next.click(),Home:()=>go(1),End:()=>go(pdf.numPages)};
  if(pdf&&Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
 };
 d.addEventListener('keydown',navigate);
 stage.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null;};
 stage.ontouchend=e=>{
  const end=e.changedTouches[0];
  if(!touch||!end)return;
  const delta=end.clientX-touch.clientX;
  if(Math.abs(delta)>55&&Math.abs(delta)>2*Math.abs(end.clientY-touch.clientY))(delta>0?prev:next).click();
  touch=null;
 };
 select.onchange=()=>go(+select.value);
 async function go(page){
  if(!pdf||!dialog.open)return;
  const id=++rev,dir=Math.sign(page-current);
  cancel();current=page;
  const width=stage.clientWidth-12,height=stage.clientHeight-12;
  const wide=width>=970;
  zoom.hidden=!wide;zoom.textContent=single?'Two pages':'One page';
  shown=spread(page,pdf.numPages,wide&&!single);
  prev.disabled=shown[0]===1;next.disabled=shown.at(-1)===pdf.numPages;
  select.value=String(current);counter.textContent=shown.join('–')+' / '+pdf.numPages;
  const count=shown.length;
  try{
   const leaves=await Promise.all(shown.map(async n=>{
    const p=await pdf.getPage(n);
    if(id!==rev)return;
    const v=p.getViewport({scale:1}),scale=Math.min((width-2)/count/v.width,height/v.height);
    const vp=p.getViewport({scale:Math.max(0.1,scale)*Math.min(2,win.devicePixelRatio||1.5)});
    const sheet=el(d,'div'),canvas=el(d,'canvas');
    sheet.style.width=Math.floor(v.width*scale)+'px';sheet.style.height=Math.floor(v.height*scale)+'px';
    canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    canvas.setAttribute('aria-label','Page '+n+' · '+chapters[n-1]);sheet.append(canvas);
    const job=p.render({canvasContext:canvas.getContext('2d'),viewport:vp});active.add(job);
    try{await job.promise;}finally{active.delete(job);}
    if(n===2)for(const annotation of await p.getAnnotations()){
     if(annotation.subtype!=='Link'||!annotation.dest)continue;
     const dest=typeof annotation.dest==='string'?await pdf.getDestination(annotation.dest):annotation.dest;
     if(!dest)continue;
     const target=(Number.isInteger(dest[0])?dest[0]:await pdf.getPageIndex(dest[0]))+1;
     const [x1,y1,x2,y2]=v.convertToViewportRectangle(annotation.rect);
     const jump=btn('',()=>go(target));jump.className='uv-link';jump.setAttribute('aria-label','Open '+chapters[target-1]);
     Object.assign(jump.style,{left:100*Math.min(x1,x2)/v.width+'%',top:100*Math.min(y1,y2)/v.height+'%',width:100*Math.abs(x1-x2)/v.width+'%',height:100*Math.abs(y1-y2)/v.height+'%'});
     sheet.append(jump);
    }
    return sheet;
   }));
   if(id!==rev)return;
   stage.replaceChildren(...leaves);
   if(!dialog.contains(d.activeElement)||d.activeElement===select)stage.focus({preventScroll:true});
   if(dir&&!win.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const leaf=dir>0?leaves.at(-1):leaves[0];
    leaf.style.transformOrigin=dir>0?'left':'right';
    leaf.animate?.([{transform:'rotateY('+(dir*65)+'deg)',opacity:.4},{transform:'rotateY(0deg)',opacity:1}],{duration:260,easing:'ease-out'});
   }
  }catch{if(id===rev)stage.textContent='Could not display this page. Open the PDF above.';}
 }
 try{
  const lib=await import(new URL('vendor/pdfjs/pdf.min.mjs',d.baseURI).href);
  if(!dialog.open)return;
  lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',d.baseURI).href;
  task=lib.getDocument({url:new URL(manual,d.baseURI).href,isEvalSupported:false});
  pdf=await task.promise;
  select.disabled=zoom.disabled=false;await go(1);
 }catch{if(dialog.open)stage.textContent='Could not open the flipbook. Use the PDF link above.';}
}
