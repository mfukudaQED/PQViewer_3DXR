// A4 limited editable structure workspace. Legacy parser, renderer and history are reused.
(function(){
"use strict";
const core=window.PQSharedCore,cv=core.getCanvas(),st=()=>core.getViewerState(),box=core.getPlotBox();
if(!core.getGL()||!box.contains(cv))throw Error("Legacy renderer unavailable");
const panel=document.createElement("section");panel.id="a4Controls";
panel.innerHTML='<h2>PQViewer · 3D Structure (development)</h2><div class="a4row"><label>Load CIF / XYZ / Scene / OpenMX <input id="a4File" type="file" accept=".cif,.xyz,.json,.dat"></label><button id="a4Fit">Fit</button><button id="a4Undo">Undo</button><button id="a4Redo">Redo</button><button id="a4Save">Save Scene</button><button id="a4Png">PNG</button><button id="a4CIF">CIF</button><button id="a4XYZ">XYZ</button><a href="../../plot2d/index.html?workspace=1">Linked 2D Plot</a></div><div class="a4row"><label>Atom <select id="a4Atom"></select></label><label>Color <input id="a4Color" type="color"></label><label>Radius Å <input id="a4Radius" type="number" min=".01" max="100" step=".05"></label><label>Opacity <input id="a4Opacity" type="number" min="0" max="1" step=".05"></label><label><input id="a4Visible" type="checkbox">Visible</label><button id="a4Apply">Apply style</button><button id="a4Delete">Delete selected</button><label><input id="a4Labels" type="checkbox">Labels</label><label><input id="a4Bonds" type="checkbox" checked>Bonds</label></div><details id="a4Advanced"><summary>Structure / view settings</summary><div class="a4row"><label>Element <input id="a4Element" value="C" size="3"></label><label>Vector / position Å <input id="a4Vector" value="1 0 0" size="14"></label><button id="a4Add">Add at position</button><button id="a4Move">Move</button><button id="a4Duplicate">Duplicate</button><button id="a4Replace">Replace element</button><label>Axis <select id="a4Axis"><option>x</option><option>y</option><option selected>z</option><option>a</option><option>b</option><option>c</option></select></label><label>Angle ° <input id="a4Angle" type="number" value="90"></label><button id="a4Rotate">Rotate about current pivot</button></div><div class="a4row"><label>Cell lengths Å <input id="a4Lengths" size="15"></label><label>Angles ° <input id="a4Angles" size="15"></label><label>Origin Å <input id="a4Origin" size="15"></label><label><input id="a4KeepFrac" type="checkbox">Keep fractional</label><button id="a4Cell">Apply cell</button><button id="a4Wrap">Wrap</button><label>Replicas <input id="a4Rep" value="1 1 1" size="8"></label><button id="a4RepApply">Apply replicas</button><label><input id="a4ShowCell" type="checkbox">Cell</label></div><div class="a4row"><label>View <select id="a4DirectionType"><option value="uvw">[uvw]</option><option value="hkl">(hkl)</option></select><input id="a4Direction" value="0 0 1" size="8"></label><button id="a4View">View direction</button><label>Labels <select id="a4LabelMode"><option value="index">Index</option><option value="symbol">Symbol</option><option value="both">Both</option></select></label><label>Bond factor <input id="a4BondFactor" type="number" step=".1"></label><button id="a4BondApply">Apply</button><label>Second atom <select id="a4Second"></select></label><button id="a4BondAdd">Add bond</button><button id="a4BondRemove">Hide bond</button><label>PNG scale <select id="a4Scale"><option>1</option><option>2</option><option>3</option></select></label></div></details><details id="a4Display"><summary>Display and measurements</summary><div class="a4row"><label>Projection <select id="a4Projection"><option>orthographic</option><option>perspective</option></select></label><label>Background <input type="color" id="a4Background"></label><label>Label size <input type="number" id="a4LabelSize" min="6" max="100"></label><label>Atom scale <input type="number" id="a4AtomScale" min=".01" max="10" step=".05"></label><label>Bond style <select id="a4BondStyle"></select></label><button id="a4DisplayApply">Apply display</button></div><div class="a4row"><label>Third atom <select id="a4Third"></select></label><button id="a4Measure">Measure pair</button><button id="a4AngleMeasure">Measure angle</button><output id="a4Measurement"></output></div></details><div id="a4Status" role="status">Structure-only migration preview. Field/MD/Objects initializing.</div>';
const css=document.createElement("style");css.textContent="body{margin:0!important;overflow:hidden!important;background:#fff}#a4Controls{position:fixed;top:0;left:0;right:0;z-index:2147483002;background:#f5f7fa;padding:10px;box-sizing:border-box;max-height:45vh;overflow:auto;font:13px system-ui}#a4Controls h2{font-size:18px;margin:0 0 6px}.a4row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0}.a4row input[type=number]{width:65px}#a4Status{font-size:12px;overflow-wrap:anywhere}.plotBox{position:fixed!important;left:0!important;right:0!important;bottom:0!important;width:100vw!important;min-width:0!important;z-index:2147483000!important;background:white}.actionButtons,.modeButtons,.plotQuickButtons{display:none!important}";document.head.append(css);
document.body.append(box,panel);
for(const el of document.body.children)if(el!==box&&el!==panel&&!["SCRIPT","STYLE","LINK"].includes(el.tagName)){el.inert=true;el.style.setProperty("visibility","hidden","important");}
let fatalReason=null;
const $=id=>document.getElementById(id),status=s=>{$("a4Status").textContent=fatalReason??s;};
function failClosed(reason){if(!fatalReason)fatalReason="Workspace unavailable; reload page: "+String(reason).slice(0,300);document.body.inert=true;for(const d of panel.querySelectorAll("dialog[open]"))d.close();try{$("mdPause")?.click();}catch{}status(fatalReason);}
cv.addEventListener("webglcontextlost",()=>failClosed("WebGL context lost"));
$("a4BondStyle").replaceChildren(...Array.from($("bondStyle").options,o=>o.cloneNode(true)));
const resize=()=>{const h=Math.ceil(panel.getBoundingClientRect().height);box.style.setProperty("top",h+"px","important");box.style.setProperty("height","calc(100vh - "+h+"px)","important");core.requestRender();};
const ro=new ResizeObserver(resize);ro.observe(panel);
let fieldDomain=false,serial=0,revision=0,sourceName="demo",sourceHash=null,busy=false,modalEdit=null,importWarnings=[],originalScene=null,ids=[],docId=crypto.randomUUID();
const newId=()=>crypto.randomUUID(),assignIds=()=>{ids=st().atoms.map(newId);};
assignIds();
// Preserve identity in the legacy history snapshots without modifying legacy renderer code.
const legacySnapshot=window.snapshotState,legacyRestore=window.restoreState;
window.snapshotState=function(){return {...legacySnapshot(),pqStableIds:ids.slice(),pqFieldDomain:fieldDomain,pqSourceHash:sourceHash};};
window.restoreState=function(s){legacyRestore(s);st().activePivotKey=null;attachSiteMetadata(s.atoms||[]);fieldDomain=!!s.pqFieldDomain;sourceHash=s.pqSourceHash??null;ids=Array.isArray(s.pqStableIds)&&s.pqStableIds.length===st().atoms.length?s.pqStableIds.slice():st().atoms.map(newId);if(s.config?.polyhedra&&JSON.stringify(s.config.polyhedra)!==JSON.stringify(pqvPolyEnsureState().config))restorePolySettings(s.config.polyhedra);};
const knownElement=s=>typeof s==="string"&&/^[A-Z][a-z]?$/.test(s)&&normalizeSymbol(s)===s;
const maxAtoms=2000,vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e5);
// Use the legacy site filtering/expansion, with explicit loss and ambiguity checks.
const safeSiteToken=v=>typeof v==="string"&&v.length<=120&&!/[\u0000-\u001f<>&]/.test(v);
const safeDisorder=v=>typeof v==="string"&&/^(?:[+-]?\d{1,16}|[.?])?$/.test(v);
function siteMetadata(a){
 const q={};
 if(Object.hasOwn(a,"openmxSpecies")||Object.hasOwn(a,"openmxElement")){if(typeof a.openmxSpecies!=="string"||!/^[A-Za-z0-9][A-Za-z0-9_.+-]{0,63}$/.test(a.openmxSpecies)||a.openmxElement!==a.symbol||normalizeSymbol(a.symbol)!==a.symbol)throw Error("Invalid OpenMX species metadata");q.openmxSpecies=a.openmxSpecies;q.openmxElement=a.openmxElement;}
 if(Object.hasOwn(a,"occupancy")){if(typeof a.occupancy!=="number"||!Number.isFinite(a.occupancy)||a.occupancy<0||a.occupancy>1)throw Error("Invalid CIF occupancy");q.occupancy=a.occupancy;}
 if(Object.hasOwn(a,"disorderGroup")){if(!safeDisorder(a.disorderGroup))throw Error("Invalid CIF disorder group");q.disorderGroup=a.disorderGroup;}
 if(Object.hasOwn(a,"label")&&(Object.hasOwn(a,"occupancy")||Object.hasOwn(a,"disorderGroup"))){if(!safeSiteToken(a.label))throw Error("Invalid CIF site label");q.label=a.label;}
 return q;
}
function savedAtomAttributes(raw){const a={...raw};for(const k of ["openmxSpecies","openmxElement","occupancy","disorderGroup"])delete a[k];if(raw&&(Object.hasOwn(raw,"occupancy")||Object.hasOwn(raw,"disorderGroup")))delete a.label;return a;}
function attachSiteMetadata(atoms){if(atoms.length!==st().atoms.length)throw Error("Site metadata atom count mismatch");atoms.forEach((a,i)=>Object.assign(st().atoms[i],siteMetadata(a)));}
const unresolvedSites=()=>st().atoms.some(a=>a.occupancy!==undefined&&a.occupancy!==1||a.disorderGroup&&!["."].includes(a.disorderGroup));
const cifOptionsPanel=document.createElement("details");cifOptionsPanel.id="a4CifOptions";
cifOptionsPanel.innerHTML='<summary>CIF occupancy / disorder</summary><div class="a4row"><label>Occupancy <select id="a4CifOcc"><option value="all">All sites (default)</option><option value="threshold">Threshold</option><option value="maxLabel">Maximum per label</option></select></label><label>Minimum occupancy <input id="a4CifThreshold" type="number" min="0" max="1" step=".05" value=".5"></label><label>Disorder <select id="a4CifDisorder"><option value="all">All groups (default)</option><option value="group1">Group 1 / unspecified</option><option value="major">Legacy major group</option></select></label></div><p>Filters apply only when loading a CIF. They select sites without renormalizing occupancies. Major group uses the legacy global sum and can remove unspecified sites. Display and structural analyses treat retained sites as positions, not a statistical ensemble.</p><output id="a4CifSummary"></output><div class="a4row"><label><input id="a4AllowLossyXYZ" type="checkbox">Allow XYZ export without occupancy/disorder</label></div>';
panel.insertBefore(cifOptionsPanel,$("a4Status"));
const openmxPanel=document.createElement("details");openmxPanel.id="a4OpenmxOptions";
openmxPanel.innerHTML='<summary>OpenMX geometry dat</summary><div class="a4row"><label>Coordinate unit <select id="a4OpenmxCoord"><option value="ANG">Ang</option><option>AU</option><option>FRAC</option></select></label><label>Cell unit <select id="a4OpenmxCell"><option value="ANG">Ang</option><option>AU</option></select></label><button id="a4OpenmxExport">Export geometry-only dat</button></div><p>Explicit cell and species definitions required for ordinary dat input. Geometry-only export is NOT runnable: supply PAO/VPS definitions, spin populations and calculation settings. Fractional images are preserved, not wrapped. Zero origin required for export.</p><output id="a4OpenmxSpecies"></output>';
panel.insertBefore(openmxPanel,$("a4Status"));
$("a4OpenmxExport").onclick=async()=>{if(busy||modalEdit||mdObjects?.dragActive()||fieldDomain||mdObjects?.active()||!st().atoms.length){status("OpenMX export requires a static structure cell");return;}if(unresolvedSites()){status("Unresolved occupancy/disorder: OpenMX export refused");return;}const rev=revision,doc=docId,cu=$("a4OpenmxCoord").value,lu=$("a4OpenmxCell").value;
 try{const {writeOpenMXGeometry}=await import("../src/core/input-validation.js");if(busy||modalEdit||mdObjects?.dragActive()||revision!==rev||docId!==doc||fieldDomain||mdObjects?.active())throw Error("Stale OpenMX export");const text=writeOpenMXGeometry({atoms:st().atoms,cell:st().cell,origin:st().origin,coordinateUnit:cu,cellUnit:lu});downloadBlob("pqviewer_geometry.dat",new Blob([text],{type:"text/plain"}));status("OpenMX geometry-only template exported (not runnable)");}catch(e){status(e.message);}
};
function refreshCif(){const a=st().atoms[Number($("a4Atom").value)],n=st().atoms.filter(x=>Object.hasOwn(x,"occupancy")||Object.hasOwn(x,"disorderGroup")).length;
 $("a4OpenmxSpecies").textContent=a?.openmxSpecies?"Selected species: "+a.openmxSpecies+" → "+a.symbol:"No imported OpenMX species alias";
 $("a4CifSummary").textContent=(n?n+" sites with CIF metadata. ":"No CIF site metadata. ")+(a&&Object.hasOwn(a,"occupancy")?"Selected: occupancy="+a.occupancy+", source label="+(a.label||"(none)")+", disorder="+(a.disorderGroup||"(none)")+". ":"")+(unresolvedSites()?"Partial/disordered sites: unresolved structural model; no occupancy weighting in analysis.":"");
}
function prepareCifSites(text,interfaceOnly=false){
 const parsed=extractCifLoopsAndScalars(text),ops=extractCifSymOps(parsed.loops);
 if(cifTokenize(text).filter(t=>/^data_/i.test(t)).length>1)throw Error("Multiple CIF data blocks are unsupported");
 const mode=interfaceOnly?"all":$("a4CifOcc").value,threshold=interfaceOnly?0:Number($("a4CifThreshold").value),disorder=interfaceOnly?"all":$("a4CifDisorder").value;
 if(!["all","threshold","maxLabel"].includes(mode)||!["all","group1","major"].includes(disorder)||!interfaceOnly&&$("a4CifThreshold").value===""||!Number.isFinite(threshold)||threshold<0||threshold>1)throw Error("Invalid CIF filter");
 if(!interfaceOnly){$("cifOccMode").value=mode;$("cifOccThreshold").value=threshold;$("cifDisorderMode").value=disorder;}
 const f=[],c=[];let atomLoops=0;
 for(const loop of parsed.loops){
  const t=loop.tags.map(x=>x.toLowerCase()),n=t.length,fi=["x","y","z"].map(x=>t.indexOf("_atom_site_fract_"+x)),ci=["x","y","z"].map(x=>t.indexOf("_atom_site_cartn_"+x)),frac=fi.every(x=>x>=0),cart=ci.every(x=>x>=0);
  if(!frac&&!cart)continue;if(++atomLoops>1||frac&&cart)throw Error("Multiple or mixed CIF coordinate loops are unsupported");
  const sym=t.indexOf("_atom_site_type_symbol"),lab=t.indexOf("_atom_site_label"),occ=t.indexOf("_atom_site_occupancy"),dg=t.indexOf("_atom_site_disorder_group"),assembly=t.indexOf("_atom_site_disorder_assembly");
  if(sym<0&&lab<0)throw Error("CIF element or label required");
  for(let i=0;i<loop.vals.length;i+=n){
   const row=loop.vals.slice(i,i+n),raw=String(row[sym>=0?sym:lab]).replace(/[0-9_+\-.].*$/,""),symbol=normalizeSymbol(raw),canonical=raw[0]?.toUpperCase()+raw.slice(1).toLowerCase();
   if(!/^[A-Za-z]{1,2}$/.test(raw)||symbol!==canonical)throw Error("Unsupported CIF element: "+raw);
   const token=occ>=0?String(row[occ]):"1",occupancy=Number(token.replace(/\(\d+\)$/,"")),label=lab>=0?String(row[lab]):"",disorderGroup=dg>=0?String(row[dg]):"";
   if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?:\(\d+\))?$/.test(token)||!Number.isFinite(occupancy)||occupancy<0||occupancy>1)throw Error("Unknown or invalid CIF occupancy: "+token);
   if(!safeSiteToken(label)||Object.hasOwn(Object.prototype,label)||!safeDisorder(disorderGroup))throw Error("Invalid CIF site metadata");
   if(assembly>=0&&![".",""].includes(row[assembly]))throw Error("CIF disorder assembly is unsupported; no group interpretation applied");
   if(mode==="maxLabel"&&!label)throw Error("Maximum-per-label filter requires explicit labels");
   const xyz=(frac?fi:ci).map(j=>parseCifNumber(row[j])),a={symbol,occupancy,label,disorderGroup};
   if(frac)f.push({...a,frac:xyz.map(mod1)});else c.push({...a,position:xyz});
  }
 }
 if(c.length){const p=["length_a","length_b","length_c","angle_alpha","angle_beta","angle_gamma"].map((k,i)=>Number(String(parsed.scalars["_cell_"+k]??(i>=3?90:NaN)).replace(/\(\d+\)$/,"")));if(p.some((v,i)=>!Number.isFinite(v)||v<=0||(i>=3?v>=180:v>1e5)))throw Error("Cartesian CIF requires explicit valid cell lengths");}
 const sites=f.length?f:c,filtered=interfaceOnly?sites:filterCifSites(sites);
 if(interfaceOnly&&sites.some(a=>a.occupancy!==1||!["",".","?"].includes(a.disorderGroup)))throw Error("Resolve partial occupancy/disorder before interface construction");
 if(!filtered.length)throw Error("No CIF sites after occupancy/disorder filtering");
 // Legacy fractional expansion merges same-symbol sites at the same fracKey. Refuse
 // inter-site collisions instead of silently dropping a distinct site.
 const seen=new Map();
 if(f.length)for(const site of filtered)for(const op of ops){const key=site.symbol+"|"+fracKey(applySymOpToFrac(op,site.frac));if(seen.has(key)&&seen.get(key)!==site)throw Error("Ambiguous coincident CIF sites; choose an explicit filter or resolve the source");seen.set(key,site);}
 if(interfaceOnly){
 const cell=cellFromCifParams(...["length_a","length_b","length_c","angle_alpha","angle_beta","angle_gamma"].map((k,i)=>parseCifNumber(parsed.scalars["_cell_"+k]??(i>=3?90:NaN)))),atoms=[];
 const unique=new Set();if(f.length){for(const a of filtered)for(const op of ops){const fr=applySymOpToFrac(op,a.frac),key=a.symbol+"|"+fracKey(fr);if(unique.has(key))continue;unique.add(key);atoms.push({symbol:a.symbol,position:core.v3add(core.v3add(core.v3scale(cell[0],fr[0]),core.v3scale(cell[1],fr[1])),core.v3scale(cell[2],fr[2]))});}}else for(const a of filtered)atoms.push({symbol:a.symbol,position:a.position.slice()});
 return {cell,origin:[0,0,0],atoms};
 }
 return {raw:sites.length,retained:filtered.length,expected:f.length?seen.size:filtered.length,mode,threshold,disorder};
}
function cifWithDisorder(){
 const atoms=st().atoms;atoms.forEach(siteMetadata);
 const text=cifText();if(!atoms.some(a=>a.disorderGroup))return text;
 const lines=text.split("\n"),i=lines.indexOf("_atom_site_occupancy");
 if(i<0||lines.length-i-2!==atoms.length)throw Error("Unexpected legacy CIF output layout");
 lines.splice(i+1,0,"_atom_site_disorder_group");
 for(let k=0;k<atoms.length;k++)lines[i+2+k]+=" "+(atoms[k].disorderGroup||".");
 return lines.join("\n");
}
function checkedScene(data){
 const d=data?.scene??data;if(!d||!Array.isArray(d.atoms)||!d.atoms.length||d.atoms.length>maxAtoms||!Array.isArray(d.cell)||d.cell.length!==3||!d.cell.every(vec)||!vec(d.origin??[0,0,0]))throw Error("Invalid Scene structure");
 const atoms=d.atoms.map(a=>{
  if(!knownElement(a.symbol)||!vec(a.position)||a.customColor!=null&&!/^#[0-9a-f]{6}$/i.test(a.customColor)||a.customRadius!=null&&(!Number.isFinite(a.customRadius)||a.customRadius<0||a.customRadius>100)||a.opacity!==undefined&&(!Number.isFinite(a.opacity)||a.opacity<0||a.opacity>1))throw Error("Invalid Scene atom");
  return {symbol:a.symbol,position:a.position.slice(),groupId:a.groupId===null?null:Number.isSafeInteger(a.groupId)&&a.groupId>0?a.groupId:1,customColor:a.customColor??null,customRadius:a.customRadius>0?a.customRadius:null,visible:a.visible!==false,opacity:a.opacity??1,...siteMetadata(a)};
 });
 if(!Array.isArray(d.manualBonds??[])||(d.manualBonds||[]).length>10000||!Array.isArray(d.deletedBonds??[])||(d.deletedBonds||[]).length>10000)throw Error("Bond budget exceeded");
 const manualBonds=(d.manualBonds||[]).map(b=>{if(!Array.isArray(b)||b.length!==2||b[0]===b[1]||b.some(i=>!Number.isInteger(i)||i<0||i>=atoms.length))throw Error("Invalid bond");return b.slice();});
 const config={},unapplied=[];
 const numeric={repX:[1,8],repY:[1,8],repZ:[1,8],atomScale:[.01,10],bondFactor:[.01,10],bondPixelRadius:[.01,40],bondWorldRadius:[.001,5],bondAtomOverlap:[0,1],structureOpacity:[0,1],orthoScale:[.1,1e4],labelFontSize:[6,100],pngScale:[1,3],minBondLength:[0,100],maxBondLength:[0,100],closeContactThreshold:[0,100],atomOutlineStrength:[0,10]};
 const booleans=new Set(["showStructure","showAxes","showAtoms","showBonds","showCell","showSubcellLines","showAtomLabels","atomOutline","depthCueing","colorBondByLength","showViewGizmo","showLatticeGizmo","showPivotMarker"]);
 const enums=new Set(["structureRenderer","renderQuality","repOrigin","projectionMode","labelMode","atomPreset","bondStyle","bondColorMode","mousePreset","pivotMode","labelFont"]);
 for(const [k,v] of Object.entries(d.config||{})){
  const n=Object.hasOwn(numeric,k)?numeric[k]:null,el=document.getElementById(k);
  if(k==="keymap"){config.keymap=checkedKeymap(v);continue;}
   if(k==="polyhedra"){config.polyhedra=checkedPolySettings(v);continue;}
  if(booleans.has(k)&&typeof v==="boolean"||n&&typeof v==="number"&&Number.isFinite(v)&&v>=n[0]&&v<=n[1]&&(!/^rep[XYZ]$/.test(k)||Number.isInteger(v))||enums.has(k)&&el?.tagName==="SELECT"&&Array.from(el.options).some(o=>o.value===v)||["plotBg","bg","text","accent"].includes(k)&&typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v))config[k]=v;else unapplied.push(k);
 }
 const replicas=(config.repX||1)*(config.repY||1)*(config.repZ||1);
 if(atoms.length*replicas>maxAtoms)throw Error("Replica budget exceeded");
 if(d.atomGroups!=null&&(!Array.isArray(d.atomGroups)||d.atomGroups.length>maxAtoms))throw Error("Invalid atom group budget");
 const groups=Array.isArray(d.atomGroups)&&(d.atomGroups.length||atoms.every(a=>a.groupId===null))?d.atomGroups.map(g=>{if(!Number.isSafeInteger(g.id)||g.id<1||typeof g.name!=="string"||g.name.length>120||/[<>&]/.test(g.name))throw Error("Invalid atom group");return {id:g.id,name:g.name,visible:g.visible!==false,opacity:typeof g.opacity==="number"&&g.opacity>=0&&g.opacity<=1?g.opacity:1};}):[{id:1,name:"Imported structure"}];
 if(new Set(groups.map(g=>g.id)).size!==groups.length||atoms.some(a=>a.groupId!==null&&!groups.some(g=>g.id===a.groupId)))throw Error("Invalid group reference");
 const deletedBonds=(d.deletedBonds||[]).map(k=>{if(typeof k!=="string"||!/^\d+[:,-]\d+$/.test(k))throw Error("Invalid deleted bond");const pair=k.split(/[:,-]/).map(Number);if(pair.some(i=>i<0||i>=atoms.length))throw Error("Invalid deleted bond index");return baseBondKey(...pair);});
 const camera=d.camera&&vec(d.camera.target)&&Number.isFinite(d.camera.distance)&&d.camera.distance>=.5&&d.camera.distance<=1000&&Array.isArray(d.camera.quat)&&d.camera.quat.length===4&&d.camera.quat.every(Number.isFinite)&&Math.hypot(...d.camera.quat)>1e-12?{target:d.camera.target.slice(),distance:d.camera.distance,quat:core.qnorm(d.camera.quat)}:null;
 importWarnings=unapplied;if(d.camera&&!camera)importWarnings.push("camera");
 return {atoms,cell:d.cell,origin:d.origin??[0,0,0],manualBonds,deletedBonds,atomGroups:groups,nextGroupId:Math.max(0,...groups.map(g=>g.id))+1,config:{repX:1,repY:1,repZ:1,...config},...(camera?{camera}:{}),...(vec(d.manualPivot)?{manualPivot:d.manualPivot}: {})};

}
function snapshot(){return {version:1,kind:"Structure",id:docId,revision,unit:"Å",source:sourceName,provenance:{sourceName,sha256:sourceHash},cellKind:fieldDomain?"sampling-domain":"structure-cell",atoms:st().atoms.map((a,i)=>({id:ids[i],symbol:a.symbol,position:a.position.slice(),groupId:a.groupId??null,...siteMetadata(a),color:a.customColor??null,radius:a.customRadius??null,visible:a.visible!==false,opacity:a.opacity??1})),cell:structuredClone(st().cell),origin:st().origin.slice(),selection:core.selectedBaseIndices(),selectedIds:core.selectedBaseIndices().map(i=>ids[i]),importWarnings:importWarnings.slice()};}
let analysis=null,mdObjects=null;
function refresh(){
 analysis?.changed();builderRefresh();refreshGroups();refreshImages();refreshPoly();refreshCif();refreshPivot();if(keyPanel.open)refreshKeys();
 for(const id of ["a4CIF","anSpg","anKPath","anUnfold","anInterface","anApply","a4View","a4Wrap","a4RepApply","a4ShowCell"]){const e=$(id);if(e&&fieldDomain)e.disabled=true;else if(e&&id!=="anApply")e.disabled=false;}if(fieldDomain&&$("anPeriodic")){$("anPeriodic").checked=false;$("anPeriodic").disabled=true;}else if($("anPeriodic"))$("anPeriodic").disabled=false;
 const a=st().atoms,sel=$("a4Atom"),ids=core.selectedBaseIndices(),i=ids[0]??Number(sel.value||0);
 if(sel.options.length!==a.length||Array.from(sel.options).some((o,k)=>o.textContent!==(k+1)+" "+a[k]?.symbol)){sel.replaceChildren(...a.map((v,k)=>{const o=document.createElement("option");o.value=k;o.textContent=(k+1)+" "+v.symbol;return o;}));}
 if(a.length){sel.value=Math.min(i,a.length-1);const v=a[Number(sel.value)];$("a4Color").value=atomVisualHex(v);$("a4Radius").value=atomDisplayRadius(v);$("a4Opacity").value=v.opacity??1;$("a4Visible").checked=v.visible!==false;}
 const c=st().config,ca=core.cellLengthsAngles();$("a4Lengths").value=[ca.a,ca.b,ca.c].map(x=>Number(x.toFixed(8))).join(" ");$("a4Angles").value=[ca.alpha,ca.beta,ca.gamma].map(x=>Number(x.toFixed(8))).join(" ");$("a4Origin").value=st().origin.join(" ");$("a4Rep").value=[c.repX,c.repY,c.repZ].join(" ");$("a4ShowCell").checked=c.showCell;$("a4LabelMode").value=c.labelMode;$("a4BondFactor").value=c.bondFactor;$("a4Scale").value=String(Math.min(3,c.pngScale||1));const second=$("a4Second"),old=second.value;second.replaceChildren(...Array.from(sel.options,o=>o.cloneNode(true)));second.value=old||"0";
 const third=$("a4Third"),thirdOld=third.value;third.replaceChildren(...Array.from(sel.options,o=>o.cloneNode(true)));third.value=thirdOld||"0";$("a4Projection").value=c.projectionMode;$("a4Background").value=c.plotBg;$("a4LabelSize").value=c.labelFontSize;$("a4AtomScale").value=c.atomScale;$("a4BondStyle").value=c.bondStyle; $("a4Labels").checked=st().config.showAtomLabels;$("a4Bonds").checked=st().config.showBonds;
}
async function load(file){
 if(busy||modalEdit||mdObjects?.dragActive())return;busy=true;const before=snapshotState(),previousOriginal=originalScene,previousWarnings=importWarnings.slice(),previousDocId=docId,previousSource=sourceName,previousRevision=revision,previousObjects=mdObjects?.checkpoint(),previousAnalysis=analysis?.checkpoint(),previousUndo=st().undoStack.slice(),previousRedo=st().redoStack.slice();let mutated=false;let loadedCamera=null,loadedIds=null,loadedDocId=null,loadedObjects=null,cifInfo=null,openmxInfo=null,loadedAnalysis=null;try{
 if(!(file instanceof Blob)||file.size>2*1024*1024)throw Error("File exceeds 2 MiB structure input budget");
 const {readHashedFile,validateJSONTree,validateCell,preflightCIF,parseOpenMXGeometry}=await import("../src/core/input-validation.js");const {text,sha256}=await readHashedFile(file,2*1024*1024),name=file.name||"structure";if(mdObjects?.active()||revision!==previousRevision||docId!==previousDocId)throw Error("Structure changed during load");if(/[<>&]/.test(name)||name.length>240)throw Error("Invalid source filename");
 // The legacy CIF/XYZ tables interpolate labels into HTML. Reject markup before handing them text.
 if(!/\.(?:json|dat)$/i.test(name)&&/[<>&]/.test(text))throw Error("Markup characters in structure input are not supported");
 importWarnings=[];originalScene=null;
 if(/\.json$/i.test(name)){const raw=validateJSONTree(JSON.parse(text)),d=checkedScene(raw);validateCell(d.cell);if(!analysis)throw Error("Analysis module not ready");loadedAnalysis=analysis.prepareSettings((raw.scene??raw).analysisSettings,!!(raw.scene??raw).pqFieldDomain);if((raw.scene??raw).objects&&!mdObjects)throw Error("Object module not ready");loadedObjects=mdObjects?.prepare((raw.scene??raw).objects);originalScene=structuredClone(raw.scene??raw);loadedCamera=d.camera;loadedDocId=typeof originalScene.pqStructureId==="string"&&/^[a-zA-Z0-9_:-]{1,100}$/.test(originalScene.pqStructureId)?originalScene.pqStructureId:null;const a=originalScene.atoms.map(a=>a.pqStableId);if(a.some(x=>x!==undefined)&&!(a.every(x=>typeof x==="string"&&/^[a-zA-Z0-9_:-]{1,100}$/.test(x))&&new Set(a).size===a.length))throw Error("Invalid or duplicate stable atom IDs");if(a.every(x=>typeof x==="string"&&/^[a-zA-Z0-9_:-]{1,100}$/.test(x))&&new Set(a).size===a.length)loadedIds=a;mutated=true;core.applySceneJSON(d);attachSiteMetadata(d.atoms);restorePolySettings(d.config.polyhedra);}
 else if(/\.cif$/i.test(name)){const c=st().config;preflightCIF(text,extractCifLoopsAndScalars,extractCifSymOps,cellFromCifParams,maxAtoms,c.repX*c.repY*c.repZ);cifInfo=prepareCifSites(text);mutated=true;core.parseCIF(text,name);if(st().atoms.length!==cifInfo.expected)throw Error("CIF expansion count mismatch");st().atoms.forEach(siteMetadata);}
 else if(/\.xyz$/i.test(name)){const n=Number(text.split(/\r?\n/,1)[0]);if(!Number.isInteger(n)||n<1||n>maxAtoms)throw Error("Invalid XYZ atom count");if(n*st().config.repX*st().config.repY*st().config.repZ>maxAtoms)throw Error("XYZ replica budget exceeded");const rows=text.replace(/\r/g,"\n").split("\n").map(s=>s.trim()).filter(Boolean);if(rows.slice(2).some(l=>!knownElement(l.split(/\s+/)[0])))throw Error("Unsupported XYZ element");mutated=true;core.parseXYZ(text,name);if(st().atoms.length!==n)throw Error("XYZ atom count mismatch");}
 else if(/\.dat$/i.test(name)){const parsed=parseOpenMXGeometry(text,maxAtoms);if(parsed.atoms.some(a=>normalizeSymbol(a.symbol)!==a.symbol))throw Error("Unsupported OpenMX element in viewer");const d=checkedScene({atoms:parsed.atoms,cell:parsed.cell,origin:parsed.origin,atomGroups:[{id:1,name:"OpenMX structure",visible:true,opacity:1}],config:{...st().config,repX:1,repY:1,repZ:1}});openmxInfo=parsed;mutated=true;core.applySceneJSON(d);attachSiteMetadata(d.atoms);if(JSON.stringify(st().atoms.map(a=>[a.symbol,a.position]))!==JSON.stringify(d.atoms.map(a=>[a.symbol,a.position]))||JSON.stringify(st().cell)!==JSON.stringify(d.cell))throw Error("OpenMX structure apply mismatch");}
 else throw Error("Only CIF / XYZ / Scene JSON / OpenMX dat are enabled");
 validateCell(st().cell);if(!st().atoms.length||st().atoms.length*st().config.repX*st().config.repY*st().config.repZ>maxAtoms||st().atoms.some(a=>!vec(a.position)||!knownElement(a.symbol)))throw Error("Invalid or oversized structure");
 mdObjects?.replace(loadedObjects??[]);st().activePivotKey=null;fieldDomain=!!originalScene?.pqFieldDomain;serial++;revision++;sourceName=name;sourceHash=sha256;docId=loadedDocId||newId();ids=loadedIds||st().atoms.map(newId);if(originalScene)originalScene.atoms=originalScene.atoms.map((a,i)=>({...a,pqStableId:ids[i]}));st().undoStack=[];st().redoStack=[];if(loadedAnalysis)analysis.applySettings(loadedAnalysis);if(loadedCamera){st().camera=loadedCamera;writeControls();}else core.requestFit();core.requestRender();refresh();status(name+" · "+st().atoms.length+" atoms"+(openmxInfo?" · OpenMX geometry "+openmxInfo.coordinateUnit+"/"+openmxInfo.cellUnit+"; electronic settings ignored":"")+(cifInfo?" · CIF sites "+cifInfo.raw+" → "+cifInfo.retained+"; occupancy="+cifInfo.mode+", disorder="+cifInfo.disorder:"")+(importWarnings.length?" · unapplied Scene fields: "+importWarnings.join(", "):"")); 
 }catch(e){if(revision===previousRevision&&docId===previousDocId||mutated){originalScene=previousOriginal;importWarnings=previousWarnings;if(mutated){st().config=structuredClone(before.config);restoreState(before);docId=previousDocId;sourceName=previousSource;revision=previousRevision;st().undoStack=previousUndo;st().redoStack=previousRedo;if(previousObjects&&JSON.stringify(mdObjects?.data())!==JSON.stringify(previousObjects.doc))mdObjects?.restoreCheckpoint(previousObjects);if(loadedAnalysis&&previousAnalysis)analysis.restoreSettings(previousAnalysis);}refresh();}status("Load rejected: "+e.message);}finally{busy=false;}
}
window.addEventListener("drop",e=>{e.preventDefault();e.stopImmediatePropagation();const files=Array.from(e.dataTransfer?.files||[]);if(files.length===1)load(files[0]);else status("Drop exactly one CIF / XYZ / Scene / OpenMX dat file");},true);window.addEventListener("dragover",e=>{e.preventDefault();e.stopImmediatePropagation();},true);
$("a4File").onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)load(f);};
$("a4Atom").onchange=localBasic("atom.select",()=>({atomIds:[ids[Number($("a4Atom").value)]]}));
$("a4Apply").onclick=localBasic("atom.setStyle",()=>({atomId:ids[Number($("a4Atom").value)],color:$("a4Color").value,radius:Number($("a4Radius").value),opacity:Number($("a4Opacity").value),visible:$("a4Visible").checked}));
$("a4Delete").onclick=localBasic("atom.delete",()=>({atomIds:currentIds()}));
$("a4Undo").onclick=localBasic("history.undo",()=>({}));$("a4Redo").onclick=localBasic("history.redo",()=>({}));
$("a4Fit").onclick=localBasic("view.fit",()=>({}));function requireCommitted(){if(fatalReason||core.getGL().isContextLost())throw Error(fatalReason||"WebGL context lost; reload page");if(busy||modalEdit||mdObjects?.dragActive()||mdObjects?.saveBusy())throw Error("Finish or cancel the current operation / pause MD before saving");}
function sceneSnapshot(){requireCommitted();const d=core.sceneJSON(),raw=originalScene||{},config={...(raw.config||{}),...d.config};for(const k of importWarnings)if(raw.config&&Object.hasOwn(raw.config,k))config[k]=raw.config[k];const saved={...raw,...d,pqStructureId:docId,pqFieldDomain:fieldDomain,provenance:{...(raw.provenance||{}),sourceName,sha256:sourceHash},...(mdObjects?{objects:mdObjects.data()}:{}),...(analysis?{analysisSettings:analysis.settings()}:{}),config,atomGroups:d.atomGroups.map(g=>({...raw.atomGroups?.find(x=>x.id===g.id),...g})),atoms:d.atoms.map((a,i)=>({...savedAtomAttributes(raw.atoms?.find(x=>x.pqStableId===ids[i])),...a,...siteMetadata(st().atoms[i]),customRadius:Number.isFinite(st().atoms[i].customRadius)&&st().atoms[i].customRadius>0?st().atoms[i].customRadius:null,groupId:st().atoms[i].groupId??null,pqStableId:ids[i]}))};return saved;}
$("a4Save").onclick=()=>{try{requireCommitted();if(mdObjects?.active())throw Error("Active MD: use workspace reference or frame export");downloadBlob("pqviewer_structure_scene.json",new Blob([JSON.stringify(sceneSnapshot(),null,2)],{type:"application/json"}));}catch(e){status(e.message);}};$("a4Png").onclick=()=>{try{requireCommitted();core.exportPNG();}catch(e){status(e.message);}};$("a4CIF").onclick=()=>{if(busy||modalEdit||mdObjects?.dragActive()||mdObjects?.active()||fieldDomain||!st().atoms.length)return;try{if(!st().atoms.some(a=>a.disorderGroup))core.exportCIF();else downloadBlob("pqviewer_structure.cif",new Blob([cifWithDisorder()],{type:"chemical/x-cif"}));status("CIF exported as P1; source labels regenerated");}catch(e){status(e.message);}};$("a4XYZ").onclick=()=>{if(busy||modalEdit||mdObjects?.dragActive()||mdObjects?.active()||!st().atoms.length)return;if(unresolvedSites()&&!$("a4AllowLossyXYZ").checked){status("XYZ omits occupancy/disorder; explicitly enable lossy export");return;}core.exportXYZ();};
for(const [id,key] of [["a4Labels","showAtomLabels"],["a4Bonds","showBonds"]])$(id).onchange=localBasic("view.flags",()=>({[key]:$(id).checked}));

