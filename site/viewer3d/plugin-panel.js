// Plugin presentation and enable preferences; lifecycle is delegated to Main.
import {sliceParameterSchemas} from "../plugins/slice/parameters.js";
const levels=["basic","advanced","expert"];
const states=new WeakMap();
const controls=new Set();
const filtered="pqvPluginUiFiltered";
// Stable UI group identities are independent of plugin activation and scientific state.
const parents=[
  ["file-data","File / Data",[],["File / Data"]],
  ["blender-export","Blender Export",["blenderExportGroup"],[]],
  ["appearance","Appearance / Rendering",[],["Appearance / Rendering"]],
  ["atoms-bonds","Atoms / Bonds",[],["Atoms / Bonds"]],
  ["materials","Materials",["materialsGroup"],[]],
  ["polyhedra","Polyhedra",["polyhedraPanel","neighborGraphPanel"],[]],
  ["supercell","Supercell / Periodic",[],["Supercell / Periodic"]],
  ["md","MD",["pqcaOpenmxMdTab"],[]],
  ["camera-view","Camera / View",[],["Camera / View"]],
  ["symmetry","Spglib / Symmetry",["spglibAnalyzerPanel"],[]],
  ["local-symmetry","Local Symmetry Lens",["localSymmetryLensPanel"],[]],
  ["reciprocal","Reciprocal Space / BZ / k-path",["reciprocalUnifiedPanel","pqseekpathPanel","twoDKPathPanel","threeDBZPanel"],[]],
  ["unfolding","Band unfolding",["pqunfoldPanel"],[]],
  ["builder","Builder",["crystalBuilderPanel","surfaceBuilderPanel"],["Builder","Crystal Builder","Surface Builder"]],
  ["interface","Interface Builder",["pqcaInterfaceBuilderPanel"],[]],
  ["field","Field",["pqviewerFeaturesPanel"],[]],
  ["objects","Objects",["pqcaObjectsPanel"],[]],
  ["speck","Speck",["pqcaSpeckPanel"],[]],
  ["webxr","WebXR",["pqcaWebXRPanel"],[]],
  ["keymap","Keymap",[],["Keymap"]],
  ["debug-status","Debug / Status",[],["Debug / Status"]]
];
const corePanels=new Set(["file-data","appearance","atoms-bonds","supercell","camera-view","keymap","debug-status"]);
const functionalSections=new Map([
  ["File / Data",["file-data","blender-export"]],
  ["Structure Display",["appearance","atoms-bonds","materials","polyhedra","supercell","md","camera-view"]],
  ["Symmetry Analysis",["symmetry","local-symmetry"]],
  ["Reciprocal Space",["reciprocal","unfolding"]],
  ["Structure Building",["builder","interface"]],
  ["Spatial Fields",["field"]],
  ["Other Tools",["objects","speck","webxr"]],
  ["Help / Status",["keymap","debug-status"]]
].flatMap(([label,keys])=>keys.map(k=>[k,label])));
const defaults=parents.map(p=>p[0]),storageKey="pqviewer.plugin-ui.v2";
// UI ownership is separate from scientific dependencies. Shared controls stay with their parent.
const children=[
  ["crystal-builder","Crystal Builder","builder",["#crystalBuilderPanel"]],
  ["surface-builder","Surface Builder","builder",["#surfaceBuilderPanel"]],
  ["neighbor-graph","Neighbor Graph","polyhedra",["#neighborGraphPanel"]],
  ["isosurface","Isosurface","field",["#pqviewerShowIso"],"details"],
  ["slice","Slice","field",["#pqvSlicePanel"]],
  ["lagrange","Lagrange","field",["#lagrangeSurfaceTab"]],
  ["bader","Bader Analysis","field",["#baderAnalysisTab"]],
  ["k-path","k-path","reciprocal",["#reciprocalKPathTab"]],
  ["brillouin-zone","Brillouin zone","reciprocal",["#reciprocalBZ2DTab","#reciprocalBZ3DTab"]]
];
const childByKey=new Map(children.map(c=>[c[0],c]));
// Built-in visibility is never an execution permission.
const builtIns=new Set([...corePanels,"builder","crystal-builder","surface-builder","symmetry"]);
export const isBuiltInFeature=id=>builtIns.has(id.replace(/^pqviewer\./,""));
// Presentation order is independent of execution classification.
const category=k=>externalManifests.has(k)?"user":"features";
const visibilityKeys=[...defaults,...childByKey.keys()];
const externalManifests=new Map();
const externalKey=id=>typeof id==='string'&&/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/.test(id)&&!id.startsWith('pqviewer.');
const escLabel=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const userPanelId=id=>'pqv-user-'+id;
export function setUserPluginManifests(manifests){
  const next=new Map(manifests.map(m=>[m.id,m]));
  const previous=new Set(externalManifests.keys());
  for(const id of previous)if(!next.has(id)){const i=parents.findIndex(p=>p[0]===id);if(i>=0)parents.splice(i,1);for(const arr of [defaults,visibilityKeys]){const j=arr.indexOf(id);if(j>=0)arr.splice(j,1);}}
  for(const [id,m] of next)if(!previous.has(id)){parents.push([id,m.name,[userPanelId(id)],[]]);defaults.push(id);visibilityKeys.push(id);}
  externalManifests.clear();for(const [id,m] of next)externalManifests.set(id,m);
  const prefsSeen=new Set();
  for(const root of controls){
    const state=states.get(root);if(!state||!root.isConnected)continue;
    if(!prefsSeen.has(state.prefs)){prefsSeen.add(state.prefs);
      const p=state.prefs;for(const id of previous)if(!next.has(id)){delete p.visible[id];delete p.expanded[id];}
      for(const id of next.keys())if(!Object.hasOwn(p.visible,id))p.visible[id]=p.pendingVisible?.[id]===true;
      const order=p.order.filter(k=>defaults.includes(k)),userOrder=[...(p.pendingOrder||[]),...order].filter(k=>next.has(k));
      p.order=[...order.filter(k=>!externalManifests.has(k)),...new Set([...userOrder,...next.keys()])];p.pendingOrder=[];p.pendingVisible={};
    }
    state.rows=null;refreshPluginPanel(root);savePrefs(root,state);
  }
}
export function setPluginEnabled(root,id,value){const state=states.get(root);if(!state||corePanels.has(id)||!Object.hasOwn(state.visible,id))return;state.visible[id]=!!value;savePrefs(root,state);refreshControls(root);}
export function pluginEnabledPreference(root,id){return states.get(root)?.visible[id]===true;}
// Surface sites is an internal capability of the always-available Surface Builder service.
export function effectivePluginEnabled(root,key){if(key==="surface-sites")key="surface-builder";const state=states.get(root);return builtIns.has(key)||!!state&&Object.hasOwn(state.visible,key)&&effective(state,key);}
function effective(state,key){
  if(state.visible[key]===false)return false;
  const parent=childByKey.get(key)?.[2];
  return !parent||(!builtIns.has(key)&&builtIns.has(parent))||effective(state,parent);
}
function childRows(key){return children.filter(c=>c[2]===key).flatMap(c=>[c,...childRows(c[0])]);}
function childDepth(key){let n=0;while(childByKey.has(key)){n++;key=childByKey.get(key)[2];}return n;}
function applyChildVisibility(root,state,desired){
  for(const [key,,,selectors,closest] of children){
    if(effective(state,key))continue;
    for(const selector of selectors){
      const el=root.querySelector(selector),target=closest?el?.closest(closest):el;
      if(target&&root.contains(target))mark(target,true,desired);
    }
  }
  if(!effective(state,"brillouin-zone")){
    for(const id of ["reciprocalShow2DBZBtn","reciprocalShow3DBZBtn"])mark(root.querySelector("#"+id),true,desired);
  }
}
const titleOf=g=>{const h=g.querySelector(":scope > h4");return h?[...h.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim():"";};
function preference(raw={}){
  let order=Array.isArray(raw?.order)?[...new Set(raw.order.filter(k=>defaults.includes(k)))]:[];
  // Migrate both historical defaults; retain the relative order of customized entries.
  const previousDefaults=[
    ["supercell","builder","interface","symmetry","polyhedra","field","reciprocal","unfolding","md","objects","speck","webxr"],
    ["atoms-bonds","polyhedra","supercell","builder","interface","symmetry","local-symmetry","reciprocal","unfolding","field","md","objects","speck","webxr"]
  ];
  if(raw?.panelOrder!==1){
    if(previousDefaults.some(d=>d.join(",")===order.join(",")))order=[];
    else if(order.length){
      for(const [i,key] of defaults.entries())if(!order.includes(key)){
        const next=defaults.slice(i+1).find(k=>order.includes(k));
        order.splice(next?order.indexOf(next):order.length,0,key);
      }
    }
  }
  const expanded=Object.fromEntries(visibilityKeys.map(k=>[k,raw?.expanded?.[k]??["polyhedra","builder","surface-builder"].includes(k)]));
  if(raw?.panelOrder!==1){expanded.builder=true;}
  return {pendingOrder:Array.isArray(raw?.order)?raw.order.filter(externalKey):[],pendingVisible:Object.fromEntries(Object.entries(raw?.visible||{}).filter(([k])=>externalKey(k))),expanded,order:[...order,...defaults.filter(k=>!order.includes(k))],visible:Object.fromEntries(visibilityKeys.map(k=>[k,corePanels.has(k)||(["materials","blender-export"].includes(k)?raw?.visible?.[k]===true:raw?.analysisDefaults===1?raw?.visible?.[k]!==false:!["neighbor-graph","local-symmetry"].includes(k)&&raw?.visible?.[k]!==false)]))};
}
function loadPrefs(doc){try{return preference(JSON.parse(doc.defaultView.localStorage.getItem(storageKey)||"{}"));}catch{return preference();}}
function savePrefs(root,state){try{document.defaultView.localStorage.setItem(storageKey,JSON.stringify({order:[...state.order,...(state.prefs.pendingOrder||[]).filter(k=>!state.order.includes(k))],visible:{...(state.prefs.pendingVisible||{}),...state.visible},expanded:state.prefs.expanded,branchDefaults:1,analysisDefaults:1,functionalOrder:1,panelOrder:1}));}catch{/* Storage can be unavailable; keep session settings. */}}
function refreshControls(root,branchOnly=false){
  for(const peer of controls){try{
    if(!peer.isConnected||peer.ownerDocument.defaultView?.closed){controls.delete(peer);continue;}
    if(branchOnly)syncRows(states.get(peer),true);else refreshPluginPanel(peer);
  }catch(e){if(peer===root)throw e;controls.delete(peer);}}
}
function groups(root){return [...root.children].filter(g=>g.classList.contains("grp"));}
function arrangeGroups(root,state,desiredHidden){
  const all=groups(root),titles=new Map(all.map(g=>[g,titleOf(g)]));
  const keys=new Map(all.map(g=>[g,parents.find(([, ,ids,names])=>ids.includes(g.id)||names.includes(titles.get(g)))?.[0]]));
  const ordered=state.order.flatMap(k=>all.filter(g=>keys.get(g)===k));
  const known=new Set(ordered);
  const desired=[...ordered,...all.filter(g=>!known.has(g))];
  for(const g of all){const name=g.id||titles.get(g),k=keys.get(g);if(g.dataset.pqvGroupKey!==name)g.dataset.pqvGroupKey=name;if(k&&g.dataset.pqvParent!==k)g.dataset.pqvParent=k;mark(g,g.id==="localSymmetryLensPanel"?!effective(state,"local-symmetry"):!!k&&!corePanels.has(k)&&!state.visible[k],desiredHidden);}
  // Move only existing groups, preserving DOM nodes, input values and listeners.
  if(desired.some((g,i)=>g!==all[i])){
    const after=all[all.length-1]?.nextSibling||null;
    for(const g of desired)root.insertBefore(g,after);
  }
}
function branchVisible(key,state){
  for(let parent=childByKey.get(key)?.[2];parent;parent=childByKey.get(parent)?.[2]){if(category(key)!==category(parent))break;if(!state.prefs.expanded[parent])return false;}
  return true;
}
function branchButton(key,label){
  return children.some(c=>c[2]===key&&category(c[0])===category(key))?'<button type="button" class="pqvBranchToggle" data-pqv-branch="'+key+'" aria-label="Expand '+label+'" aria-expanded="false" title="Expand/collapse subplugins">▸</button>':'<span class="pqvBranchSpace" aria-hidden="true"></span>';
}
function syncRows(state,branchOnly=false){
  const list=state.list??=(state.panel.querySelector("[data-pqv-list]"));
  const rows=state.rows??=new Map([...list.children].filter(r=>r.dataset.pqvRow).map(r=>[r.dataset.pqvRow,r]));
  for(const [key,row] of rows)if(!visibilityKeys.includes(key)){row.remove();rows.delete(key);}
  for(const [key,m] of externalManifests){let row=rows.get(key);if(!row){list.insertAdjacentHTML('beforeend',userRowMarkup(m));row=list.lastElementChild;rows.set(key,row);}else{const label=row.querySelector('label'),title=m.name+' v'+m.version;if(label.textContent!==title)label.textContent=title;}}
  const originalOrder=state.order.flatMap(k=>[k,...childRows(k).map(c=>c[0])]);
  const order=["features","user"].flatMap(role=>originalOrder.filter(k=>category(k)===role));
  const currentOrder=[...list.children].filter(r=>r.dataset.pqvRow).map(r=>r.dataset.pqvRow);
  if(order.length!==currentOrder.length||order.some((k,i)=>currentOrder[i]!==k))for(const k of order)if(rows.has(k))list.append(rows.get(k));
  // Headers follow contiguous functional runs, so custom order can cross category boundaries.
  const headings=[];let previous=null;
  for(const key of order){
    if(childByKey.has(key))continue;
    const name=externalManifests.has(key)?"User Plugins":functionalSections.get(key)||"Other Tools";
    if(name!==previous){headings.push([name,rows.get(key)]);previous=name;}
  }
  const existing=[...list.querySelectorAll("[data-pqv-section]")];
  if(existing.length!==headings.length||headings.some(([name,row],i)=>existing[i]?.textContent!==name||existing[i]?.nextElementSibling!==row)){
    for(const h of existing)h.remove();
    for(const [name,row] of headings){const h=list.ownerDocument.createElement("div");h.className="small";h.dataset.pqvSection="functional";h.textContent=name;list.insertBefore(h,row);}
  }
  for(const [key,row] of rows){
    const hidden=!branchVisible(key,state);if(row.hidden!==hidden)row.hidden=hidden;
    const btn=row.querySelector("[data-pqv-branch]");
    if(btn){const open=!!state.prefs.expanded[key],value=String(open);if(btn.getAttribute("aria-expanded")!==value){btn.textContent=open?"▾":"▸";btn.setAttribute("aria-expanded",value);btn.setAttribute("aria-label",(open?"Collapse ":"Expand ")+row.querySelector("label").textContent);}}
  }
  if(branchOnly)return;
  for(const [key,,parent] of children){
    const input=rows.get(key).querySelector("input");
    const checked=effective(state,key),disabled=!(builtIns.has(parent)&&!builtIns.has(key))&&!effective(state,parent);if(input.checked!==checked)input.checked=checked;if(input.disabled!==disabled)input.disabled=disabled;
  }
  for(const [i,k] of state.order.entries()){
    const row=rows.get(k),input=row.querySelector("input"),up=row.querySelector("[data-pqv-move='-1']"),down=row.querySelector("[data-pqv-move='1']");
    if(input&&input.checked!==state.visible[k])input.checked=state.visible[k];
    const prev=adjacentIndex(state,k,-1),next=adjacentIndex(state,k,1);
    if(up.disabled!==(prev===i))up.disabled=prev===i;
    if(down.disabled!==(next===i))down.disabled=next===i;
  }
}
function switchMarkup(key){if(corePanels.has(key))return '<span class="small" title="Always available">Core</span><span class="pqvCoreSwitchSpace" aria-hidden="true"></span>';return (builtIns.has(key)?'<span class="small" title="Always available; switch changes panel visibility only">Built-in</span>':"")+'<input id="pqvSwitch-'+key+'" type="checkbox" role="switch" class="pqvPluginSwitch" '+(builtIns.has(key)?'data-pqv-display="'+key+'" aria-label="Show '+key+' panel"':'data-pqv-plugin="'+key+'"')+'>';}
function rowMarkup([key,label]){
  return '<div class="pqvPluginSwitchRow" data-pqv-row="'+key+'"><button type="button" class="pqvPluginGrip" data-pqv-grip aria-label="Drag '+label+'">⠿</button>'+branchButton(key,label)+'<label class="pqvPluginName" for="pqvSwitch-'+key+'">'+label+'</label><div class="pqvPluginMoves"><button type="button" data-pqv-move="-1" aria-label="Move '+label+' up">▲</button><button type="button" data-pqv-move="1" aria-label="Move '+label+' down">▼</button></div>'+switchMarkup(key)+'</div>';
}
function userRowMarkup(m){const label=escLabel(m.name+' v'+m.version);return rowMarkup([m.id,label]).replace(/<\/div>$/,'<details class="pqvUserMenu"><summary aria-label="Plugin options">⋯</summary><button type="button" data-pqv-user-action="update">Update from ZIP</button><button type="button" data-pqv-user-action="details">Details</button><button type="button" data-pqv-user-action="remove">Remove</button></details></div>');}
function childMarkup([key,label]){
  return '<div class="pqvPluginSwitchRow pqvPluginChild pqvPluginDepth'+childDepth(key)+'" data-pqv-row="'+key+'">'+branchButton(key,label)+'<label class="pqvPluginName" for="pqvSwitch-'+key+'">'+label+'</label>'+switchMarkup(key)+'</div>';
}
function adjacentIndex(state,key,dir){const from=state.order.indexOf(key);for(let i=from+dir;i>=0&&i<state.order.length;i+=dir)if(category(state.order[i])===category(key))return i;return from;}
function moveTo(root,state,key,index){
  const from=state.order.indexOf(key);if(from<0||index<0||index>=state.order.length||from===index||category(key)!==category(state.order[index]))return;
  state.order.splice(from,1);state.order.splice(index,0,key);savePrefs(root,state);refreshControls(root);
}
function bindReorder(root,state){
  const box=state.panel,list=box.querySelector("[data-pqv-list]"),win=root.ownerDocument.defaultView;
  let drag=null;
  const stop=()=>{if(!drag)return;drag.row.classList.remove("pqvPluginDragging");drag=null;};
  list.addEventListener("pointerdown",e=>{
    const handle=e.target.closest("[data-pqv-grip]");if(!handle||e.button!==0||drag)return;
    e.preventDefault();const row=handle.closest("[data-pqv-row]");drag={id:e.pointerId,key:row.dataset.pqvRow,row,startY:e.clientY,active:false};
    try{handle.setPointerCapture(e.pointerId);}catch{}
  });
  list.addEventListener("pointermove",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.active&&Math.abs(e.clientY-drag.startY)<5)return;
    drag.active=true;drag.row.classList.add("pqvPluginDragging");e.preventDefault();
    const bounds=box.getBoundingClientRect();
    if(e.clientY<bounds.top+38)box.scrollTop-=18;
    else if(e.clientY>bounds.bottom-38)box.scrollTop+=18;
    const rows=[...list.children].filter(r=>defaults.includes(r.dataset.pqvRow)&&category(r.dataset.pqvRow)===category(drag.key)),from=rows.indexOf(drag.row);
    let target=from;
    for(let i=0;i<rows.length;i++){if(i===from)continue;const r=rows[i].getBoundingClientRect(),mid=(r.top+r.bottom)/2;if(i<from&&e.clientY<mid){target=i;break;}if(i>from&&e.clientY>mid)target=i;}
    // Commit once at pointerup; the captured handle is never moved mid-gesture.
    drag.target=state.order.indexOf(rows[target]?.dataset.pqvRow);for(const row of rows)row.classList.toggle("pqvPluginDrop",row!==drag.row&&row===rows[target]);
  });
  function finish(e,commit){
    if(!drag||e.pointerId!==drag.id)return;
    const d=drag;stop();for(const row of list.children)row.classList.remove("pqvPluginDrop");
    if(commit&&d.active)moveTo(root,state,d.key,d.target??state.order.indexOf(d.key));
  }
  list.addEventListener("pointerup",e=>finish(e,true));list.addEventListener("pointercancel",e=>finish(e,false));list.addEventListener("lostpointercapture",e=>finish(e,false));win.addEventListener("blur",()=>{stop();for(const row of list.children)row.classList.remove("pqvPluginDrop");});
}
const find=(root,id)=>{const el=root.ownerDocument.getElementById(id);return el&&root.contains(el)?el:root.querySelector("#"+CSS.escape(id));};
export function setControlSearchOpen(root,open){
  const box=find(root,"controlSearchBox"),btn=find(root,"controlSearchToggle");
  if(!box||!btn)return;
  box.hidden=!open;btn.setAttribute("aria-expanded",String(open));
}
if(typeof window!=="undefined")window.pqcaSetControlSearchOpen=setControlSearchOpen;
function style(doc){
  if(doc.getElementById("pqvPluginUiStyle"))return;
  const s=doc.createElement("style");s.id="pqvPluginUiStyle";
  s.textContent=".pqvPluginUiFiltered{display:none!important}.pqvPluginUiBox{border:1px solid #ddd;border-radius:6px;padding:6px 8px;margin:0 0 8px}.pqvPluginUiRow{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}.pqvPluginUiRow button[aria-pressed=true]{background:#1976d2;color:white;border-color:#0d47a1}";
  s.textContent+=`
#pqvPluginsPanel{position:fixed;right:var(--pqcaOverlayPanelRight,12px);top:var(--pqcaOverlayPanelTop,52px);z-index:2300;width:var(--pqcaControlPanelW,25vw);height:var(--pqcaControlPanelH,calc(100vh - 64px));max-width:calc(100vw - 24px);max-height:calc(100vh - var(--pqcaOverlayPanelTop,52px) - 12px);min-width:0;box-sizing:border-box;overflow:auto;border-radius:12px;background:rgba(251,251,251,.98);box-shadow:0 14px 38px rgba(0,0,0,.24);backdrop-filter:blur(5px);padding:8px 12px}
#pqvPluginsPanel:not([open]){display:none!important}
#pqvPluginsPanel>summary{position:sticky;top:-8px;z-index:4;min-height:36px;display:flex;align-items:center;gap:8px;padding:6px 6px 6px 24px;margin:0 -4px 8px;border-radius:9px;box-sizing:border-box;background:rgba(245,248,252,.96);cursor:pointer;list-style:none}
#pqvPluginsPanel>summary::-webkit-details-marker{display:none}
#pqvPluginsPanel>summary:before{content:"▼";position:absolute;left:7px}
.pqvPluginSwitchRow{display:flex;align-items:center;gap:6px;padding:8px 2px;border-bottom:1px solid #ddd}
.pqvPluginName{display:flex;flex:1;min-width:0;justify-content:space-between;flex-wrap:nowrap;overflow-wrap:anywhere;cursor:pointer}
.pqvCoreSwitchSpace{flex:0 0 42px}.pqvPluginGrip{touch-action:none;cursor:grab;padding:4px;font-size:18px;line-height:1}
.pqvPluginMoves{display:flex;flex-direction:column;gap:2px}
.pqvPluginMoves button{font-size:10px;padding:2px 4px;line-height:1.1}
.pqvPluginDragging{opacity:.6}.pqvPluginDrop{outline:2px solid #1976d2;outline-offset:-2px}
#controlPanel > .grp.pqvPluginUiFiltered,#main.overlayPanels #controlPanel > .grp.pqvPluginUiFiltered,.pqcaPopoutWrap #controlPanel > .grp.pqvPluginUiFiltered{display:none!important}
.pqvPluginSwitchRow:last-child{border-bottom:0}
.pqvPluginSwitchRow[hidden]{display:none!important}.pqvPluginSwitchRow:not(.pqvPluginChild)>.pqvPluginName{font-size:14px;font-weight:700}.pqvPluginChild{margin-left:40px;padding-left:10px;border-left:2px solid #a3b5ca;background:rgba(100,130,165,.055)}.pqvPluginChild>.pqvPluginName{font-size:12px;font-weight:400}.pqvPluginDepth2{margin-left:60px}.pqvBranchToggle,.pqvBranchSpace{width:22px;flex:0 0 22px;box-sizing:border-box}.pqvBranchToggle{padding:2px 0;line-height:1.2;color:#465d76;font-size:15px}
.pqvPluginChild:has(input:disabled){opacity:.55}
.pqvPluginSwitch:disabled{cursor:default}
.pqvPluginSwitch{appearance:none;-webkit-appearance:none;position:relative;width:42px;height:24px;border:1px solid #999;border-radius:99px;background:#aaa;padding:0;margin:0;flex:0 0 42px;cursor:pointer;transition:background .15s}
.pqvPluginSwitch:before{content:"";position:absolute;width:18px;height:18px;left:2px;top:2px;background:#fff;border-radius:50%;box-shadow:0 1px 3px #777;transition:transform .15s}
.pqvPluginSwitch:checked{background:#1976d2;border-color:#0d47a1}
.pqvPluginSwitch:checked:before{transform:translateX(18px)}
.pqvPluginSwitch:focus-visible{outline:2px solid #ff9800;outline-offset:2px}
.pqvPluginUiFiltered{display:none!important}
.pqvMathTau{font-family:Arial,"Times New Roman",serif;font-style:normal;text-transform:none}
#controlSearchToggle{flex:0 0 28px}
#controlPanel>summary{flex-wrap:wrap}
#controlPanel .controlSearchBox[hidden]{display:none!important}
#pqvControlTop{position:sticky;top:var(--pqvControlTopInset,36px);z-index:3;background:#fbfbfb;padding:1px 0 0;isolation:isolate}
.pqcaPopoutWrap #pqvControlTop{z-index:9}
.pqcaPopoutWrap :is(#materialsGroup,#blenderExportGroup){display:none!important}
#pqvControlTop .controlSearchBox{position:static;z-index:auto}
#pqvControlTop #pqvSettingsDetail{margin-bottom:4px}
@media(max-width:720px){#pqvPluginsPanel{width:calc(100vw - 24px)}}
.pqcaPopoutWrap #pqvPluginsPanel{position:static;box-shadow:none;width:100%;height:auto;max-width:none;max-height:none;padding:6px 8px;margin:0 0 8px}
`;
  doc.head.append(s);
}
function detailMarkup(){return '<div class="pqvPluginUiRow" role="group" aria-label="Settings detail">'+levels.map(v=>'<button type="button" data-pqv-detail="'+v+'">'+v[0].toUpperCase()+v.slice(1)+'</button>').join("")+'</div>';}
function updateDetail(root,state){
  for(const b of root.querySelectorAll("[data-pqv-detail]")){const value=String(b.dataset.pqvDetail===state.level);if(b.getAttribute("aria-pressed")!==value)b.setAttribute("aria-pressed",value);}
}
function mark(el,hide,desired){if(!el)return;if(desired){if(hide)desired.add(el);else desired.delete(el);}else el.classList.toggle(filtered,hide);}
function filterParameters(root,descriptors,state,required=()=>false,desired){
  const rows=new Map(),ids=new Set(descriptors.map(s=>s.controlId));
  for(const s of descriptors){
    const e=find(root,s.controlId);if(!e)continue;
    const row=e.closest("label")||e;
    const rank=required(e)?0:Math.max(0,levels.indexOf(s.level));
    rows.set(row,Math.min(rows.get(row)??2,rank));
  }
  for(const [row,rank] of rows){
    // A row can contain an unclassified control: never hide that control.
    const others=[...row.querySelectorAll("input,select,textarea,button")].some(e=>!ids.has(e.id));
    const hide=!others&&rank>levels.indexOf(state.level),focused=hide&&row.contains(root.ownerDocument.activeElement);
    if(focused&&desired)state.focusExempt.add(row);
    mark(row,hide&&!focused,desired);
  }
}
export function refreshPluginPanel(root){
  const state=states.get(root);if(!state)return;
  updateDetail(root,state);
  syncRows(state);
  // Calculate the final presentation once; never unhide and rehide unchanged rows.
  const desired=new Set();state.focusExempt=new Set();
  arrangeGroups(root,state,desired);
  if(!find(root,"controlSearchInput")?.value.trim()){
    filterParameters(root,state.schemas(),state,undefined,desired);
    for(const el of root.querySelectorAll("[data-pqv-min-level]")){const hide=levels.indexOf(el.dataset.pqvMinLevel)>levels.indexOf(state.level);const focused=hide&&el.contains(root.ownerDocument.activeElement);if(focused)state.focusExempt.add(el);mark(el,hide&&!focused,desired);}
    const light=find(root,"polyLightMode")?.closest("details"),focused=light?.contains(root.ownerDocument.activeElement);
    if(light&&state.level==="basic"&&focused)state.focusExempt.add(light);
    mark(light,state.level==="basic"&&!focused,desired);
  }
  applyChildVisibility(root,state,desired);
  for(const el of root.querySelectorAll("."+filtered))if(!desired.has(el))el.classList.remove(filtered);
  for(const el of desired)if(!el.classList.contains(filtered))el.classList.add(filtered);
  root.dataset.pqvReady='1';
}
export function mountPluginPanel(root,schemas,previous=null){
  if(!root||states.has(root))return;
  const inherited=previous&&states.get(previous);
  const prefs=inherited?.prefs??{...loadPrefs(root.ownerDocument),level:"basic"};
  const state={prefs,schemas,get order(){return prefs.order;},set order(v){prefs.order=v;},get visible(){return prefs.visible;},get level(){return prefs.level;},set level(v){prefs.level=v;}};
  states.set(root,state);controls.add(root);style(root.ownerDocument);
  const doc=root.ownerDocument,main=doc===document;
  let box=find(root,"pqvPluginsPanel");
  if(!box){
    box=doc.createElement("details");box.id="pqvPluginsPanel";box.className="panel";
    box.innerHTML='<summary><b>Plugins</b></summary><div class="grp"><div class="pqvPluginUiRow"><button type="button" data-pqv-all="show">Enable all</button><button type="button" data-pqv-all="hide">Disable all</button><button type="button" data-pqv-reset>Reset order</button><button type="button" data-pqv-user-action="install">+ Install Plugin</button></div><div data-pqv-list>'+parents.map(p=>(externalManifests.has(p[0])?userRowMarkup(externalManifests.get(p[0])):rowMarkup(p))+childRows(p[0]).map(childMarkup).join("")).join("")+'</div></div>';
    if(main)doc.getElementById("main").append(box);
    else {box.open=true;(find(root,"pqvControlTop")||find(root,"controlSearchBox")).after(box);}
  }
  state.panel=box;
  let d=find(root,"pqvSettingsDetail");
  if(!d){d=doc.createElement("div");d.id="pqvSettingsDetail";d.className="pqvPluginUiBox";d.innerHTML=detailMarkup();}
  const search=find(root,"controlSearchBox"),summary=root.querySelector(":scope > summary");
  let top=find(root,"pqvControlTop");
  if(!top){top=doc.createElement("div");top.id="pqvControlTop";summary.after(top);}
  top.append(d,search);
  const positionTop=()=>{const css=doc.defaultView.getComputedStyle(summary),inset=parseFloat(css.top)||0;top.style.setProperty("--pqvControlTopInset",Math.max(0,summary.offsetHeight+inset)+"px");};
  positionTop();if(previous&&previous.ownerDocument===doc)inherited?.topObserver?.disconnect();const ro=new doc.defaultView.ResizeObserver(positionTop);ro.observe(summary);state.topObserver=ro;
  // Main owns the search query; each panel can expose the same search input.
  if(main)root.addEventListener("click",e=>{
    const btn=e.target.closest("#controlSearchToggle");if(!btn)return;
    e.preventDefault();e.stopPropagation();const open=search.hidden;setControlSearchOpen(root,open);
    const inp=find(root,"controlSearchInput");
    if(open){inp.focus();inp.select();}else{inp.value="";window.pqcaApplyControlSearch(root);refreshPluginPanel(root);btn.focus();}
  });
  if(main){
    const dock=doc.getElementById("pqcaPanelToggleDock");
    const btn=doc.getElementById("pqcaPluginsPanelToggle")||doc.createElement("button");btn.id="pqcaPluginsPanelToggle";btn.type="button";btn.className="pqcaPanelIconBtn";btn.title="Plugins Panel";btn.setAttribute("aria-label","Toggle plugins panel");btn.setAttribute("aria-controls",box.id);
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v5h4V3h7v7h-5v4h5v7h-7v-5h-4v5H3v-7h5v-4H3z"></path></svg>';
    if(btn.parentElement!==dock)dock.append(btn);
    const sync=()=>{btn.classList.toggle("active",box.open);btn.setAttribute("aria-pressed",String(box.open));btn.setAttribute("aria-expanded",String(box.open));};
    btn.addEventListener("click",()=>{box.open=!box.open;sync();});
    box.addEventListener("toggle",()=>{if(box.open){root.open=false;const sel=doc.getElementById("selectionPanel");if(sel)sel.open=false;}sync();});
    for(const peer of [root,doc.getElementById("selectionPanel")])peer?.addEventListener("toggle",()=>{if(peer.open){box.open=false;sync();}});
    sync();
  }
  box.addEventListener("change",e=>{
    const display=e.target.dataset.pqvDisplay;if(display&&builtIns.has(display)&&!corePanels.has(display)){e.stopPropagation();state.visible[display]=e.target.checked;savePrefs(root,state);refreshControls(root);return;}
    const id=e.target.dataset.pqvPlugin;
    if(id&&Object.hasOwn(state.visible,id)&&!e.target.disabled){e.stopPropagation();if(window.pqcaCanSetPluginEnabled?.(id,e.target.checked)===false){refreshControls(root);return;}state.visible[id]=e.target.checked;savePrefs(root,state);refreshControls(root);window.pqcaSyncPluginActivation?.();}
  });
  box.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.pqvUserAction){e.stopPropagation();if(main)window.pqcaUserPluginAction?.(b.dataset.pqvUserAction,b.closest("[data-pqv-row]")?.dataset.pqvRow);else window.alert("Manage user plugins in Main.");return;}
    if(b.dataset.pqvBranch){e.stopPropagation();const k=b.dataset.pqvBranch;state.prefs.expanded[k]=!state.prefs.expanded[k];savePrefs(root,state);refreshControls(root,true);return;}
    if(b.dataset.pqvAll){e.stopPropagation();for(const k of visibilityKeys){if(builtIns.has(k))continue;const on=b.dataset.pqvAll==="show";if(window.pqcaCanSetPluginEnabled?.(k,on,true)!==false)state.visible[k]=on;}}
    else if(b.hasAttribute("data-pqv-reset")){e.stopPropagation();state.order=[...defaults];}
    else if(b.dataset.pqvMove){e.stopPropagation();const k=b.closest("[data-pqv-row]").dataset.pqvRow;moveTo(root,state,k,adjacentIndex(state,k,Number(b.dataset.pqvMove)));return;}
    else return;
    savePrefs(root,state);refreshControls(root);window.pqcaSyncPluginActivation?.();
  });
  root.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(levels.includes(b.dataset.pqvDetail)){e.stopPropagation();state.level=b.dataset.pqvDetail;refreshControls(root);}
  });
  bindReorder(root,state);
  // Existing search handler runs first; this only removes/restores our own filter.
  root.addEventListener("input",e=>{if(e.target.id==="controlSearchInput")queueMicrotask(()=>refreshPluginPanel(root));});
  root.addEventListener("click",e=>{if(e.target.closest("#controlSearchClear"))queueMicrotask(()=>refreshPluginPanel(root));});
  // Folding headings and normal inputs do not change parameter filtering.
  root.addEventListener("focusout",e=>{if([...state.focusExempt||[]].some(row=>row.contains(e.target)&&!row.contains(e.relatedTarget)))queueMicrotask(()=>refreshPluginPanel(root));});
  refreshPluginPanel(root);
}
export function mountSliceDetail(doc){
  const root=doc.querySelector(".side");if(!root||states.has(root))return;
  const state={level:"basic"};states.set(root,state);style(doc);
  const box=doc.createElement("div");box.className="pqvPluginUiBox";box.id="pqvSliceDetail";box.innerHTML=detailMarkup();root.prepend(box);
  const schemas=Object.values(sliceParameterSchemas);
  function apply(){
    updateDetail(root,state);
    for(const el of root.querySelectorAll("."+filtered))el.classList.remove(filtered);
    filterParameters(root,schemas,state,e=>!!e.closest("#pointNormalBox,#threePointsBox")||
      (find(root,"contours")?.checked&&find(root,"contourMode")?.value==="manual"&&["contourMode","contourValues"].includes(e.id))||
      (["scalarCb","glyphCb"].some(k=>e.id.startsWith(k)&&["manual","symmetric"].includes(find(root,k+"Range")?.value)&&/Range|Min|Max$/.test(e.id))));
  }
  root.addEventListener("click",e=>{const b=e.target.closest("button[data-pqv-detail]");if(b){e.stopPropagation();state.level=b.dataset.pqvDetail;apply();}});
  root.addEventListener("change",()=>apply());
  root.addEventListener("focusout",()=>queueMicrotask(apply));
  apply();
}
