/* Web Studio adapter. Original material simulation remains in index.html. */
'use strict';
const webMsg = msg => { $('webProjectStatus').textContent=msg; };
const DRAFT='gestureLab.project.draft.v1';
let restoring=false, printing=false, installPrompt=null;
// Keep the sheet above advanced controls, especially on smaller displays.
const workMain=document.querySelector('main'), stage=$('stage'), views=$('views');
views.after(stage);stage.after([...workMain.children].find(n=>n.classList.contains('info')));
const projectPanel=workMain.querySelector('.web-project');stage.nextElementSibling.after(projectPanel);

function projectObject(){
 if(current||waterPointer!==null||restoring)throw Error('Completa il gesto prima.');
 if(compareMode)throw Error('I confronti diagnostici non sono progetti esportabili.');
 return {format:'gesture-lab-project',version:1,logicalWidth:LW,logicalHeight:LH,previewQuality:Q,initialPaper:cloneProject(projectInitialPaper||paper()),finalPaper:paper(),events:cloneProject(projectEvents),studio:{brush:brush(),temporal:readTemporal()}};
}
const validNum=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
function recipeOK(o,defs){return o&&typeof o==='object'&&defs.every(([key,,lo,hi])=>(['interaction','rewet'].includes(key)&&o[key]===undefined)||validNum(o[key],lo,hi));}
function brushOK(b){return recipeOK(b,[...brushDefs,...pigmentDefs])&&['flat','round','wash','transfer','graphite','mix','smudge','scraper'].includes(b.type)&&/^#[0-9a-f]{6}$/i.test(b.color);}
function paperOK(p){return recipeOK(p,paperDefs)&&validNum(p.seed,1,999999)&&Number.isInteger(p.seed);}
function validateProject(p){
 if(p?.format!=='gesture-lab-project'||p.version!==1||p.logicalWidth!==LW||p.logicalHeight!==LH||!paperOK(p.initialPaper)||!paperOK(p.finalPaper)||!Array.isArray(p.events)||p.events.length>100000)throw Error('Progetto non valido o formato non supportato.');
 let points=0,steps=0;
 for(const e of p.events){let ok=false;switch(e?.type){
 case 'paper':ok=paperOK(e.paper);break;
 case 'reload':ok=brushOK(e.brush)&&validNum(e.value,0,1)&&validNum(e.variance,0,1)&&validNum(e.seed,-2147483648,2147483647);break;
 case 'stroke':ok=brushOK(e.brush)&&paperOK(e.paper)&&validNum(e.seed,-2147483648,2147483647)&&Array.isArray(e.points)&&e.points.length>0&&e.points.every(q=>validNum(q.x,-LW,LW*2)&&validNum(q.y,-LH,LH*2)&&validNum(q.pressure,0,1)&&(q.velocity===undefined||validNum(q.velocity,0,1)));points+=e.points?.length||0;break;
 case 'water':ok=validNum(e.x,-LW,LW*2)&&validNum(e.y,-LH,LH*2)&&validNum(e.r,0.1,180)&&validNum(e.amount,0,1);break;
 case 'evolve':ok=paperOK(e.paper)&&e.temporal&&['ghost','gpu','ref','cpu'].includes(e.temporal.backend)&&Number.isInteger(e.steps)&&validNum(e.steps,1,100000)&&validNum(e.time,0,1e8);steps+=e.steps||0;break;
 case 'dry':ok=true;break;
 }if(!ok)throw Error('Evento non valido: '+(e?.type||'?'));}
 if(points>500000||steps>100000)throw Error('Progetto troppo grande per la ricostruzione interattiva.');return p;
}
function setPaperControls(p){activePaperSeed=p.seed;$('paperSeed').value=p.seed;setVals(p,paperDefs);$('paperType').value=Object.hasOwn(paperProfiles,p.profile)?p.profile:'custom';}
function setBrushControls(b){setVals({...defaultBrush,...b},[...brushDefs,...pigmentDefs]);$('brushType').value=b.type;$('color').value=b.color;}
const yieldUI=()=>new Promise(r=>setTimeout(r,0));
async function restoreProject(input){
 if(current||waterPointer!==null||restoring||printing)throw Error('Completa l’operazione corrente.');
 const p=validateProject(input);if(projectEvents.some(e=>['stroke','water'].includes(e.type))&&!confirm('Sostituire il foglio corrente? Esporta prima il lavoro se vuoi conservarlo.'))return;
 restoring=true;setLive(false);$('webBusy').hidden=false;document.querySelector('.shell').inert=true;
 try{
 await yieldUI();clearData();setPaperControls(p.initialPaper);rawMakePaper();let lastBrush=null;
 for(let k=0;k<p.events.length;k++){
 const e=p.events[k];$('webProgress').max=Math.max(1,p.events.length);$('webProgress').value=k;$('webProgressText').textContent=`Evento ${k+1} / ${p.events.length} · ${e.type}`;await yieldUI();
 switch(e.type){
 case 'paper':setPaperControls(e.paper);rawMakePaper();break;
 case 'reload':setBrushControls(e.brush);rawRecharge(e.value,e.seed,e.variance,e.brush);lastBrush=e.brush;break;
 case 'stroke':{setPaperControls(e.paper);setBrushControls(e.brush);lastBrush=e.brush;let [a,...rest]=e.points;let st=startStroke(e.brush,e.paper,e.seed,a.x,a.y,a.pressure);for(let i=0;i<rest.length;i++){let q=rest[i];moveStroke(st,q.x,q.y,q.pressure,q.velocity??e.brush.speed/100);if(i%64===63)await yieldUI();}rawFinish(st);break;}
 case 'water':rawWater(e.x,e.y,e.r,e.amount);break;
 case 'evolve':setPaperControls(e.paper);applyTemporal(e.temporal);simTime=e.time;for(let n=0;n<e.steps&&bounds;n+=12){rawEvolve(Math.min(12,e.steps-n));await yieldUI();}break;
 case 'dry':rawDry();break;
 }}
 setPaperControls(p.finalPaper);if(brushOK(p.studio?.brush))setBrushControls(p.studio.brush);else if(lastBrush)setBrushControls(lastBrush);if(p.studio?.temporal)applyTemporal(p.studio.temporal);
 projectEvents=cloneProject(p.events);projectInitialPaper=cloneProject(p.initialPaper);history=[];strokeId=p.events.filter(e=>e.type==='stroke').length;projectCount();render();meters(0);temporalStats();webMsg(`Progetto aperto · ${p.events.length} eventi · evoluzione in pausa.`);
 }catch(err){clearData();throw Error('Ricostruzione interrotta: '+err.message+'. Foglio azzerato; riapri il JSON originale.');}
 finally{restoring=false;$('webBusy').hidden=true;document.querySelector('.shell').inert=false;}
}
$('openProject').onclick=()=>$('projectFile').click();
$('projectFile').onchange=async()=>{try{let f=$('projectFile').files[0];if(!f)return;if(f.size>20*1024*1024)throw Error('Limite file: 20 MiB.');await restoreProject(JSON.parse(await f.text()));}catch(e){webMsg(e.message);}finally{$('projectFile').value='';}};
$('exampleProject').onclick=async()=>{try{let r=await fetch('example_project.json');if(!r.ok)throw Error('Esempio non disponibile.');await restoreProject(await r.json());}catch(e){webMsg(e.message);}};
// IndexedDB: keeps the potentially large event log off synchronous localStorage.
function dbOpen(){return new Promise((resolve,reject)=>{let r=indexedDB.open('gesture-lab-web',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function draftIO(mode,value){const db=await dbOpen();try{return await new Promise((resolve,reject)=>{let tx=db.transaction('projects',mode),store=tx.objectStore('projects'),req=mode==='readwrite'?store.put(value,DRAFT):store.get(DRAFT);let result;req.onsuccess=()=>result=req.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Salvataggio annullato'));});}finally{db.close();}}
$('saveDraft').onclick=async()=>{try{let p=projectObject();await draftIO('readwrite',p);webMsg('Bozza salvata in questo browser. Esporta JSON per un backup portatile.');}catch(e){webMsg('Salvataggio non riuscito: '+e.message);}};
$('restoreDraft').onclick=async()=>{try{let p=await draftIO('readonly');if(!p)throw Error('Nessuna bozza salvata.');await restoreProject(p);}catch(e){webMsg(e.message);}};
$('projectExport').onclick=()=>{try{setLive(false);let p=projectObject();saveBlob(new Blob([JSON.stringify(p)],{type:'application/json'}),'gesture-project.json');webMsg('Progetto JSON esportato.');}catch(e){webMsg(e.message);}};
function printOptions(){let width=Number($('printWidth').value),dpi=Number($('printDpi').value);if(!Number.isInteger(width)||width<100||width>15000||!Number.isInteger(dpi)||dpi<72||dpi>1200)throw Error('Larghezza 100–15000 px, DPI 72–1200.');return {width,dpi};}
function updatePrintSize(){try{let {width,dpi}=printOptions(),h=Math.round(width*LH/LW);$('printSize').textContent=`${width} × ${h} px · ${(width/dpi*2.54).toFixed(1)} × ${(h/dpi*2.54).toFixed(1)} cm · ${(width*h/1e6).toFixed(2)} MP`;}catch(e){$('printSize').textContent=e.message;}}
$('printWidth').oninput=$('printDpi').oninput=updatePrintSize;updatePrintSize();
$('printCommand').onclick=async()=>{try{let {width,dpi}=printOptions();let command=`node render-print.mjs gesture-project.json opera.png --width ${width} --tile 256 --cache 12 --dpi ${dpi}`;try{await navigator.clipboard.writeText(command);webMsg('Comando copiato. Esporta anche il progetto JSON.');}catch{prompt('Copia il comando:',command);}}catch(e){webMsg(e.message);}};
// Only the explicitly launched loopback server exposes the print endpoint.
if(['localhost','127.0.0.1','[::1]'].includes(location.hostname))fetch('/api/health',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(r=>{if(r?.gestureLabPrint===true){$('printLocal').hidden=false;$('printInfo').textContent='Renderer locale disponibile. Il progetto viene elaborato sul tuo PC, non su Vercel.';}}).catch(()=>{});
$('printLocal').onclick=async()=>{if(printing)return;try{let opts=printOptions(),p=projectObject();setLive(false);printing=true;$('printLocal').disabled=true;webMsg('Rendering a tasselli in corso sul PC. Il disegno resta utilizzabile.');let r=await fetch('/api/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:p,...opts})});if(!r.ok)throw Error(await r.text());saveBlob(await r.blob(),'gesture-print.png');webMsg('PNG di stampa esportato.');}catch(e){webMsg('Rendering: '+e.message);}finally{printing=false;$('printLocal').disabled=false;}};
function networkStatus(){ $('webState').textContent=navigator.onLine?'Web Studio · online':'Web Studio · offline';}window.addEventListener('online',networkStatus);window.addEventListener('offline',networkStatus);networkStatus();
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installApp').hidden=false;});$('installApp').onclick=async()=>{if(!installPrompt)return;await installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('installApp').hidden=true;};window.addEventListener('appinstalled',()=>{$('installApp').hidden=true;webMsg('App installata.');});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{ $('webState').title='Risorse disponibili offline dopo la prima apertura.';}).catch(e=>{console.warn('PWA',e);$('webState').title='Cache offline non disponibile.';});