// Existing legacy operations are invoked through validated adapter controls.
const trip=id=>{const v=$(id).value.trim().split(/\s+/).map(Number);if(!vec(v))throw Error("Enter three finite numbers");return v;};
function editBlock(geometry=false){if(fatalReason||core.getGL().isContextLost())return fatalReason||"WebGL context lost; reload page";if(busy||modalEdit||mdObjects?.dragActive())return "Finish or cancel the active operation first";if(mdObjects?.active())return "Restore or keep MD frame before editing structure";if(geometry&&fieldDomain)return "Detach field before editing structure";return "";}
function allowEdit(geometry=false){const reason=editBlock(geometry);if(reason){status(reason);return false;}return true;}
const run=(fn,geometry=true)=>()=>{if(!allowEdit(geometry))return;try{fn();revision++;core.requestRender();refresh();status("Updated");}catch(e){status(e.message);}};
const selected=()=>{const a=core.selectedBaseIndices();if(!a.length)throw Error("Select atoms first");return a;};

// Reuse the legacy selection, group, measurement and OpenMX export paths.
const groupPanel=document.createElement("details");groupPanel.id="a4GroupPanel";
groupPanel.innerHTML='<summary>Atom groups / OpenMX constraints</summary><div class="a4row"><label>Base atoms <select id="a4GroupAtoms" multiple size="4"></select></label><button id="a4GroupSelectAtoms">Select listed atoms</button><label>New group <input id="a4GroupName" maxlength="120" value="group"></label><button id="a4GroupCreate">Group selected</button></div><div class="a4row"><label>Group <select id="a4GroupChoice"></select></label><button id="a4GroupSelect">Select group</button><button id="a4GroupAssign">Assign selected</button><button id="a4Ungroup">Ungroup selected</button><label><input id="a4GroupVisible" type="checkbox" checked>Visible</label><label>Opacity <input id="a4GroupOpacity" type="number" min="0" max="1" step=".05"></label><button id="a4GroupStyle">Apply group style</button></div><div class="a4row"><label><input type="checkbox" id="a4FixX" checked>Fix X</label><label><input type="checkbox" id="a4FixY" checked>Fix Y</label><label><input type="checkbox" id="a4FixZ" checked>Fix Z</label><button id="a4FixedPreview">Preview MD.Fixed.XYZ</button><button id="a4FixedDownload">Download MD.Fixed.XYZ</button><textarea id="a4FixedText" readonly rows="4" cols="32"></textarea></div><p>Constraints use the current base atom order; verify it against the OpenMX input.</p>';
panel.insertBefore(groupPanel,$("a4Status"));
const imagePanel=document.createElement("details");imagePanel.id="a4ImagePanel";
imagePanel.innerHTML='<summary>Displayed-image measurements</summary><div class="a4row"><label>A <select id="a4ImageA"></select></label><label>B <select id="a4ImageB"></select></label><label>C <select id="a4ImageC"></select></label><button id="a4ImageRefresh">Refresh images</button><button id="a4ImageDistance">Distance</button><button id="a4ImageAngle">Angle at B</button><button id="a4ImageVector">Vector A → B</button><button id="a4ImagePlane">Plane A,B,C</button><output id="a4ImageResult"></output></div><p>Explicit displayed periodic images; no minimum-image convention.</p>';
panel.insertBefore(imagePanel,$("a4Status"));
const groupChoice=()=>(st().atomGroups||[]).find(g=>String(g.id)===$("a4GroupChoice").value);
function groupStyleControls(){const g=groupChoice();$("a4GroupVisible").checked=g?.visible!==false;$("a4GroupOpacity").value=g?.opacity??1;}
function optionsFor(el,items){const prev=new Set(Array.from(el.selectedOptions,o=>o.value));if(el.options.length===items.length&&items.every(([v,l],i)=>el.options[i].value===v&&el.options[i].textContent===l))return false;el.replaceChildren(...items.map(([v,l])=>new Option(l,v)));for(const o of el.options)if(prev.has(o.value))o.selected=true;return true;}
function refreshGroups(){
 if(!groupPanel.open)return;
 optionsFor($("a4GroupAtoms"),st().atoms.map((a,i)=>[ids[i],(i+1)+" "+a.symbol]));
 if(optionsFor($("a4GroupChoice"),(st().atomGroups||[]).filter(g=>st().atoms.some(a=>a.groupId===g.id)).map(g=>[String(g.id),g.name+" ("+st().atoms.filter(a=>a.groupId===g.id).length+")"])))groupStyleControls();
}
function refreshImages(){
 if(!imagePanel.open)return;
 $("a4ImageResult").textContent="";
 const items=st().displayAtoms.map(a=>[JSON.stringify([ids[a.baseIndex],a.rep]),(a.baseIndex+1)+" "+a.symbol+" ["+a.rep.join(",")+"]"]);
 for(const k of ["a4ImageA","a4ImageB","a4ImageC"])optionsFor($(k),items);
}
groupPanel.addEventListener("toggle",()=>{refreshGroups();groupStyleControls();});
imagePanel.addEventListener("toggle",refreshImages);
$("a4GroupChoice").onchange=groupStyleControls;
const guarded=fn=>()=>{if(!allowEdit(false))return;try{fn();refresh();core.requestRender();}catch(e){status(e.message);}};
const groupEdit=fn=>guarded(()=>{fn();revision++;core.requestRebuild();groupStyleControls();$("a4FixedText").value="";status("Group updated");});
$("a4GroupSelectAtoms").onclick=guarded(()=>{const bases=Array.from($("a4GroupAtoms").selectedOptions,o=>ids.indexOf(o.value));if(!bases.length||bases.some(i=>i<0||!st().displayAtoms.some(a=>a.baseIndex===i)))throw Error("Select visible base atoms");core.selectBaseAtoms(bases);$("a4FixedText").value="";});
$("a4GroupSelect").onclick=guarded(()=>{const g=groupChoice();if(!g||g.visible===false)throw Error("Choose a visible group");core.selectBaseAtoms(st().atoms.map((a,i)=>a.groupId===g.id?i:-1).filter(i=>i>=0));$("a4FixedText").value="";});
$("a4GroupCreate").onclick=groupEdit(()=>{const name=$("a4GroupName").value.trim();if(!name||name.length>120||/[<>&]/.test(name))throw Error("Invalid group name");const bases=selected();pushHistorySnapshot(snapshotState());const gid=ensureAtomGroup(name);for(const i of bases)st().atoms[i].groupId=gid;refreshGroups();$("a4GroupChoice").value=String(gid);});
$("a4GroupAssign").onclick=groupEdit(()=>{const g=groupChoice(),bases=selected();if(!g)throw Error("Choose a group");pushHistorySnapshot(snapshotState());for(const i of bases)st().atoms[i].groupId=g.id;});
$("a4Ungroup").onclick=guarded(()=>{selected();ungroupSelectedAtoms();revision++;$("a4FixedText").value="";status("Selected atoms ungrouped");});
$("a4GroupStyle").onclick=groupEdit(()=>{const g=groupChoice(),o=Number($("a4GroupOpacity").value);if(!g||$("a4GroupOpacity").value.trim()===""||!Number.isFinite(o)||o<0||o>1)throw Error("Invalid group opacity");pushHistorySnapshot(snapshotState());g.opacity=o;g.visible=$("a4GroupVisible").checked;});
function fixedText(){if(busy||!st().atoms.length)throw Error("No current structure");for(const axis of ["X","Y","Z"])$("pqcaOpenmxFix"+axis).checked=$("a4Fix"+axis).checked;return window.pqcaOpenmxFixedXYZText();}
$("a4FixedPreview").onclick=guarded(()=>$("a4FixedText").value=fixedText());
$("a4FixedDownload").onclick=guarded(()=>{const text=fixedText();$("a4FixedText").value=text;downloadBlob("openmx_MD.Fixed.XYZ.dat",new Blob([text],{type:"text/plain"}));});
$("a4ImageRefresh").onclick=refreshImages;
function measureImages(kind){try{
 const angle=kind==="angle",three=angle||kind==="plane";
 const keys=["a4ImageA","a4ImageB",...(three?["a4ImageC"]:[])].map(k=>$(k).value),a=keys.map(k=>st().displayAtoms.find(x=>JSON.stringify([ids[x.baseIndex],x.rep])===k));
 if(new Set(keys).size!==keys.length||a.some(x=>!x))throw Error("Choose distinct current displayed images");
 if(angle&&(distAng(a[0],a[1])<1e-12||distAng(a[2],a[1])<1e-12))throw Error("Undefined angle");
 if(kind==="vector"){const v=core.v3sub(a[1].position,a[0].position),d=core.v3len(v);if(d<=1e-12)throw Error("Undefined unit vector: coincident positions");$("a4ImageResult").textContent="Vector A → B (Å): "+v.map(x=>x.toFixed(6)).join(", ")+"; length "+d.toFixed(6)+" Å; unit "+core.v3scale(v,1/d).map(x=>x.toFixed(6)).join(", ");return;}
 if(kind==="plane"){const ab=core.v3sub(a[1].position,a[0].position),ac=core.v3sub(a[2].position,a[0].position),n=core.v3cross(ab,ac),d=core.v3len(n);if(d<=1e-12)throw Error("Undefined plane: collinear or coincident positions");$("a4ImageResult").textContent="Plane normal (AB × AC): "+core.v3scale(n,1/d).map(x=>x.toFixed(6)).join(", ")+"; area "+(d/2).toFixed(6)+" Å²";return;}
 $("a4ImageResult").textContent=angle?"Angle "+angleDeg(...a).toFixed(4)+"° (vertex B)":"Distance "+distAng(...a).toFixed(6)+" Å (explicit images)";
 }catch(e){$("a4ImageResult").textContent=e.message;}}
