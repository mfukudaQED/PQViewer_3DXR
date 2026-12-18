// Plugin presentation and enable preferences; lifecycle is delegated to Main.
import {sliceParameterSchemas} from "../plugins/slice/parameters.js";
const levels=["basic","advanced","expert"];
const states=new WeakMap();
const controls=new Set();
const filtered="pqvPluginUiFiltered";
// Section markers are local presentation preferences, not model or scene settings.
const sectionMarkerKey="pqviewer.section-markers.v1";
const markerDefaults=Object.freeze({icon:"none",colorMode:"auto",color:"#9278b6",size:"medium",opacity:100});
const markerSizes=Object.freeze({small:12,medium:14,large:18});
const markerSvgs=Object.freeze({
  sakura:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="-14 -14 28 28"><defs><mask id="cut" maskUnits="userSpaceOnUse" x="-15" y="-15" width="30" height="30"><rect x="-15" y="-15" width="30" height="30" fill="white"/></mask></defs><g fill="currentColor" mask="url(#cut)"><path d="M0,-2 C-3,-4 -5,-8 -3,-11 Q-1,-13 0,-10 Q1,-13 3,-11 C5,-8 3,-4 0,-2Z" transform="rotate(0)"/><path d="M0,-2 C-3,-4 -5,-8 -3,-11 Q-1,-13 0,-10 Q1,-13 3,-11 C5,-8 3,-4 0,-2Z" transform="rotate(72)"/><path d="M0,-2 C-3,-4 -5,-8 -3,-11 Q-1,-13 0,-10 Q1,-13 3,-11 C5,-8 3,-4 0,-2Z" transform="rotate(144)"/><path d="M0,-2 C-3,-4 -5,-8 -3,-11 Q-1,-13 0,-10 Q1,-13 3,-11 C5,-8 3,-4 0,-2Z" transform="rotate(216)"/><path d="M0,-2 C-3,-4 -5,-8 -3,-11 Q-1,-13 0,-10 Q1,-13 3,-11 C5,-8 3,-4 0,-2Z" transform="rotate(288)"/></g></svg>',
  uguisu:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="11" cy="10" r="7.5" fill="currentColor" opacity="1"/><circle cx="5" cy="15" r="4" fill="currentColor" opacity="0.76"/><circle cx="17" cy="17" r="5" fill="currentColor" opacity="0.9"/></svg>',
  rabbit:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><ellipse cx="8" cy="7" rx="2.5" ry="6" transform="rotate(-12 8 7)"/><ellipse cx="15" cy="7" rx="2.5" ry="6" transform="rotate(12 15 7)"/><ellipse cx="12" cy="16" rx="8" ry="7"/></svg>'
});
const markerImages=Object.freeze(Object.fromEntries(Object.entries(markerSvgs).map(([id,svg])=>[id,'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'])));
const markerNames=Object.freeze({none:"None",sakura:"Sakura",uguisu:"Uguisu Ball",rabbit:"Rabbit"});
let markerPrefs;
function sectionMarkerPreference(raw={}){
  return {
    icon:Object.hasOwn(markerNames,raw?.icon)?raw.icon:markerDefaults.icon,
    colorMode:["auto","accent","custom"].includes(raw?.colorMode)?raw.colorMode:markerDefaults.colorMode,
    color:typeof raw?.color==="string"&&/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:markerDefaults.color,
    size:Object.hasOwn(markerSizes,raw?.size)?raw.size:markerDefaults.size,
    opacity:Number.isFinite(raw?.opacity)?Math.min(100,Math.max(0,Math.round(raw.opacity))):markerDefaults.opacity
  };
}
function readSectionMarkers(win){
  try{return sectionMarkerPreference(JSON.parse(win.localStorage.getItem(sectionMarkerKey)||"{}"));}
  catch{return sectionMarkerPreference();}
}
function updateSectionMarkerRoots(){
  for(const root of controls){
    if(root.isConnected&&!root.ownerDocument.defaultView?.closed)applySectionMarkers(root,states.get(root));
  }
}
function setSectionMarkers(patch){
  markerPrefs=sectionMarkerPreference({...markerPrefs,...patch});
  try{document.defaultView.localStorage.setItem(sectionMarkerKey,JSON.stringify(markerPrefs));}catch{/* Keep session preferences if storage is unavailable. */}
  updateSectionMarkerRoots();
}
function applySectionMarkers(root,state){
  if(!state?.markerPanel||!markerPrefs)return;
  const p=markerPrefs,accent=document.documentElement.style.getPropertyValue("--helpAccent").trim();
  const markerColor=p.colorMode==="custom"?p.color:p.colorMode==="accent"&&/^#[0-9a-f]{6}$/i.test(accent)?accent:p.colorMode==="accent"?"#1976d2":themeRole("marker");
  const signature=JSON.stringify([p,markerColor]);
  if(state.markerSignature===signature)return;
  state.markerSignature=signature;
  root.dataset.pqvMarker=p.icon;
  root.style.setProperty("--pqv-marker-image",markerImages[p.icon]||"none");
  root.style.setProperty("--pqv-marker-size",markerSizes[p.size]+"px");
  root.style.setProperty("--pqv-marker-opacity",String(p.opacity/100));
  root.style.setProperty("--pqv-marker-color",markerColor);
  const panel=state.markerPanel;
  for(const button of panel.querySelectorAll("[data-pqv-marker-choice]"))button.setAttribute("aria-pressed",String(button.dataset.pqvMarkerChoice===p.icon));
  for(const field of panel.querySelectorAll("[data-pqv-marker-setting]")){
    const value=String(p[field.dataset.pqvMarkerSetting]);
    if(field.value!==value)field.value=value;
  }
  panel.querySelector('[data-pqv-marker-setting="color"]').disabled=p.colorMode!=="custom";
  panel.querySelector("[data-pqv-marker-percent]").textContent=p.opacity+"%";
}
function mountSectionMarkers(root,state){
  if(!markerPrefs)markerPrefs=readSectionMarkers(document.defaultView);
  const doc=root.ownerDocument;
  let panel=root.querySelector("#pqvSectionMarkers");
  if(!panel){
    const group=groups(root).find(g=>titleOf(g)==="Appearance / Rendering");
    const grid=group?.querySelector(":scope > .grid");if(!grid)return;
    panel=doc.createElement("details");panel.className="foldTab";panel.id="pqvSectionMarkers";
    panel.innerHTML='<summary>Section markers</summary><div class="foldTabBody"><div class="pqvMarkerGallery" role="group" aria-label="Section marker icon">'+
      Object.entries(markerNames).map(([id,label])=>'<button type="button" data-pqv-marker-choice="'+id+'" aria-pressed="false"><span class="pqvMarkerSwatch" aria-hidden="true">'+(id==="none"?"—":"")+'</span><span>'+label+'</span></button>').join("")+
      '</div><div class="pqvMarkerRows"><label>Color <select data-pqv-marker-setting="colorMode"><option value="auto">Auto</option><option value="accent">Accent</option><option value="custom">Custom</option></select><input type="color" data-pqv-marker-setting="color" aria-label="Custom section marker color" value="#9278b6"></label><label>Size <select data-pqv-marker-setting="size"><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label><label>Opacity <input type="range" data-pqv-marker-setting="opacity" min="0" max="100" step="1" value="100"><output data-pqv-marker-percent>100%</output></label><button type="button" data-pqv-marker-reset>Reset</button></div></div>';
    grid.append(panel);
  }
  state.markerPanel=panel;
  for(const b of panel.querySelectorAll("[data-pqv-marker-choice]")){
    const icon=b.querySelector(".pqvMarkerSwatch");
    if(icon&&markerImages[b.dataset.pqvMarkerChoice])icon.style.setProperty("--pqv-gallery-image",markerImages[b.dataset.pqvMarkerChoice]);
  }
  // These controls have no scientific command IDs; handle them entirely in this panel.
  panel.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-pqv-marker-reset")){e.stopPropagation();setSectionMarkers(markerDefaults);}
    else if(b.dataset.pqvMarkerChoice){e.stopPropagation();setSectionMarkers({icon:b.dataset.pqvMarkerChoice});}
  });
  const edit=e=>{
    const field=e.target,key=field.dataset.pqvMarkerSetting;if(!key)return;
    e.stopPropagation();setSectionMarkers({[key]:key==="opacity"?Number(field.value):field.value});
  };
  panel.addEventListener("input",edit);panel.addEventListener("change",edit);
  applySectionMarkers(root,state);
}
if(typeof window!=="undefined"){
  window.addEventListener("storage",e=>{
    if(e.key===sectionMarkerKey){markerPrefs=readSectionMarkers(window);updateSectionMarkerRoots();}
  });
  // The detached panel does not inherit the main document’s runtime accent variable.
  new window.MutationObserver(()=>{if(markerPrefs?.colorMode==="accent")updateSectionMarkerRoots();}).observe(document.documentElement,{attributes:true,attributeFilter:["style"]});
}

