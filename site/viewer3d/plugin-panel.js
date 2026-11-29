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
  for(const el of root.querySelectorAll("[data-pqv-plugin]"))el.checked=state.visible[el.dataset.pqvPlugin];
  for(const el of root.querySelectorAll("."+filtered))el.classList.remove(filtered);
  // Search can find even hidden/expert controls. Clear restores the chosen preferences.
  if(find(root,"controlSearchInput")?.value.trim())return;
  const iso=find(root,"pqviewerIsoStatus")?.closest("details.foldTab");
  mark(iso,!state.visible.isosurface);
  mark(find(root,"pqvSlicePanel"),!state.visible.slice);
  const descriptors=state.schemas();
  filterParameters(root,descriptors,state);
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
  let box=find(root,"pqvPluginsPanel");
  if(!box){
    box=root.ownerDocument.createElement("details");box.id="pqvPluginsPanel";box.className="pqvPluginUiBox";box.open=true;
    box.innerHTML='<summary><b>Plugins</b></summary><div class="pqvPluginUiRow"><button type="button" data-pqv-all="show">Show all</button><button type="button" data-pqv-all="hide">Hide all</button></div><div class="pqvPluginUiRow"><label><input type="checkbox" data-pqv-plugin="isosurface"> Isosurface</label><label><input type="checkbox" data-pqv-plugin="slice"> Slice</label></div>';
    find(root,"controlSearchBox").after(box);
    const d=root.ownerDocument.createElement("div");d.id="pqvSettingsDetail";d.className="pqvPluginUiBox";d.innerHTML=detailMarkup();box.after(d);
  }
  root.addEventListener("change",e=>{
    const id=e.target.dataset.pqvPlugin;
    if(id&&Object.hasOwn(state.visible,id)){e.stopPropagation();state.visible[id]=e.target.checked;refreshPluginPanel(root);}
  });
  root.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.pqvAll){e.stopPropagation();for(const k of Object.keys(state.visible))state.visible[k]=b.dataset.pqvAll==="show";refreshPluginPanel(root);}
    else if(levels.includes(b.dataset.pqvDetail)){e.stopPropagation();state.level=b.dataset.pqvDetail;refreshPluginPanel(root);}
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