$("a4ImageDistance").onclick=()=>measureImages("distance");$("a4ImageAngle").onclick=()=>measureImages("angle");$("a4ImageVector").onclick=()=>measureImages("vector");$("a4ImagePlane").onclick=()=>measureImages("plane");
for(const k of ["a4ImageA","a4ImageB","a4ImageC"])$(k).onchange=()=>{$("a4ImageResult").textContent="";};


// Explicit bounded adapter for the existing coordination-polyhedron algorithms.
const polyPanel=document.createElement("details");polyPanel.id="a4PolyPanel";
polyPanel.innerHTML='<summary>Coordination polyhedra</summary><div class="a4row"><label>Centers <input id="a4PolyCenters" value="Ti,Si,Al,Fe" size="15"></label><label>Ligands <input id="a4PolyLigands" value="O,N,F,Cl" size="12"></label><label>Cutoff Å <input id="a4PolyCutoff" type="number" min=".05" max="20" step=".1" value="2.6"></label><label><input id="a4PolyPeriodic" type="checkbox">Periodic</label><label><input id="a4PolySelected" type="checkbox">Selected centers only</label><label>Center group <select id="a4PolyGroup"></select></label></div><div class="a4row"><label><input id="a4PolyFaces" type="checkbox" checked>Faces</label><label><input id="a4PolyEdges" type="checkbox" checked>Edges</label><label>Opacity <input id="a4PolyOpacity" type="number" min="0" max="1" step=".1" value=".8"></label><button id="a4PolyBuild">Build</button><button id="a4PolySettings">Apply settings only</button><button id="a4PolyClear">Clear</button><button id="a4PolyOBJ" disabled>OBJ</button><button id="a4PolyCSV" disabled>Statistics CSV</button></div><p>Legacy periodic search: nearest image per base ligand for a single cell; explicit image shell for replicated display. Geometry edits require rebuilding. No automatic truncation.</p><output id="a4PolyStatus"></output><pre id="a4PolyStats" style="white-space:pre-wrap"></pre>';
panel.insertBefore(polyPanel,$("a4Status"));
let polyStamp=null,polyVAO=null,polyBuilding=false,polyWork=0,polyCalls=0,polySettingsSignature=null;
function checkedPolySettings(v){if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Invalid polyhedron settings");
 const q={...pqvPolyDefaultConfig(),enabled:false,autoRebuildOnSelection:false};
 for(const k of ["centerElements","ligandElements"]){if(v[k]===undefined)continue;if(typeof v[k]!=="string"||v[k].length>160||v[k].split(/[ ,;]+/).some(x=>!knownElement(x)))throw Error("Invalid polyhedron elements");q[k]=v[k];}
 for(const [k,lo,hi] of [["cutoff",.05,20],["opacity",0,1]])if(v[k]!==undefined){if(!Number.isFinite(v[k])||v[k]<lo||v[k]>hi)throw Error("Invalid polyhedron "+k);q[k]=v[k];}
 for(const k of ["usePeriodic","selectedOnly","showFaces","showEdges"])if(v[k]!==undefined){if(typeof v[k]!=="boolean")throw Error("Invalid polyhedron "+k);q[k]=v[k];}
 if(v.groupFilter!==undefined){if(typeof v.groupFilter!=="string"||!/^(all|[1-9][0-9]{0,8})$/.test(v.groupFilter))throw Error("Invalid polyhedron group");q.groupFilter=v.groupFilter;}else q.groupFilter="all";
 return q;
}
function restorePolySettings(v){polyClear("Saved settings restored; build explicitly",false);const q=checkedPolySettings(v??{...pqvPolyDefaultConfig(),usePeriodic:false});pqvPolyEnsureState().config=q;st().config.polyhedra=q;polySettingsSignature=null;refreshPoly();}

