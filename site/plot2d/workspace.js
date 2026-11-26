import {prepareReference} from "./workspace-reference.js";
import {readHashedFile} from "../src/core/input-validation.js";
import {connectFieldDetails} from "./field-details.js";
import {registerWorkspace,planePacket,structureFromField} from "../src/core/workspace-link.js";
export function connectWorkspace({commands,exec,status,renderer,slice,directReference}){
 const $=id=>document.getElementById(id);
 const mode=new URLSearchParams(location.search).get("workspace"),unified=mode==="2";if(!["1","2"].includes(mode))return null;
 registerWorkspace(commands);
 $("workspace3d").hidden=false;document.body.classList.add("linked-workspace");
 const frame=$("legacy3d");if(unified){$("fieldLoadNote").hidden=false;$("saveWorkspace").hidden=false;$("restoreWorkspaceLabel").hidden=false;frame.style.height="600px";frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-downloads");$("linkStatus").textContent="Editable structure workspace · load a field to link";$("workspaceNote").textContent="One editable 3D Structure. A geometry edit detaches the original field; its 2D plot remains independent. Sampling domain is not a confirmed crystal cell.";}let bridge=null,structureKey=null,planeKey=null,selectionKey=null,closed=false,invalid=false,transaction=false;
 const sync=({state})=>{
  if(!bridge||closed||transaction||slice.failed)return;
  const w=state.workspace,s=w?.structure;
  if(!s){if(structureKey){bridge.clear();structureKey=planeKey=selectionKey=null;}renderer.setLinkedSelection?.([]);if(unified&&!invalid)$("linkStatus").textContent="Independent structure / 2D plot";return;}
  const key=s.id+":"+s.revision;
  if(key!==structureKey){invalid=false;try{bridge.setStructure(s);}catch(e){invalid=true;status(e.message);$("linkStatus").textContent="Field not linked: "+e.message;return;}structureKey=key;planeKey=selectionKey=null;}
  if(invalid)return;
  const p=planePacket(s,state.descriptor),pk=p?JSON.stringify([p.sourceId,p.sourceRevision,p.requestId]):null;
  if(pk!==planeKey){bridge.setPlane(p);planeKey=pk;}
  const sk=JSON.stringify(w.selected);
  if(sk!==selectionKey){selectionKey=sk;bridge.setSelection(w.selected);renderer.setLinkedSelection?.(w.selected);}
  $("linkStatus").textContent=s.atoms.length+" atoms · "+(p?p.quality+" slice #"+p.requestId:"no current slice")+" · "+w.selected.length+" selected";
 };
 const unsubscribe=commands.subscribe(sync);
 const controls=document.createElement("details");controls.innerHTML='<summary>3D Field (development)</summary><label><input type="checkbox" id="f3Iso" checked> Isosurface</label><label>Threshold <input id="f3Threshold" type="number" step="any" value="0.03"></label><label><input type="checkbox" id="f3Negative" checked> Negative</label><label><input type="checkbox" id="f3Periodic"> Periodic (legacy N × step)</label><label>Gaussian sigma (grid) <input id="f3Sigma" type="number" min="0" max="2" step=".1" value="0"></label><label><input type="checkbox" id="f3Glyph" checked> Glyphs</label><label>Stride <input id="f3Stride" type="number" min="1" max="32" value="2"></label><label>Scale Å <input id="f3Scale" type="number" step=".1" value=".5"></label><label><input type="checkbox" id="f3Normalize" checked> Normalize</label><label>Representation <select id="f3Rep"><option>arrow</option><option>line</option><option>principal</option><option>ellipsoid</option><option>astroid</option></select></label><label>Lagrange (experimental) <select id="f3Lagrange"><option>none</option><option>points</option><option>basin</option></select></label><label>Candidate threshold <input id="f3Candidate" type="number" step="any" value="0.001"></label><label>Refined threshold <input id="f3Refined" type="number" step="any" value="0.00001"></label><button id="f3Build">Build 3D field</button><button id="f3Clear">Clear 3D field</button><p id="f3Status" role="status">Select a source and build. Lagrange physical acceptance pending.</p>';
 $("workspace3d").append(controls);
 let fieldTicket=0;const detail=connectFieldDetails(controls,slice,()=>bridge,e=>{$("f3Status").textContent=e;});
 slice.onField3D(async(p,hit,opts)=>{const t=++fieldTicket;try{if(bridge)await bridge.setField(p);if(t===fieldTicket){detail.set(p,opts);$("f3Status").textContent=p?JSON.stringify(p.stats)+(hit?" · cache hit":""):"Cleared";}}catch(e){detail.set(null);$("f3Status").textContent=e.message;}},e=>{$("f3Status").textContent=e;});
 $("f3Build").onclick=()=>{try{if(unified&&(!bridge||invalid||!bridge.diagnostics().binding))throw Error("Load a linked field first");$("f3Status").textContent="Building…";slice.build3D({...detail.options(),iso:$("f3Iso").checked,threshold:Number($("f3Threshold").value),negative:$("f3Negative").checked,periodic:$("f3Periodic").checked,sigma:Number($("f3Sigma").value),glyph:$("f3Glyph").checked,stride:Number($("f3Stride").value),scale:Number($("f3Scale").value),normalize:$("f3Normalize").checked,representation:$("f3Rep").value,lagrange:$("f3Lagrange").value,candidate:Number($("f3Candidate").value),refined:Number($("f3Refined").value)});}catch(e){$("f3Status").textContent=e.message;}};
 $("f3Clear").onclick=()=>{++fieldTicket;detail.set(null);slice.cancel3D();bridge?.setField(null);$("f3Status").textContent="Cleared";};
 function send(ids,origin){const s=commands.snapshot().state.workspace?.structure;if(!s||invalid)return;return exec("workspace.selectAtoms",{structureId:s.id,structureRevision:s.revision,ids,origin});}
 frame.addEventListener("load",async()=>{
  try{if(unified){for(let i=0;i<100&&!closed&&!frame.contentWindow.PQViewerUnified;i++)await new Promise(r=>setTimeout(r,50));}bridge=unified?frame.contentWindow.PQViewerUnified:frame.contentWindow.PQViewerA3;if(!bridge)throw Error("Legacy adapter unavailable");bridge.onEvent(e=>{
   if(transaction||slice.failed)return;const w=commands.snapshot().state.workspace;
   if(!w||e.structureId!==w.structure.id)return;
   if(e.type==="invalid"){invalid=true;bridge.setPlane(null);renderer.setLinkedSelection?.([]);if(unified){detail.set(null);slice.cancel3D();exec("workspace.clear",{});$("linkStatus").textContent=e.reason||"Structure changed; field detached";$("f3Status").textContent="Detached; reload field to link again";}else status("Legacy structure changed; reload field to restore link");return;}
   if(e.structureRevision===w.structure.revision)send(e.ids,"3d");
  });if(unified){const child=frame.contentWindow;child.PQSharedCore.getCanvas().addEventListener("webglcontextlost",()=>slice.failTransaction("WebGL context lost"));if(child.PQViewerA4.failure())slice.failTransaction(child.PQViewerA4.failure());}sync(commands.snapshot());}catch(e){status(e.message);}
 });
 frame.src=unified?"../viewer3d/legacy/structure.html?linked=1":"../viewer3d/legacy/index.html";
 $("clearLinkedSelection").onclick=()=>send([],"clear");
 $("planeFromSelection").onclick=()=>{
  const w=commands.snapshot().state.workspace;if(!w||invalid)return;
  const atoms=w.selected.map(id=>w.structure.atoms.find(a=>a.id===id));
  if(atoms.length!==3){status("Select exactly three atoms in 3D");return;}
  slice.setThreePoints(atoms.map(a=>a.position));
 };
 if(unified)$( "saveWorkspace").onclick=()=>{try{
  const {state,revision}=commands.snapshot(),a4=frame.contentWindow.PQViewerA4;
  if(transaction||!bridge||slice.pending||renderer.completedRevision!==revision||state.descriptor?.source?.quality==="preview")throw Error("Wait for current completed workspace");
  a4.requireCommitted();const d=bridge.diagnostics(),md=a4.mdReference(),recipe=detail.recipe();
  if(!!d.binding!==!!state.workspace||md&&d.binding||d.field?.packet&&!recipe)throw Error("Workspace state is not committed");
  const descriptor=state.descriptor?.source?{source:state.descriptor.source,quantity:state.descriptor.quantity,unit:state.descriptor.unit,dimensions:state.descriptor.dimensions}:directReference?.();
  if(!descriptor)throw Error("No verified numerical reference");
  const ref={schemaVersion:1,kind:"PQViewer workspace reference (development)",structureScene:a4.sceneSnapshot(),structure:{id:d.structure.id,revision:d.structure.revision,cellKind:d.structure.cellKind,selectedIds:d.structure.selectedIds},field:slice.reference(),linked:!!d.binding,plot:{descriptor,settings:state.settings},field3d:d.field?.packet?{...d.field.packet,...recipe}:null,...(md?{md}:{}),warnings:["Reference only. Reload identical original numerical files; trajectory and rendered images are not embedded."]};
  const url=URL.createObjectURL(new Blob([JSON.stringify(ref,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="pqviewer_workspace_reference.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),250);
 }catch(e){status(e.message);}};
 const transactionContext=()=>({revision:unified?frame.contentWindow.PQViewerA4?.snapshot().revision:null});
 async function commitPrepared(m,role,start,context){
  if(!bridge)throw Error("3D viewer not ready");
  if(commands.snapshot().revision!==start.revision)throw Error("Stale workspace");
  if(unified&&frame.contentWindow.PQViewerA4.snapshot().revision!==context?.revision)throw Error("Stale structure");
  let tx=null,committed=false;transaction=true;
  try{
   if(role==="source"&&unified){tx=await bridge.stageStructure(structureFromField(m.source));}
   await commands.execute("spatial2d.loadSlice",{...m.result,...(role==="source"?{bindField:m.source}:{})},start.revision);
   committed=true;if(tx){tx.commit();structureKey=structureFromField(m.source).id+":"+m.source.revision;planeKey=selectionKey=null;invalid=false;}
  }catch(e){if(committed)slice.failTransaction("Post-commit error: "+e.message);else try{tx?.rollback();}catch(r){slice.failTransaction("Rollback error: "+r.message);}throw e;}
  finally{transaction=false;}
  try{sync(commands.snapshot());if(role==="source"&&invalid)throw Error("Structure binding failed");}catch(e){slice.failTransaction("Post-commit error: "+e.message);throw e;}
 }
 function restoreBuildUI(q){const map={f3Iso:"iso",f3Threshold:"threshold",f3Negative:"negative",f3Periodic:"periodic",f3Sigma:"sigma",f3Glyph:"glyph",f3Stride:"stride",f3Scale:"scale",f3Normalize:"normalize",f3Rep:"representation",f3Lagrange:"lagrange",f3Candidate:"candidate",f3Refined:"refined"};for(const [id,k] of Object.entries(map)){const e=$(id);if(e.type==="checkbox")e.checked=q[k];else e.value=q[k];}}
 if(unified)$("restoreWorkspace").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";if(!file)return;
  status("Restoring reference…");let tx=null,locked=false,prepared=false,committed=false;const a4=frame.contentWindow.PQViewerA4,oldInert=document.body.inert,oldChild=frame.contentDocument.body.inert;
  try{
   if(!bridge||slice.pending||!a4?.ready())throw Error("Load matching files and wait for the full plot");a4.requireCommitted();
   const start=commands.snapshot(),rev=a4.snapshot().revision;
   document.body.inert=true;frame.contentDocument.body.inert=true;locked=true;
   const {text}=await readHashedFile(file,2*1024*1024),raw=JSON.parse(text),schema=commands.list().find(c=>c.id==="spatial2d.loadSlice").inputSchema.properties.restoreSettings;
   const plan=prepareReference(raw,slice.reference(),start.state,schema,directReference?.());
   const linked=plan.mode==="linked";if(!!bridge.diagnostics().binding!==linked)throw Error("Reload matching source and select the saved linkage mode first");
   if(commands.snapshot().revision!==start.revision||a4.snapshot().revision!==rev)throw Error("Workspace changed during preparation");
   if(plan.mode==="direct"){
    transaction=true;tx=await a4.restoreReferenceScene(plan.scene,plan.selected,rev,false,plan.md);
    await commands.execute("spatial2d.configure",{...plan.settings},start.revision);
    committed=true;tx=null;invalid=false;structureKey=planeKey=selectionKey=null;transaction=false;sync(commands.snapshot());status("Independent reference restored · verified Grid SHA-256");return;
   }
   prepared=true;const m=await slice.prepareRestore(plan);
   if(commands.snapshot().revision!==start.revision||a4.snapshot().revision!==rev||!!bridge.diagnostics().binding!==linked)throw Error("Workspace changed during preparation");
   if(plan.field3d&&(!m.packet||plan.field3d.pair!=="all"&&!m.packet.mesh.some(x=>x.pairKey===plan.field3d.pair)))throw Error("Saved pair not present in regenerated mesh");
   transaction=true;tx=linked?await bridge.stageStructure(structureFromField(m.source),plan.scene,plan.selected):await a4.restoreReferenceScene(plan.scene,plan.selected,rev,false,plan.md);
   if(m.packet)tx.upload(m.packet,plan.field3d.style,plan.field3d.pair);
   await slice.activatePrepared(m);
   await commands.execute("spatial2d.loadSlice",{...m.result,restoreSettings:plan.settings,...(linked?{bindField:m.source,restoreSelected:plan.selected}:{})},start.revision);
   committed=true;tx.commit?.();tx=null;structureKey=linked?structureFromField(m.source).id+":"+m.source.revision:null;planeKey=selectionKey=null;invalid=false;await slice.applyPrepared(m);
   if(m.packet){restoreBuildUI(plan.field3d.options);detail.restore(m.packet,plan.field3d);$("f3Status").textContent=JSON.stringify(m.packet.stats)+" · restored";}else detail.set(null);
   transaction=false;sync(commands.snapshot());status("Reference restored · verified source SHA-256");
  }catch(err){let rollbackError=null;if(tx&&!committed)try{tx.rollback();}catch(e){rollbackError=e.message;}if(prepared&&!committed)await slice.abortPrepared();if(committed||rollbackError||a4?.failure?.())slice.failTransaction((rollbackError?"Rollback error: "+rollbackError:"Post-commit error: "+err.message));else if(!slice.failed)status("Reference rejected: "+err.message);}
  finally{transaction=false;if(locked){document.body.inert=oldInert||slice.failed;frame.contentDocument.body.inert=oldChild||slice.failed;}}
 };
 return {transactionContext,commitPrepared,panelBusy:()=>closed||transaction,async bindField(field){if(unified&&(!bridge?.canBind()||!field.atoms?.length||field.atoms.length>2000)){status("Editable structure not ready, MD active, or field atom count unsupported");return null;}const r=await exec("workspace.bindField",{field});return unified&&invalid?null:r;},async clear(){invalid=false;return exec("workspace.clear",{});},pick(x,y,add){const d=commands.snapshot().state.descriptor,w=commands.snapshot().state.workspace;if(!w||invalid||!planePacket(w.structure,d)||!renderer.L)return;
   let hit=null,best=14;for(const a of d.atoms||[]){if(a.image.some(v=>v!==0))continue;const p=renderer.L.world(a.u,a.v),dist=Math.hypot(x-p[0],y-p[1]);if(dist<best){hit=a;best=dist;}}
   if(!hit)return;const ids=add?w.selected.includes(hit.id)?w.selected.filter(id=>id!==hit.id):[...w.selected,hit.id]:[hit.id];send(ids,"2d");
 },diagnostics:()=>bridge?.diagnostics(),dispose(){closed=true;unsubscribe();bridge?.onEvent(null);}};
}