// UI-only color roles never enter the scientific scene configuration or history.
const uiThemeKey="pqviewer.ui-theme.v1",uiThemeDefault="lavender";
const uiThemeRoles=["accent","strong","strong2","soft","soft2","bg","surface","input","ink","line","muted","marker","activeText"];
const uiThemes={
  lavender:["Lavender","#7226dc","#6521d5","#9134e8","#f2ecff","#e6d6ff","#fcfcff","#ffffff","#fafaff","#19172c","#d6d7e9","#776e89","#9278b6","#ffffff"],
  sakura:["Sakura","#c56687","#a94970","#bd587d","#fcebf0","#f7dce6","#fffafc","#ffffff","#fff7fa","#36232c","#e7ced7","#876476","#c07894","#ffffff"],
  mint:["Mint","#308f7d","#237666","#308f7d","#ebf8f3","#cdede4","#f7fcfa","#ffffff","#f5fcf9","#1d342e","#c9e2da","#527d70","#5caa97","#ffffff"],
  ocean:["Ocean","#3579c7","#2865a8","#3579c7","#edf5ff","#d9e8fa","#f8faff","#ffffff","#f5f9ff","#1b304b","#c9dbea","#647e9a","#6899cd","#ffffff"],
  matcha:["Matcha","#768c48","#5f7636","#748a43","#f2f5e9","#e4ebd6","#fafbf6","#ffffff","#f8faef","#2a3320","#d7dec7","#6e7c55","#8fa65a","#ffffff"],
  peach:["Peach","#cc805c","#a95a3b","#bb6b47","#fff0e9","#f8e1d5","#fffaf7","#ffffff","#fff7f2","#3e2b23","#ead2c6","#92705e","#d0957a","#ffffff"],
  graphite:["Graphite","#626b7d","#4e596a","#626b7d","#f1f3f6","#e2e5eb","#fafafc","#ffffff","#f6f7f9","#242a35","#d5d9e0","#6f7785","#8993a4","#ffffff"],
  midnight:["Midnight","#a994e8","#a994e8","#c1aff6","#39324f","#463a60","#24222d","#2d293b","#332e43","#f0ecfa","#514962","#b6adc9","#c2a9ef","#24222d"],
  legacy:["Legacy","#1976d2","#1976d2","#1976d2","#eaf2f9","#e0ecf7","#fbfbfb","#ffffff","#ffffff","#222222","#cccccc","#666666","#1976d2","#ffffff"]
};
const themeDocuments=new Set();
const validUiTheme=id=>Object.hasOwn(uiThemes,id)?id:uiThemeDefault;
function readUiTheme(){
  try{return validUiTheme(document.defaultView.localStorage.getItem(uiThemeKey));}
  catch{return uiThemeDefault;}
}
let uiTheme=typeof document==="undefined"?uiThemeDefault:readUiTheme();
function themeRole(role){return uiThemes[uiTheme][1+uiThemeRoles.indexOf(role)];}
function applyUiThemeDocument(doc){
  if(!doc?.documentElement||doc.defaultView?.closed)return;
  themeDocuments.add(doc);
  const html=doc.documentElement;
  html.dataset.pqvUiTheme=uiTheme;
  for(const role of uiThemeRoles)html.style.setProperty("--pqv-ui-"+role,themeRole(role));
  for(const b of doc.querySelectorAll("[data-pqv-ui-theme-choice]"))b.setAttribute("aria-pressed",String(b.dataset.pqvUiThemeChoice===uiTheme));
}
function updateUiThemes(){
  for(const doc of themeDocuments){
    if(!doc.defaultView||doc.defaultView.closed)themeDocuments.delete(doc);
    else applyUiThemeDocument(doc);
  }
  updateSectionMarkerRoots();
  for(const root of controls){if(root.isConnected)states.get(root)?.navigatorRefresh?.();}
}
function setUiTheme(id){
  uiTheme=validUiTheme(id);
  try{document.defaultView.localStorage.setItem(uiThemeKey,uiTheme);}catch{/* Use an in-memory preference if storage is unavailable. */}
  updateUiThemes();
}
function mountUiTheme(root){
  const doc=root.ownerDocument;
  let panel=root.querySelector("#pqvUITheme");
  if(!panel){
    const group=groups(root).find(g=>titleOf(g)==="Appearance / Rendering");
    const grid=group?.querySelector(":scope > .grid");if(!grid)return;
    panel=doc.createElement("details");panel.className="foldTab";panel.id="pqvUITheme";
    panel.innerHTML='<summary>UI Theme</summary><div class="foldTabBody"><div class="pqvThemeGallery" role="group" aria-label="UI theme">'+
      Object.entries(uiThemes).map(([id,p])=>'<button type="button" data-pqv-ui-theme-choice="'+id+'" aria-pressed="false"><span class="pqvThemeChips" aria-hidden="true">'+
        ["accent","soft2","surface","ink"].map(role=>'<i style="background:'+p[1+uiThemeRoles.indexOf(role)]+'"></i>').join("")+
        '</span><span>'+p[0]+'</span></button>').join("")+
      '</div><button type="button" data-pqv-ui-theme-reset>Reset theme</button></div>';
    grid.append(panel);
  }
  panel.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-pqv-ui-theme-reset")){e.stopPropagation();setUiTheme(uiThemeDefault);}
    else if(b.dataset.pqvUiThemeChoice){e.stopPropagation();setUiTheme(b.dataset.pqvUiThemeChoice);}
  });
  applyUiThemeDocument(doc);
}
if(typeof window!=="undefined"){
  window.pqcaMountUiThemeDocument=applyUiThemeDocument;
  window.addEventListener("storage",e=>{if(e.key===uiThemeKey){uiTheme=readUiTheme();updateUiThemes();}});
}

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
const marks={
  "file-data":"M3 6h7l2 2h9v11H3z M3 11h18",
  appearance:"M12 3a9 9 0 1 0 0 18c5 0-2-7 5-7 7 0 4-11-5-11 M7 12h1 M10 8h1 M15 8h1",
  "atoms-bonds":"M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M6 15l5-7m2 0 5 7",
  materials:"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M7 11q1-4 5-4 M6 18q10 0 13-11",
  polyhedra:"M12 2 3 9l9 13 9-13z M3 9l9 4 9-4 M12 2v20",
  supercell:"M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M3 12l9 5 9-5 M7.5 9.5l9-5",
  md:"M6 4v16l13-8z", "camera-view":"M3 7h5l2-3h4l2 3h5v13H3z M8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
  symmetry:"M12 2v20M8 6 2 16h6z M16 6l6 10h-6z",
  "local-symmetry":"M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 2v5m0 10v5M2 12h5m10 0h5",
  reciprocal:"M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10",
  unfolding:"M3 19Q8 4 21 5 M3 5q12 0 18 14 M12 3v18",
  builder:"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.2-3.2a5.6 5.6 0 0 1-7.3 7.3l-7.7 7.7a2 2 0 0 1-2.8-2.8l7.7-7.7a5.6 5.6 0 0 1 7.3-7.3ZM5 19l.2-.2",
  interface:"M3 7h18l-4-4M21 17H3l4 4",field:"M2 12C5-2 9 2 12 12s7 14 10 0",
  objects:"M2 12l6-9 6 9z M9 17a5 5 0 1 0 10 0 5 5 0 1 0-10 0",
  speck:"M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2",
  webxr:"M2 6h20v12h-7l-3-4-3 4H2z M6 11h2m8 0h2",
  keymap:"M2 5h20v14H2z M6 10h1m4 0h1m4 0h1M8 15h8",
  "debug-status":"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 11v6m0-10v.5",
  "blender-export":"M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5",
  layers:"M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5",
  panel:"M2 4h20v16H2z M9 4v16",menu:"M4 6h16M4 12h16M4 18h16",
  eye:"M2 12Q12-2 22 12Q12 26 2 12 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0"
};
const artwork={"symmetry":"<path d=\"M12 2v3m0 3v3m0 3v3m0 3v2M8 5 2 9v6l6 4ZM16 5l6 4v6l-6 4Z\"/>","unfolding":"<path stroke-width=\"2.6\" d=\"M2 18C6 18 7 5 12 5s6 13 10 13\"/><path stroke-width=\"1.15\" d=\"M2 6C6 6 7 19 12 19S18 6 22 6\"/><circle cx=\"12\" cy=\"5\" r=\"2\" stroke=\"none\" fill=\"currentColor\"/>","interface":"<path d=\"M2 12h20\"/><circle cx=\"5\" cy=\"6\" r=\"2.2\"/><circle cx=\"5\" cy=\"18\" r=\"2.3\" stroke=\"none\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"6\" r=\"2.2\"/><circle cx=\"12\" cy=\"18\" r=\"2.3\" stroke=\"none\" fill=\"currentColor\"/><circle cx=\"19\" cy=\"6\" r=\"2.2\"/><circle cx=\"19\" cy=\"18\" r=\"2.3\" stroke=\"none\" fill=\"currentColor\"/>","vector":"<path d=\"M3 10l6-6H5M9 4v4M14 9l7-4-1 4M21 5l-4-1M4 21l3-7-4 2M7 14l2 4M14 21l6-6h-4m4 0v4\"/><circle cx=\"3\" cy=\"10\" r=\"1.4\" stroke=\"none\" fill=\"currentColor\"/><circle cx=\"14\" cy=\"9\" r=\"1.4\" stroke=\"none\" fill=\"currentColor\"/><circle cx=\"4\" cy=\"21\" r=\"1.4\" stroke=\"none\" fill=\"currentColor\"/><circle cx=\"14\" cy=\"21\" r=\"1.4\" stroke=\"none\" fill=\"currentColor\"/>","rcp":"<path d=\"M2 12C2 2 12 2 17 5S23 17 17 20 2 20 2 12ZM3 8C14 7 7 18 20 16M12 4c4 2 1 7 9 7\"/>"};
const pluginSvg=k=>Object.hasOwn(artwork,k)?'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+artwork[k]+'</svg>':'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+(k==="atom"?[0,60,120].map(a=>'<ellipse cx="12" cy="12" rx="11" ry="4.3" transform="rotate('+a+' 12 12)"/>').join("")+'<circle cx="12" cy="12" r="1"/>':'<path d="'+(marks[k]||marks.layers)+'"/>')+'</svg>';
const quickIcons={supercell:"pqvQuickCell","atoms-bonds":"pqvQuickAtoms",reciprocal:"pqvQuickBZ"};
function managerIcon(key){
  const source=document.getElementById(quickIcons[key])?.querySelector("svg");
  if(source){const copy=source.cloneNode(true);copy.setAttribute("width","20");copy.setAttribute("height","20");copy.setAttribute("aria-hidden","true");return copy.outerHTML;}
  return pluginSvg(key);
}
const managerGlyph=(path)=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
const moveGlyph=dir=>managerGlyph(dir<0?'<path d="m6 15 6-6 6 6"/>':'<path d="m6 9 6 6 6-6"/>');
const gripGlyph=managerGlyph('<g fill="currentColor" stroke="none">'+[6,12,18].map(y=>[9,15].map(x=>'<circle cx="'+x+'" cy="'+y+'" r="1.5"/>').join("")).join("")+'</g>');
function branchButton(key,label){
  return children.some(c=>c[2]===key&&category(c[0])===category(key))?'<button type="button" class="pqvBranchToggle" data-pqv-branch="'+key+'" aria-label="Expand '+label+'" aria-expanded="false" title="Expand/collapse subplugins">▸</button>':'<span class="pqvBranchSpace" aria-hidden="true"></span>';
}
function syncRows(state,branchOnly=false){
  if(!state?.panel)return;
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
  const tokens=state.reordering?[]:(state.managerQuery||"").replaceAll("-"," ").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches=key=>{const row=rows.get(key);const hay=(key+" "+(row?.querySelector("label")?.textContent||"")).replaceAll("-"," ").toLowerCase();return tokens.every(t=>hay.includes(t));};
  const matchesBranch=key=>matches(key)||childRows(key).some(c=>matches(c[0]));
  for(const [key,row] of rows){
    const icon=row.querySelector(".pqvPluginIcon"),quick=quickIcons[key];
    if(icon&&quick&&!icon.dataset.sharedIcon&&document.getElementById(quick)?.querySelector("svg")){
      icon.innerHTML=managerIcon(key);icon.dataset.sharedIcon=quick;
    }
    let hidden=!branchVisible(key,state);
    if(state.reordering)hidden=childByKey.has(key);
    else if(tokens.length){const parent=childByKey.get(key)?.[2];hidden=parent?!(matchesBranch(key)||matches(parent)):!matchesBranch(key);}
    if(row.hidden!==hidden)row.hidden=hidden;
    const btn=row.querySelector("[data-pqv-branch]");
    if(btn){const open=!!state.prefs.expanded[key],value=String(open);if(btn.getAttribute("aria-expanded")!==value){btn.textContent=open?"▾":"▸";btn.setAttribute("aria-expanded",value);btn.setAttribute("aria-label",(open?"Collapse ":"Expand ")+row.querySelector("label").textContent);}}
  }
  for(const h of list.querySelectorAll("[data-pqv-section]")){
    let visible=false;for(let r=h.nextElementSibling;r&&!r.hasAttribute("data-pqv-section");r=r.nextElementSibling){if(!r.hidden){visible=true;break;}}
    if(h.hidden===visible)h.hidden=!visible;
  }
  const empty=state.panel.querySelector("[data-pqv-empty]");if(empty)empty.hidden=[...rows.values()].some(r=>!r.hidden);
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
function switchMarkup(key){
  if(corePanels.has(key))return '<span class="pqvCoreLabel" title="Always available">Core</span>';
  const builtin=builtIns.has(key);
  return '<input id="pqvSwitch-'+key+'" type="checkbox" role="switch" class="pqvPluginSwitch" '+(builtin?'data-pqv-display="'+key+'" title="Built-in: switch changes panel visibility only" aria-label="Show '+key+' panel"':'data-pqv-plugin="'+key+'"')+'>';
}
function rowMarkup([key,label]){
  return '<div class="pqvPluginSwitchRow" data-pqv-row="'+key+'"><button type="button" class="pqvPluginGrip" data-pqv-grip aria-label="Drag '+label+'">'+gripGlyph+'</button>'+branchButton(key,label)+'<span class="pqvPluginIcon">'+managerIcon(key)+'</span><label class="pqvPluginName" for="pqvSwitch-'+key+'">'+label+'</label><div class="pqvPluginMoves"><button type="button" data-pqv-move="-1" aria-label="Move '+label+' up">'+moveGlyph(-1)+'</button><button type="button" data-pqv-move="1" aria-label="Move '+label+' down">'+moveGlyph(1)+'</button></div>'+switchMarkup(key)+'</div>';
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
    const handle=e.target.closest("[data-pqv-grip]");if(!state.reordering||!handle||e.button!==0||drag)return;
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
  if(!root)return;
  const box=find(root,"controlSearchBox"),button=find(root,"pqvControlSearchToggle");
  if(box)box.hidden=!open;
  if(button){
    button.setAttribute("aria-expanded",String(!!open));
    button.setAttribute("aria-label",open?"Close search":"Search settings");
    button.title=open?"Close search":"Search settings";
  }
}
if(typeof window!=="undefined")window.pqcaSetControlSearchOpen=setControlSearchOpen;
function style(doc){
  if(doc.getElementById("pqvPluginUiStyle"))return;
  const s=doc.createElement("style");s.id="pqvPluginUiStyle";
  s.textContent=".pqvPluginUiFiltered{display:none!important}.pqvPluginUiBox{border:1px solid #ddd;border-radius:6px;padding:6px 8px;margin:0 0 8px}.pqvPluginUiRow{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}.pqvPluginUiRow button[aria-pressed=true]{background:#1976d2;color:white;border-color:#0d47a1}";
  s.textContent+=`
#pqvPluginsPanel{--pqvInk:#211c35;--pqvLine:#dedbea;--pqvAccent:#762bd8;position:fixed;right:var(--pqcaOverlayPanelRight,12px);top:var(--pqcaOverlayPanelTop,52px);z-index:2300;width:max(426px,var(--pqcaControlPanelW,25vw));height:var(--pqcaControlPanelH,calc(100vh - 64px));max-width:calc(100vw - 24px);max-height:calc(100vh - var(--pqcaOverlayPanelTop,52px) - 12px);min-width:0;box-sizing:border-box;overflow:auto;border:1px solid #ccd0e5;border-radius:17px;background:#fcfcff;color:var(--pqvInk);box-shadow:0 8px 32px #25225422;padding:0 12px 12px;scrollbar-width:thin;scrollbar-color:#bab8d1 transparent;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
#pqvPluginsPanel :is(button,input,label,summary,span,div,b){font-family:inherit;letter-spacing:normal}
#pqvPluginsPanel:not([open]){display:none!important}
#pqvPluginsPanel>summary{position:sticky;top:0;z-index:6;height:44px;min-height:44px;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:5px 0 8px;margin:0;background:#fcfcff;cursor:pointer;list-style:none;color:var(--pqvInk);border:0}
#pqvPluginsPanel>summary::-webkit-details-marker,#pqvPluginsPanel>summary:before{display:none;content:none}
#pqvPluginsPanel>summary b{flex:1;font-size:19px;font-weight:750;letter-spacing:-.45px}
#pqvPluginsPanel>summary>svg{width:24px;height:24px;color:var(--pqvAccent)}
#pqvPluginsPanel button{font-size:12px;font-weight:550;min-height:32px;padding:4px 9px;border:1px solid var(--pqvLine);border-radius:7px;background:#fff;color:var(--pqvInk);box-shadow:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;line-height:1.2}
#pqvPluginsPanel button:hover{background:#f3ecff}
#pqvPluginsPanel button:disabled{opacity:.35;cursor:default}
#pqvPluginsPanel :focus-visible{outline:2px solid var(--pqvAccent);outline-offset:-2px}
#pqvPluginsPanel [data-pqv-close]{width:32px;height:32px;padding:0;flex:none}
#pqvPluginsPanel .pqvManagerTop{position:sticky;top:44px;z-index:5;background:#fcfcff;padding:5px 0 8px}
#pqvPluginsPanel .pqvManagerActions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#pqvPluginsPanel .pqvManagerActions [data-pqv-user-action=install]{margin-left:auto;background:linear-gradient(115deg,#6521d5,#9134e8);border:0;color:white}
#pqvPluginsPanel [data-pqv-reorder][aria-pressed=true]{color:#6826bd;background:#eee4fd;border-color:#e7d7fb}
#pqvPluginsPanel .pqvManagerSearch{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;background:#f4f3fa;border:1px solid var(--pqvLine);border-radius:8px;margin-top:8px;padding:4px 9px;color:#79748a}
#pqvPluginsPanel .pqvManagerSearch input{flex:1 1 0;width:0;min-width:0;max-width:none;min-height:25px;background:transparent;border:0;outline:0;box-shadow:none;font-size:13px;color:var(--pqvInk)}
#pqvPluginsPanel .pqvManagerSearch svg{flex:none}
#pqvPluginsPanel [data-pqv-list]{border:1px solid #e3dfed;border-radius:9px;background:white;overflow:visible}
#pqvPluginsPanel [data-pqv-section]{font-size:11px;font-weight:650;letter-spacing:.15px;color:#776e89;background:#f4f1f9;padding:7px 9px;margin:0}
#pqvPluginsPanel .pqvPluginSwitchRow{display:flex;align-items:center;gap:6px;padding:5px 8px;min-height:43px;border-bottom:1px solid #eeebf4;box-sizing:border-box}
#pqvPluginsPanel .pqvPluginSwitchRow:last-child{border-bottom:0}
#pqvPluginsPanel .pqvPluginName{display:block;flex:1;min-width:0;font-size:13px;font-weight:550;line-height:1.25;white-space:normal;overflow-wrap:anywhere;cursor:pointer;margin:0}
#pqvPluginsPanel .pqvPluginIcon{display:flex;align-items:center;justify-content:center;width:21px;flex:0 0 21px;color:#5f527a}
#pqvPluginsPanel .pqvPluginIcon svg{width:20px;height:20px;flex:none}
#pqvPluginsPanel .pqvBranchToggle,#pqvPluginsPanel .pqvBranchSpace{width:17px;flex:0 0 17px;box-sizing:border-box}
#pqvPluginsPanel .pqvBranchToggle{border:0;background:transparent;padding:0;color:#83778e;font-size:14px}
#pqvPluginsPanel .pqvPluginGrip{touch-action:none;cursor:grab;padding:0;width:21px;flex:0 0 21px;border:0;color:#9c91af;background:transparent}
#pqvPluginsPanel .pqvPluginMoves{display:flex;gap:2px;flex:none}
#pqvPluginsPanel .pqvPluginMoves button{font-size:12px;width:26px;min-height:30px;padding:0;border:0;background:#f4f1f9;color:#655a77}
#pqvPluginsPanel:not(.pqvReorderMode) :is(.pqvPluginGrip,.pqvPluginMoves),#pqvPluginsPanel.pqvReorderMode :is(.pqvManagerSearch,.pqvBranchToggle,.pqvBranchSpace,.pqvUserMenu){display:none!important}
#pqvPluginsPanel .pqvPluginDragging{opacity:.65;background:#f5edff}
#pqvPluginsPanel .pqvPluginDrop{outline:2px solid var(--pqvAccent);outline-offset:-2px;background:#f5edff}
#pqvPluginsPanel .pqvPluginChild{margin-left:28px;padding-left:9px;border-left:2px solid #e1d5f6;background:#faf8ff}
#pqvPluginsPanel .pqvPluginChild .pqvPluginName{font-size:12px;font-weight:450}
#pqvPluginsPanel .pqvPluginDepth2{margin-left:43px}
#pqvPluginsPanel .pqvPluginChild:has(input:disabled){opacity:.6}
#pqvPluginsPanel .pqvCoreLabel{font-size:11px;color:#847e91;text-align:center;width:38px;flex:0 0 38px}
#pqvPluginsPanel .pqvPluginSwitch{appearance:none;-webkit-appearance:none;position:relative;width:38px;height:23px;border:0;border-radius:99px;background:#c5c0ce;padding:0;margin:0;flex:0 0 38px;cursor:pointer;transition:background .15s}
#pqvPluginsPanel .pqvPluginSwitch:before{content:"";position:absolute;width:17px;height:17px;left:3px;top:3px;background:#fff;border-radius:50%;box-shadow:0 1px 3px #43275630;transition:transform .15s}
#pqvPluginsPanel .pqvPluginSwitch:checked{background:var(--pqvAccent)}
#pqvPluginsPanel .pqvPluginSwitch:checked:before{transform:translateX(15px)}
#pqvPluginsPanel .pqvPluginSwitch:disabled{cursor:default}
#pqvPluginsPanel [hidden]{display:none!important}
#pqvPluginsPanel [data-pqv-empty]{padding:14px;color:#776e89;text-align:center}
#pqvPluginsPanel .pqvManagerFooter{position:sticky;bottom:-12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:9px 0 4px;background:#fcfcff;z-index:4}
#pqvPluginsPanel .pqvManagerFooter span{margin-left:auto;color:#746d87;font-size:11px}
#pqvPluginsPanel:not(.pqvReorderMode) .pqvManagerFooter span{display:none}
#pqvPluginsPanel .pqvUserMenu{position:relative;flex:none}
#pqvPluginsPanel .pqvUserMenu>summary{list-style:none;cursor:pointer;border:1px solid var(--pqvLine);border-radius:6px;text-align:center;width:26px;line-height:26px;background:white}
#pqvPluginsPanel .pqvUserMenu>summary::-webkit-details-marker{display:none}
#pqvPluginsPanel .pqvUserMenu[open]{z-index:3;display:flex;flex-direction:column;gap:3px;max-width:135px}
#controlPanel > .grp.pqvPluginUiFiltered,#main.overlayPanels #controlPanel > .grp.pqvPluginUiFiltered,.pqcaPopoutWrap #controlPanel > .grp.pqvPluginUiFiltered{display:none!important}

.pqvPluginUiFiltered{display:none!important}
.pqvMathTau{font-family:Arial,"Times New Roman",serif;font-style:normal;text-transform:none}
#controlPanel>summary{flex-wrap:wrap}
#controlPanel .controlSearchBox[hidden]{display:none!important}
#pqvControlTop{position:sticky;top:var(--pqvControlTopInset,36px);z-index:3;background:#fbfbfb;padding:1px 0 0;isolation:isolate}
.pqcaPopoutWrap #pqvControlTop{z-index:9}
.pqcaPopoutWrap :is(#materialsGroup,#blenderExportGroup){display:none!important}
#pqvControlTop .controlSearchBox{position:static;z-index:auto}
#pqvControlTop #pqvSettingsDetail{margin-bottom:4px}
@media(max-width:720px){#pqvPluginsPanel{width:calc(100vw - 24px)}}
 @media(max-width:420px){#pqvPluginsPanel{padding:0 9px 9px}#pqvPluginsPanel .pqvPluginSwitchRow{gap:4px;padding-inline:5px}#pqvPluginsPanel .pqvPluginMoves button{width:23px;min-height:32px}#pqvPluginsPanel .pqvPluginName{font-size:12px}#pqvPluginsPanel .pqvManagerActions button{padding-inline:6px}#pqvPluginsPanel .pqvManagerActions{gap:4px}}
`;
  s.textContent+=`


/* Compact panel chrome and legacy layout. */
#controlPanel:not([data-pqv-ready="1"]){visibility:hidden!important;pointer-events:none}
#controlPanel #pqvControlSearchToggle{display:inline-grid;place-items:center;flex:0 0 30px;width:30px;height:30px;min-width:30px;padding:0;border-radius:8px;cursor:pointer}
#controlPanel #pqvControlSearchToggle svg{width:19px;height:19px;display:block}
#controlPanel #pqvControlSearchToggle[aria-expanded=true]{background:var(--pqv-ui-soft,#e7d7ff)!important;color:var(--pqv-ui-accent,#7226dc)!important}
html:not([data-pqv-ui-theme=legacy]) #controlPanel.panel>summary #pqvSettingsDetail{margin:0;padding:0;border:0;background:transparent;flex:0 0 auto;min-width:0}
html:not([data-pqv-ui-theme=legacy]) #controlPanel.panel>summary #pqvSettingsDetail .pqvPluginUiRow{display:flex;flex-wrap:nowrap;gap:0;overflow:visible}
html:not([data-pqv-ui-theme=legacy]) #controlPanel.panel>summary #pqvSettingsDetail button{flex:0 0 auto;font-size:11px;min-height:28px;padding:3px 6px;line-height:1.1;white-space:nowrap}
@media(max-width:460px){
 html:not([data-pqv-ui-theme=legacy]) #controlPanel.panel>summary #pqvSettingsDetail button{font-size:10px;padding-inline:4px;min-height:30px}
 html:not([data-pqv-ui-theme=legacy]) #controlPanel.panel>summary b{font-size:15px!important;gap:4px}
 html:not([data-pqv-ui-theme=legacy]) #controlPanel.panel>summary b svg{width:20px;height:20px}
}
html[data-pqv-ui-theme=legacy] #controlPanel :is(.pqNavHost,.pqDetailStrip,.pqIsoTabs,.pqIsoActions){display:none!important}

/* The Selection Panel shares the modern Control Panel's visual language. */
html:not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel){--ink:var(--pqv-ui-ink,#19172c);--line:var(--pqv-ui-line,#d6d7e9);--purple:var(--pqv-ui-accent,#7226dc);background:var(--pqv-ui-bg,#fcfcff)!important;color:var(--ink)!important;border:1px solid var(--line)!important;border-radius:17px!important;box-shadow:0 8px 32px #25225422!important;scrollbar-width:thin;scrollbar-color:var(--pqv-ui-muted,#bab8d1) transparent}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel,html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel :is(button,label,input,select,summary,span,h4,b,div){font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans",Arial,sans-serif!important;letter-spacing:normal}
html:not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #selectionPanel.panel,#selectionPanel.panel)>summary{display:flex;align-items:center;gap:6px;padding:6px!important;background:var(--pqv-ui-bg,#fcfcff)!important;color:var(--ink)!important;border:0!important}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>summary::before{content:none!important;display:none!important}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>summary b{display:inline-flex;align-items:center;gap:8px;flex:1;min-width:0;line-height:1.25;font-size:19px!important;font-weight:750;letter-spacing:-.55px!important}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>summary b svg{display:block;flex:none;width:27px;height:27px;color:var(--purple)}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel :is(.grp,.foldTab,.subgrp,.measureBlock,.coordBox){background:var(--pqv-ui-surface,#fff)!important;border:1px solid var(--line)!important;color:var(--ink)!important;border-radius:10px!important;box-shadow:none}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>.grp{padding:6px}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>.grp>h4{background:transparent!important;color:var(--ink)!important;font-size:16px;font-weight:700;padding:2px;margin:0 0 6px;display:flex;align-items:center;gap:7px;min-height:32px;line-height:1.25}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>.grp.grpCollapsed>h4{margin:0}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>.grp>h4>.grpToggle{width:28px;height:28px;min-width:28px;min-height:28px;flex:0 0 28px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;font-size:0!important}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>.grp>h4>.grpToggle::before{content:"";display:block;width:7px;height:7px;border:solid currentColor;border-width:0 1.6px 1.6px 0;transform:translateY(-2px) rotate(45deg)}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel>.grp.grpCollapsed>h4>.grpToggle::before{transform:translateX(-2px) rotate(-45deg)}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel :is(.foldTab>summary,.subgrp>summary,.subTitle){background:linear-gradient(105deg,var(--pqv-ui-soft,#f2ecff),var(--pqv-ui-soft2,#e6d6ff))!important;color:var(--ink)!important;border-radius:6px;padding:4px 7px;font-weight:650;font-size:13px}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel :is(label,select,input,button){font-size:13px;accent-color:var(--purple)}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel :is(select,input[type=number],input[type=text],button){background:var(--pqv-ui-input,#fafaff)!important;color:var(--ink)!important;border:1px solid var(--line)!important;border-radius:6px;min-height:26px;box-shadow:none}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel button:hover{background:var(--pqv-ui-soft,#ede4ff)!important}
html:not([data-pqv-ui-theme=legacy]) #selectionPanel.panel :focus-visible{outline:2px solid var(--purple);outline-offset:-2px}

/* Align text and the optical center of SVGs, independent of theme and marker size. */
#controlPanel.panel[data-pqv-marker]:not([data-pqv-marker=none]) .subTitle{display:flex;align-items:center;min-height:var(--pqv-marker-size);line-height:1.25}
#controlPanel.panel .foldTab>summary{line-height:1.25;min-height:24px;box-sizing:border-box}
#controlPanel.panel[data-pqv-marker]:not([data-pqv-marker=none]) .foldTab>summary{min-height:calc(var(--pqv-marker-size) + 8px)}
#controlPanel>summary b,#selectionPanel>summary b,#pqvPluginsPanel>summary b{line-height:1.25}
#selectionPanel>summary b{display:inline-flex;align-items:center;gap:8px}
#selectionPanel>summary b svg,#pqvPluginsPanel>summary>svg{display:block;flex:none;margin:0}
#controlPanel #pqvUITheme>.foldTabBody{display:grid;gap:9px;padding:6px 2px;min-width:0}
#controlPanel #pqvUITheme .pqvThemeGallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(88px,100%),1fr));gap:6px;min-width:0}
#controlPanel.panel #pqvUITheme .pqvThemeGallery button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;min-width:0;min-height:58px;border:1px solid var(--pqv-ui-line,#d6d7e9);border-radius:8px;background:var(--pqv-ui-input,#fafaff);color:var(--pqv-ui-ink,#19172c);font-size:12px;padding:5px 4px}
#controlPanel.panel #pqvUITheme .pqvThemeGallery button[aria-pressed=true]{border-color:var(--pqv-ui-accent,#7226dc);background:var(--pqv-ui-soft,#f2ecff);box-shadow:inset 0 0 0 1px var(--pqv-ui-accent,#7226dc)}
#controlPanel .pqvThemeChips{display:flex;gap:3px}
#controlPanel .pqvThemeChips i{display:block;width:15px;height:15px;border-radius:4px;border:1px solid #7773;box-sizing:border-box}
#controlPanel [data-pqv-ui-theme-reset]{justify-self:end;min-height:34px;padding:4px 12px}

/* Scope presentation roles to chrome; do not recolor scene, plots or scientific swatches. */
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel){--ink:var(--pqv-ui-ink)!important;--line:var(--pqv-ui-line)!important;--purple:var(--pqv-ui-accent)!important;--pqvInk:var(--pqv-ui-ink)!important;--pqvLine:var(--pqv-ui-line)!important;--pqvAccent:var(--pqv-ui-accent)!important;background:var(--pqv-ui-bg)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important;scrollbar-color:var(--pqv-ui-muted) transparent!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel)>summary,html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) #pqvControlTop,html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel :is(.pqvManagerTop,.pqvManagerFooter),html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) .pqcaPopoutBar,html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) .pqcaPopoutWrap{background:var(--pqv-ui-bg)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(.grp,.foldTab,.subgrp,.foldTabBody,.grp .grid),html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel [data-pqv-list]{background:var(--pqv-ui-surface)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(.grp>h4, .grp>h4 span){background:transparent!important;color:var(--pqv-ui-ink)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) :is(.foldTab>summary,.subTitle),html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel [data-pqv-section]{background:linear-gradient(105deg,var(--pqv-ui-soft),var(--pqv-ui-soft2))!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(.controlSearchBox,.pqvManagerSearch,.pqvPluginUiRow,.pqTabs,.pqIsoTabs,.pqNavLayers){background:var(--pqv-ui-input)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(button,select,input[type=text],input[type=number],input[type=search],textarea){background:var(--pqv-ui-input)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important;accent-color:var(--pqv-ui-accent)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(label,output,.small,.status){color:var(--pqv-ui-ink)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(input,select,button){accent-color:var(--pqv-ui-accent)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(input::placeholder, .controlSearchLabel>svg, .pqvManagerFooter span, .pqvCoreLabel, .pqvPluginIcon, .pqvBranchToggle, .pqvPluginGrip){color:var(--pqv-ui-muted)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) .pqNavRail{background:linear-gradient(105deg,var(--pqv-ui-soft),var(--pqv-ui-soft2))!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) :is(.pqvPluginUiRow,.pqTabs,.pqNavHost) button:not([aria-pressed=true]){background:transparent!important;color:var(--pqv-ui-ink)!important;border-color:transparent!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) :is(.pqvPluginUiRow,.pqTabs,.pqIsoTabs) button[aria-pressed=true],html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) .pqIsoActions button:first-child,html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel .pqvManagerActions [data-pqv-user-action=install]{background:linear-gradient(115deg,var(--pqv-ui-strong),var(--pqv-ui-strong2))!important;color:var(--pqv-ui-activeText)!important;border-color:var(--pqv-ui-accent)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) .pqNavHost button[aria-pressed=true],html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel [data-pqv-reorder][aria-pressed=true]{background:var(--pqv-ui-soft2)!important;color:var(--pqv-ui-strong)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) button:hover:not([aria-pressed=true]):not(:disabled){background:var(--pqv-ui-soft)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) .grp>h4>.pqvUsageHelp{background:var(--pqv-ui-soft)!important;color:var(--pqv-ui-accent)!important;border-color:transparent!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) #pqvSectionMarkers .pqvMarkerGallery button,html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) #pqvUITheme .pqvThemeGallery button{background:var(--pqv-ui-input)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) #pqvSectionMarkers .pqvMarkerGallery button[aria-pressed=true],html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) #pqvUITheme .pqvThemeGallery button[aria-pressed=true]{background:var(--pqv-ui-soft2)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-accent)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel .pqvPluginSwitchRow{border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel .pqvPluginChild,html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel .pqvPluginMoves button{background:var(--pqv-ui-input)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel .pqvPluginSwitch{background:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) #pqvPluginsPanel .pqvPluginSwitch:checked{background:var(--pqv-ui-accent)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :focus-visible{outline-color:var(--pqv-ui-accent)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel) :is(.pqvPluginDragging,.pqvPluginDrop){background:var(--pqv-ui-soft)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) .pqIsoActions{background:var(--pqv-ui-bg)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) label[data-iso-section]::before,html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(#main.overlayPanels #controlPanel.panel,#controlPanel.panel) #pqviewerIsoStatus{color:var(--pqv-ui-ink)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(.pqcaPanelIconBtn,.plotQuickBtn,.modeBtn,.actionBtn){background:var(--pqv-ui-surface)!important;color:var(--pqv-ui-ink)!important;border-color:var(--pqv-ui-line)!important}
html[data-pqv-ui-theme]:not([data-pqv-ui-theme=lavender]):not([data-pqv-ui-theme=legacy]) :is(.pqcaPanelIconBtn,.plotQuickBtn,.modeBtn,.actionBtn).active{background:linear-gradient(115deg,var(--pqv-ui-strong),var(--pqv-ui-strong2))!important;color:var(--pqv-ui-activeText)!important;border-color:var(--pqv-ui-accent)!important;box-shadow:0 0 0 2px var(--pqv-ui-bg)!important}
html[data-pqv-ui-theme=midnight] :is(#main.overlayPanels #controlPanel.panel,#main.overlayPanels #selectionPanel.panel,#controlPanel.panel,#selectionPanel.panel,#pqvPluginsPanel){color-scheme:dark}
`;
  s.textContent+=`
/* Section markers: alpha masks preserve the original filled SVG silhouettes. */
#controlPanel.panel[data-pqv-marker]:not([data-pqv-marker=none]) .foldTab>summary{padding-left:calc(24px + var(--pqv-marker-size) + 6px)!important}
#controlPanel.panel[data-pqv-marker]:not([data-pqv-marker=none]) .foldTab>summary::after,
#controlPanel.panel[data-pqv-marker]:not([data-pqv-marker=none]) .subTitle::before{
  content:"";width:var(--pqv-marker-size);height:var(--pqv-marker-size);background-color:var(--pqv-marker-color);opacity:var(--pqv-marker-opacity);
  -webkit-mask:var(--pqv-marker-image) center/contain no-repeat;mask:var(--pqv-marker-image) center/contain no-repeat;mask-mode:alpha;pointer-events:none
}
#controlPanel.panel[data-pqv-marker]:not([data-pqv-marker=none]) .foldTab>summary::after{position:absolute;left:24px;top:50%;transform:translateY(-50%)}
#controlPanel.panel[data-pqv-marker]:not([data-pqv-marker=none]) .subTitle::before{display:block;margin-right:6px;flex:none}
#controlPanel #pqvSectionMarkers>.foldTabBody{display:grid;gap:9px;padding:6px 2px}
#controlPanel #pqvSectionMarkers .pqvMarkerGallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(64px,100%),1fr));gap:5px;width:100%;min-width:0}
#controlPanel.panel #pqvSectionMarkers .pqvMarkerGallery button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:66px;min-width:0;padding:5px 2px;border:1px solid #dedbea;background:#faf9ff;color:var(--ink,#211c35);border-radius:8px;font-size:11px;white-space:normal;line-height:1.15}
#controlPanel.panel #pqvSectionMarkers .pqvMarkerGallery button[aria-pressed=true]{border-color:#aa87de;background:#eee6fa;color:#572e8a}
#controlPanel #pqvSectionMarkers .pqvMarkerSwatch{display:block;width:27px;height:27px;line-height:27px;font-size:22px;text-align:center;color:var(--pqv-marker-color,#9278b6)}
#controlPanel #pqvSectionMarkers button:not([data-pqv-marker-choice=none]) .pqvMarkerSwatch{background-color:var(--pqv-marker-color,#9278b6);-webkit-mask:var(--pqv-gallery-image) center/contain no-repeat;mask:var(--pqv-gallery-image) center/contain no-repeat;mask-mode:alpha}
#controlPanel #pqvSectionMarkers .pqvMarkerRows{display:grid;gap:7px;min-width:0}
#controlPanel #pqvSectionMarkers .pqvMarkerRows label{display:flex;align-items:center;gap:6px;justify-content:flex-start;min-width:0;flex-wrap:wrap}
#controlPanel #pqvSectionMarkers .pqvMarkerRows select{margin-left:auto;min-height:34px}
#controlPanel #pqvSectionMarkers input[type=color]{width:38px;height:34px;min-width:38px;padding:3px}
#controlPanel #pqvSectionMarkers input[type=color]:disabled{opacity:.45}
#controlPanel #pqvSectionMarkers input[type=range]{flex:1 1 62px;min-width:42px;max-width:100%;margin-left:auto}
#controlPanel #pqvSectionMarkers output{width:36px;text-align:right;font-variant-numeric:tabular-nums}
#controlPanel #pqvSectionMarkers [data-pqv-marker-reset]{justify-self:end;font-size:12px;min-height:34px;padding:4px 12px}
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
// Usage lives with each plugin; its original details remain available for search and All.
const pluginUsage={
  "file-data":"Load a structure or a saved scene, choose CIF import options if needed, then export coordinates or the current view from Files.",
  "blender-export":"Choose the scene content and export options, then export for use in Blender. Check the export status before opening the result.",
  appearance:"Choose a renderer, adjust scene visibility, then tune the color theme, fonts, color scales and section markers.",
  "atoms-bonds":"Adjust atom and bond representation, radii and colors. Choose periodic bond completion and labels as needed.",
  materials:"Choose the material and adjust shading parameters for the active representation.",
  polyhedra:"Choose coordination centers and neighbors, set the coordination criteria, then enable polyhedra. Network and Lighting provide additional controls.",
  neighborGraphPanel:"Choose neighbors and the distance criteria, then enable the neighbor graph. Inspect connectivity before changing the criteria.",
  supercell:"Use Repeat to display periodic replicas. Create supercell as structure explicitly builds an enlarged structure. Matrix accepts a 3 × 3 integer transformation; Display controls cell and periodic isosurface visibility.",
  md:"Load an OpenMX MD trajectory, choose the frame or playback controls, then adjust display and the physical quantities to visualize.",
  "camera-view":"Choose perspective or orthographic projection and adjust navigation, orbit pivot and camera parameters.",
  symmetry:"Load a periodic structure and choose the distance and angle tolerances before running the symmetry analyzer. Standardization and primitive-cell conversion change the structure.",
  "local-symmetry":"Select atoms or a local environment and adjust the neighbor and symmetry criteria to inspect local symmetry.",
  reciprocal:"Load a periodic structure, choose the reciprocal dimension, then configure the k-path and Brillouin-zone display.",
  unfolding:"Load a supercell structure, search for reference candidates and inspect the chosen reference before enabling the overlay.",
  builder:"Select or add atoms, use Groups and Transform to edit the structure, and use Cell to edit the lattice. Check the resulting structure before saving.",
  crystalBuilderPanel:"Choose a structure prototype and elements, set lattice parameters, then choose repeat and build options before creating the crystal.",
  surfaceBuilderPanel:"Choose a Miller plane, define the slab and termination, then generate adsorption sites and export or build the surface.",
  interface:"Load the two structures, set their surface orientations and match the lattices, then inspect the interface geometry before building or exporting.",
  field:"Load scalar or vector volumetric data in Source. Choose Isosurface, Slice, Field glyphs, Lagrange or Bader for the desired visualization or analysis. Use Crop to limit the region.",
  objects:"Add an object, select it in the list, then edit its transform and geometry. JSON and History contain import/export and editing controls.",
  speck:"Choose the available Speck bridge controls and review the transfer status before viewing the exported structure.",
  webxr:"Use the XR controls on a compatible device and follow the session status and input instructions.",
  keymap:"Review or edit shortcuts by category. Use import/export to save a keymap and restore it when needed.",
  "debug-status":"Check rendering, connection and diagnostic status when investigating problems."
};
function usageTitle(group){
  const h=group.querySelector(":scope > h4")?.cloneNode(true);
  for(const el of h?.querySelectorAll("button,svg")||[])el.remove();
  return h?.textContent.trim()||titleOf(group)||group.dataset.pqvParent||group.id||"Plugin";
}
function showPluginUsage(group,button){
  const doc=group.ownerDocument,title=usageTitle(group);
  const content=doc.createDocumentFragment();
  const intro=doc.createElement("p");
  intro.textContent=pluginUsage[group.id]||pluginUsage[group.dataset.pqvParent]||"Use the plugin's settings to configure its operations. All shows every available section; search locates settings across the control panel.";
  content.append(intro);
  // Copy only explanatory markup, without IDs, listeners, or live form controls.
  function copy(node,parent){
    if(node.nodeType===3){parent.append(doc.createTextNode(node.textContent));return;}
    if(node.nodeType!==1||/^(SCRIPT|STYLE|BUTTON|INPUT|SELECT|TEXTAREA|SVG|IFRAME)$/.test(node.tagName))return;
    const tag=/^(P|OL|UL|LI|B|STRONG|EM|CODE|PRE|BR|BLOCKQUOTE|H5|H6)$/.test(node.tagName)?node.tagName.toLowerCase():node.classList.contains("subTitle")?"h5":node.matches("div")?"div":"span";
    const el=doc.createElement(tag);parent.append(el);for(const child of node.childNodes)copy(child,el);
  }
  for(const usage of group.querySelectorAll("details")){
    const summary=usage.querySelector(":scope > summary"),name=summary?.textContent.trim()||"";
    if(!/^(Usage\b|Help \/ shortcuts note|Notes$)/i.test(name))continue;
    const heading=doc.createElement("h5");heading.textContent=name;content.append(heading);
    for(const child of usage.childNodes)if(child!==summary)copy(child,content);
  }
  window.pqvShowHelpPopover?.(button,title+" — Usage",content);
}
function ensurePluginUsage(root){
  window.pqvBindHelp?.(root);
  for(const group of groups(root)){
    const heading=group.querySelector(":scope > h4");
    if(!heading)continue;
    const name=usageTitle(group),toggle=heading.querySelector(":scope > .grpToggle");
    if(toggle&&!toggle.hasAttribute("aria-label"))toggle.setAttribute("aria-label","Toggle "+name);
    if(heading.querySelector(":scope > .pqvUsageHelp"))continue;
    const button=root.ownerDocument.createElement("button");button.type="button";button.className="helpBtn pqvUsageHelp";
    window.pqvPrepareHelpButton?.(button,"Usage: "+name);
    button.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();showPluginUsage(group,button);});
    heading.append(button);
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
  ensurePluginUsage(root);
  applySectionMarkers(root,state);
  state.navigatorRefresh?.();
  root.dataset.pqvReady='1';
}
export function mountPluginPanel(root,schemas,previous=null){
  if(!root||states.has(root))return;
  const inherited=previous&&states.get(previous);
  const prefs=inherited?.prefs??{...loadPrefs(root.ownerDocument),level:"basic"};
  const state={prefs,schemas,get order(){return prefs.order;},set order(v){prefs.order=v;},get visible(){return prefs.visible;},get level(){return prefs.level;},set level(v){prefs.level=v;}};
  states.set(root,state);controls.add(root);style(root.ownerDocument);
  const doc=root.ownerDocument,main=doc===document;
  mountSectionMarkers(root,state);
  mountUiTheme(root);
  find(root,"pqvPluginsPanel")?.remove(); // Never render the independent manager inside a control clone.
  let box=null;
  if(main){
    box=doc.createElement("details");box.id="pqvPluginsPanel";box.className="panel";
    const puzzle=managerGlyph('<path d="M3 3h7v5h4V3h7v7h-5v4h5v7h-7v-5h-4v5H3v-7h5v-4H3z"/>');
    const searchIcon=managerGlyph('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.1 15.1 5 5"/>');
    box.innerHTML='<summary>'+puzzle+'<b>Plugins</b><button type="button" data-pqv-close aria-label="Close Plugins">'+managerGlyph('<path d="m6 6 12 12M18 6 6 18"/>')+'</button></summary><div class="pqvManagerTop"><div class="pqvManagerActions"><button type="button" data-pqv-reorder aria-pressed="false">'+gripGlyph+'<span>Reorder</span></button><button type="button" data-pqv-reset>Reset order</button><button type="button" data-pqv-user-action="install">+ Install Plugin</button></div><label class="pqvManagerSearch">'+searchIcon+'<input type="search" placeholder="Find plugins" aria-label="Find plugins" data-pqv-query autocomplete="off"></label></div><div data-pqv-list>'+parents.map(p=>(externalManifests.has(p[0])?userRowMarkup(externalManifests.get(p[0])):rowMarkup(p))+childRows(p[0]).map(childMarkup).join("")).join("")+'</div><div data-pqv-empty hidden>No matching plugins.</div><div class="pqvManagerFooter"><button type="button" data-pqv-all="show">Enable all</button><button type="button" data-pqv-all="hide">Disable all</button><span>Drag to reorder</span></div>';
    doc.getElementById("main").append(box);
  }
  state.panel=box;
  let d=find(root,"pqvSettingsDetail");
  if(!d){d=doc.createElement("div");d.id="pqvSettingsDetail";d.className="pqvPluginUiBox";d.innerHTML=detailMarkup();}
  const search=find(root,"controlSearchBox"),summary=root.querySelector(":scope > summary");
  let top=find(root,"pqvControlTop");
  if(!top){top=doc.createElement("div");top.id="pqvControlTop";summary.after(top);}
  if(search)top.append(search);
  let searchToggle=find(root,"pqvControlSearchToggle");
  if(!searchToggle){searchToggle=doc.createElement("button");searchToggle.type="button";searchToggle.id="pqvControlSearchToggle";}
  searchToggle.innerHTML=search?.querySelector("svg")?.outerHTML||managerGlyph('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.1 15.1 5 5"/>');
  searchToggle.setAttribute("aria-controls","controlSearchBox");
  summary.append(d,searchToggle);
  searchToggle.addEventListener("click",e=>{
    e.preventDefault();
    const input=find(root,"controlSearchInput"),open=search?.hidden!==false;
    setControlSearchOpen(root,open);
    if(open){input?.focus();input?.select();}
    else{
      if(input?.value){input.value="";input.dispatchEvent(new doc.defaultView.Event("input",{bubbles:true}));window.pqcaApplyControlSearch?.(root);}
      refreshPluginPanel(root);searchToggle.focus({preventScroll:true});
    }
  });
  // A popout clone needs its own local Usage listeners.
  for(const stale of root.querySelectorAll(".pqvUsageHelp"))stale.remove();
  mountNavigator(root,top,state);
  const positionTop=()=>{const css=doc.defaultView.getComputedStyle(summary),inset=parseFloat(css.top)||0;top.style.setProperty("--pqvControlTopInset",Math.max(0,summary.offsetHeight+inset)+"px");};
  positionTop();if(previous&&previous.ownerDocument===doc)inherited?.topObserver?.disconnect();const ro=new doc.defaultView.ResizeObserver(positionTop);ro.observe(summary);state.topObserver=ro;
  if(main){
    const dock=doc.getElementById("pqcaPanelToggleDock");
    const btn=doc.getElementById("pqcaPluginsPanelToggle")||doc.createElement("button");btn.id="pqcaPluginsPanelToggle";btn.type="button";btn.className="pqcaPanelIconBtn";btn.title="Plugins Panel";btn.setAttribute("aria-label","Toggle plugins panel");btn.setAttribute("aria-controls",box.id);
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v5h4V3h7v7h-5v4h5v7h-7v-5h-4v5H3v-7h5v-4H3z"></path></svg>';
    if(btn.parentElement!==dock)dock.append(btn);
    const sync=()=>{btn.classList.toggle("active",box.open);btn.setAttribute("aria-pressed",String(box.open));btn.setAttribute("aria-expanded",String(box.open));};
    btn.addEventListener("click",()=>{box.open=!box.open;sync();});
    const setReorder=on=>{state.reordering=on;box.classList.toggle("pqvReorderMode",on);const button=box.querySelector("[data-pqv-reorder]");button.setAttribute("aria-pressed",String(on));button.querySelector("span").textContent=on?"Done reordering":"Reorder";syncRows(state);};
    box.addEventListener("toggle",()=>{if(box.open){root.open=false;const sel=doc.getElementById("selectionPanel");if(sel)sel.open=false;}else if(state.reordering)setReorder(false);sync();});
    box.addEventListener("input",e=>{if(e.target.matches("[data-pqv-query]")){state.managerQuery=e.target.value;syncRows(state,true);}});
    box.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.hasAttribute("data-pqv-close")){e.preventDefault();e.stopPropagation();box.open=false;}else if(b.hasAttribute("data-pqv-reorder")){e.preventDefault();e.stopPropagation();setReorder(!state.reordering);}});
    for(const peer of [root,doc.getElementById("selectionPanel")])peer?.addEventListener("toggle",()=>{if(peer.open){box.open=false;sync();}});
    sync();
  }
  box?.addEventListener("change",e=>{
    const display=e.target.dataset.pqvDisplay;if(display&&builtIns.has(display)&&!corePanels.has(display)){e.stopPropagation();state.visible[display]=e.target.checked;savePrefs(root,state);refreshControls(root);return;}
    const id=e.target.dataset.pqvPlugin;
    if(id&&Object.hasOwn(state.visible,id)&&!e.target.disabled){e.stopPropagation();if(window.pqcaCanSetPluginEnabled?.(id,e.target.checked)===false){refreshControls(root);return;}state.visible[id]=e.target.checked;savePrefs(root,state);refreshControls(root);window.pqcaSyncPluginActivation?.();}
  });
  box?.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.pqvUserAction){e.stopPropagation();if(main)window.pqcaUserPluginAction?.(b.dataset.pqvUserAction,b.closest("[data-pqv-row]")?.dataset.pqvRow);else window.alert("Manage user plugins in Main.");return;}
    if(b.dataset.pqvBranch){e.stopPropagation();const k=b.dataset.pqvBranch;state.prefs.expanded[k]=!state.prefs.expanded[k];savePrefs(root,state);refreshControls(root,true);return;}
    if(b.dataset.pqvAll){e.stopPropagation();for(const k of visibilityKeys){if(builtIns.has(k))continue;const on=b.dataset.pqvAll==="show";if(window.pqcaCanSetPluginEnabled?.(k,on,true)!==false)state.visible[k]=on;}}
    else if(b.hasAttribute("data-pqv-reset")){e.stopPropagation();state.order=[...defaults];}
    else if(b.dataset.pqvMove){e.stopPropagation();if(!state.reordering)return;const k=b.closest("[data-pqv-row]").dataset.pqvRow;moveTo(root,state,k,adjacentIndex(state,k,Number(b.dataset.pqvMove)));return;}
    else return;
    savePrefs(root,state);refreshControls(root);window.pqcaSyncPluginActivation?.();
  });
  root.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(levels.includes(b.dataset.pqvDetail)){e.stopPropagation();state.level=b.dataset.pqvDetail;refreshControls(root);}
  });
  if(box)bindReorder(root,state);
  // Existing search handler runs first; this only removes/restores our own filter.
  root.addEventListener("input",e=>{if(e.target.id==="controlSearchInput")queueMicrotask(()=>refreshPluginPanel(root));});
  root.addEventListener("keydown",e=>{if(e.target.id==="controlSearchInput"&&e.key==="Escape")queueMicrotask(()=>refreshPluginPanel(root));});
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
function mountNavigator(root,top,state){
  const doc=root.ownerDocument,win=doc.defaultView;
  top.querySelector(".pqNavHost")?.remove();
  for(const stale of root.querySelectorAll(".pqDetailStrip,.pqIsoTabs,.pqIsoActions"))stale.remove();
  for(const el of root.querySelectorAll(".pqSectionAway"))el.classList.remove("pqSectionAway");
  const host=doc.createElement("div");
  host.className="pqNavHost";
  host.innerHTML=`<style>

  #controlPanel.panel{--ink:#19172c;--line:#d6d7e9;--purple:#7226dc;background:#fcfcff!important;color:var(--ink)!important;border:1px solid #ccd0e5!important;border-radius:17px!important;box-shadow:0 8px 32px #25225422!important;scrollbar-width:thin;scrollbar-color:#bab8d1 transparent}
  #controlPanel.panel,#controlPanel.panel :is(button,label,input,select,summary,span,h4,b,div){font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans",Arial,sans-serif!important;letter-spacing:normal}
  @media(min-width:760px){
    #main.overlayPanels #controlPanel.panel[open].pqModern{min-width:426px!important}
    #main.overlayPanels #controlPanel.panel[open].pqNavActive:has(.pqNavRail.wide){min-width:540px!important}
  }
  #main #controlPanel.panel[open]>summary{display:flex!important;align-items:center;gap:6px;background:#fcfcff!important;flex-wrap:nowrap!important}
   #controlPanel[open]>summary b{flex:1;min-width:0;white-space:normal}
  #controlPanel[open] #collapseAll{font-size:0!important;width:30px;height:28px;padding:0}
  #controlPanel #pqviewerFeaturesPanel .pqTabs[hidden]{display:none!important}
  #controlPanel #pqviewerFeaturesPanel .pqTabs button{white-space:nowrap!important;flex:auto!important;min-width:max-content;padding:4px 7px!important;border:0!important}
  #controlPanel #pqvIsoCbBox{display:grid;grid-template-columns:1fr;gap:5px}
  #controlPanel #pqvIsoCbBox[hidden],#controlPanel #pqvIsoCbBox.pqvPluginUiFiltered{display:none!important}
  #controlPanel #pqvIsoCbBox label{display:flex;align-items:center;justify-content:space-between;gap:6px;text-transform:capitalize}
  #controlPanel #pqvIsoCbBox label :is(input:not([type=checkbox]),select){width:62%!important;max-width:none!important;box-sizing:border-box}
  #controlPanel #controlSearchBox:not([hidden]){background:#f6f6ff;border:1px solid var(--line);border-radius:9px;padding:3px}
   #controlPanel .controlSearchLabel{font-size:0!important;display:flex;align-items:center;gap:7px;padding:0 6px;flex:1;min-width:0}
   #controlPanel .controlSearchLabel>svg{width:17px;height:17px;flex:none;color:#766e87}
   #controlPanel #controlSearchInput{width:100%;min-width:0;background:transparent;border:0;box-shadow:none;padding-inline:0;font-size:13px}

  #controlPanel.panel>summary,#controlPanel #pqvControlTop{background:#fcfcff!important;color:var(--ink);border:0;padding-block:6px}
  #controlPanel>summary b{display:inline-flex;align-items:center;gap:8px;line-height:1.25;font-size:19px!important;font-weight:750;letter-spacing:-.55px!important}
  #controlPanel>summary b svg{display:block;flex:none;width:27px;height:27px;margin:0;color:var(--purple)}
  #controlPanel #pqvSettingsDetail{padding:0;border:0;background:none}
  #controlPanel :is(.pqvPluginUiRow,.pqTabs){display:flex;gap:0;background:#f4f4fc;border:1px solid var(--line);border-radius:9px;padding:0;overflow:auto;scrollbar-width:thin}
  #controlPanel :is(.pqvPluginUiRow,.pqTabs) button{flex:1;justify-content:center;background:none;border:0;border-radius:8px;min-height:31px;color:var(--ink);font-size:13px;box-shadow:none}
  #controlPanel :is(.pqvPluginUiRow,.pqTabs) button[aria-pressed=true]{background:linear-gradient(115deg,#6521d5,#9134e8)!important;color:white!important;font-weight:600}
  #controlPanel .pqNavHost button{display:flex;align-items:center;gap:8px;border:0;border-radius:8px;background:transparent;color:var(--ink);min-height:32px;padding:5px 8px;font-size:13px;box-shadow:none;font-weight:500}
  #controlPanel .pqNavHost svg{flex:none}
  #controlPanel .pqNavHost button:hover{background:#ece5ff}
  #controlPanel .pqNavHost button[aria-pressed=true]{background:#e7d7ff;color:#5012ad}
  .pqNavBar{display:flex;gap:4px;padding:3px 0}
  .pqNavBar button:last-child{margin-left:auto}
  #controlPanel.panel.pqNavActive>.grp.pqNavExcluded{display:none!important}
  .pqNavHost [hidden],.pqNavExcluded,#controlPanel.pqNavActive .pqSectionAway,#controlPanel:not(.pqNavActive) .pqDetailStrip,#controlPanel .pqDetailStrip[hidden]{display:none!important}
  .pqNavRail{position:absolute;top:100%;left:0;width:46px;background:linear-gradient(#f6f2ff,#efe6ff);border-radius:10px;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;padding:4px;box-sizing:border-box}
  .pqNavRail.wide{width:146px;z-index:2}
  #controlPanel .pqNavRail button{width:100%;text-align:left;min-height:40px;padding:5px 7px}
  .pqNavRail:not(.wide) span{display:none}
  .pqNavActive>.grp{margin-left:52px!important;width:auto!important;min-width:0;overflow-x:auto}
  .pqNavActive.pqNavRoom>.grp{margin-left:152px!important}
  #controlPanel.pqNavActive:not(.pqNavRoom) .pqNavRail.wide{width:116px}
  #controlPanel.pqNavActive:not(.pqNavRoom):has(.pqNavRail.wide)>.grp{margin-left:122px!important}
  .pqNavLayers{max-height:145px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:3px;scrollbar-width:thin}
  #controlPanel .pqNavLayers button{width:100%}
  #controlPanel .pqNavLayers button[aria-pressed=true]{background:#f4efff;color:var(--ink)}
  .pqNavLayers svg:last-child{margin-left:auto;color:var(--purple)}
  .pqNavLayers [aria-pressed=false] svg:last-child{opacity:.5;background:linear-gradient(45deg,transparent 46%,currentColor 48% 52%,transparent 54%)}
  #controlPanel.panel>.grp,#controlPanel.panel .foldTab,#controlPanel.panel .subgrp{background:white!important;border:1px solid var(--line)!important;border-radius:10px!important;color:var(--ink);box-shadow:none;padding:6px}
   #controlPanel.panel>.grp>h4{background:none!important;color:var(--ink)!important;font-size:16px;font-weight:700;padding:2px;margin:0 0 6px;display:flex;align-items:center;gap:7px;min-height:32px;min-width:0;box-sizing:border-box;overflow-wrap:anywhere;line-height:1.25}
   #controlPanel.panel>.grp.grpCollapsed>h4{margin:0}
   #controlPanel.panel>.grp>h4>.grpToggle,#controlPanel.panel>.grp>h4>.pqvUsageHelp{width:28px;height:28px;min-width:28px;min-height:28px;flex:0 0 28px;padding:0;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;margin:0;border-radius:7px}
   #controlPanel.panel>.grp>h4>.pqvUsageHelp{margin-left:auto;background:#eee5ff;color:var(--purple);border:0}
   #controlPanel.panel>.grp>h4>.grpToggle{font-size:0!important;color:var(--ink);position:relative}
   #controlPanel.panel>.grp>h4>.grpToggle::before{content:"";display:block;width:7px;height:7px;border:solid currentColor;border-width:0 1.6px 1.6px 0;transform:translateY(-2px) rotate(45deg)}
   #controlPanel.panel>.grp.grpCollapsed>h4>.grpToggle::before{transform:translateX(-2px) rotate(-45deg)}
  #controlPanel.panel .foldTab>summary,#controlPanel.panel .subTitle{background:linear-gradient(105deg,#f2ecff,#e6d6ff)!important;border-radius:6px;padding:4px 7px;color:#24153c!important;font-weight:650;font-size:13px}
  #controlPanel.panel .subTitle{flex-basis:100%}
  #controlPanel.panel :is(label,select,input,button){font-size:13px;accent-color:var(--purple)}
  #controlPanel.panel :is(select,input[type=number],input[type=text],input[type=search],.grp button,summary button){background:#fafaff;color:var(--ink);border:1px solid #c9cce2;border-radius:6px;min-height:26px;box-shadow:none}
  #controlPanel.panel .grp button:hover{background:#ede4ff}
  #controlPanel.panel :focus-visible{outline:2px solid var(--purple);outline-offset:-2px}
  .pqTabs{margin-bottom:6px}
  #controlPanel.panel.pqNavActive .foldTab>summary{padding-left:24px}
  #controlPanel.pqNavActive [data-pq-section="Matrix"] .subgrp:has(input[id^="superMatrix"]){
    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;width:100%;box-sizing:border-box
  }
  #controlPanel.pqNavActive label:has(input[id^="superMatrix"]){
    display:grid;gap:3px;min-width:0;color:#605775;font-size:12px
  }
  #controlPanel.pqNavActive input[id^="superMatrix"]{width:100%!important;min-width:0;box-sizing:border-box;text-align:center;font-variant-numeric:tabular-nums}
  #controlPanel.panel .grp .pqDetailStrip button{border:0;background:transparent;min-height:30px}
  #controlPanel.panel .grp .pqDetailStrip button:hover{background:#ebe2ff}
  #controlPanel.panel .foldTabBody .pqDetailStrip button[aria-pressed=true]{background:#eadbff!important;color:#5715b9!important}

  #controlPanel .pqDetailStrip{flex-wrap:wrap;flex-basis:100%;min-width:0;gap:2px;padding:2px}
  #controlPanel .pqDetailStrip button{flex:1 0 auto;padding:4px 8px;min-height:30px;white-space:nowrap}
  #controlPanel .foldTabBody .pqDetailStrip{width:100%;box-sizing:border-box}
  #controlPanel .pqDetailStrip button svg{vertical-align:middle;width:17px;height:17px;margin-right:4px}
  .pqTabs button{white-space:nowrap}

  #controlPanel[open] #collapseAll::before{content:"";display:block;width:8px;height:8px;margin:auto;border:solid currentColor;border-width:0 1.6px 1.6px 0;transform:translateY(2px) rotate(225deg)}
  #controlPanel[open] #collapseAll::after{content:none}
  /* The Navigator and settings tabs replace these legacy fold controls. */
  #controlPanel.panel.pqModern[open]>summary{padding-left:6px!important;cursor:default}
  #controlPanel.panel.pqModern[open]>summary::before{content:none!important;display:none!important}
  #controlPanel.pqModern #collapseAll,
  #controlPanel.panel.pqNavActive>.grp>h4>.grpToggle{display:none!important}
  #controlPanel.panel.pqNavActive>.grp>h4,
  #controlPanel.panel.pqNavActive details.pqNavFlat>summary{cursor:default}
  #controlPanel.panel.pqNavActive details.pqNavFlat>summary{padding-left:7px!important;list-style:none}
  #controlPanel.panel.pqNavActive details.pqNavFlat>summary::before{content:none!important;display:none!important}
  #controlPanel.panel.pqNavActive details.pqNavFlat>summary::-webkit-details-marker{display:none}
  #controlPanel.panel.pqNavActive[data-pqv-marker]:not([data-pqv-marker=none]) details.pqNavFlat>summary{padding-left:calc(7px + var(--pqv-marker-size) + 6px)!important}
  #controlPanel.panel.pqNavActive[data-pqv-marker]:not([data-pqv-marker=none]) details.pqNavFlat>summary::after{left:7px!important}
  #controlPanel #controlSearchBox:has(input:placeholder-shown) :is(.controlSearchStatus,#controlSearchClear){display:none!important}
  #controlPanel #pqvIsoCbBox label:has(input[type=checkbox]){justify-content:flex-start}
  #controlPanel .pqNavRail button span{overflow-wrap:anywhere}
  #controlPanel #pqviewerFeaturesPanel .pqTabs{flex-wrap:wrap}
  #controlPanel .pqNavBar button{white-space:nowrap}
  @media(max-width:400px){#controlPanel .pqNavBar button{padding:4px;gap:4px;font-size:12px}}

  #controlPanel .pqIsoTabs,#controlPanel .pqIsoActions,#controlPanel.pqIsoFocus .pqIsoAway,
  #controlPanel.pqIsoFocus :is(#pqviewerBuildIsoBtn,#pqviewerRcpPresetBtn){display:none!important}
  #controlPanel.pqIsoFocus .pqIsoTabs{display:flex!important;flex-basis:100%;padding:3px;background:#f1effb;border-radius:9px;flex-wrap:wrap}
  #controlPanel.pqIsoFocus .pqIsoTabs button{flex:1;border:0;background:transparent;color:#58536c;font-weight:550;min-height:30px;padding:3px 5px}
  #controlPanel.pqIsoFocus .pqIsoTabs button[aria-pressed=true]{background:white;color:#6514cf;box-shadow:0 1px 4px #36236426}
  #controlPanel.pqIsoFocus .foldTabBody:has(>.pqIsoTabs){display:flex;flex-wrap:wrap;gap:8px;padding:6px 2px;align-items:center}
  #controlPanel.pqIsoFocus label[data-iso-section]{flex:1 1 100%;display:flex;align-items:center;justify-content:space-between;min-width:0;gap:5px;font-size:0!important}
  #controlPanel.pqIsoFocus label[data-iso-section]::before{content:attr(data-caption);font-size:13px;font-weight:500;color:#23203b}
  #controlPanel.pqIsoFocus label[data-iso-section] :is(select,input:not([type=checkbox])){width:62%!important;min-width:0;max-width:62%!important;box-sizing:border-box;height:30px;padding-inline:6px}
  #controlPanel.pqIsoFocus label[data-iso-section]:has(input[type=checkbox]){flex:1 1 42%;justify-content:flex-start;min-height:27px}
  #controlPanel.pqIsoFocus label[data-iso-section] input[type=checkbox]{order:-1;width:16px;height:16px}
  #controlPanel.pqIsoFocus #pqviewerIsoStatus{flex-basis:100%;overflow-wrap:anywhere;font-size:12px;color:#544e6d}
  #controlPanel.pqIsoFocus #pqviewerClearIsoBtn{margin-top:6px;color:#7a4359}
  #controlPanel.pqIsoFocus>.pqIsoActions{display:flex!important;position:sticky;bottom:0;z-index:2;background:#fcfcff;border-top:1px solid #dedbed;gap:8px;padding:9px 0 3px;margin-left:52px}
  #controlPanel.pqIsoFocus.pqNavRoom>.pqIsoActions{margin-left:152px}
  #controlPanel.pqIsoFocus:not(.pqNavRoom):has(.pqNavRail.wide)>.pqIsoActions{margin-left:122px}
  #controlPanel .pqIsoActions button:not([hidden]){display:flex;flex:auto;align-items:center;justify-content:center;gap:7px;border:1px solid #d2cde6;border-radius:9px;min-height:40px;background:#fff;color:#211c39;font-weight:650;font-size:14px}
  #controlPanel .pqIsoActions button:first-child{background:linear-gradient(110deg,#641ed5,#8b28e6);color:white;border:0}
  #controlPanel .pqIsoActions button:hover{filter:brightness(.94)}
  #controlPanel .pqIsoActions button:disabled{opacity:.5}
  #controlPanel .pqNavLayers{max-height:136px}
  #controlPanel .pqNavLayers button svg:first-child{width:36px}
  #controlPanel .pqNavLayers button{border-radius:6px;min-height:34px}
  #controlPanel .pqNavLayers button[aria-pressed=false] svg:first-child{opacity:.5}
  #controlPanel.pqIsoFocus #pqviewerFeaturesPanel{min-height:var(--pqBodyHeight);box-sizing:border-box}
  #controlPanel.pqIsoFocus:not(:has(#pqviewerFeaturesPanel:not(.grpCollapsed) details[open]>.foldTabBody>.pqIsoTabs))>.pqIsoActions{display:none!important}
  #controlPanel.pqIsoFocus>.pqIsoActions{z-index:4}
  #controlPanel.pqIsoFocus details:has(>.foldTabBody>.pqIsoTabs)>summary{padding-left:22px}
  #controlPanel.pqIsoFocus .pqIsoActions:has(button[hidden]+button[hidden]){display:none!important}
  #controlPanel.pqIsoFocus #pqvIsoCbBox .subTitle{font-size:0}
  #controlPanel.pqIsoFocus #pqvIsoCbBox label:has(#pqvIsoCbCmap){flex-wrap:wrap}
  #controlPanel.pqIsoFocus #pqvIsoCbBox label:has(#pqvIsoCbCmap)::after{content:"";flex-basis:100%;height:13px;border-radius:4px;background:var(--swatch)}
  #controlPanel #pqvIsoCbBox:has(#pqvIsoCbCmap option[value="RainbowRGB"]:checked){--swatch:linear-gradient(90deg,blue,cyan,#00c600,yellow,red)}
  #controlPanel #pqvIsoCbBox:has(#pqvIsoCbCmap option[value="blueWhiteRed"]:checked){--swatch:linear-gradient(90deg,#0d33d9,white,#b30d0d)}
  #controlPanel #pqvIsoCbBox:has(#pqvIsoCbCmap option[value="viridis"]:checked){--swatch:linear-gradient(90deg,#440154,#21918c 65%,#fde725)}
  #controlPanel #pqvIsoCbBox:has(#pqvIsoCbCmap option[value="turbo"]:checked){--swatch:linear-gradient(90deg,#23171b,#456bdf,#28bbec,#32f298,#a4fc3c,#faba39,#ed500e,#a91501,#900d00)}
  #controlPanel.pqIsoFocus #pqvIsoCbBox .subTitle:after{content:"Color scale";font-size:13px}
  </style><div class="pqNavBar"></div><nav aria-label="Control navigator" class="pqNavRail" hidden></nav><div class="pqNavLayers" role="group" aria-label="Scene Layers" hidden></div>`;
  top.append(host);
  const [bar,rail,layers]=host.querySelectorAll(".pqNavBar,.pqNavRail,.pqNavLayers");
  let active=true,wide=true,current="",signature="";
  const svg=pluginSvg;
  const title=root.querySelector(":scope > summary b");
  if(title&&!title.querySelector("svg"))title.insertAdjacentHTML("afterbegin",svg("atom"));
  const input=find(root,"controlSearchInput");
  if(input)input.placeholder="Search settings";
  setControlSearchOpen(root,!!input?.value.trim());
  function add(parent,label,fn){
    const b=doc.createElement("button");b.type="button";b.textContent=label;b.title=label;b.setAttribute("aria-label",label);
    b.onclick=e=>{
      // The popout client handles trusted Navigator fold openings with the registered fold token.
      if(doc===document||!(b.dataset.navKey||b.closest(".pqDetailStrip")&&b.dataset.section))e.stopPropagation();
      fn();
    };parent.append(b);return b;
  }
  const press=(b,on)=>b.setAttribute("aria-pressed",String(on));
  const toggle=add(bar,"Navigator",()=>{active=!active;refresh();root.scrollTop=0;});
  const expand=add(bar,"☰",()=>{wide=!wide;refresh();});
  expand.setAttribute("aria-label","Expand navigation labels");expand.title="Toggle navigation labels";
  const scene=add(bar,"Scene Layers",()=>{layers.hidden=!layers.hidden;refresh();});
  toggle.innerHTML=svg("panel")+"Navigator";
  expand.innerHTML=svg("menu");
  scene.innerHTML=svg("layers")+"Scene Layers";
  function thumbnail(id){
    const colors={showAtoms:"#eb5261",showBonds:"#70849e",pqviewerShowIsoPositive:find(root,"pqviewerIsoPositiveColor")?.value,pqviewerShowIsoNegative:find(root,"pqviewerIsoNegativeColor")?.value};
    const tint=/^#[a-f0-9]{6}$/i.test(colors[id])?colors[id]:id.includes("Negative")?"#11b9bb":"#8b48ef";
    const ball=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/><circle cx="'+(x-r*.28)+'" cy="'+(y-r*.34)+'" r="'+r*.3+'" fill="white" opacity=".55"/>';
    let shape;
    if(id==="showStructure"||id==="showBonds"||id==="showAtoms"){
      shape=(id==="showAtoms"?"":'<path d="M7 15L18 6l11 9" stroke="#718296" stroke-width="3"/>')+ball(7,15,4,"#7696c4")+ball(18,7,6,"#eb5163")+ball(29,15,4,"#7696c4");
    }else if(id.includes("Iso")||id.includes("Lagrange")){
      shape=ball(11,11,9,tint)+ball(24,11,9,tint);
    }else if(id.includes("Slice")){
      shape='<path d="M1 18L9 4h26l-8 14Z" fill="#29c8c8"/><path d="M9 18L17 4h10l-8 14Z" fill="#ffcb46"/><ellipse cx="18" cy="11" rx="5" ry="3" fill="#f05075"/>';
    }else return svg(({showCell:"supercell",showAxes:"local-symmetry",showPolyhedra:"polyhedra",showAtomLabels:"keymap",pqviewerShowField:"vector"})[id]||"layers");
    return '<svg width="36" height="22" viewBox="0 0 36 22" aria-hidden="true">'+shape+'</svg>';
  }
  const inspector=doc.createElement("div");
  inspector.className="pqIsoTabs";
  inspector.setAttribute("role","group");
  inspector.setAttribute("aria-label","Isosurface settings");
  const footer=doc.createElement("div");
  footer.className="pqIsoActions";
  let page="Geometry";
  const sections={
    Geometry:{ShowIso:"Visible",IsoVolumeSelect:"Iso cube",IsoValue:"Isovalue",ShowIsoPositive:"Positive",ShowIsoNegative:"Negative",PeriodicIso:"Periodic",IsoGaussian:"Gaussian",IsoGaussianSigma:"Sigma"},
    Color:{ColorVolumeSelect:"Color cube",IsoColorMode:"Coloring",IsoOpacity:"Opacity",IsoPositiveColor:"Positive",IsoNegativeColor:"Negative"},
    Colorbar:{}
  };
  function choose(name){
    page=name;
    for(const b of inspector.children)press(b,b.textContent===name);
    for(const el of root.querySelectorAll("[data-iso-section]"))el.classList.toggle("pqIsoAway",el.dataset.isoSection!==name);
  }
  for(const name of Object.keys(sections))add(inspector,name,()=>{choose(name);root.scrollTop=0;});
  function mountIso(){
    const box=find(root,"pqvIsoCbBox"),body=box?.parentElement;
    if(!body||body===inspector.parentElement)return;
    body.prepend(inspector);
    box.dataset.isoSection="Colorbar";
    for(const [name,fields] of Object.entries(sections)){
      for(const [suffix,label] of Object.entries(fields)){
        const input=find(root,"pqviewer"+suffix),row=input?.closest("label");
        if(!row||row.parentElement!==body)continue;
        row.dataset.isoSection=name;
        row.dataset.caption=label;
      }
    }
    footer.replaceChildren();
    for(const [id,label,mark] of [["pqviewerBuildIsoBtn","Build surface","layers"],["pqviewerRcpPresetBtn","RCP","rcp"]]){
      const src=find(root,id);
      if(!src)continue;
      const b=add(footer,label,()=>src.click());
      b.insertAdjacentHTML("afterbegin",svg(mark));
      const update=()=>{b.disabled=src.disabled;b.hidden=src.hidden||src.classList.contains(filtered);b.title=src.title||label;};
      update();
      new win.MutationObserver(update).observe(src,{attributes:true,attributeFilter:["disabled","hidden","class","title"]});
    }
    root.append(footer);
    choose(page);
  }
  // Group existing controls without moving them or changing their event owners.
  const layouts={
    "file-data":{"Load":"Files","CIF":"CIF","Status":"Status"},
    appearance:{Renderer:"Render","Scene visibility":"Scene",Colors:"Colors",Fonts:"Fonts","3D colorbars":"Scales","Section markers":"Markers","UI Theme":"Theme"},
    "atoms-bonds":{Atoms:"Atoms","Atom appearance":"Style",Bonds:"Bonds","Periodic bond":"Bonds","Bond length":"Bonds",Labels:"Labels"},
    polyhedra:{Coordination:"Geometry","Polyhedra network":"Network",Advanced:"Lighting"},
    supercell:{Replication:"Repeat",Integer:"Matrix",Display:"Display"},
    md:{Playback:"Playback",Options:"Options",Physical:"Quantities"},
    "camera-view":{Projection:"View",Navigation:"Controls",Pivot:"Controls",Gizmo:"Controls","Camera parameters":"Camera",Notes:"Help"},
    reciprocal:{Usage:"Help",Setup:"Setup","k-path":"k-path","2D Brillouin":"2D BZ","3D Brillouin":"3D BZ",Export:"Export"},
    unfolding:{Usage:"Help",Search:"Search",Candidate:"Candidates",Viewer:"Overlay",Preview:"Export"},
    builder:{Create:"Atoms",Grouping:"Groups",Transform:"Transform","Structure editing":"Edit",Cell:"Cell","Atom numbering":"Atoms","Fix atoms":"Atoms",Help:"Help"},
    crystalBuilderPanel:{Prototype:"Crystal",Lattice:"Lattice",Build:"Build"},
    surfaceBuilderPanel:{Usage:"Help",Miller:"Plane",Slab:"Slab",termination:"Termination","adsorption-site":"Sites",Adsorbate:"Sites",Export:"Export"},
    interface:{Usage:"Help",Mode:"Setup",Structures:"Setup",Surface:"Surface",Lattice:"Match",Interface:"Registry",Build:"Build",Status:"Build",NEGF:"NEGF"},
    objects:{Add:"Add","Object list":"List",Transform:"Transform",JSON:"JSON","Object history":"History"},
    keymap:{View:"View",Selection:"Select",Edit:"Edit",Atom:"Atoms",Help:"Help",Import:"Files"},
    field:{Connection:"Source",Volumetric:"Source",Crop:"Crop",Isosurface:"Isosurface",Slice:"Slice","Field glyphs":"Field glyphs",Lagrange:"Lagrange",Bader:"Bader"},
    pqvSlicePanel:{Window:"Source",Source:"Source",Plane:"Plane","2D scalar":"Map",Linked:"2Dmap"},
    baderAnalysisTab:{Source:"Source",Basin:"Basin",Atomic:"Atoms",Critical:"Topology",Bond:"Topology","Bader–Lagrange":"Compare",Field:"Integrate",Surface:"Surface"},
    lagrangeSurfaceTab:{"Lagrange surface":"Surface",Advanced:"Clipping","Lagrange points":"Points",Pair:"Pairs"},
    pqvCropPanel:{Targets:"Common",Common:"Common",Isosurface:"Iso",Field:"Glyphs",Atom:"Atoms",Bond:"Bonds"},
    glyphs:{"3D Vector":"Colorbar",Tensor:"Tensor",Value:"Clipping"}
  };
  const tabStates=new WeakMap();
  const flatDetails=new Set();
  function openGroup(group){
    if(!group.classList.contains("grpCollapsed"))return;
    group.classList.remove("grpCollapsed");
    const toggle=group.querySelector(":scope > h4 > .grpToggle");
    if(toggle){toggle.textContent="−";toggle.setAttribute("aria-expanded","true");}
  }
  function flattenDetails(row){
    flatDetails.add(row);
    if(!row.open)row.open=true;
  }
  function protectFlatFold(e){
    const heading=e.target.closest?.("summary,h4");
    if(!heading||e.target.closest("button,input,select,textarea,a,label"))return;
    const parent=heading.parentElement;
    if((root.classList.contains("pqModern")&&root.open&&parent===root)||
       (root.classList.contains("pqNavActive")&&
        (parent.parentElement===root&&parent.matches(".grp")||parent.matches("details.pqNavFlat")))){
      e.preventDefault();e.stopImmediatePropagation();
    }
  }
  root.addEventListener("click",protectFlatFold,true);
  // Detached panel patches and legacy commands can still change a fold state.
  const foldObserver=new win.MutationObserver(records=>{
    if(!root.classList.contains("pqNavActive"))return;
    for(const {target} of records){
      if(target.parentElement===root&&target.matches(".grp:not(.pqNavExcluded)")&&!target.classList.contains(filtered))openGroup(target);
      if(target.matches("details.pqNavFlat")&&!target.open)target.open=true;
    }
  });
  foldObserver.observe(root,{subtree:true,attributes:true,attributeFilter:["class","open"]});
  function detailTabs(grid,id,nested=false){
    const layout=layouts[id];
    if(!grid||!Object.hasOwn(layouts,id))return;
    const entries=[];
    for(const el of grid.children){
      if(!el.matches("details,.subgrp"))continue;
      const heading=el.querySelector(":scope > summary,:scope > .subTitle")?.textContent.trim().replace(/^(?:<|\d+\.\s*)/,"")||"";
      const prefix=Object.keys(layout).find(k=>heading.startsWith(k));
      if(prefix)entries.push([el,layout[prefix]]);
    }
    const names=[...new Set(entries.filter(([el])=>!el.hidden&&!el.classList.contains(filtered)&&el.style.display!=="none").map(([,name])=>name))];
    let state=tabStates.get(grid);
    if(!state){
      if(names.length<2)return;
      const strip=doc.createElement("div");
      strip.className="pqTabs pqDetailStrip";
      strip.dataset.layout=id;
      strip.setAttribute("role","group");
      strip.setAttribute("aria-label","Settings sections");
      if(nested)grid.prepend(strip);else grid.before(strip);
      state={strip,choice:"All",signature:""};
      tabStates.set(grid,state);
    }
    const {strip}=state;
    strip.hidden=names.length<2;
    if(!names.includes(state.choice))state.choice="All";
    const next=names.join("|");
    if(state.signature!==next){
      state.signature=next;
      strip.replaceChildren();
      for(const name of ["All",...names]){
        const btn=add(strip,name,()=>{
          state.choice=name;
          refresh();
          if(name!=="All"){
            for(const row of grid.children)if(row.matches("details")&&row.dataset.pqSection===name)row.open=true;
          }
          const delta=strip.getBoundingClientRect().top-top.getBoundingClientRect().bottom;
          if(delta<0||delta>100){
            const anchor=nested?grid.closest("details")?.querySelector(":scope > summary"):grid.parentElement.querySelector(":scope > h4");
            root.scrollTop+=(anchor||strip).getBoundingClientRect().top-top.getBoundingClientRect().bottom-12;
          }
        });
        btn.dataset.section=name;
        if(name==="Field glyphs")btn.insertAdjacentHTML("afterbegin",svg("vector"));
      }
    }
    for(const b of strip.children)press(b,b.dataset.section===state.choice);
    for(const [el,name] of entries){
      el.dataset.pqSection=name;
      el.classList.toggle("pqSectionAway",state.choice!=="All"&&state.choice!==name);
      if(!strip.hidden&&el.matches("details"))flattenDetails(el);
    }
    return state.choice;
  }
  function pluginTabs(available,key){
    mountIso();
    if(footer.parentNode===root&&footer.nextElementSibling)root.append(footer);
    let iso=false;
    flatDetails.clear();
    if(!rail.hidden)for(const group of available){
      if(key(group)!==current)continue;
      openGroup(group);
      const grid=group.querySelector(":scope > .grid");
      const id=Object.hasOwn(layouts,group.id)?group.id:current;
      const choice=detailTabs(grid,id);
      if(id!=="field"||!grid)continue;
      iso=choice==="Isosurface"&&!group.classList.contains("grpCollapsed");
      for(const row of grid.children){
        if(!row.matches("details")||row.classList.contains("pqSectionAway"))continue;
        const layout=row.dataset.pqSection==="Field glyphs"?"glyphs":row.id;
        if(Object.hasOwn(layouts,layout))detailTabs(row.querySelector(":scope > .foldTabBody"),layout,true);
      }
    }
    for(const row of root.querySelectorAll("details.pqNavFlat"))if(!flatDetails.has(row))row.classList.remove("pqNavFlat");
    for(const row of flatDetails)row.classList.add("pqNavFlat");
    root.classList.toggle("pqIsoFocus",iso);
  }
  const sources={showStructure:"Structure",showAtoms:"Atoms",showBonds:"Bonds",showAtomLabels:"Labels",showCell:"Cell",showAxes:"Axes",showPolyhedra:"Polyhedra",pqviewerShowIso:"Isosurface",pqviewerShowIsoPositive:"Iso +",pqviewerShowIsoNegative:"Iso −",pqviewerShowField:"Vector / Tensor",pqvSliceShowPlane3D:"Slice plane",showLagrangeSurface:"Lagrange surface"};
  const mirrors=new Map();
  function sync(){
    if(layers.hidden)return;
    for(const [id,name] of Object.entries(sources)){
      const src=find(root,id);
      let b=mirrors.get(id);
      if(!src||src.type!=="checkbox"||src.closest("."+filtered)){if(b)b.hidden=true;continue;}
      if(!b){
        b=add(layers,name,()=>{find(root,id)?.click();sync();});
        b.insertAdjacentHTML("afterbegin",thumbnail(id));
        b.firstElementChild.style.color=id.includes("Negative")?"#009f9e":"#7937ce";
        b.insertAdjacentHTML("beforeend",svg("eye"));
        mirrors.set(id,b);
      }
      if(id.includes("Iso")&&b.dataset.tint!==thumbnail(id)){b.dataset.tint=thumbnail(id);b.firstElementChild.outerHTML=b.dataset.tint;}
      b.hidden=false;b.disabled=src.disabled;press(b,src.checked);
    }
  }
  function size(){
    root.classList.toggle("pqNavRoom",!rail.hidden&&wide&&root.clientWidth>=530);

    root.style.setProperty("--pqBodyHeight",Math.max(0,root.clientHeight-top.offsetHeight-footer.offsetHeight-parseFloat(top.style.getPropertyValue("--pqvControlTopInset")||36)-22)+"px");
    rail.style.maxHeight=Math.max(84,root.clientHeight-top.offsetHeight-footer.offsetHeight-parseFloat(top.style.getPropertyValue("--pqvControlTopInset")||36)-10)+"px";
  }
  function refresh(){
    const all=groups(root),available=all.filter(g=>!g.classList.contains(filtered)&&!g.hidden);
    const key=g=>g.dataset.pqvParent||g.dataset.pqvGroupKey||titleOf(g);
    const keys=[...new Set(available.map(key).filter(Boolean))];
    if(!keys.includes(current))current=keys[0]||"";
    const modern=uiTheme!=="legacy",enabled=modern&&active&&!!current&&!find(root,"controlSearchInput")?.value.trim();
    host.hidden=!modern;
    const navStyle=host.querySelector("style");if(navStyle)navStyle.media=modern?"all":"not all";
    const detail=find(root,"pqvSettingsDetail"),summary=root.querySelector(":scope > summary"),searchButton=find(root,"pqvControlSearchToggle");
    if(detail&&modern&&detail.parentElement!==summary)summary.insertBefore(detail,searchButton);
    if(detail&&!modern&&detail.parentElement!==top)top.prepend(detail);
    if(!modern)layers.hidden=true;
    press(toggle,active);press(scene,!layers.hidden);expand.hidden=!enabled;press(expand,wide);
    rail.hidden=!enabled;rail.classList.toggle("wide",wide);root.classList.toggle("pqNavActive",enabled);
    for(const g of all)g.classList.toggle("pqNavExcluded",!!enabled&&!!key(g)&&key(g)!==current);
    if(signature!==JSON.stringify(keys)){
      signature=JSON.stringify(keys);rail.replaceChildren();
      for(const k of keys){
        const name=parents.find(p=>p[0]===k)?.[1]||titleOf(available.find(g=>key(g)===k))||k;
        const b=add(rail,name,()=>{current=k;if(root.clientWidth<530)wide=false;
          refresh();
          root.scrollTop=0;});
        b.dataset.navKey=k;
        const icon=doc.createElement("b"),label=doc.createElement("span");
        icon.innerHTML=svg(k);label.textContent=({"file-data":"File / Data",appearance:"Style",supercell:"Supercell",reciprocal:"BZ",symmetry:"Symmetry","camera-view":"Camera",unfolding:"Unfolding",interface:"Interface"})[k]||name;b.replaceChildren(icon.firstChild,label);
      }
    }
    for(const b of rail.children){
      press(b,b.dataset.navKey===current);
       const quick=quickIcons[b.dataset.navKey];
      if(quick&&!b.dataset.sharedIcon){
        const source=document.getElementById(quick)?.querySelector("svg");
        if(source){
          const copy=doc.importNode(source,true);
          copy.setAttribute("width","20");copy.setAttribute("height","20");
          b.firstElementChild.replaceWith(copy);
          b.dataset.sharedIcon=quick;
        }
      }
    }
    root.classList.toggle("pqModern",modern&&active);pluginTabs(available,key);sync();size();
    const selectedButton=rail.querySelector('[aria-pressed=true]');
    if(selectedButton&&selectedButton.offsetTop+selectedButton.offsetHeight>rail.scrollTop+rail.clientHeight)rail.scrollTop=Math.max(0,selectedButton.offsetTop-40*Math.floor(rail.clientHeight/80)-4);
  }
  state.navigatorRefresh=refresh;
  root.addEventListener("change",()=>queueMicrotask(sync));
  host.addEventListener("pointerenter",sync);
  host.addEventListener("focusin",sync);
  const observer=new win.ResizeObserver(size);observer.observe(root);observer.observe(top);
}