const polyGL=core.getGL(),polyBuffers=["faceVbo","faceNbo","faceSbo","faceCbo","edgeVbo"];
const polyLegacyBuild=window.buildPolyhedraMeshes,polyLegacyFind=window.pqvPolyFindLigands,polyLegacyDraw=window.drawPolyhedraMeshes;
const polyKey=()=>{const S=st(),c=S.config,p=S.polyhedra?.config;return JSON.stringify([docId,ids,S.cell,S.origin,fieldDomain,S.atoms.map(a=>[a.symbol,a.position,a.groupId,a.visible!==false]),S.atomGroups.map(g=>[g.id,g.visible!==false]),c.repX,c.repY,c.repZ,c.repOrigin,$("bondComplete").checked,$("addBoundaryAtoms").checked,$("bondCompleteMaxImage").value,p?.selectedOnly?S.selectedAtoms.map(a=>a.key):null,p?.centerElements,p?.ligandElements,p?.cutoff,p?.usePeriodic,p?.groupFilter]);};
function polyOutput(message){$("a4PolyStatus").textContent=message;$("a4PolyOBJ").disabled=$("a4PolyCSV").disabled=!polyStamp||!st().polyhedra?.meshes.length;if(!polyStamp)$("a4PolyStats").textContent="";}
function polyClear(message="No polyhedra",render=true){
 const P=pqvPolyEnsureState();polyStamp=null;
 if(polyVAO){polyGL.deleteVertexArray(polyVAO);polyVAO=null;}
 // The legacy clear releases all five mesh buffers and clears statistics.
 P.config.enabled=false;P.config.autoRebuildOnSelection=false;st().config.polyhedra=P.config;
 if(P.meshes.length||polyBuffers.some(k=>P[k]))clearPolyhedraMeshes();
 P.stats=[];P.edgeGroups=[];P.faceCount=P.edgeCount=0;
 if(pqvPolyFaceColorProg){for(const shader of polyGL.getAttachedShaders(pqvPolyFaceColorProg)||[])polyGL.deleteShader(shader);polyGL.deleteProgram(pqvPolyFaceColorProg);pqvPolyFaceColorProg=null;}
 polyOutput(message);if(render)core.requestRender();
}
function polyCurrent(){if(polyStamp&&polyStamp!==polyKey()){polyClear("Structure or center selection changed; rebuild polyhedra");return false;}return !!polyStamp;}
function refreshPoly(){
 if(polyStamp)polyCurrent();
 if(!polyPanel.open)return;
 optionsFor($("a4PolyGroup"),[["all","All groups"],...st().atomGroups.map(g=>[String(g.id),g.name])]);
 const q=st().config.polyhedra,sig=JSON.stringify(q??null);
 if(q&&polySettingsSignature!==sig){for(const [k,id] of [["centerElements","a4PolyCenters"],["ligandElements","a4PolyLigands"],["cutoff","a4PolyCutoff"],["opacity","a4PolyOpacity"],["groupFilter","a4PolyGroup"]])if(q[k]!==undefined)$(id).value=q[k];for(const [k,id] of [["usePeriodic","a4PolyPeriodic"],["selectedOnly","a4PolySelected"],["showFaces","a4PolyFaces"],["showEdges","a4PolyEdges"]])$(id).checked=!!q[k];polySettingsSignature=sig;}
 if(fieldDomain)$("a4PolyPeriodic").checked=false;$("a4PolyPeriodic").disabled=fieldDomain;
}
polyPanel.addEventListener("toggle",refreshPoly);
function polySymbols(id){const s=$(id).value.trim(),a=s.split(/[ ,;]+/);if(!s||a.length>32||a.some(x=>!/^[A-Z][a-z]?$/.test(x)))throw Error("Use valid element symbols (up to 32)");return [...new Set(a)].join(",");}
function polyConfig(){
 const S=st(),centerElements=polySymbols("a4PolyCenters"),ligandElements=polySymbols("a4PolyLigands"),cutoff=Number($("a4PolyCutoff").value),opacity=Number($("a4PolyOpacity").value),usePeriodic=$("a4PolyPeriodic").checked,selectedOnly=$("a4PolySelected").checked,groupFilter=$("a4PolyGroup").value||"all";
 if(!Number.isFinite(cutoff)||cutoff<.05||cutoff>20||$("a4PolyOpacity").value===""||!Number.isFinite(opacity)||opacity<0||opacity>1)throw Error("Invalid cutoff or opacity");
 if(usePeriodic&&fieldDomain)throw Error("Periodic polyhedra require a confirmed crystal cell");
 if(usePeriodic&&($("bondComplete").checked||$("addBoundaryAtoms").checked))throw Error("Disable boundary completion for bounded polyhedra; ordinary replicas supported");
 if(selectedOnly&&!core.selectedBaseIndices().length)throw Error("Select center atoms first");
 if(groupFilter!=="all"&&!S.atomGroups.some(g=>String(g.id)===groupFilter))throw Error("Unknown group");
 const base=S.atoms.length,rep=S.config.repX*S.config.repY*S.config.repZ,centers=pqvPolyElementSet(centerElements),selected=pqvPolySelectedBaseSet(),n=S.atoms.filter((a,i)=>centers.has(a.symbol)&&(!selectedOnly||selected.has(i))&&(groupFilter==="all"||String(a.groupId)===groupFilter)).length;
 if(!n)throw Error("No matching centers");
 if(base*rep>2000||S.displayAtoms.length>2000||n*(usePeriodic?rep:1)>64)throw Error("Polyhedron center/display budget exceeded (64 centers, 2000 displayed atoms)");
 const imageMax=Math.max(1,Math.min(4,Math.round(Number($("bondCompleteMaxImage").value||1))));
 const scan=n*(usePeriodic?rep:1)*(usePeriodic?(rep>1?base*(rep+1+(2*imageMax+1)**3):27*base):base);
 if(!Number.isFinite(scan)||scan>2000000)throw Error("Polyhedron periodic search budget exceeded");
 return {...pqvPolyDefaultConfig(),enabled:true,centerElements,ligandElements,cutoff,opacity,usePeriodic,selectedOnly,groupFilter,showFaces:$("a4PolyFaces").checked,showEdges:$("a4PolyEdges").checked,autoRebuildOnSelection:false};
}
// Bound the actual legacy ligand results before the O(n^4) support-face search.
window.pqvPolyFindLigands=function(...args){
 if(!polyBuilding)throw Error("Polyhedron build must be explicit");
 const a=polyLegacyFind.apply(this,args),n=a.length;polyCalls++;polyWork+=n*n*(n-1)*(n-2)/6;
 if(polyCalls>64||n>24||polyWork>2000000)throw Error("Polyhedron hull budget exceeded (24 ligands per center); no truncation");
 return a;
};
// Legacy hidden controls and Scene replay cannot trigger an unbounded automatic build.
window.buildPolyhedraMeshes=function(){if(!polyBuilding){if(polyStamp)polyClear("Rebuild polyhedra explicitly");return;}return polyLegacyBuild();};
window.drawPolyhedraMeshes=function(...args){
 if(!polyCurrent())return;
 const oldVAO=polyGL.getParameter(polyGL.VERTEX_ARRAY_BINDING),oldBuffer=polyGL.getParameter(polyGL.ARRAY_BUFFER_BINDING),oldProgram=polyGL.getParameter(polyGL.CURRENT_PROGRAM);
 try{polyGL.bindVertexArray(polyVAO);polyLegacyDraw.apply(this,args);}
 finally{polyGL.bindVertexArray(oldVAO);polyGL.bindBuffer(polyGL.ARRAY_BUFFER,oldBuffer);polyGL.useProgram(oldProgram);}
};
$("a4PolyBuild").onclick=guarded(()=>{
 const cfg=polyConfig();polyClear("Building polyhedra",false);const P=pqvPolyEnsureState();P.config=cfg;st().config.polyhedra=cfg;
 try{polyWork=polyCalls=0;polyBuilding=true;window.buildPolyhedraMeshes();polyBuilding=false;
  const Q=pqvPolyEnsureState();if(!Q.meshes.length){polyClear("No nondegenerate polyhedra found");return;}
  polyVAO=polyGL.createVertexArray();if(!polyVAO||polyBuffers.some(k=>!Q[k]))throw Error("Polyhedron GPU allocation failed");
  polyStamp=polyKey();polyOutput(Q.meshes.length+" polyhedra · "+Q.faceCount/3+" triangles");
  $("a4PolyStats").textContent=Q.meshes.map(m=>{const s=m.stats;return (m.centerAtomIndex+1)+" "+m.centerSymbol+" ["+m.centerSelKey+"] CN="+s.coordinationNumber+"; V="+s.volume.toFixed(6)+" Å³; A="+s.area.toFixed(6)+" Å²; mean d="+s.meanBondLength.toFixed(6)+" Å; distortion="+s.distortionIndex.toFixed(6)+"; angles "+s.angleCount+" / mean "+s.angleMean.toFixed(4)+"° / min "+s.angleMin.toFixed(4)+"° / max "+s.angleMax.toFixed(4)+"° / SD "+s.angleStd.toFixed(4)+"°";}).join(String.fromCharCode(10));
 }catch(e){polyClear("Build rejected: "+e.message);throw e;}finally{polyBuilding=false;}
});
$("a4PolySettings").onclick=guarded(()=>{const q=checkedPolySettings({centerElements:polySymbols("a4PolyCenters"),ligandElements:polySymbols("a4PolyLigands"),cutoff:Number($("a4PolyCutoff").value),opacity:Number($("a4PolyOpacity").value),groupFilter:$("a4PolyGroup").value||"all",usePeriodic:$("a4PolyPeriodic").checked,selectedOnly:$("a4PolySelected").checked,showFaces:$("a4PolyFaces").checked,showEdges:$("a4PolyEdges").checked});if(fieldDomain&&q.usePeriodic)throw Error("Confirmed crystal cell required");pushHistorySnapshot(snapshotState());restorePolySettings(q);revision++;status("Polyhedron settings applied; build explicitly");});
$("a4PolyClear").onclick=()=>polyClear();
for(const id of ["a4PolyCenters","a4PolyLigands","a4PolyCutoff","a4PolyPeriodic","a4PolySelected","a4PolyGroup","a4PolyFaces","a4PolyEdges","a4PolyOpacity"])$(id).onchange=()=>{if(polyStamp)polyClear("Settings changed; rebuild polyhedra");};
$("a4PolyOBJ").onclick=()=>{if(!busy&&polyCurrent())core.exportPolyhedraOBJ();};
$("a4PolyCSV").onclick=()=>{if(!busy&&polyCurrent())core.exportPolyhedraStatsCSV();};
window.addEventListener("pagehide",()=>polyClear("Disposed",false),{once:true});
cv.addEventListener("webglcontextlost",()=>polyClear("WebGL context lost; rebuild after recovery",false));

