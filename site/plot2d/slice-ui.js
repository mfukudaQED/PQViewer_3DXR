// The browser owns no full 3D numerical array. The worker owns one source.
export function connectSlice({commands,exec,status,onPrepared=async()=>true,transactionContext=()=>null}){
 const $=id=>document.getElementById(id),worker=new Worker(new URL("../src/compute/slice/worker.js",import.meta.url),{type:"module"});
 let restoreWait=null,staged=false,activatedId=null,unavailable=false,fatalMessage=null,lastTiming=null,posted=0;let fieldCallback=null,fieldError=null,fieldPending=false;
 const reserved=new Set();let generation=0,source=null,overlay=null,aux=null,pending=false,timer=0,closed=false,lastCacheHit=false;
 const busy=v=>{pending=v||unavailable;$("export").disabled=pending||commands.snapshot().state.descriptor?.source?.quality==="preview";};
 const invalidate=()=>{if(unavailable)throw Error("Slice worker unavailable; reload page");if(staged)throw Error("Field transaction in progress");fieldPending=false;fieldCallback?.(null);clearTimeout(timer);generation++;source=null;overlay=null;aux=null;$("overlayName").textContent="";if($("f3AuxName"))$("f3AuxName").textContent="";lastCacheHit=false;worker.postMessage({type:"clear"});$("sliceControls").hidden=true;busy(true);return generation;};
 function failure(message){pending=false;$("export").disabled=true;status(message+" · previous plot retained; export blocked");}
 const triplet=id=>{const a=$(id).value.trim().split(/[\s,]+/).map(Number);if(a.length!==3||!a.every(Number.isFinite))throw Error("Enter three finite coordinates");return a;};
 function request(quality){if(staged||unavailable)return;if(fieldPending){fieldPending=false;fieldError?.("3D request superseded by slice change");}
  if(!source||closed||staged)return;clearTimeout(timer);
  try{
   const mode=$("sliceMode").value;
   const plane=mode==="axis"?{mode,axis:$("sliceAxis").value,position:Number($("slicePosition").value),positionUnit:"fractional",coordinateMode:$("coordinateMode").value}:mode==="pointNormal"?{mode,point:triplet("slicePoint"),normal:triplet("sliceNormal")}:{mode,points:[triplet("sliceP1"),triplet("sliceP2"),triplet("sliceP3")]};
   const id=++generation;busy(true);status(quality==="preview"?"Sampling preview…":"Sampling full slice…");
   posted=performance.timeOrigin+performance.now();worker.postMessage({type:"slice",id,request:{sourceId:source.id,sourceRevision:source.revision,requestId:id,quality,plane,interpolation:"trilinear",component:$("sliceComponent").value,atomTolerance:Number($("atomTolerance").value),periodicImages:$("periodicImages").checked,glyphDensity:Number($("glyphDensity").value),glyphComponent:$("glyphComponent").value,...(overlay?{overlayId:overlay.id,overlayRevision:overlay.revision}:{})},settings:commands.snapshot().state.settings});
  }catch(e){failure(e.message);}
 }
 worker.onmessage=async({data:m})=>{
  if(closed||unavailable||m.id!==generation)return;
  if(restoreWait&&m.id===restoreWait.id){const w=restoreWait;restoreWait=null;clearTimeout(w.timer);if(m.type===w.expected)w.resolve(m);else w.reject(Error(m.error||"Unexpected field transaction response"));return;}
  if(m.type==="error"){if(m.operation==="finalizeLoad"){workerUnavailable(m.error);return;}if(fieldPending){fieldPending=false;fieldError?.(m.error);return;}failure(m.error);return;}
  if(m.type==="field3d"){fieldPending=false;fieldCallback?.(m.packet,m.cacheHit,m.options);return;}
  if(m.type==="slice"){
   const id=m.id,received=performance.timeOrigin+performance.now(),r=await exec("spatial2d.loadSlice",m.result);if(id!==generation)return;lastTiming={id,...m.timing,roundTripMs:received-posted,transferMs:received-m.timing.sent,commandMs:performance.timeOrigin+performance.now()-received};
   lastCacheHit=m.cacheHit;if(!r){busy(true);return;}busy(false);
   if(r){const d=r.state.descriptor;status(d.source.quality+" · "+d.dimensions.join(" × ")+" · "+d.statistics.validCount+" valid"+(d.rejectedGlyphs?" · "+d.rejectedGlyphs+" non-symmetric tensor glyphs omitted":""));}
  }
 };
 function workerUnavailable(message){if(!unavailable){fatalMessage=String(message);unavailable=true;generation++;clearTimeout(timer);fieldPending=false;busy(true);worker.terminate();if(restoreWait){const w=restoreWait;restoreWait=null;clearTimeout(w.timer);w.reject(Error(fatalMessage));}}document.body.inert=true;const child=document.querySelector("#legacy3d")?.contentWindow;try{child?.PQViewerA4?.failClosed(fatalMessage);}catch{}status(fatalMessage+" · Worker unavailable; reload page");}
 worker.onerror=e=>workerUnavailable(e.message||"Slice worker error");
 worker.onmessageerror=()=>workerUnavailable("Slice worker message error");
 function exchange(message,expected,id){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{if(restoreWait?.id===id){restoreWait=null;workerUnavailable("Field transaction acknowledgement timed out");reject(Error("Field transaction acknowledgement timed out"));}},12000);restoreWait={id,expected,resolve,reject,timer};try{worker.postMessage({...message,id});}catch(e){clearTimeout(timer);restoreWait=null;reject(e);}});}
 async function activatePrepared(m){if(unavailable||!staged||m.id!==generation||activatedId!==null)throw Error("Invalid staged field activation");await exchange({type:"commitLoad",stageId:m.id},"activated",m.id);activatedId=m.id;}
 function prepareMessage(message){
  if(unavailable||staged||pending||fieldPending||closed)throw Error("Wait for current field or reload unavailable worker");
  staged=true;const id=++generation;clearTimeout(timer);busy(true);
  return exchange(message,"prepared",id);
 }
 async function applyPrepared(m){if(unavailable||activatedId!==m.id)throw Error("Unacknowledged field activation");await exchange({type:"finalizeLoad",stageId:m.id},"finalized",m.id);for(const x of [m.source,m.overlay,m.aux].filter(Boolean)){reserved.add(x.id);if(x.stableStructureId)reserved.add(x.stableStructureId);for(const a of x.atoms)reserved.add(a.id);}source=m.source;overlay=m.overlay;aux=m.aux;activatedId=null;$("overlayName").textContent=overlay?.name||"";if($("f3AuxName"))$("f3AuxName").textContent=aux?.name||"No auxiliary scalar";
  $("sliceControls").hidden=false;const components=source.fieldType==="vector"?["magnitude","x","y","z","u","v","normal"]:source.fieldType==="tensor"?["magnitude","eig1","eig2","trace","det"]:["magnitude"];
  $("sliceComponent").replaceChildren(...components.map(x=>new Option(x,x)));updateGlyphComponents();staged=false;finishReference(m.request);lastCacheHit=false;
 }
 async function abortPrepared(){if(restoreWait){clearTimeout(restoreWait.timer);restoreWait=null;}if(staged){const id=++generation;if(!unavailable)try{await exchange({type:"rollbackLoad"},"rolledBack",id);}catch(e){workerUnavailable(e.message);}}staged=false;activatedId=null;busy(false);}
 function currentRequest(){const p=commands.snapshot().state.descriptor?.source;return p?.sourceId===source?.id&&p?.planeDefinition?{plane:p.planeDefinition,component:p.component,atomTolerance:p.atomTolerance,periodicImages:p.periodicImages,glyphDensity:p.glyphDensity,glyphComponent:p.glyphComponent,interpolation:"trilinear"}:{plane:{mode:"axis",axis:"z",position:.5,positionUnit:"fractional",coordinateMode:"physical"},component:"magnitude",atomTolerance:.75,periodicImages:false,glyphDensity:15,glyphComponent:"magnitude",interpolation:"trilinear"};}
 async function changeField(role,file){
  if(staged||pending||fieldPending){status("Wait for current field");return;}
  const context=transactionContext(),start=commands.snapshot(),oldInert=document.body.inert,child=document.querySelector("#legacy3d")?.contentDocument?.body,childInert=child?.inert;
  let committed=false;document.body.inert=true;if(child)child.inert=true;status("Preparing "+role+"…");
  try{const request=role==="source"?{plane:{mode:"axis",axis:"z",position:.5,positionUnit:"fractional",coordinateMode:"physical"},component:"magnitude",atomTolerance:.75,periodicImages:false,glyphDensity:15,glyphComponent:"magnitude",interpolation:"trilinear"}:currentRequest();
   let sourceId=role+"-"+(generation+1);if(reserved.has(sourceId)||reserved.has(sourceId+":structure")||reserved.has(sourceId+":atom:0"))sourceId=role+"-"+crypto.randomUUID();const m=await prepareMessage({type:"prepareLoad",role,file,sourceId,request});
   if(commands.snapshot().revision!==start.revision)throw Error("Workspace changed during field preparation");
   await activatePrepared(m);await onPrepared(m,role,start,context);committed=true;await applyPrepared(m);fieldCallback?.(null);status("Field committed · "+m.source.name);
  }catch(e){if(committed)workerUnavailable("Post-commit field error: "+e.message);else{await abortPrepared();if(!unavailable)status("Field rejected: "+e.message+" · previous data retained");}}
  finally{document.body.inert=oldInert||unavailable;if(child)child.inert=childInert||unavailable;}
 }
 $("cubeFile").onchange=e=>{const file=e.target.files[0];e.target.value="";if(file)changeField("source",file);};
 function updateGlyphComponents(){const k=(overlay||source)?.fieldType,items=k==="vector"?["magnitude","x","y","z","u","v","normal"]:k==="tensor"?["magnitude","eig1","eig2","trace","det"]:["magnitude"];$("glyphComponent").replaceChildren(...items.map(x=>{const e=document.createElement("option");e.value=x;e.textContent=x;return e;}));}
 $("overlayFile").onchange=e=>{const file=e.target.files[0];e.target.value="";if(file&&source)changeField("overlay",file);};
 $("clearOverlay").onclick=()=>{if(source)changeField("overlay",null);};
 for(const k of ["coordinateMode","periodicImages","glyphDensity","glyphComponent"])$(k).onchange=()=>request("full");
 function updateMode(){const mode=$("sliceMode").value;$("sliceAxisBox").hidden=mode!=="axis";$("slicePointBox").hidden=mode!=="pointNormal";$("sliceThreeBox").hidden=mode!=="threePoints";}
 $("sliceMode").onchange=()=>{updateMode();request("full");};
 $("sliceAxis").onchange=()=>request("full");$("sliceComponent").onchange=()=>request("full");
 $("slicePosition").oninput=()=>{if(staged)return;clearTimeout(timer);generation++;worker.postMessage({type:"cancel"});busy(true);timer=setTimeout(()=>request("preview"),35);};
 $("slicePosition").onchange=()=>request("full");
 $("slicePosition").onpointercancel=()=>request("full");
 $("sliceApply").onclick=()=>request("full");
 $("atomTolerance").onchange=()=>request("full");
 function finishReference(request){if(request){const p=request.plane;$("sliceMode").value=p.mode;if(p.mode==="axis"){$("sliceAxis").value=p.axis;$("slicePosition").value=p.position;$("coordinateMode").value=p.coordinateMode;}else if(p.mode==="pointNormal"){$("slicePoint").value=p.point.join(" ");$("sliceNormal").value=p.normal.join(" ");}else p.points.forEach((x,i)=>$("sliceP"+(i+1)).value=x.join(" "));$("sliceComponent").value=request.component;$("glyphComponent").value=request.glyphComponent;$("atomTolerance").value=request.atomTolerance;$("glyphDensity").value=request.glyphDensity;$("periodicImages").checked=request.periodicImages;updateMode();}busy(false);}
 return {activatePrepared,failTransaction:workerUnavailable,get failed(){return unavailable;},prepareRestore(plan){return prepareMessage({type:"prepareRestore",request:plan.request,fieldOptions:plan.field3d?.options,sourceId:source.id,sourceRevision:source.revision,sha256:source.provenance.sha256,atomIds:plan.atomIds??plan.scene.atoms.map(a=>a.pqStableId),structureId:plan.structureId??plan.scene.pqStructureId,overlayAtomIds:plan.overlayAtomIds});},applyPrepared,abortPrepared,finishReference,loadAux(file){if(!source||!file)throw Error("Load a source first");changeField("aux",file);},clearAux(){if(source)changeField("aux",null);},reference:()=>({source:source?structuredClone(source):null,overlay:overlay?structuredClone(overlay):null,aux:aux?structuredClone(aux):null}),cancel3D(){if(fieldPending){fieldPending=false;generation++;worker.postMessage({type:"cancel"});}},onField3D(fn,err){fieldCallback=fn;fieldError=err;},build3D(options){if(!source||pending||staged||fieldPending||closed)throw Error("Wait for current slice");const id=++generation;fieldPending=true;worker.postMessage({type:"field3d",id,request:{sourceId:source.id,sourceRevision:source.revision,requestId:id,options,...(overlay?{overlayId:overlay.id}:{})}});},setThreePoints(points){if(!source||!Array.isArray(points)||points.length!==3)return;points.forEach((p,i)=>$("sliceP"+(i+1)).value=p.join(" "));$("sliceMode").value="threePoints";updateMode();request("full");},invalidate,isCurrent:id=>id===generation,directReady:()=>busy(false),dispose:()=>{closed=true;clearTimeout(timer);worker.terminate();},get pending(){return pending||fieldPending||staged;},diagnostics:()=>({source:source&&{id:source.id,dimensions:source.dimensions,byteLength:source.byteLength,fieldType:source.fieldType},overlay:overlay&&{id:overlay.id,byteLength:overlay.byteLength},pending:pending||fieldPending||staged,unavailable,fatalMessage,lastCacheHit,lastTiming})};
}
