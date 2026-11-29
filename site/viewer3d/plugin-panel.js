// Presentation-only controls. Neither plugin activation nor scientific state is changed.
import {sliceParameterSchemas} from "../plugins/slice/parameters.js";
const levels=["basic","advanced","expert"];
const states=new WeakMap();
const filtered="pqvPluginUiFiltered";
const find=(root,id)=>root.querySelector("#"+id);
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
.pqvPluginSwitchRow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 4px;border-bottom:1px solid #ddd;cursor:pointer}
.pqvPluginSwitchRow:last-child{border-bottom:0}
.pqvPluginSwitch{appearance:none;-webkit-appearance:none;position:relative;width:42px;height:24px;border:1px solid #999;border-radius:99px;background:#aaa;padding:0;margin:0;flex:0 0 42px;cursor:pointer;transition:background .15s}
.pqvPluginSwitch:before{content:"";position:absolute;width:18px;height:18px;left:2px;top:2px;background:#fff;border-radius:50%;box-shadow:0 1px 3px #777;transition:transform .15s}
.pqvPluginSwitch:checked{background:#1976d2;border-color:#0d47a1}
.pqvPluginSwitch:checked:before{transform:translateX(18px)}
.pqvPluginSwitch:focus-visible{outline:2px solid #ff9800;outline-offset:2px}
.pqvPluginUiFiltered{display:none!important}
@media(max-width:720px){#pqvPluginsPanel{width:calc(100vw - 24px)}}
.pqcaPopoutWrap #pqvPluginsPanel{position:static;box-shadow:none;width:100%;height:auto;max-width:none;max-height:none;padding:6px 8px;margin:0 0 8px}
`;
  doc.head.append(s);
}
function detailMarkup(){return '<div class="pqvPluginUiRow" role="group" aria-label="Settings detail">'+levels.map(v=>'<button type="button" data-pqv-detail="'+v+'">'+v[0].toUpperCase()+v.slice(1)+'</button>').join("")+'</div>';}
function updateDetail(root,state){
  for(const b of root.querySelectorAll("[data-pqv-detail]"))b.setAttribute("aria-pressed",String(b.dataset.pqvDetail===state.level));
}
function mark(el,hide){if(el)el.classList.toggle(filtered,hide);}
function filterParameters(root,descriptors,state,required=()=>false){
  const rows=new Map();
  for(const s of descriptors){
    const e=find(root,s.controlId);if(!e)continue;
    const row=e.closest("label")||e;
    const rank=required(e)?0:Math.max(0,levels.indexOf(s.level));
    rows.set(row,Math.min(rows.get(row)??2,rank));
  }
  for(const [row,rank] of rows){
    // A row can contain an unclassified control: never hide that control.
    const others=[...row.querySelectorAll("input,select,textarea,button")].some(e=>!descriptors.some(s=>s.controlId===e.id));
    mark(row,!others&&rank>levels.indexOf(state.level)&&!row.contains(root.ownerDocument.activeElement));
  }
}
export function refreshPluginPanel(root){
  const state=states.get(root);if(!state)return;
  updateDetail(root,state);
  for(const el of state.panel?.querySelectorAll("[data-pqv-plugin]")||[])el.checked=state.visible[el.dataset.pqvPlugin];
  for(const el of root.querySelectorAll("."+filtered))el.classList.remove(filtered);
  const iso=find(root,"pqviewerIsoStatus")?.closest("details.foldTab");
  mark(iso,!state.visible.isosurface);
  mark(find(root,"pqvSlicePanel"),!state.visible.slice);
  const descriptors=state.schemas();
  if(!find(root,"controlSearchInput")?.value.trim())filterParameters(root,descriptors,state);
  // Hide only Isosurface-specific rows; shared crop stays accessible to Core and Field.
  if(!state.visible.isosurface){
    mark(find(root,"pqvCropIsoBox"),true);
    for(const id of ["pqvCropIsoEnable","pqvCropIsoFillCaps","pqvCropIsoUseCommon"]){
      const e=find(root,id);mark(e?.closest("label")||e,true);
    }
  }
}
export function mountPluginPanel(root,schemas,previous=null){
  if(!root||states.has(root))return;
  const inherited=previous&&states.get(previous);
  const state={visible:{...(inherited?.visible??{isosurface:true,slice:true})},level:inherited?.level??"basic",schemas};
  states.set(root,state);style(root.ownerDocument);
  const doc=root.ownerDocument,main=doc===document;
  let box=find(root,"pqvPluginsPanel");
  if(!box){
    box=doc.createElement("details");box.id="pqvPluginsPanel";box.className="panel";
    box.innerHTML='<summary><b>Plugins</b></summary><div class="grp"><div class="pqvPluginUiRow"><button type="button" data-pqv-all="show">Show all</button><button type="button" data-pqv-all="hide">Hide all</button></div><label class="pqvPluginSwitchRow">Isosurface<input type="checkbox" role="switch" class="pqvPluginSwitch" data-pqv-plugin="isosurface"></label><label class="pqvPluginSwitchRow">Slice<input type="checkbox" role="switch" class="pqvPluginSwitch" data-pqv-plugin="slice"></label></div>';
    if(main)doc.getElementById("main").append(box);
    else {box.open=true;find(root,"controlSearchBox").after(box);}
  }
  state.panel=box;
  let d=find(root,"pqvSettingsDetail");
  if(!d){d=doc.createElement("div");d.id="pqvSettingsDetail";d.className="pqvPluginUiBox";d.innerHTML=detailMarkup();find(root,"controlSearchBox").after(d);}
  if(main){
    const dock=doc.getElementById("pqcaPanelToggleDock");
    const btn=doc.createElement("button");btn.id="pqcaPluginsPanelToggle";btn.type="button";btn.className="pqcaPanelIconBtn";btn.title="Plugins Panel";btn.setAttribute("aria-label","Toggle plugins panel");btn.setAttribute("aria-controls",box.id);
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v5h4V3h7v7h-5v4h5v7h-7v-5h-4v5H3v-7h5v-4H3z"></path></svg>';
    dock.append(btn);
    const sync=()=>{btn.classList.toggle("active",box.open);btn.setAttribute("aria-pressed",String(box.open));btn.setAttribute("aria-expanded",String(box.open));};
    btn.addEventListener("click",()=>{box.open=!box.open;sync();});
    box.addEventListener("toggle",()=>{if(box.open){root.open=false;const sel=doc.getElementById("selectionPanel");if(sel)sel.open=false;}sync();});
    for(const peer of [root,doc.getElementById("selectionPanel")])peer?.addEventListener("toggle",()=>{if(peer.open){box.open=false;sync();}});
    sync();
  }
  box.addEventListener("change",e=>{
    const id=e.target.dataset.pqvPlugin;
    if(id&&Object.hasOwn(state.visible,id)){e.stopPropagation();state.visible[id]=e.target.checked;refreshPluginPanel(root);}
  });
  box.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b?.dataset.pqvAll)return;
    e.stopPropagation();for(const k of Object.keys(state.visible))state.visible[k]=b.dataset.pqvAll==="show";refreshPluginPanel(root);
  });
  root.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(levels.includes(b.dataset.pqvDetail)){e.stopPropagation();state.level=b.dataset.pqvDetail;refreshPluginPanel(root);}
  });
  // Existing search handler runs first; this only removes/restores our own filter.
  root.addEventListener("input",e=>{if(e.target.id==="controlSearchInput")queueMicrotask(()=>refreshPluginPanel(root));});
  root.addEventListener("click",e=>{if(e.target.closest("#controlSearchClear"))queueMicrotask(()=>refreshPluginPanel(root));});
  root.addEventListener("focusout",()=>queueMicrotask(()=>refreshPluginPanel(root)));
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