// Explicit pivot modes and a bounded, adapter-owned subset of the legacy keymap.
const pivotPanel=document.createElement("details");pivotPanel.id="a4PivotPanel";
pivotPanel.innerHTML='<summary>Pivot / rotation centre</summary><div class="a4row"><label>Pivot mode <select id="a4PivotMode"></select></label><label>Custom pivot Å <input id="a4PivotPoint" size="18"></label><button id="a4PivotApply">Apply pivot</button><button id="a4PivotFromSelection">Custom from selection centre</button><button id="a4PivotGrab">Move pivot (P)</button><label><input id="a4PivotMarker" type="checkbox"> Show pivot marker</label><output id="a4PivotResult"></output></div><p>Selection modes use displayed positions; rotation edits base atoms. For a periodic image, select its base atom before rotating.</p>';
panel.insertBefore(pivotPanel,$("a4Status"));
$("a4PivotMode").replaceChildren(...Array.from($("pivotMode").options,o=>o.cloneNode(true)));
function validatePivot(mode){
 if(!Array.from($("pivotMode").options).some(o=>o.value===mode))throw Error("Invalid pivot mode");
 if(["median","bbox","active"].includes(mode)&&!core.selectedDisplayAtoms().length)throw Error("Select atoms for this pivot mode");
 if(["median","bbox","active"].includes(mode)&&core.selectedDisplayAtoms().some(a=>a.rep.some(n=>n!==0)))throw Error("Use base-cell selection for rotation pivot");
}
function refreshPivot(){
 if(!pivotPanel.open)return;
 const S=st(),mode=S.config.pivotMode;$("a4PivotMarker").checked=S.config.showPivotMarker!==false;$("a4PivotMode").value=mode;$("a4PivotPoint").value=S.manualPivot.join(" ");
 try{validatePivot(mode);$("a4PivotResult").textContent="Pivot (Å): "+transformPivotPoint().map(v=>v.toFixed(6)).join(", ");}catch(e){$("a4PivotResult").textContent=e.message;}
}
pivotPanel.addEventListener("toggle",refreshPivot);
function applyPivot(mode,point){
 validatePivot(mode);if(mode==="custom"&&!vec(point))throw Error("Invalid custom pivot");
 pushHistorySnapshot(snapshotState());const S=st();S.activePivotKey=null;S.config.pivotMode=mode;if(mode==="custom")S.manualPivot=point.slice();writeControls();updatePivotMarker();revision++;status("Pivot updated");
}
$("a4PivotApply").onclick=guarded(()=>applyPivot($("a4PivotMode").value,$("a4PivotMode").value==="custom"?trip("a4PivotPoint"):null));
$("a4PivotFromSelection").onclick=guarded(()=>{validatePivot("median");applyPivot("custom",core.selectionCentroid());});
const keyActions=["undo","redo","delete","fit","viewX","viewNegX","viewY","viewNegY","viewZ","viewNegZ","viewA","viewNegA","viewB","viewNegB","viewC","viewNegC","projection","selectRect","toggleAtoms","grab","rotate","duplicate","add","replace","exportOrPivot"];
const keyDefaults=Object.fromEntries(keyActions.map(k=>[k,k==="add"?"Alt+A":DEFAULT_KEYMAP[k]]));
function checkedKeymap(raw){
 if(raw==null)return {...keyDefaults};
 if(typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid keymap");
 const result={},seen=new Set();
 for(const k of keyActions){const v=k==="add"&&raw[k]==="Shift+A"&&(raw.viewNegA??"Shift+A")==="Shift+A"?keyDefaults.add:Object.hasOwn(raw,k)?raw[k]:keyDefaults[k];if(typeof v!=="string"||v.length>40)throw Error("Invalid shortcut: "+k);
  const n=normalizeShortcutString(v);
  if(n&&!/^(?:(?:Ctrl|Alt|Shift|Meta)\+)*(?:[A-Z0-9]|Delete|Backspace|Space|F[1-9]|F1[0-2])$/.test(n))throw Error("Unsupported shortcut: "+v);
  if(n&&seen.has(n))throw Error("Duplicate shortcut: "+n);if(n)seen.add(n);result[k]=n;
 }
 return result;
}
const keyPanel=document.createElement("details");keyPanel.id="a4KeyPanel";keyPanel.innerHTML='<summary>Keyboard / mouse controls</summary><p>Click the plot to focus shortcuts. Editing text, selects and other controls retain native keyboard behavior. G/R/Shift+D: move/rotate/duplicate then move; axis, numeric input, Enter or left click to commit, Escape or right click to cancel. Alt+A adds at pivot; Shift+R replaces selected elements. Type element then Enter, Escape cancels. P moves the pivot. Shift+A remains negative-a view.</p><div class="a4row"><label>Mouse preset <select id="a4MousePreset"><option value="blender">Blender-like</option><option value="legacy">Legacy PQViewer</option></select></label><button id="a4MouseApply">Apply mouse preset</button></div><div id="a4KeyFields" class="a4row"></div><div class="a4row"><button id="a4KeysApply">Apply shortcuts</button><button id="a4KeysReset">Reset shortcuts</button><button id="a4KeysExport">Export keymap</button><label>Import keymap <input id="a4KeysImport" type="file" accept=".json,application/json"></label></div>';
panel.insertBefore(keyPanel,$("a4Status"));
for(const k of keyActions){const l=document.createElement("label"),input=document.createElement("input");l.textContent=k+" ";input.id="a4Key_"+k;input.size=12;input.maxLength=40;l.append(input);$("a4KeyFields").append(l);}
let keySyncSignature=null;
function refreshKeys(force=false){const m=checkedKeymap(st().config.keymap),mouse=st().config.mousePreset,sig=JSON.stringify([m,mouse]);if(!force&&sig===keySyncSignature)return;keySyncSignature=sig;for(const k of keyActions)$("a4Key_"+k).value=m[k];$("a4MousePreset").value=mouse;}
// Reuse the fixed legacy element catalog; selecting a tile is not a structure edit.
const periodic=document.createElement("dialog");periodic.id="a4Periodic";periodic.style.cssText="max-width:95vw;max-height:80vh;overflow:auto";
const periodicTitle=document.createElement("h3"),periodicGrid=document.createElement("div"),periodicClose=document.createElement("button");periodicTitle.textContent="Select element";periodicGrid.className="periodicGrid";periodicGrid.style.cssText="display:grid;grid-template-columns:repeat(18,minmax(30px,1fr));gap:3px";periodicClose.textContent="Close";periodicClose.onclick=()=>periodic.close();periodic.append(periodicTitle,periodicGrid,periodicClose);panel.append(periodic);
let periodicTarget=null;
for(const el of PERIODIC_TABLE){const b=document.createElement("button");b.type="button";b.textContent=el.s;b.title=el.z+" "+el.n;b.dataset.element=el.s;b.style.gridColumn=String(el.g);b.style.gridRow=String(el.p);b.disabled=!knownElement(el.s);b.onclick=()=>{if(editBlock(true)||!periodicTarget||!knownElement(el.s)){periodic.close();return;}periodicTarget.value=el.s;periodicTarget.dispatchEvent(new Event("change",{bubbles:true}));periodic.close();};periodicGrid.append(b);}
function chooseElement(input){if(!input||editBlock(true)||periodic.open||help.open)return;periodicTarget=input;periodicTitle.textContent="Select element · "+input.value;periodic.showModal();}
periodic.addEventListener("close",()=>{periodicTarget=null;});
function elementPicker(input){const button=document.createElement("button");button.type="button";button.textContent="Periodic table";button.id="pick_"+input.id;button.onclick=()=>chooseElement(input);input.after(button);}
elementPicker($("a4Element"));
const help=document.createElement("dialog");help.id="a4ShortcutHelp";const helpTitle=document.createElement("h3"),helpList=document.createElement("dl"),helpClose=document.createElement("button");helpTitle.textContent="Current shortcuts";helpClose.textContent="Close";helpClose.onclick=()=>help.close();help.append(helpTitle,helpList,helpClose);panel.append(help);
function showShortcutHelp(){if(fatalReason||modalEdit||help.open||periodic.open)return;const m=checkedKeymap(st().config.keymap);helpList.replaceChildren();for(const k of keyActions){const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=m[k]||"Unassigned";dd.textContent=k;helpList.append(dt,dd);}const n=document.createElement("p");n.textContent="R again: rotation rings; drag a ring, then Enter or Escape. Touch pivot marker: drag and release, cancel on interruption. ? opens this help.";helpList.append(n);help.showModal();}
// Shared, synchronous basic edits. Only the parent owns mutable scene and history.
const currentIds=()=>core.selectedBaseIndices().map(i=>ids[i]);
const geometryActions=new Set(["atom.add","atom.move","atom.rotate","atom.replace","atom.duplicate","atom.delete"]);
const controlActions=new Set(["view.fit","view.display","view.flags","atom.add","history.undo","history.redo"]);
const selectionActions=new Set(["atom.select","atom.setStyle","atom.move","atom.rotate","atom.replace","atom.duplicate","atom.delete","history.undo","history.redo"]);
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(v,keys)=>record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const validColor=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
const validNum=(v,lo,hi)=>typeof v==="number"&&Number.isFinite(v)&&v>=lo&&v<=hi;
function checkBasic(action,a,remote){
 const S=st(),check=(keys)=>{if(!exact(a,keys))throw Error("Invalid command arguments");},atomList=()=>{
  if(!Array.isArray(a.atomIds)||!a.atomIds.length||a.atomIds.length>(remote?64:maxAtoms)||new Set(a.atomIds).size!==a.atomIds.length||a.atomIds.some(id=>typeof id!=="string"||id.length>100||!ids.includes(id)))throw Error("Invalid atom IDs");
  if(action==="atom.select"){if(a.atomIds.some(id=>!displayedAtomForBase(ids.indexOf(id))))throw Error("Select visible base atoms");}
  else if(JSON.stringify(a.atomIds)!==JSON.stringify(currentIds()))throw Error("Selection changed");
 };
 switch(action){
 case "view.fit":case "history.undo":case "history.redo":check([]);break;
 case "view.flags":if(!record(a)||!Object.keys(a).length||Object.keys(a).some(k=>!["showAtomLabels","showBonds"].includes(k)||typeof a[k]!=="boolean")||remote&&!exact(a,["showAtomLabels","showBonds"]))throw Error("Invalid display flags");break;
 case "view.display":check(remote?["projectionMode","plotBg"]:["projectionMode","plotBg","labelFontSize","atomScale","bondStyle"]);if(!["orthographic","perspective"].includes(a.projectionMode)||!validColor(a.plotBg)||!remote&&(!validNum(a.labelFontSize,6,100)||!validNum(a.atomScale,.01,10)||!Array.from($("bondStyle").options).some(o=>o.value===a.bondStyle)))throw Error("Invalid display settings");break;
 case "atom.select":case "atom.delete":check(["atomIds"]);atomList();break;
 case "atom.setStyle":check(["atomId","color","radius","opacity","visible"]);if(typeof a.atomId!=="string"||!ids.includes(a.atomId)||remote&&!currentIds().includes(a.atomId)||!validColor(a.color)||!validNum(a.radius,Number.MIN_VALUE,100)||!validNum(a.opacity,0,1)||typeof a.visible!=="boolean")throw Error("Invalid atom style");break;
 case "atom.add":check(["symbol","position"]);if(!knownElement(a.symbol)||!vec(a.position))throw Error("Invalid atom position or element");capacity(S.atoms.length+1);break;
 case "atom.move":case "atom.duplicate":check(["atomIds","delta"]);atomList();if(!vec(a.delta))throw Error("Invalid displacement");if(action==="atom.duplicate")capacity(S.atoms.length+a.atomIds.length);break;
 case "atom.replace":check(["atomIds","symbol"]);atomList();if(!knownElement(a.symbol))throw Error("Unsupported element");break;
 case "atom.rotate":check(["atomIds","axis","angle"]);atomList();if(!["x","y","z","a","b","c"].includes(a.axis)||!Number.isFinite(a.angle)||remote&&Math.abs(a.angle)>1e6)throw Error("Invalid rotation");validatePivot(S.config.pivotMode);if(core.selectedDisplayAtoms().some(v=>v.rep.some(n=>n!==0)))throw Error("Use base-cell selection for rotation");break;
 default:throw Error("Unsupported command");
 }
 if(action.startsWith("history.")){
  const stack=action==="history.undo"?S.undoStack:S.redoStack;if(!stack.length)throw Error("History stack is empty");
  if(fieldDomain){const geometry=x=>JSON.stringify([x.pqFieldDomain,x.pqStableIds,x.cell,x.origin,x.atoms.map(v=>[v.symbol,v.position])]);if(geometry(stack[stack.length-1])!==geometry(snapshotState()))throw Error("Detach field before editing structure");}
 }
}
function localBasic(action,args){return ()=>{try{basicEdit(action,args(),false);status("Updated");}catch(e){status(e.message);refresh();}};}
function basicEdit(action,a,remote){
 const simple=["view.fit","view.flags","atom.select"].includes(action),block=remote?panelBlock(geometryActions.has(action)):simple?"":editBlock(geometryActions.has(action));
 if(block)throw Error(block);checkBasic(action,a,remote);
 const S=st(),before=snapshotState(),u=S.undoStack.slice(),r=S.redoStack.slice(),rev=revision,pivotKey=S.activePivotKey;
 const legacyInputs=["builderSymbol","dupDx","dupDy","dupDz","rotateAxis","rotateAngleDeg"].map(id=>[$(id),$(id).value]);
 try{
  switch(action){
  case "view.fit":core.requestFit();break;
  case "view.flags":Object.assign(S.config,a);writeControls();core.requestRebuild();break;
  case "view.display":Object.assign(S.config,a);writeControls();core.requestRebuild();break;
  case "atom.select":core.selectBaseAtoms(a.atomIds.map(id=>ids.indexOf(id)));break;
  case "atom.setStyle":Object.assign(S.atoms[ids.indexOf(a.atomId)],{customColor:a.color,customRadius:a.radius,opacity:a.opacity,visible:a.visible});core.requestRebuild();break;
  case "atom.add":{const old=S.manualPivot.slice(),mode=S.config.pivotMode;$("builderSymbol").value=a.symbol;S.manualPivot=a.position.slice();S.config.pivotMode="custom";addAtomAtPivot();ids.push(newId());S.manualPivot=old;S.config.pivotMode=mode;writeControls();break;}
  case "atom.move":a.delta.forEach((x,i)=>$(["dupDx","dupDy","dupDz"][i]).value=x);moveSelectedByVector();break;
  case "atom.duplicate":{const indices=selected(),start=S.atoms.length,metadata=indices.map(i=>siteMetadata(S.atoms[i]));duplicateSelectedByDelta(a.delta);for(let i=0;i<indices.length;i++){Object.assign(S.atoms[start+i],metadata[i]);ids.push(newId());}break;}
  case "atom.replace":{const indices=selected();$("builderSymbol").value=a.symbol;changeSelectedElement();for(const i of indices){const v=S.atoms[i];if(v.openmxElement!==v.symbol){delete v.openmxSpecies;delete v.openmxElement;}}break;}
  case "atom.rotate":if(S.config.pivotMode==="active")S.activePivotKey=null;$("rotateAxis").value=a.axis;$("rotateAngleDeg").value=a.angle;rotateSelectedByInput();writeControls();break;
  case "atom.delete":{const removed=new Set(selected());deleteSelectedAtoms();ids=ids.filter((_,i)=>!removed.has(i));break;}
  case "history.undo":undo();break;
  case "history.redo":redo();break;
  }
  if(fatalReason||core.getGL().isContextLost()||S.atoms.some(v=>!vec(v.position)||!knownElement(v.symbol))||ids.length!==S.atoms.length||new Set(ids).size!==ids.length)throw Error("Invalid resulting scene");
  capacity(S.atoms.length);
  if(!simple){if(!action.startsWith("history.")){S.undoStack=u.slice();S.redoStack=r.slice();pushHistorySnapshot(before);}revision++;}
  core.requestRender();refresh();
 }catch(e){
  try{S.config=structuredClone(before.config);restoreState(before);S.atoms=structuredClone(before.atoms);S.activePivotKey=pivotKey;S.undoStack=u.slice();S.redoStack=r.slice();revision=rev;for(const [el,v] of legacyInputs)el.value=v;writeControls();updatePlotQuickButtons();core.requestRebuild();core.requestRender();refresh();if(fatalReason||core.getGL().isContextLost())throw Error("Renderer unavailable");}
  catch(restoreError){failClosed("Basic edit rollback failed: "+restoreError.message);}
  throw e;
 }
}
// Separate windows send only fixed typed requests; no DOM or event forwarding.
const panelSessions=new Map();let panelEpoch=0,panelSignature=null,historySerial=0;const historyIds=new WeakMap();
function historyKey(stack){const top=stack[stack.length-1];if(!top)return 0;if(!historyIds.has(top))historyIds.set(top,++historySerial);return historyIds.get(top);}
function panelBlock(geometry=false){
 const reason=editBlock(geometry);if(reason)return reason;
 if(document.body.inert||panel.inert||panel.querySelector("dialog[open]")||mdObjects?.saveBusy()||st().grab||st().rotate||st().pivotGrab||analysis?.diagnostics()?.busy)return "Finish or cancel the active operation first";
 if(mdObjects?.ownsPlot())return "Objects own the plot";
 if(window.parent!==window){try{const f=window.parent.pqviewerPanelBlocked;if(typeof f!=="function")return "Workspace not ready";const v=f();if(v)return v;}catch{return "Workspace unavailable";}}
 return "";
}
function panelCurrent(){
 const q=snapshot(),S=st(),block=panelBlock(),geometryBlock=panelBlock(true),pivot=transformPivotPoint();
 const signature=JSON.stringify([q,S.config,S.selectedAtoms,S.primarySelection,S.activePivotKey,pivot,block,geometryBlock,S.undoStack.length,historyKey(S.undoStack),S.redoStack.length,historyKey(S.redoStack)]);
 if(signature!==panelSignature){panelSignature=signature;panelEpoch++;}
 return {q,S,block,geometryBlock,pivot,epoch:panelEpoch};
}
function sendPanel(s,type,fields={}){if(panelSessions.get(s.kind)===s&&!s.win.closed){try{const m={type,token:s.token,kind:s.kind,seq:++s.seq,...fields};if(s.transport)s.transport.post(m);else s.win.postMessage(m,location.origin);}catch{clearInterval(s.timer);panelSessions.delete(s.kind);s.transport?.close();}}}
function closePanel(s){sendPanel(s,"panel-close");clearInterval(s.timer);panelSessions.delete(s.kind);if(s.transport)s.transport.close();else if(!s.win.closed)s.win.close();}
function updatePanel(s,force=false){
 if(s.win.closed){clearInterval(s.timer);panelSessions.delete(s.kind);return;}
 if(!s.ready||!force&&!s.live)return;
 try{requireCommitted();if(document.body.inert||window.parent!==window&&window.parent.pqviewerPanelBlocked?.())throw Error("Workspace transaction or field request pending");const {q,S,block,geometryBlock,pivot,epoch}=panelCurrent(),base={protocol:1,structureId:q.id,revision:q.revision,stateEpoch:epoch,source:q.source,block,geometryBlock,canUndo:!!S.undoStack.length,canRedo:!!S.redoStack.length,atomCount:q.atoms.length};
  let data;if(s.kind==="selection"){
   s.page=Math.min(s.page,Math.max(0,Math.ceil(q.atoms.length/64)-1));const shown=q.atoms.slice(s.page*64,s.page*64+64);
   data={...base,page:s.page,pages:Math.max(1,Math.ceil(q.atoms.length/64)),pageAtoms:shown.map((a,i)=>({id:a.id,symbol:a.symbol,index:s.page*64+i+1,visible:!!displayedAtomForBase(s.page*64+i)})),selected:q.selectedIds.slice(0,64).map(id=>{const i=ids.indexOf(id),a=q.atoms[i];return {...a,displayColor:atomVisualHex(S.atoms[i]),displayRadius:atomDisplayRadius(S.atoms[i])};}),selectedCount:q.selectedIds.length,displayLimit:64};
  }else data={...base,cell:q.cell,origin:q.origin,projection:S.config.projectionMode,background:S.config.plotBg,pivotMode:S.config.pivotMode,pivot,labels:S.config.labelMode,showAtomLabels:S.config.showAtomLabels,bonds:S.config.showBonds,shortcuts:checkedKeymap(S.config.keymap)};
  const value=JSON.stringify(data,null,2);if(value.length>65536)throw Error("Panel summary exceeds budget");if(force||value!==s.last){s.last=value;sendPanel(s,"panel-data",{text:value});}
 }catch(e){const msg=String(e.message).slice(0,300);if(force||msg!==s.last){s.last=msg;sendPanel(s,"panel-error",{message:msg});}}
}
function receivePanelCommand(s,m){
 if(!Number.isSafeInteger(m.requestId)||m.requestId<1)return;
 const ack=(code,message="")=>{sendPanel(s,"panel-ack",{requestId:m.requestId,code,message:String(message).slice(0,300)});updatePanel(s,true);};
 if(m.requestId!==s.lastRequest+1){ack("STALE_STATE","Repeated or out-of-order request");return;}
 s.lastRequest=m.requestId;
 if(!exact(m,["type","protocol","kind","token","requestId","expected","action","args"])||m.protocol!==1||typeof m.action!=="string"||!(s.kind==="control"?controlActions:selectionActions).has(m.action)||!exact(m.expected,["structureId","revision","stateEpoch"])||typeof m.expected.structureId!=="string"||!Number.isSafeInteger(m.expected.revision)||!Number.isSafeInteger(m.expected.stateEpoch)){ack("INVALID_ARGUMENT","Unsupported command or envelope");return;}
 try{
  const block=panelBlock(geometryActions.has(m.action));
  if(block){ack(fatalReason||core.getGL().isContextLost()||/unavailable/i.test(block)?"UNAVAILABLE":/MD|Detach field|Objects own/.test(block)?"OWNER_BLOCKED":"BUSY",block);return;}
  const {q,epoch}=panelCurrent();if(m.expected.structureId!==q.id||m.expected.revision!==q.revision||m.expected.stateEpoch!==epoch){ack("STALE_STATE","Parent state changed; refresh and retry manually");return;}
  basicEdit(m.action,m.args,true);status("Popout: "+m.action+" committed");ack("COMMITTED");for(const other of panelSessions.values())if(other!==s)updatePanel(other);
 }catch(e){ack(fatalReason?"UNAVAILABLE":"INVALID_ARGUMENT",e.message);}
}
function receivePanelMessage(s,m){if(!s||panelSessions.get(s.kind)!==s||m?.token!==s.token||m.kind!==s.kind)return;
 if(m.type==="panel-closed"){clearInterval(s.timer);panelSessions.delete(s.kind);}
 else if(m.type==="panel-ready"&&!s.ready){s.ready=true;updatePanel(s,true);}
 else if(s.ready&&m.type==="panel-refresh")updatePanel(s,true);
 else if(s.ready&&m.type==="panel-live"){s.live=true;updatePanel(s,true);}
 else if(s.ready&&m.type==="panel-manual")s.live=false;
 else if(s.ready&&s.kind==="selection"&&m.type==="panel-page"&&Number.isSafeInteger(m.page)&&m.page>=0&&m.page<Math.ceil(maxAtoms/64)){s.page=m.page;updatePanel(s,true);}
 else if(s.ready&&m.type==="panel-command")receivePanelCommand(s,m);
}
window.addEventListener("message",e=>{const m=e.data,s=panelSessions.get(m?.kind);if(!s||s.transport||e.origin!==location.origin||e.source!==s.win)return;receivePanelMessage(s,m);});
function openPanel(kind,hostOpen=null){try{requireCommitted();if(!["control","selection"].includes(kind))throw Error("Unsupported panel");if(window.parent!==window&&typeof hostOpen!=="function")throw Error("Use the workspace popout button");const old=panelSessions.get(kind);if(old&&!old.win.closed){old.win.focus();return;}if(old)closePanel(old);
 const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join(""),url=new URL("../plot2d/index.html",new URL("../",location.href));url.hash="panelPopout="+token+"&kind="+kind;let s;const transport=window.parent!==window?hostOpen(kind,token,m=>{if(s)receivePanelMessage(s,structuredClone(m));}):null,win=transport?.win??(window.parent===window?window.open(url.href,"_blank","popup,width=650,height=760"):null);if(!win)throw Error("Popup blocked by browser");s={kind,token,win,transport,seq:0,lastRequest:0,page:0,ready:false,live:true,last:null,started:performance.now()};panelSessions.set(kind,s);s.timer=setInterval(()=>{if(!s.ready&&performance.now()-s.started>5000){closePanel(s);return;}if(fatalReason){sendPanel(s,"panel-error",{message:fatalReason});closePanel(s);return;}updatePanel(s);},350);
 }catch(e){status(e.message);return false;}return true;}
if(window.parent===window)for(const kind of ["control","selection"]){const b=document.createElement("button");b.type="button";b.id="a4Popout_"+kind;b.textContent=kind==="control"?"Control popout":"Selection popout";b.onclick=()=>openPanel(kind);$("a4Png").after(b);}
window.addEventListener("pagehide",()=>{for(const s of panelSessions.values())closePanel(s);},{once:true});
const helpButton=document.createElement("button");helpButton.id="a4Help";helpButton.textContent="Shortcut help (?)";helpButton.onclick=showShortcutHelp;keyPanel.append(helpButton);
const ringButton=document.createElement("button");ringButton.id="a4RotateGizmo";ringButton.textContent="Rotate rings";ringButton.onclick=()=>{try{startModal("rotate");if(modalEdit&&st().rotate&&!st().rotate.showGizmo)toggleRotateGizmo();}catch(e){status(e.message);}};$("a4Rotate").after(ringButton);

refreshKeys(true);keyPanel.addEventListener("toggle",()=>{if(keyPanel.open)try{refreshKeys();}catch(e){status(e.message);}});
function applyKeys(m){const k=checkedKeymap(m);if(JSON.stringify(k)!==JSON.stringify(checkedKeymap(st().config.keymap))){pushHistorySnapshot(snapshotState());st().config.keymap={...st().config.keymap,...k};writeControls();revision++;}refreshKeys(true);status("Shortcuts updated");}
$("a4KeysApply").onclick=guarded(()=>applyKeys(Object.fromEntries(keyActions.map(k=>[k,$("a4Key_"+k).value]))));
$("a4KeysReset").onclick=guarded(()=>applyKeys(keyDefaults));
$("a4MouseApply").onclick=guarded(()=>{const v=$("a4MousePreset").value;if(!["blender","legacy"].includes(v))throw Error("Invalid mouse preset");pushHistorySnapshot(snapshotState());st().config.mousePreset=v;writeControls();revision++;status("Mouse preset updated");});
$("a4KeysExport").onclick=()=>{try{requireCommitted();downloadBlob("keymap_config.json",new Blob([JSON.stringify({version:1,keymap:checkedKeymap(st().config.keymap)},null,2)],{type:"application/json"}));}catch(e){status(e.message);}};
$("a4KeysImport").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f||!allowEdit(false))return;const rev=revision;try{const {readHashedFile,validateJSONTree}=await import("../src/core/input-validation.js");const {text}=await readHashedFile(f,16384),d=validateJSONTree(JSON.parse(text));if(d.version!==1||!d.keymap||Object.keys(d.keymap).some(k=>!keyActions.includes(k)&&k!=="help"))throw Error("Invalid keymap version or action");if(revision!==rev||editBlock(false))throw Error("Stale keymap import");applyKeys(d.keymap);refresh();}catch(err){status(err.message);}};
$("a4PivotGrab").onclick=()=>{try{startModal("pivot");}catch(e){status(e.message);}};
$("a4PivotMarker").onchange=guarded(()=>{pushHistorySnapshot(snapshotState());st().config.showPivotMarker=$("a4PivotMarker").checked;writeControls();updatePivotMarker();revision++;});
cv.tabIndex=0;cv.addEventListener("pointerdown",()=>cv.focus({preventScroll:true}));
function closeModal(commit){
 const tx=modalEdit;if(!tx)return;const S=st();let success=false,failure=null;
 try{
  if(commit&&(fatalReason||core.getGL().isContextLost()||!S.atoms.every(a=>vec(a.position))||ids.length!==S.atoms.length||new Set(ids).size!==ids.length||docId!==tx.doc||revision!==tx.revision))throw Error("Invalid or stale edit");
  if(commit&&tx.kind==="element"){
 const sym=tx.buffer[0]?.toUpperCase()+tx.buffer.slice(1).toLowerCase();if(!knownElement(sym))throw Error("Unsupported element");
 $("builderSymbol").value=sym;
 if(tx.action==="add"){capacity(S.atoms.length+1);const mode=S.config.pivotMode,old=S.manualPivot.slice();S.config.pivotMode="custom";S.manualPivot=tx.point.slice();addAtomAtPivot();ids.push(newId());S.config.pivotMode=mode;S.manualPivot=old;}
 else{const indices=selected();changeSelectedElement();for(const i of indices){const a=S.atoms[i];if(a.openmxElement!==a.symbol){delete a.openmxSpecies;delete a.openmxElement;}}}
 }
 if(S.pivotGrab){if(!vec(S.manualPivot))throw Error("Invalid pivot");(commit?finishPivotGrab:cancelPivotGrab)();}
 if(S.grab)(commit?finishGrab:cancelGrab)();if(S.rotate)(commit?finishRotate:cancelRotate)();
  S.undoStack=tx.undo.slice();S.redoStack=tx.redo.slice();
  if(commit){pushHistorySnapshot(tx.before);revision++;success=true;}
  else{restoreState(tx.before);S.pivotSelected=false;}
 }catch(e){failure=e.message;S.grab=null;S.rotate=null;S.pivotGrab=null;S.config=structuredClone(tx.before.config);restoreState(tx.before);S.undoStack=tx.undo.slice();S.redoStack=tx.redo.slice();status(e.message);}
 finally{modalEdit=null;panel.inert=tx.inert;S.grab=null;S.rotate=null;S.pivotGrab=null;endRotateGizmoDrag();S.rotateGizmoHot=null;drawRotateGizmoOverlay();S.config.interactionMode=tx.before.config.interactionMode;writeControls();setGrabStatus();updateModeButtons();core.requestRebuild();refresh();core.requestRender();status(failure??(success?"Edit committed":"Edit canceled"));}
}
function startModal(kind){
 if(modalEdit)return;
 if(!allowEdit(true)||mdObjects?.ownsPlot())return;
 if(!["add","pivot"].includes(kind))selected();if(!["replace","add","pivot"].includes(kind))validatePivot(st().config.pivotMode);if(kind!=="pivot"&&core.selectedDisplayAtoms().some(a=>a.rep.some(n=>n!==0)))throw Error("Use base-cell selection for editing");
 if(kind==="add")capacity(st().atoms.length+1);
 const S=st(),before=snapshotState(),r=cv.getBoundingClientRect(),x=S.lastMouse.x||r.left+r.width/2,y=S.lastMouse.y||r.top+r.height/2;
 modalEdit={before,undo:S.undoStack.slice(),redo:S.redoStack.slice(),doc:docId,revision,inert:panel.inert,kind:["add","replace"].includes(kind)?"element":kind,action:kind,buffer:""};panel.inert=true;
 try{
  if(kind==="add"||kind==="replace"){if(kind==="add"){modalEdit.point=(transformPivotPoint()||S.camera.target).slice();if(!vec(modalEdit.point))throw Error("Invalid pivot");}cv.focus({preventScroll:true});status("Type element, Enter to commit, Escape to cancel");return;}
 if(kind==="pivot"){startPivotGrab(x,y);cv.focus({preventScroll:true});status("Move pivot: axis / number, Enter or Escape");return;}
 if(kind==="duplicate"){const a=selected(),n=S.atoms.length,meta=a.map(i=>siteMetadata(S.atoms[i]));capacity(n+a.length);duplicateSelectedByDelta([0,0,0]);for(let i=0;i<a.length;i++){Object.assign(S.atoms[n+i],meta[i]);ids.push(newId());}}
  if(!(kind==="rotate"?startRotate(x,y):startGrab(x,y)))throw Error("Could not start edit");
  cv.focus({preventScroll:true});status("Editing: axis / number, Enter to commit, Escape to cancel");
 }catch(e){closeModal(false);throw e;}
}
function modalKey(e){
 const S=st(),k=e.key.toLowerCase();e.preventDefault();
 if(k==="escape"||k==="enter"){closeModal(k==="enter");return;}
 if(S.rotate&&eventShortcut(e)===checkedKeymap(S.config.keymap).rotate){toggleRotateGizmo();status("Rotate ring: drag a ring, Enter to commit, Escape to cancel");return;}
 if(modalEdit.kind==="element"){if(!e.ctrlKey&&!e.altKey&&!e.metaKey){if(k==="backspace")modalEdit.buffer=modalEdit.buffer.slice(0,-1);else if(/^[a-z]$/.test(k)&&modalEdit.buffer.length<2)modalEdit.buffer+=k;status("Element: "+modalEdit.buffer+" · Enter or Escape");}return;}
 if(e.ctrlKey||e.altKey||e.metaKey||!["x","y","z","a","b","c","backspace","-","."].includes(k)&&!/^[0-9]$/.test(k))return;
 const op=S.grab||S.rotate||S.pivotGrab;if(!op){closeModal(false);return;}
 if(/^[0-9.-]$/.test(k)&&(op.numBuffer.length>=9||Math.abs(Number(op.numBuffer+k))>1e4))return;
 if(S.pivotGrab)handlePivotGrabKey(e);else if(S.grab)handleGrabKey(e);else handleRotateKey(e);
 if(!S.atoms.every(a=>vec(a.position))||!vec(S.manualPivot))closeModal(false);
}
window.addEventListener("mousedown",e=>{if(!modalEdit){if(e.button===0&&box.contains(e.target)&&pivotMarkerHit(e.clientX,e.clientY)){e.preventDefault();e.stopImmediatePropagation();st().lastMouse={x:e.clientX,y:e.clientY};try{startModal("pivot");}catch(err){status(err.message);}}return;}e.preventDefault();e.stopImmediatePropagation();if(box.contains(e.target)&&e.button===0&&st().rotate?.showGizmo){if(startRotateGizmoDrag(e))return;}if(box.contains(e.target)&&(e.button===0||e.button===2))closeModal(e.button===0);},true);
window.addEventListener("mousemove",e=>{if(!modalEdit)return;e.stopImmediatePropagation();if(!box.contains(e.target))return;const S=st();if((S.grab||S.rotate||S.pivotGrab)?.numBuffer)return;try{if(S.pivotGrab)updatePivotGrab(e.clientX,e.clientY);else if(S.grab)updateGrab(e.clientX,e.clientY);else if(S.rotateGizmoDrag)updateRotateGizmoDrag(e);else if(S.rotate)updateRotate(e.clientX,e.clientY);if(!S.atoms.every(a=>vec(a.position))||!vec(S.manualPivot))closeModal(false);}catch(err){closeModal(false);}},true);
window.addEventListener("mouseup",e=>{if(modalEdit&&st().rotateGizmoDrag){e.preventDefault();e.stopImmediatePropagation();endRotateGizmoDrag(e);}},true);
let pivotTouch=null;
function stopTouch(e){e.preventDefault();e.stopImmediatePropagation();}
window.addEventListener("touchstart",e=>{
 if(pivotTouch!==null){stopTouch(e);if(e.touches.length!==1){pivotTouch=null;closeModal(false);}return;}
 if(!e.target.closest?.("#pivotMarker")){if(modalEdit)stopTouch(e);return;}
 stopTouch(e);if(e.touches.length!==1||modalEdit)return;
 const t=e.touches[0];try{st().lastMouse={x:t.clientX,y:t.clientY};startModal("pivot");if(modalEdit&&st().pivotGrab){resetTouchPivotGrabAnchor(t.clientX,t.clientY);pivotTouch=t.identifier;}}catch(err){if(modalEdit)closeModal(false);status(err.message);}
},{capture:true,passive:false});
window.addEventListener("touchmove",e=>{if(!modalEdit&&pivotTouch===null)return;stopTouch(e);if(pivotTouch===null)return;const t=Array.from(e.touches).find(t=>t.identifier===pivotTouch);if(!t||e.touches.length!==1){pivotTouch=null;closeModal(false);return;}try{updatePivotGrab(t.clientX,t.clientY);if(!vec(st().manualPivot))throw Error("Invalid pivot");}catch(err){pivotTouch=null;closeModal(false);}}, {capture:true,passive:false});
for(const type of ["touchend","touchcancel"])window.addEventListener(type,e=>{if(!modalEdit&&pivotTouch===null)return;stopTouch(e);if(pivotTouch!==null){pivotTouch=null;closeModal(type==="touchend"&&!e.touches.length);}}, {capture:true,passive:false});
for(const type of ["pointerdown","pointerup"])window.addEventListener(type,e=>{if(modalEdit)e.stopImmediatePropagation();},{capture:true});
window.addEventListener("pointercancel",()=>{if(pivotTouch!==null){pivotTouch=null;closeModal(false);}},true);
window.addEventListener("blur",()=>{pivotTouch=null;if(modalEdit)closeModal(false);});
function adapterKey(e){
 // Never let the legacy global key listener bypass adapter identity and revision bookkeeping.
 e.stopImmediatePropagation();
 if(mdObjects?.dragActive()){if(e.key==="Escape"){e.preventDefault();mdObjects.cancelDrag();}return;}
 if(modalEdit){modalKey(e);return;}
 const t=e.target;if(panel.contains(t)||t?.isContentEditable||["INPUT","TEXTAREA","SELECT","BUTTON"].includes(t?.tagName)||!(t===cv||box.contains(t)))return;
 if(fatalReason||busy||mdObjects?.active()||mdObjects?.ownsPlot()||e.repeat)return;
 try{
  const S=st();if(e.key==="Escape"){e.preventDefault();if(S.config.interactionMode==="select"||S.boxSelect){S.pendingPick=null;S.boxSelect=null;hideSelectRect();S.config.interactionMode="navigate";writeControls();updateModeButtons();}else{clearSelection();S.activePivotKey=null;}refresh();core.requestRender();return;}
  if(e.key==="?"&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();showShortcutHelp();return;}
   const m=checkedKeymap(S.config.keymap),shortcut=eventShortcut(e),k=keyActions.find(a=>m[a]&&m[a]===shortcut);if(!k)return;
  e.preventDefault();
  if(["grab","rotate","duplicate","add","replace","exportOrPivot"].includes(k)){startModal(k==="exportOrPivot"?"pivot":k);return;}
  if(k==="undo"||k==="redo"||k==="delete"||k==="fit"){if(k==="delete"&&fieldDomain)throw Error("Detach field before editing structure");$({undo:"a4Undo",redo:"a4Redo",delete:"a4Delete",fit:"a4Fit"}[k]).click();if(keyPanel.open)refreshKeys();return;}
  if(k==="selectRect"){enterRectangleSelectionMode();return;}
  if(k==="toggleAtoms"){pushHistorySnapshot(snapshotState());S.config.showAtoms=!S.config.showAtoms;writeControls();revision++;core.requestRebuild();refresh();return;}
  // The legacy view handler consumes only these explicitly validated actions.
  if(k==="projection"){pushHistorySnapshot(snapshotState());S.config.projectionMode=S.config.projectionMode==="orthographic"?"perspective":"orthographic";writeControls();revision++;refresh();core.requestRender();return;}
  const axis=k.slice(-1).toLowerCase(),lattice="abc".includes(axis);if(lattice&&fieldDomain)throw Error("Sampling domain is not a confirmed cell");
  const d=lattice?core.v3norm(S.cell["abc".indexOf(axis)]):({x:[1,0,0],y:[0,1,0],z:[0,0,1]})[axis];setCameraView(core.v3scale(d,k.includes("Neg")?-1:1),axis==="x"||axis==="z"||axis==="c"?[0,1,0]:[0,0,1]);revision++;refresh();core.requestRender();
 }catch(err){status(err.message);}
}
const element=()=>{const v=$("a4Element").value.trim();if(!knownElement(v))throw Error("Unsupported element");return v;};
const capacity=n=>{const c=st().config;if(n*c.repX*c.repY*c.repZ>maxAtoms)throw Error("Atom/replica budget exceeded");};
$("a4Add").onclick=localBasic("atom.add",()=>({symbol:element(),position:trip("a4Vector")}));
$("a4Move").onclick=localBasic("atom.move",()=>({atomIds:currentIds(),delta:trip("a4Vector")}));
$("a4Duplicate").onclick=localBasic("atom.duplicate",()=>({atomIds:currentIds(),delta:trip("a4Vector")}));
$("a4Replace").onclick=localBasic("atom.replace",()=>({atomIds:currentIds(),symbol:element()}));
$("a4Rotate").onclick=localBasic("atom.rotate",()=>({atomIds:currentIds(),axis:$("a4Axis").value,angle:Number($("a4Angle").value)}));
$("a4Cell").onclick=run(()=>{const l=trip("a4Lengths"),a=trip("a4Angles"),o=trip("a4Origin");if(l.some(x=>x<=0)||a.some(x=>x<=0||x>=180))throw Error("Invalid cell");const cell=core.cellFromCifParams(...l,...a),det=core.v3dot(cell[0],core.v3cross(cell[1],cell[2]));if(!Number.isFinite(det)||Math.abs(det)<=1e-10*l.reduce((x,y)=>x*y,1))throw Error("Degenerate cell");[...o,...l,...a].forEach((v,i)=>$(["cellOx","cellOy","cellOz","cellA","cellB","cellC","cellAlpha","cellBeta","cellGamma"][i]).value=v);$("cellAtomMode").value=$("a4KeepFrac").checked?"frac":"cart";applyOrthogonalCell();fieldDomain=false;});
$("a4Wrap").onclick=run(()=>wrapAtomsIntoCell());
$("a4RepApply").onclick=run(()=>{const a=trip("a4Rep");if(a.some(x=>!Number.isInteger(x)||x<1||x>8)||a.reduce((x,y)=>x*y,1)*st().atoms.length>maxAtoms)throw Error("Replica budget exceeded");pushHistorySnapshot(snapshotState());a.forEach((x,i)=>st().config[["repX","repY","repZ"][i]]=x);writeControls();core.requestRebuild();});
$("a4ShowCell").onchange=run(()=>{st().config.showCell=$("a4ShowCell").checked;writeControls();core.requestRebuild();},false);
$("a4View").onclick=run(()=>{const h=trip("a4Direction"),A=st().cell,det=core.v3dot(A[0],core.v3cross(A[1],A[2]));if(Math.abs(det)<1e-12)throw Error("Degenerate cell");const B=$("a4DirectionType").value==="hkl"?[core.v3cross(A[1],A[2]),core.v3cross(A[2],A[0]),core.v3cross(A[0],A[1])].map(v=>core.v3scale(v,1/det)):A;const d=B.reduce((v,b,i)=>core.v3add(v,core.v3scale(b,h[i])),[0,0,0]);if(core.v3len(d)<1e-12)throw Error("Zero direction");st().camera.quat=core.qfromTo([0,0,-1],core.v3norm(d));});
$("a4LabelMode").onchange=run(()=>{const v=$("a4LabelMode").value;if(!Array.from($("labelMode").options).some(o=>o.value===v))throw Error("Unsupported label mode");st().config.labelMode=v;writeControls();core.requestRebuild();},false);
$("a4BondApply").onclick=run(()=>{const v=Number($("a4BondFactor").value);if(!Number.isFinite(v)||v<=0||v>10)throw Error("Invalid bond factor");st().config.bondFactor=v;writeControls();core.requestRebuild();},false);
$("a4DisplayApply").onclick=localBasic("view.display",()=>({projectionMode:$("a4Projection").value,plotBg:$("a4Background").value,labelFontSize:Number($("a4LabelSize").value),atomScale:Number($("a4AtomScale").value),bondStyle:$("a4BondStyle").value}));
function measure(angle){try{const idx=["a4Atom","a4Second",...(angle?["a4Third"]:[])].map(k=>Number($(k).value)),a=idx.map(i=>st().atoms[i]);if(new Set(idx).size!==idx.length||a.some(x=>!x))throw Error("Choose distinct atoms");if(angle&&(distAng(a[0],a[1])<1e-12||distAng(a[2],a[1])<1e-12))throw Error("Undefined angle");$("a4Measurement").textContent=angle?"Angle "+angleDeg(...a).toFixed(4)+"° (base atoms, vertex B)":"Distance "+distAng(...a).toFixed(6)+" Å (base atoms, no minimum image)";}catch(e){$("a4Measurement").textContent=e.message;}}
$("a4Measure").onclick=()=>measure(false);$("a4AngleMeasure").onclick=()=>measure(true);
function pair(){const a=Number($("a4Atom").value),b=Number($("a4Second").value);if(a===b||!st().atoms[a]||!st().atoms[b])throw Error("Choose two different atoms");core.selectBaseAtoms([a,b]);}
$("a4BondAdd").onclick=run(()=>{pair();addOrToggleManualBond();});$("a4BondRemove").onclick=run(()=>{pair();deleteBondForSelectedPair();});
$("a4Scale").onchange=()=>{st().config.pngScale=Number($("a4Scale").value);writeControls();};

for(const type of ["drop","dragover"])window.addEventListener(type,e=>{e.preventDefault();e.stopImmediatePropagation();},{capture:true});
window.addEventListener("keydown",adapterKey,{capture:true});
cv.addEventListener("mouseup",()=>requestAnimationFrame(refresh));
// Bind the legacy scientific module to the real lexical viewer state without dynamic code execution.
PQCA.InterfaceBuilder.adapter.getViewerState=()=>{const S=st();return {cell:structuredClone(S.cell),origin:S.origin.slice(),atoms:S.atoms.map(a=>({symbol:a.symbol,position:a.position.slice(),groupId:a.groupId}))};};
PQCA.InterfaceBuilder.adapter.applyStructure=(r,mode)=>{
 if(mode!=="replace")throw Error("Only explicit replace is supported");
 const S=st();pushHistorySnapshot(snapshotState());
 S.atoms=r.atoms.map(a=>({symbol:a.symbol,position:a.position.slice(),groupId:a.groupId}));
 S.cell=structuredClone(r.cell);S.origin=r.origin.slice();S.manualBonds=[];S.deletedBonds=[];S.selectedAtoms=[];S.primarySelection=null;
 S.atomGroups=r.groups.map(g=>({...g}));S.nextGroupId=Math.max(0,...S.atomGroups.map(g=>g.id))+1;
 writeCellControls();writeControls();core.requestRebuild();
};
async function readInterfaceInput(text,name){
 if(typeof text!=="string"||new TextEncoder().encode(text).length>2*1024*1024||/[<>&]/.test(text)||!text.trim())throw Error("Invalid or oversized interface input");
 const {preflightCIF,validateCell}=await import("../src/core/input-validation.js");let r;
 if(/_cell_length_|_atom_site_|\bloop_/i.test(text)){
  preflightCIF(text,extractCifLoopsAndScalars,extractCifSymOps,cellFromCifParams,200,1);r=prepareCifSites(text,true);
 }else{
  const lines=text.replace(/\r\n/g,"\n").trimEnd().split("\n"),n=Number(lines[0]),rows=lines.slice(2);
  if(!Number.isInteger(n)||n<1||n>200||rows.length!==n||rows.some(l=>{const a=l.trim().split(/\s+/);return a.length!==4||!/^[A-Z][a-z]?$/.test(a[0])||normalizeSymbol(a[0])!==a[0]||!vec(a.slice(1).map(Number));}))throw Error("Interface XYZ requires a counted Cartesian structure");
  const atoms=rows.map(l=>{const a=l.trim().split(/\s+/);return {symbol:a[0],position:a.slice(1).map(Number)};}),lo=[0,1,2].map(j=>Math.min(...atoms.map(a=>a.position[j]))),hi=[0,1,2].map(j=>Math.max(...atoms.map(a=>a.position[j])));
  // Preserve the legacy Interface XYZ padded-box convention, not a measured lattice.
  r={atoms,cell:lo.map((x,i)=>[0,1,2].map(j=>i===j?Math.max(8,hi[i]-x+8):0)),origin:lo.map(x=>x-4),paddedXYZ:true};
 }
 validateCell(r.cell);if(!r.atoms.length||r.atoms.length>200||!vec(r.origin)||r.atoms.some(a=>!vec(a.position)))throw Error("Invalid interface geometry");
 return r;
}
function applyInterface(r,mode="replace"){
 if(editBlock(true)||!r||!Array.isArray(r.atoms)||!r.atoms.length||r.atoms.some(a=>!vec(a.position)||!knownElement(a.symbol))||!Array.isArray(r.cell)||r.cell.length!==3||!r.cell.every(vec)||!vec(r.origin)||Math.abs(core.v3dot(r.cell[0],core.v3cross(r.cell[1],r.cell[2])))<1e-10||!Array.isArray(r.groups)||!r.groups.length||new Set(r.groups.map(g=>g.id)).size!==r.groups.length||r.groups.some(g=>!Number.isSafeInteger(g.id)||g.id<1||typeof g.name!=="string"||g.name.length>120||/[<>&]/.test(g.name))||r.atoms.some(a=>!r.groups.some(g=>g.id===a.groupId)))throw Error("Invalid interface preview");
 if(!["replace","append"].includes(mode))throw Error("Invalid interface apply mode");
 const S=st(),append=mode==="append",oldCount=S.atoms.length,oldIds=ids.slice();// Legacy append retains the current cell/origin and absolute coordinates; never wrap or merge.
 capacity(r.atoms.length+(append?oldCount:0));const previous=snapshotState(),oldUndo=st().undoStack.slice(),oldRedo=st().redoStack.slice(),oldRevision=revision;
 const geometry=a=>JSON.stringify(a.map(x=>[x.symbol,x.position,x.groupId]));
 try{
 if(append){const base=Math.max(0,...S.atomGroups.map(g=>g.id)),map=new Map(r.groups.map((g,i)=>[g.id,base+i+1]));pushHistorySnapshot(snapshotState());S.atoms=S.atoms.concat(r.atoms.map(a=>({symbol:a.symbol,position:a.position.slice(),groupId:map.get(a.groupId)})));S.atomGroups=S.atomGroups.concat(r.groups.map(g=>({...g,id:map.get(g.id)})));S.nextGroupId=base+r.groups.length+1;ids=oldIds.concat(r.atoms.map(newId));core.requestRebuild();}
 else{PQCA.InterfaceBuilder.adapter.applyStructure(r,"replace");if(geometry(st().atoms)!==geometry(r.atoms)||JSON.stringify([st().cell,st().origin])!==JSON.stringify([r.cell,r.origin]))throw Error("Interface apply failed");assignIds();}
 revision++;refresh();core.requestFit();core.requestRender();}
 catch(e){restoreState(previous);st().undoStack=oldUndo;st().redoStack=oldRedo;revision=oldRevision;refresh();core.requestRender();throw e;}
}
// R1: use legacy geometry previews, never the legacy mutation callbacks.
let builderRefresh=()=>{};
function commitBuilder(r,mode,groupName){
 const block=editBlock(true);if(block)throw Error(block);
 const S=st(),before=snapshotState(),oldUndo=S.undoStack.slice(),oldRedo=S.redoStack.slice(),oldRev=revision;
 const append=mode==="append",vacuum=mode==="vacuum",slab=mode==="slab",original=S.atoms;
 if(!["append","replace","slab","vacuum"].includes(mode)||!r||!Array.isArray(r.atoms)||!r.atoms.length||r.atoms.some(a=>!knownElement(a.symbol)||!vec(a.position))||!vec(r.origin)||!Array.isArray(r.cell)||r.cell.length!==3||!r.cell.every(vec))throw Error("Invalid builder geometry");
 const det=core.v3dot(r.cell[0],core.v3cross(r.cell[1],r.cell[2])),scale=r.cell.reduce((p,v)=>p*Math.hypot(...v),1);if(!scale||!Number.isFinite(det)||Math.abs(det)/scale<1e-10)throw Error("Degenerate builder cell");
 if((append||mode==="replace")&&(!safeSiteToken(groupName)||!groupName.trim()))throw Error("Invalid builder group name");
 if(r.groupNames!==undefined&&(!append||!Array.isArray(r.groupNames)||r.groupNames.length!==r.atoms.length||r.groupNames.some(n=>!safeSiteToken(n)||!n.trim())))throw Error("Invalid coverage group names");
 const count=append?original.length+r.atoms.length:r.atoms.length,rep=mode==="replace"?1:S.config.repX*S.config.repY*S.config.repZ;if(count*rep>maxAtoms)throw Error("Atom/replica budget exceeded");
 if(vacuum&&(r.atoms.length!==original.length||r.atoms.some((a,i)=>a.i!==i||a.symbol!==original[i].symbol)))throw Error("Vacuum atom identity mismatch");
 if(slab&&r.atoms.some(a=>!Number.isInteger(a.i)||!original[a.i]||original[a.i].symbol!==a.symbol))throw Error("Slab source identity mismatch");
 try{
  pushHistorySnapshot(before);
  if(vacuum||slab){
   S.atoms=r.atoms.map(a=>({...structuredClone(original[a.i]),position:a.position.slice()}));
   if(slab){assignIds();S.manualBonds=[];S.deletedBonds=[];}
  }else{
   const gid=append?Math.max(0,...S.atomGroups.map(g=>g.id))+1:1,names=r.groupNames??r.atoms.map(()=>groupName),unique=[...new Set(names)],groups=unique.map((name,i)=>({id:gid+i,name,visible:true,opacity:1})),map=new Map(groups.map(g=>[g.name,g.id])),atoms=r.atoms.map((a,i)=>({symbol:a.symbol,position:a.position.slice(),groupId:map.get(names[i]),customColor:null,visible:true,opacity:1}));
   if(append){S.atoms=original.concat(atoms);S.atomGroups=S.atomGroups.concat(groups);ids=ids.concat(atoms.map(newId));}
   else{S.atoms=atoms;S.atomGroups=groups;assignIds();S.manualBonds=[];S.deletedBonds=[];Object.assign(S.config,{repX:1,repY:1,repZ:1,repOrigin:"zero"});}
   S.nextGroupId=gid+groups.length;
  }
  if(!append){S.cell=structuredClone(r.cell);S.origin=r.origin.slice();}
  S.selectedAtoms=[];S.primarySelection=null;S.activePivotKey=null;
  revision++;writeCellControls();writeControls();core.requestRebuild();if(!append)core.requestFit();core.requestRender();refresh();
 }catch(e){restoreState(before);S.undoStack=oldUndo;S.redoStack=oldRedo;revision=oldRev;refresh();core.requestRebuild();core.requestRender();throw e;}
}
function connectBuilders(){
 const C=window.PQCA.CrystalBuilderPlugin,B=window.PQCA.SurfaceBuilderPlugin,A=window.PQCA.AdsorbateMoleculeLibrary;
 if(!C||!B||!A?.previewPlacement)throw Error("Builder preview adapters unavailable");
 const host=document.createElement("details");host.id="r1Builders";const head=document.createElement("summary");head.textContent="Crystal / Surface / Adsorption builders";host.append(head);panel.append(host);
 const groups={},inputs={};
 function section(k,title){const d=document.createElement("details"),s=document.createElement("summary");s.textContent=title;d.append(s);host.append(d);groups[k]=d;return d;}
 function input(group,id,label){const old=$(id);if(!old)throw Error("Missing legacy builder control: "+id);const e=old.cloneNode(true);e.id="r1_"+id;e.value=old.value;e.checked=old.checked;e.disabled=false;const l=document.createElement("label");l.textContent=label+" ";l.append(e);groups[group].append(l);inputs[id]=e;return e;}
 function button(group,id,label,fn){const e=document.createElement("button");e.id=id;e.type="button";e.textContent=label;e.onclick=()=>{try{const block=editBlock(true);if(block)throw Error(block);fn();}catch(err){result.textContent=err.message;status(err.message);}};groups[group].append(e);return e;}
 const result=document.createElement("pre");result.id="r1Result";result.style.whiteSpace="pre-wrap";
 const controls=(g,pairs)=>pairs.forEach(([id,label])=>input(g,id,label));
 section("crystal","Crystal Builder");
 controls("crystal",[
 ["crystalBuilderPrototype","Prototype"],["crystalBuilderElemA","A"],["crystalBuilderElemB","B"],["crystalBuilderElemX","X"],["crystalBuilderA","a Å"],["crystalBuilderB","b Å"],["crystalBuilderC","c Å"],["crystalBuilderAlpha","α"],["crystalBuilderBeta","β"],["crystalBuilderGamma","γ"],["crystalBuilderNx","nx"],["crystalBuilderNy","ny"],["crystalBuilderNz","nz"],["crystalBuilderMode","Mode"],["crystalBuilderGroupName","Group"]]);
 const get=id=>inputs[id].value,check=id=>inputs[id].checked;
 function num(id,lo,hi,integer=false){const v=Number(get(id));if(get(id).trim()===""||!Number.isFinite(v)||v<lo||v>hi||integer&&!Number.isInteger(v))throw Error("Invalid "+id);return v;}
 function sync(prefix){for(const [id,e] of Object.entries(inputs))if(id.startsWith(prefix)){const old=$(id);if(e.type==="checkbox")old.checked=e.checked;else old.value=e.value;}}
 function invalidate(){sites=[];siteStamp=null;siteSelect.replaceChildren();siteOutput.textContent="Generate sites for the current structure.";plane.checked=false;syncOverlay();}
 function announce(t){result.textContent=t;status(t);}
 button("crystal","r1Crystal","Build crystal",()=>{
  const kind=get("crystalBuilderPrototype");if(!["sc","bcc","fcc","hcp","diamond","nacl","cscl","zincblende","fluorite","perovskite","rutile"].includes(kind))throw Error("Unsupported prototype");
  const elems=Object.fromEntries(["A","B","X"].map(k=>[k,get("crystalBuilderElem"+k).trim()]));if(Object.values(elems).some(x=>!knownElement(x)))throw Error("Unsupported element");
  const n=["Nx","Ny","Nz"].map(k=>num("crystalBuilder"+k,1,8,true));["A","B","C"].forEach(k=>num("crystalBuilder"+k,.01,1e4));["Alpha","Beta","Gamma"].forEach(k=>num("crystalBuilder"+k,.01,179.99));
  const mode=get("crystalBuilderMode"),group=get("crystalBuilderGroupName").trim();if(!safeSiteToken(group)||!group)throw Error("Invalid builder group name");
  const count=C.prototypeBasis(kind,elems).length*n.reduce((a,b)=>a*b,1);if(mode==="append")capacity(st().atoms.length+count);else if(count>maxAtoms)throw Error("Atom budget exceeded");
  sync("crystalBuilder");for(const k of ["A","B","X"])$("crystalBuilderElem"+k).value=elems[k];const r=C.buildCrystal(true);commitBuilder(r,mode,group);invalidate();announce("Crystal "+kind+": "+count+" atoms ("+mode+")");
 });
 const defaults=document.createElement("button");defaults.type="button";defaults.textContent="Set prototype angles / c";defaults.onclick=()=>{const k=get("crystalBuilderPrototype");sync("crystalBuilder");$("crystalBuilderSetDefaults").click();for(const key of ["Alpha","Beta","Gamma","C"])inputs["crystalBuilder"+key].value=$("crystalBuilder"+key).value;};groups.crystal.append(defaults);
 section("surface","Surface Builder / Slab / Vacuum");
 controls("surface",[["surfaceH","h"],["surfaceK","k"],["surfaceL","l"],["surfaceOffset","Offset Å"],["surfaceSlabThickness","Thickness Å"],["surfaceSlabLayers","Layers (0=thickness)"],["surfaceRepeatU","Repeat u"],["surfaceRepeatV","Repeat v"],["surfaceMergeTol","Merge tolerance Å"],["surfaceVacuum","Vacuum Å"],["surfaceVacMode","Vacuum side"],["surfaceCenterSlab","Center slab"],["surfaceLayerTol","Layer tolerance Å"]]);
 const plane=document.createElement("input");plane.type="checkbox";plane.id="r2Plane";const pl=document.createElement("label");pl.textContent="Miller plane preview ";pl.append(plane);groups.surface.append(pl);
 function fullSites(){if(!st().atoms.length||st().atoms.some(a=>a.occupancy!==undefined&&a.occupancy!==1||a.disorderGroup&&![".","?"].includes(a.disorderGroup)))throw Error("Resolve occupancy/disorder before surface construction");}
 function surfParams(){for(const k of ["H","K","L"])num("surface"+k,-4,4,true);if(["H","K","L"].every(k=>Number(get("surface"+k))===0))throw Error("Invalid Miller index");num("surfaceOffset",-1e4,1e4);num("surfaceLayerTol",1e-5,100);sync("surface");}
 button("surface","r1Slab","Build slab",()=>{fullSites();surfParams();const ru=num("surfaceRepeatU",1,4,true),rv=num("surfaceRepeatV",1,4,true);num("surfaceSlabThickness",.1,1000);num("surfaceSlabLayers",0,32,true);num("surfaceMergeTol",1e-5,1);if(st().atoms.length*(2*(6+Math.max(ru,rv))+1)**3>200000)throw Error("Slab search budget exceeded");const r=B.buildSlab(true);commitBuilder(r,"slab");invalidate();announce("Slab: "+r.atoms.length+" atoms; canonical cell");});
 button("surface","r1Vacuum","Apply vacuum",()=>{num("surfaceVacuum",0,1000);sync("surface");const r=B.applyVacuum(true);commitBuilder(r,"vacuum");invalidate();announce("Vacuum applied; atom IDs retained");});
 button("surface","r1Termination","Analyze termination",()=>{num("surfaceLayerTol",1e-5,100);sync("surface");const t=B.analyzeTermination();announce(JSON.stringify({normal:t.n,layers:B.state.terminationLayers},null,2));});
 section("sites","Adsorption sites / molecule placement");
 controls("sites",[["surfaceSide","Side"],["surfaceSite_top","Top"],["surfaceSite_bridge","Bridge"],["surfaceSite_hollow3","Hollow"],["surfaceAdsHeight","Height Å"],["surfaceBondCutoff","Cutoff Å"],["surfaceAdsorbate","Label"],["surfaceElementFilter","Element filter"],["surfaceLayerOnly","Only selected layer"],["surfaceLayerDepth","Depth Å"],["surfaceSiteTol","Site tolerance Å"],["surfaceMarkerSize","Marker size Å"]]);
 const layer=document.createElement("input");layer.type="number";layer.min="0";layer.step="1";layer.value="0";layer.id="r1Layer";const label=document.createElement("label");label.textContent="Layer index from side ";label.append(layer);groups.sites.append(label);
 let sites=[],siteStamp=null,planeStamp=null;const siteSelect=document.createElement("select");siteSelect.id="r1Site";const siteOutput=document.createElement("pre");siteOutput.id="r1SiteOutput";siteOutput.style.whiteSpace="pre-wrap";
 const stamp=()=>JSON.stringify([docId,revision,layer.value,...Object.entries(inputs).filter(([k])=>k.startsWith("surface")).map(([k,e])=>[k,e.type==="checkbox"?e.checked:e.value])]);
 const markers=document.createElement("input");markers.type="checkbox";markers.id="r2Markers";const ml=document.createElement("label");ml.textContent="Show site markers ";ml.append(markers);groups.sites.append(ml);
 function syncOverlay(){B.setOverlay(markers.checked&&siteStamp===stamp()?sites:[],siteSelect.value,plane.checked&&planeStamp===stamp());}
 plane.onchange=()=>{try{if(editBlock(true))throw Error(editBlock(true));surfParams();planeStamp=stamp();syncOverlay();}catch(e){plane.checked=false;syncOverlay();announce(e.message);}};
 markers.onchange=()=>{try{num("surfaceMarkerSize",.03,5);$("surfaceMarkerSize").value=get("surfaceMarkerSize");if(markers.checked)activeSite();syncOverlay();}catch(e){markers.checked=false;syncOverlay();announce(e.message);}};
 function activeSite(){if(siteStamp!==stamp())throw Error("Stale adsorption sites; generate again");const s=sites.find(x=>x.id===siteSelect.value);if(!s)throw Error("Select a site");return s;}
 function showSite(){try{const s=activeSite();siteOutput.textContent=JSON.stringify(s,null,2);}catch(e){siteOutput.textContent=e.message;}}
 button("sites","r1Sites","Generate sites",()=>{invalidate();fullSites();if(st().atoms.length>32)throw Error("Adsorption site preview limited to 32 atoms");const i=Number(layer.value);if(!Number.isInteger(i)||i<0||i>=st().atoms.length)throw Error("Invalid termination index");num("surfaceLayerTol",1e-5,100);num("surfaceLayerDepth",0,100);num("surfaceAdsHeight",0,100);num("surfaceBondCutoff",.01,100);num("surfaceSiteTol",1e-5,10);if(!safeSiteToken(get("surfaceAdsorbate"))||/^[=+\-@\t\r]/.test(get("surfaceAdsorbate").trim()))throw Error("Invalid adsorption label");if(get("surfaceElementFilter").trim().split(/[\s,;]+/).filter(Boolean).some(x=>!knownElement(x)))throw Error("Unsupported filter element");if(!["top","bridge","hollow3"].some(k=>check("surfaceSite_"+k)))throw Error("Choose a site type");sync("surface");const p=B.generateSites(true,i);if(!Array.isArray(p)||!p.length)throw Error("No adsorption sites");if(p.some(s=>!vec(s.positionCartesian)||!vec(s.positionFractional)))throw Error("Invalid adsorption position");sites=structuredClone(p);siteStamp=stamp();siteSelect.replaceChildren(...sites.map(s=>new Option(s.id+" "+s.type+" "+s.surface,s.id)));showSite();syncOverlay();announce("Generated "+sites.length+" adsorption sites");});
 groups.sites.append(siteSelect,siteOutput);siteSelect.onchange=()=>{showSite();syncOverlay();};
 button("sites","r1SelectSite","Select related atoms",()=>{const s=activeSite();core.selectBaseAtoms(s.relatedAtomIndices);core.requestRender();refresh();});
 button("sites","r2SitePivot","Set pivot at site",()=>{const s=activeSite();applyPivot("custom",s.positionCartesian);refresh();announce("Pivot set at "+s.id);});
 button("surface","r2TerminationCSV","Export termination CSV",()=>{num("surfaceLayerTol",1e-5,100);sync("surface");B.analyzeTermination();const rows=[["surface","layer_id","projected_coordinate","element","count","atom_indices"],...B.state.terminationLayers.flatMap(l=>Object.entries(l.elementCounts).map(([e,n])=>[l.surface,l.layerId,l.projectedCoordinate,e,n,l.atoms.join("|")]))];const esc=x=>'"'+String(x).replace(/"/g,'""')+'"';downloadBlob("pqviewer_termination_layers.csv",new Blob([rows.map(r=>r.map(esc).join(",")).join("\n")+"\n"],{type:"text/csv"}));});
 button("sites","r1SitesCSV","Export sites CSV",()=>{activeSite();const esc=x=>'"'+String(x).replace(/"/g,'""')+'"';const rows=[["site_id","site_type","surface","adsorbate","x","y","z","fx","fy","fz","height","related_atom_indices","related_elements"],...sites.map(s=>[s.id,s.type,s.surface,s.adsorbate,...s.positionCartesian,...s.positionFractional,s.height,s.relatedAtomIndices.join("|"),s.relatedElements.join("|")])];downloadBlob("pqviewer_adsorption_sites.csv",new Blob([rows.map(r=>r.map(esc).join(",")).join("\n")+"\n"],{type:"text/csv"}));});
 controls("sites",[["adsMolPreset","Molecule"],["adsMolAtomElement","Atom"],["adsMolAnchor","Anchor"],["adsMolHeight","Placement height Å"],["adsMolTilt","Tilt deg"],["adsMolAzimuth","Azimuth deg"],["adsMolMinDist","Minimum distance Å"],["adsMolBlockClose","Reject close contacts"],["adsMolCoverage","Coverage"],["adsMolRandomCount","Random count"],["adsMolSiteMinDist","Minimum site distance Å"]]);
 function anchors(){const old=inputs.adsMolAnchor.value;sync("adsMol");A.refreshControls();inputs.adsMolAnchor.replaceChildren(...Array.from($("adsMolAnchor").options,o=>o.cloneNode(true)));if(Array.from(inputs.adsMolAnchor.options).some(o=>o.value===old))inputs.adsMolAnchor.value=old;}
 inputs.adsMolPreset.onchange=anchors;inputs.adsMolAtomElement.onchange=anchors;
 function placement(site=activeSite()){if(get("adsMolPreset")==="Atom"&&!knownElement(get("adsMolAtomElement").trim()))throw Error("Unsupported adsorbate element");num("adsMolHeight",0,100);num("adsMolTilt",-360,360);num("adsMolAzimuth",-360,360);num("adsMolMinDist",0,100);sync("adsMol");const atoms=A.previewPlacement(site),d=A.minDistance(atoms);return {site,atoms,d};}
 button("sites","r1Distance","Check placement distance",()=>{const r=placement();announce("Minimum direct distance: "+r.d.value.toFixed(6)+" Å "+r.d.pair);});
 button("sites","r1Place","Place molecule",()=>{const r=placement();if(check("adsMolBlockClose")&&r.d.value<num("adsMolMinDist",0,100))throw Error("Close contact: "+r.d.value.toFixed(6)+" Å");const S=st();commitBuilder({atoms:r.atoms,cell:S.cell,origin:S.origin},"append","ads_"+get("adsMolPreset")+"_"+r.site.id);invalidate();announce("Placed "+r.atoms.length+" adsorbate atoms; minimum direct distance "+r.d.value.toFixed(6)+" Å");});
 button("sites","r2Coverage","Place coverage",()=>{const site=activeSite();num("adsMolRandomCount",1,32,true);num("adsMolSiteMinDist",0,100);sync("adsMol");const targets=A.previewPattern(sites,site);if(!targets.length||targets.length>32)throw Error("Coverage site budget exceeded");const atoms=[],groupNames=[],lim=num("adsMolMinDist",0,100),block=check("adsMolBlockClose");let accepted=0;for(const t of targets){const r=placement(t);let d=r.d.value;for(const a of r.atoms)for(const b of atoms)d=Math.min(d,Math.hypot(...a.position.map((x,i)=>x-b.position[i])));if(block&&d<lim)continue;atoms.push(...r.atoms);groupNames.push(...r.atoms.map(()=>"ads_"+(get("adsMolPreset")==="Atom"?r.atoms[0].symbol:get("adsMolPreset"))+"_"+t.id));accepted++;}if(!atoms.length)throw Error("No coverage sites passed distance check");const S=st();capacity(S.atoms.length+atoms.length);commitBuilder({atoms,groupNames,cell:S.cell,origin:S.origin},"append","ads_"+get("adsMolPreset")+"_coverage");invalidate();announce("Coverage: "+accepted+"/"+targets.length+" sites, "+atoms.length+" atoms");});
 for(const id of ["crystalBuilderElemA","crystalBuilderElemB","crystalBuilderElemX","adsMolAtomElement"])elementPicker(inputs[id]);
 host.append(result);anchors();invalidate();builderRefresh=()=>{if(siteStamp&&siteStamp!==stamp()||plane.checked&&planeStamp!==stamp())invalidate();};
 for(const e of Object.values(inputs))if(e.id.startsWith("r1_surface"))e.addEventListener("change",()=>{if(siteStamp&&siteStamp!==stamp()||plane.checked&&planeStamp!==stamp())invalidate();});
 layer.addEventListener("change",()=>{if(siteStamp&&siteStamp!==stamp())invalidate();});
 cv.addEventListener("webglcontextlost",()=>{B.disposeOverlay();plane.checked=markers.checked=false;siteStamp=planeStamp=null;sites=[];siteSelect.replaceChildren();siteOutput.textContent="Context lost; generate sites again.";});
}

let mdFirst=false,mdRestoring=false;
const mdHooks={
 getState:st,
 captureScene(){mdFirst=true;return {snapshot:snapshotState(),docId,sourceName,originalScene,importWarnings:importWarnings.slice()};},
 restoreScene(v){mdRestoring=true;restoreState(v.snapshot);docId=v.docId;sourceName=v.sourceName;originalScene=v.originalScene;importWarnings=v.importWarnings;},
 checkCapacity:capacity,checkElement:knownElement,
 begin(t){sourceName=t.sourceName;},
 requestRebuild(){if(mdRestoring){mdRestoring=false;}else if(mdFirst){mdFirst=false;docId=newId();fieldDomain=false;assignIds();const S=st();S.origin=[0,0,0];S.manualBonds=[];S.deletedBonds=[];S.selectedAtoms=[];S.primarySelection=null;S.atomGroups=[{id:1,name:"MD",visible:true,opacity:1}];S.nextGroupId=2;S.atoms=S.atoms.map(a=>({symbol:a.symbol,position:a.position.slice(),groupId:1}));originalScene=null;importWarnings=[];sourceName=mdSource||"OpenMX MD";sourceHash=mdHash;}revision++;core.requestRebuild();refresh();},
 requestRender:()=>core.requestRender(),requestFit:()=>core.requestFit(),writeControls:()=>{writeCellControls();writeControls();},rebuildPolyhedra:()=>{},finished(){mdFirst=mdRestoring=false;refresh();}
};
let mdSource="",mdHash=null;
mdHooks.begin=(t,sha)=>{mdSource=t.sourceName;mdHash=sha;};
panel.addEventListener("click",e=>{if(mdObjects?.active()&&e.target.closest("button")?.id.match(/^(a4(Undo|Redo|Apply|Delete|Add|Move|Duplicate|Replace|Rotate|Cell|Wrap|RepApply|BondAdd|BondRemove)|anApply)$/)){e.preventDefault();e.stopImmediatePropagation();status("Restore or keep MD frame before editing structure");}},true);
panel.addEventListener("change",e=>{if(mdObjects?.active()&&e.target.id==="a4File"){e.target.value="";e.stopImmediatePropagation();status("Restore or keep MD frame before loading structure");}},true);
async function restoreReferenceScene(raw,selectedIds,expectedRevision,linked,mdRef=null){
 const {validateJSONTree,validateCell}=await import("../src/core/input-validation.js");
 if(fatalReason||core.getGL().isContextLost()||busy||modalEdit||mdObjects?.dragActive()||mdObjects?.saveBusy()||revision!==expectedRevision||mdObjects?.active()!==!!mdRef||linked&&mdRef)throw Error("Stale or busy structure / matching paused MD required");
 const before=snapshotState(),old={docId,sourceName,sourceHash,originalScene,importWarnings:importWarnings.slice(),revision,objects:mdObjects?.checkpoint(),undo:st().undoStack.slice(),redo:st().redoStack.slice()};
 let changed=false,mdTx=null,mdApplied=false;const analysisBefore=analysis?.checkpoint();
 const rollback=()=>{let failure=null;try{if(mdApplied){mdApplied=false;mdTx.rollback();}}catch(e){failure=e;}
 try{st().config=structuredClone(before.config);restoreState(before);docId=old.docId;sourceName=old.sourceName;sourceHash=old.sourceHash;originalScene=old.originalScene;importWarnings=old.importWarnings;revision=old.revision;st().undoStack=old.undo;st().redoStack=old.redo;if(old.objects)mdObjects.restoreCheckpoint(old.objects);if(analysisBefore)analysis.restoreSettings(analysisBefore);refresh();core.requestRender();}catch(e){failure??=e;}
 if(failure){failClosed("Rollback error: "+failure.message);throw failure;}};
 try{validateJSONTree(raw);const d=checkedScene(raw);validateCell(d.cell);const a=raw.atoms.map(x=>x.pqStableId);if(a.some(x=>typeof x!=="string"||!/^[a-zA-Z0-9_:-]{1,100}$/.test(x))||new Set(a).size!==a.length||typeof raw.pqStructureId!=="string"||!/^[a-zA-Z0-9_:-]{1,100}$/.test(raw.pqStructureId)||!Array.isArray(selectedIds)||selectedIds.some(x=>!a.includes(x)))throw Error("Invalid reference identity");
 if(linked){const s=snapshot();if(s.id!==raw.pqStructureId||!raw.pqFieldDomain||JSON.stringify([s.cell,s.origin,s.atoms.map(x=>[x.id,x.symbol,x.position])])!==JSON.stringify([d.cell,d.origin,d.atoms.map((x,i)=>[a[i],x.symbol,x.position])]))throw Error("Reference geometry or stable IDs do not match the linked source");}
 const settings=analysis.prepareSettings(raw.analysisSettings,!!raw.pqFieldDomain),objects=mdObjects.prepare(raw.objects);if(mdRef)mdTx=mdObjects.prepareMDReference(mdRef,d);changed=true;core.applySceneJSON(d);attachSiteMetadata(d.atoms);restorePolySettings(d.config.polyhedra);docId=raw.pqStructureId;ids=a;fieldDomain=!!raw.pqFieldDomain;originalScene=structuredClone(raw);sourceHash=linked||mdRef?old.sourceHash:null;mdObjects.replace(objects);if(mdTx){mdApplied=true;mdTx.apply();}if(d.camera)st().camera=d.camera;core.selectBaseAtoms(selectedIds.map(x=>ids.indexOf(x)));revision++;analysis.applySettings(settings);refresh();core.requestRender();return {rollback,revision};
 }catch(e){if(changed)rollback();else importWarnings=old.importWarnings;throw e;}
}
function fieldCheckpoint(){
 const analysisBefore=analysis?.checkpoint();
 if(fatalReason||core.getGL().isContextLost())throw Error(fatalReason||"WebGL context lost; reload page");if(modalEdit||mdObjects?.dragActive())throw Error("Finish or cancel the active edit first");const before=snapshotState(),old={docId,sourceName,sourceHash,originalScene,importWarnings:importWarnings.slice(),revision,objects:mdObjects?.checkpoint(),undo:st().undoStack.slice(),redo:st().redoStack.slice()};
 return ()=>{st().config=structuredClone(before.config);restoreState(before);docId=old.docId;sourceName=old.sourceName;sourceHash=old.sourceHash;originalScene=old.originalScene;importWarnings=old.importWarnings;revision=old.revision;st().undoStack=old.undo;st().redoStack=old.redo;if(old.objects)mdObjects.restoreCheckpoint(old.objects);if(analysisBefore)analysis.restoreSettings(analysisBefore);refresh();core.requestRender();};
}
window.PQViewerA4=Object.freeze({snapshot,sceneSnapshot,requireCommitted,openPanel,failClosed,failure:()=>fatalReason,mdReference:()=>mdObjects?.mdReference()??null,restoreReferenceScene,fieldCheckpoint,ready:()=>!!(analysis&&mdObjects),bindFieldStructure(s){if(editBlock(false))throw Error("Restore or keep MD before binding a field");if(!s||s.unit!=="Å"||!Array.isArray(s.atoms)||s.atoms.length>maxAtoms||!s.atoms.length||new Set(s.atoms.map(a=>a.id)).size!==s.atoms.length||s.atoms.some(a=>typeof a.id!=="string"||!vec(a.position)||!knownElement(a.symbol))||!s.displayCell?.every(vec)||!vec(s.origin))throw Error("Invalid field structure");const old=snapshotState();try{core.applySceneJSON({atoms:s.atoms.map(a=>({symbol:a.symbol,position:a.position.slice(),groupId:1})),cell:s.displayCell,origin:s.origin,atomGroups:[{id:1,name:"Field source atoms"}],nextGroupId:2,manualBonds:[],deletedBonds:[],config:{...st().config,repX:1,repY:1,repZ:1,repOrigin:"zero",showCell:false,showSubcellLines:false,showStructure:true,showAtoms:true,interactionMode:"navigate"}});docId=s.id;ids=s.atoms.map(a=>a.id);fieldDomain=true;sourceName=s.provenance?.sourceName||s.sourceId;sourceHash=s.provenance?.sha256??null;originalScene=null;importWarnings=["Sampling domain is not a confirmed crystal cell"];st().undoStack=[];st().redoStack=[];mdObjects?.replace([]);revision++;core.requestFit();core.requestRender();refresh();status("Field source atoms · sampling domain (not confirmed crystal cell)");return snapshot();}catch(e){restoreState(old);refresh();throw e;}},selectLinked(idsArg,structureId){if(modalEdit||mdObjects?.dragActive())throw Error("Finish or cancel the active edit first");if(structureId!==docId||!Array.isArray(idsArg)||idsArg.some(id=>!ids.includes(id)))throw Error("Stale selection");core.selectBaseAtoms(idsArg.map(id=>ids.indexOf(id)));core.requestRender();refresh();},mdObjectsDiagnostics:()=>mdObjects?.diagnostics(),analysisDiagnostics:()=>analysis?.diagnostics(),diagnostics:()=>({structure:snapshot(),camera:structuredClone(st().camera),forward:core.camForward(),config:structuredClone(st().config),manualBonds:structuredClone(st().manualBonds),deletedBonds:structuredClone(st().deletedBonds),displayAtoms:st().displayAtoms.length,bonds:st().bonds.length,labels:st().config.showAtomLabels,glError:core.getGL().getError(),contextLost:core.getGL().isContextLost(),canvas:[cv.width,cv.height]})});
window.addEventListener("pagehide",()=>{ro.disconnect();mdObjects?.dispose();},{once:true});refresh();resize();
window.addEventListener("load",()=>setTimeout(()=>import("./analysis-adapter.js").then(m=>{analysis=m.connectAnalysis({panel,snapshot,applyInterface,readInterfaceInput,requireCommitted,core});return import("./md-objects-adapter.js").then(m=>{mdObjects=m.connectMDObjects({panel,core,snapshot,mdHooks});connectBuilders();refresh();if(new URLSearchParams(location.search).get("linked")==="1")return import("./unified-bridge.js").then(m=>{window.PQViewerUnified=m.connectUnified(core,window.PQViewerA4);});});}).catch(e=>status("Analysis unavailable: "+e.message)),300),{once:true});
})();
