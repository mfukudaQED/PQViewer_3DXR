import {validateJSONTree,readHashedFile} from "../src/core/input-validation.js";
import {PluginHost,CommandRegistry} from "../src/sdk/index.js";
import catalog from "../plugins/catalog.js";
import {connectWorkspace} from "./workspace.js";
import {connectSlice} from "./slice-ui.js";
import {demoGrid} from "../src/plot/spatial2d/grid.js";
import {presentationDefaults,spec as makeSpec} from "../plugins/spatial2d/index.js";
import {SpatialPlot2DBackend,validatePlotLayout} from "../src/plot/spatial2d/renderer.js";

// Read-only PNG popout. The parent remains the only scientific data owner.
const params=new URLSearchParams(location.hash.slice(1)),popToken=params.get("plotPopout"),panelToken=params.get("panelPopout");
if(panelToken){
 const opener=window.opener,origin=location.origin,kind=params.get("kind"),valid=/^[0-9a-f]{32}$/.test(panelToken)&&!!opener&&origin!=="null"&&["control","selection"].includes(kind);
 const main=document.createElement("main"),title=document.createElement("h1"),note=document.createElement("p"),ack=document.createElement("output"),refresh=document.createElement("button"),live=document.createElement("input"),label=document.createElement("label"),editor=document.createElement("section"),detail=document.createElement("details"),summary=document.createElement("summary"),output=document.createElement("pre");
 title.textContent="3D "+(kind==="selection"?"Selection":"Control")+" — parent-owned";note.textContent=valid?"Waiting for verified parent…":"Invalid panel session";ack.id="panelAck";refresh.textContent="Refresh";refresh.id="panelRefresh";live.type="checkbox";live.id="panelLive";live.checked=true;label.append(live,document.createTextNode(" Live sync"));output.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere";summary.textContent="Committed state";detail.append(summary,output);main.style.display="block";main.append(title,note,refresh,label,ack,editor,detail);document.body.replaceChildren(main);
 let seq=-1,closed=false,state=null,requestId=0,pending=null,timer=null,awaiting=false;const buttons=[];
 const send=(type,fields={})=>{if(valid&&!closed&&!opener.closed)opener.postMessage({type,token:panelToken,kind,...fields},origin);};
 const field=(parent,id,name,type,value,opts)=>{const l=document.createElement("label"),e=document.createElement(type==="select"?"select":"input");e.id=id;if(type==="select"){for(const v of opts)e.add(new Option(v,v));}else e.type=type;if(type==="checkbox")e.checked=value;else e.value=value;l.append(document.createTextNode(name+" "),e);parent.append(l);return e;};
 const row=()=>{const r=document.createElement("div");r.className="row";r.style.cssText="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0";editor.append(r);return r;};
 const btn=(r,id,name,action,make)=>{const b=document.createElement("button");b.id=id;b.type="button";b.textContent=name;b.onclick=()=>{try{command(action,make());}catch(e){ack.textContent=e.message;}};r.append(b);buttons.push({b,action});return b;};
 const selected=()=>state.selected.map(a=>a.id),num=e=>{if(!e.value.trim())throw Error("Enter a number");const v=Number(e.value);if(!Number.isFinite(v))throw Error("Enter a finite number");return v;},trip=e=>{const v=e.value.trim().split(/\s+/).map(Number);if(v.length!==3||v.some(x=>!Number.isFinite(x)))throw Error("Enter three finite numbers");return v;};
 let projection,bg,labels,bonds,list,pageLabel,prev,next,color,radius,opacity,visible,element,delta,axis,angle;
 if(kind==="control"){
  let r=row();btn(r,"panelFit","Fit","view.fit",()=>({}));projection=field(r,"panelProjection","Projection","select","orthographic",["orthographic","perspective"]);bg=field(r,"panelBackground","Background","color","#ffffff");btn(r,"panelDisplay","Apply display","view.display",()=>({projectionMode:projection.value,plotBg:bg.value}));
  r=row();labels=field(r,"panelLabels","Labels","checkbox",false);bonds=field(r,"panelBonds","Bonds","checkbox",true);btn(r,"panelFlags","Apply visibility","view.flags",()=>({showAtomLabels:labels.checked,showBonds:bonds.checked}));
  r=row();element=field(r,"panelElement","Element","text","C");element.maxLength=2;delta=field(r,"panelVector","Position Å","text","0 0 0");btn(r,"panelAdd","Add atom","atom.add",()=>({symbol:element.value.trim(),position:trip(delta)}));
 }else{
  let r=row();prev=document.createElement("button");next=document.createElement("button");pageLabel=document.createElement("span");prev.id="panelPrev";next.id="panelNext";prev.textContent="Previous";next.textContent="Next";prev.onclick=()=>send("panel-page",{page:state.page-1});next.onclick=()=>send("panel-page",{page:state.page+1});r.append(prev,pageLabel,next);
  r=row();list=field(r,"panelAtoms","Base atoms (choose up to 64)","select","",[]);list.multiple=true;list.size=6;btn(r,"panelSelect","Select atoms","atom.select",()=>({atomIds:Array.from(list.selectedOptions,o=>o.value)}));
  r=row();color=field(r,"panelColor","Color","color","#ffffff");radius=field(r,"panelRadius","Radius Å","number","1");opacity=field(r,"panelOpacity","Opacity","number","1");visible=field(r,"panelVisible","Visible","checkbox",true);btn(r,"panelStyle","Apply atom style","atom.setStyle",()=>({atomId:selected()[0],color:color.value,radius:num(radius),opacity:num(opacity),visible:visible.checked}));
  r=row();delta=field(r,"panelVector","Displacement Å","text","1 0 0");btn(r,"panelMove","Move","atom.move",()=>({atomIds:selected(),delta:trip(delta)}));btn(r,"panelDuplicate","Duplicate","atom.duplicate",()=>({atomIds:selected(),delta:trip(delta)}));
  r=row();element=field(r,"panelElement","Element","text","C");element.maxLength=2;btn(r,"panelReplace","Replace","atom.replace",()=>({atomIds:selected(),symbol:element.value.trim()}));btn(r,"panelDelete","Delete selected","atom.delete",()=>({atomIds:selected()}));
  r=row();axis=field(r,"panelAxis","Axis","select","z",["x","y","z","a","b","c"]);angle=field(r,"panelAngle","Angle °","number","90");btn(r,"panelRotate","Rotate about parent pivot","atom.rotate",()=>({atomIds:selected(),axis:axis.value,angle:num(angle)}));
 }
 const h=row();btn(h,"panelUndo","Undo","history.undo",()=>({}));btn(h,"panelRedo","Redo","history.redo",()=>({}));
 const geom=new Set(["atom.add","atom.move","atom.rotate","atom.replace","atom.duplicate","atom.delete"]);
 function enable(){
  const locked=!valid||closed||!state||!!pending||awaiting||!!state.block;
  for(const {b,action} of buttons){const count=state?.selectedCount??0;b.disabled=locked||geom.has(action)&&!!state?.geometryBlock||action==="atom.setStyle"&&count!==1||geom.has(action)&&action!=="atom.add"&&(count<1||count>64)||action==="history.undo"&&!state?.canUndo||action==="history.redo"&&!state?.canRedo;}
  if(list){list.disabled=locked;prev.disabled=locked||state?.page===0;next.disabled=locked||!state||state.page+1>=state.pages;}
  refresh.disabled=!valid||closed||!!pending;live.disabled=!valid||closed||!!pending;
 }
 function command(action,args){if(!state||pending||awaiting||closed||state.block)return;const expected={structureId:state.structureId,revision:state.revision,stateEpoch:state.stateEpoch};pending=++requestId;ack.textContent="Pending "+action;enable();send("panel-command",{protocol:1,requestId:pending,expected,action,args});timer=setTimeout(()=>{pending=null;awaiting=true;ack.textContent="ACK timeout; outcome unknown. Refresh before another request. No automatic retry.";enable();},5000);}
 function applyState(d){
  const changed=!state||state.stateEpoch!==d.stateEpoch||state.structureId!==d.structureId;
  const pageChanged=changed||state?.page!==d.page;state=d;awaiting=false;
  if(kind==="control"&&changed){projection.value=d.projection;bg.value=d.background;labels.checked=d.showAtomLabels;bonds.checked=d.bonds;}
  if(kind==="selection"){if(pageChanged){list.replaceChildren(...d.pageAtoms.map(a=>{const o=new Option(a.index+" "+a.symbol,a.id);o.disabled=!a.visible;o.selected=d.selected.some(s=>s.id===a.id);return o;}));pageLabel.textContent=(d.page+1)+" / "+d.pages+" · "+d.selectedCount+" selected";}
   if(changed&&d.selectedCount===1){const a=d.selected[0];color.value=a.displayColor;radius.value=a.displayRadius;opacity.value=a.opacity;visible.checked=a.visible;}
  }
  note.textContent=d.block||"Committed parent state · revision "+d.revision+(d.geometryBlock?" · "+d.geometryBlock:"");enable();
 }
 const receive=e=>{const m=e.data;if(!valid||closed||e.origin!==origin||e.source!==opener||m?.token!==panelToken||m.kind!==kind||!Number.isSafeInteger(m.seq)||m.seq<=seq)return;
  if(m.type==="panel-data"&&typeof m.text==="string"&&m.text.length<=65536){try{const d=JSON.parse(m.text);if(d.protocol!==1||typeof d.structureId!=="string"||!Number.isSafeInteger(d.revision)||!Number.isSafeInteger(d.stateEpoch)||kind==="selection"&&(!Array.isArray(d.pageAtoms)||!Array.isArray(d.selected)))return;seq=m.seq;output.textContent=m.text;applyState(d);}catch{state=null;enable();}}
  else if(m.type==="panel-ack"&&m.requestId===pending&&["COMMITTED","STALE_STATE","BUSY","OWNER_BLOCKED","INVALID_ARGUMENT","UNAVAILABLE"].includes(m.code)){seq=m.seq;clearTimeout(timer);pending=null;awaiting=true;ack.textContent=m.code+(m.message?" · "+String(m.message).slice(0,300):"");enable();}
  else if(["panel-error","panel-close"].includes(m.type)){seq=m.seq;state=null;output.textContent="";note.textContent=String(m.message||"Parent closed").slice(0,300);if(m.type==="panel-close"){closed=true;clearTimeout(timer);pending=null;}enable();}
 };
 window.addEventListener("message",receive);refresh.onclick=()=>{awaiting=true;enable();send("panel-refresh");};live.onchange=()=>send(live.checked?"panel-live":"panel-manual");window.addEventListener("pagehide",()=>{send("panel-closed");closed=true;clearTimeout(timer);window.removeEventListener("message",receive);},{once:true});enable();send("panel-ready");
}else if(popToken){
 const opener=window.opener,origin=location.origin,valid=/^[0-9a-f]{32}$/.test(popToken)&&opener&&origin!=="null";
 const main=document.createElement("main"),box=document.createElement("section"),heading=document.createElement("h1"),note=document.createElement("p"),refresh=document.createElement("button"),image=document.createElement("img");
 heading.textContent="2D Plot — completed PNG snapshot";note.textContent=valid?"Waiting for verified parent…":"Invalid or missing popout session";refresh.textContent="Refresh from parent";refresh.disabled=!valid;image.alt="Completed 2D Plot";image.hidden=true;image.style.maxWidth="100%";image.style.height="auto";box.append(heading,note,refresh,image);main.style.display="block";main.append(box);document.body.replaceChildren(main);
 const live=document.createElement("input"),liveLabel=document.createElement("label");live.type="checkbox";live.id="plotPopLive";live.disabled=!valid;liveLabel.append(live,document.createTextNode(" Live sync (completed images)"));box.insertBefore(liveLabel,image);
 let seq=-1,url=null,latest=-1,closed=false;
 const drop=()=>{if(url)URL.revokeObjectURL(url);url=null;image.removeAttribute("src");image.hidden=true;};
 const send=type=>{if(valid&&!closed)opener.postMessage({type,token:popToken},origin);};
 const receive=e=>{const m=e.data;if(!valid||closed||e.origin!==origin||e.source!==opener||m?.token!==popToken||!Number.isSafeInteger(m.seq)||m.seq<=seq)return;
  if(m.type==="plot-invalidated"){seq=m.seq;latest=Math.max(latest,m.revision);drop();note.textContent="Parent changed; refresh when its current plot is complete.";return;}
  if(m.type==="plot-error"){seq=m.seq;drop();note.textContent=String(m.message).slice(0,200);return;}
  if(m.type==="plot-close"){seq=m.seq;drop();closed=true;refresh.disabled=live.disabled=true;note.textContent="Parent closed.";return;}
  if(m.type!=="plot-image"||!Number.isSafeInteger(m.revision)||m.revision<latest||!(m.blob instanceof Blob)||m.blob.type!=="image/png"||m.blob.size>16*1024*1024)return;
  seq=m.seq;latest=m.revision;drop();url=URL.createObjectURL(m.blob);image.src=url;image.hidden=false;note.textContent="Completed revision "+m.revision+" · "+m.width+" × "+m.height+" px · read-only snapshot";
 };
 window.addEventListener("message",receive);refresh.onclick=()=>{note.textContent="Requesting current completed PNG…";send("plot-refresh");};live.onchange=()=>send(live.checked?"plot-live":"plot-manual");window.addEventListener("pagehide",()=>{send("plot-closed");closed=true;drop();window.removeEventListener("message",receive);},{once:true});send("plot-ready");
}else{

const $=id=>document.getElementById(id),status=s=>{$("status").textContent=s;};
let exportAllowed=false,lastLayoutSize=[900,650];
const commands=new CommandRegistry((d,args)=>{
 if(!(["read","scene-write","asset-write"].includes(d.effect)||d.effect==="export"&&exportAllowed))return false;
 // Validate the candidate with the same layout/tick/bar code, before state mutation.
 const state=commands.snapshot().state,target=$("plot");
 if(target.clientWidth>=220&&target.clientHeight>=180)lastLayoutSize=[target.clientWidth,target.clientHeight];
 const [w,h]=lastLayoutSize;
 if(state.field){
  let p=null,descriptor=state.descriptor;
  if(d.id==="spatial2d.configure")p={...state.settings,...args};
  if(d.id==="spatial2d.loadSlice"){
   descriptor=args.descriptor;
   if(args.restoreSettings)p={...presentationDefaults,...args.restoreSettings};
   else if(state.descriptor?.source?.sourceId===descriptor?.source?.sourceId){p={...state.settings};if(state.descriptor.source.coordinateMode!==descriptor.source.coordinateMode)Object.assign(p,{x:0,y:0,zoom:1,axisRange:"auto"});}
  }
  if(p)validatePlotLayout(descriptor,makeSpec(state.field,descriptor,p),w,h);
 }
 return true;
});
const host=new PluginHost({commands});host.discover(catalog);await host.activate("pqviewer.spatial2d");
const renderer=new SpatialPlot2DBackend($("plot"));

const presentationKeys=Object.keys(presentationDefaults);
const presentationBox=document.createElement("details");presentationBox.id="presentationDetails";
const presentationTitle=document.createElement("summary");presentationTitle.textContent="Axes, fonts, colorbars & layout";presentationBox.append(presentationTitle);
const titles={showAxes:"Show axes",xLabel:"Horizontal label (plain text / basic TeX)",yLabel:"Vertical label (plain text / basic TeX)",axisColor:"Axis / text color",axisFont:"Axis label font",axisSize:"Axis label size (px)",tickFont:"Tick font",tickSize:"Tick size (px)",tickFormat:"Tick format",tickDigits:"Decimal places",xTicks:"Horizontal tick count",yTicks:"Vertical tick count",xStep:"Horizontal tick interval (0 = count)",yStep:"Vertical tick interval (0 = count)",axisRange:"View range",xMin:"u min",xMax:"u max",yMin:"v min",yMax:"v max",marginLeft:"Extra left margin (px)",marginRight:"Extra right margin (px)",marginTop:"Extra top margin (px)",marginBottom:"Extra bottom margin (px)",showMapBar:"Show map colorbar",showGlyphBar:"Show glyph colorbar",barSide:"Colorbar side",barWidth:"Colorbar width (px)",barLength:"Colorbar length fraction",barTicks:"Colorbar tick count",barFont:"Map colorbar font",barSize:"Map colorbar size (px)",barFormat:"Map number format",barDigits:"Map decimal places",mapLabel:"Map colorbar label",glyphLabel:"Glyph colorbar label",glyphBarFont:"Glyph colorbar font",glyphBarSize:"Glyph colorbar size (px)",glyphBarFormat:"Glyph number format",glyphBarDigits:"Glyph decimal places"};
for(const k of presentationKeys){const q=host.parameters.get("spatial2d."+k),l=document.createElement("label"),e=document.createElement(q.enum?"select":"input");l.textContent=titles[k]||k;e.id=k;if(q.enum){for(const v of q.enum)e.append(new Option(v,v));}else if(q.type==="boolean"){e.type="checkbox";l.className="inline";}else if(k==="axisColor")e.type="color";else if(q.type==="number"||q.type==="integer"){e.type="number";e.step=q.type==="integer"?"1":"any";if(q.minimum!==undefined)e.min=q.minimum;if(q.maximum!==undefined)e.max=q.maximum;}else{e.type="text";e.maxLength=q.maxLength||120;}l.append(e);presentationBox.append(l);}
const applyPresentation=document.createElement("button");applyPresentation.id="applyPresentation";applyPresentation.textContent="Apply display settings";presentationBox.append(applyPresentation);
const hint=document.createElement("small");hint.textContent="Physical aspect can expand the visible range. Basic Greek symbols, Å and numeric superscripts/subscripts are rendered locally; other TeX stays literal. Colorbar values share their layer's range.";presentationBox.append(hint);
$("saveSettings").parentElement.insertBefore(presentationBox,$("saveSettings"));

const keys=["glyphCmap","glyphRange","glyphMin","glyphMax","atomSize","atomFont","manualLevels","glyphColorMode","glyphColor","glyphOpacity","glyphWidth","glyphAnchor","glyphNormalize","glyphHeads","atomLabel","showAtoms","showGlyphs","tensorMode","glyphScale","colormapId","rangeMode","min","max","contours","count","width","aspect",...presentationKeys];
for(const name of host.parameters.get("spatial2d.colormapId").enum){const o=document.createElement("option");o.value=name;o.textContent=name;$("colormapId").append(o);}
let cached=null,cacheId=null,readMs=0;
commands.subscribe(({revision,state})=>{
 if(!state.field)return;
 if(cacheId!==state.field.id){const t=performance.now();cached=host.data.read(state.field);readMs=performance.now()-t;cacheId=state.field.id;}
 renderer.setSpec(state.spec,cached,revision);
 for(const k of keys){const e=$(k);if(e.type==="checkbox")e.checked=state.settings[k];else e.value=state.settings[k];}
 $("fixed").hidden=state.settings.rangeMode!=="fixed";
 $("source").textContent=state.descriptor.quantity+" · "+state.descriptor.dimensions.join(" × ")+" · "+state.descriptor.unit;
 status("Revision "+revision+" · "+state.descriptor.statistics.validCount+" valid samples");
});
$("plot").addEventListener("plot-error",e=>status("Render error: "+e.detail));
const exec=async(id,args)=>{try{return await commands.execute(id,args);}catch(e){status(e.message);return null;}};
const configure=p=>exec("spatial2d.configure",p);
applyPresentation.onclick=()=>{const p={};for(const k of presentationKeys){const e=$(k);if(e.type==="number"&&e.value.trim()===""){status("Missing "+titles[k]);return;}p[k]=e.type==="checkbox"?e.checked:e.type==="number"?Number(e.value):e.value;}configure(p);};
let workspace=null,directRef=null;
const gridHash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,"0")).join("");
async function demoReference(){const data=demoGrid();return {data,sha256:await gridHash(JSON.stringify(data)),kind:"synthetic-demo"};}
const directReference=()=>{const s=commands.snapshot().state;return !s.descriptor?.source&&directRef?{source:null,quantity:s.descriptor.quantity,unit:s.descriptor.unit,dimensions:s.descriptor.dimensions,coordinates:s.descriptor.coordinates,provenance:structuredClone(directRef)}:null;};
const slice=connectSlice({commands,exec,status,onPrepared:(m,role,start,context)=>workspace?workspace.commitPrepared(m,role,start,context):commands.execute("spatial2d.loadSlice",m.result,start.revision),transactionContext:()=>workspace?.transactionContext()});
workspace=connectWorkspace({commands,exec,status,renderer,slice,directReference});
// Read-only owner guard for the embedded 3D panel command receiver.
window.pqviewerPanelBlocked=()=>slice.failed?"Workspace unavailable; reload page":document.body.inert||slice.pending||workspace?.panelBusy()?"Workspace transaction or field request pending":"";
// The sandboxed iframe cannot open windows. Only these trusted workspace
// buttons may create a fixed-origin panel transport; scene edits remain in 3D.
if(new URLSearchParams(location.search).get("workspace")==="2"){
 const frame=$("legacy3d"),brokers=new Map(),incoming=new Set(["panel-ready","panel-refresh","panel-live","panel-manual","panel-page","panel-command","panel-closed"]),outgoing=new Set(["panel-data","panel-ack","panel-error","panel-close"]);
 const closeBroker=s=>{if(brokers.get(s.kind)!==s)return;brokers.delete(s.kind);if(!s.win.closed)s.win.close();};
 const openBroker=(owner,kind,token,receive)=>{
  if(owner!==frame.contentWindow||!["control","selection"].includes(kind)||!/^[0-9a-f]{32}$/.test(token)||typeof receive!=="function"||window.pqviewerPanelBlocked())throw Error("Panel owner not ready");
  const old=brokers.get(kind);if(old)closeBroker(old);const url=new URL(location.pathname,location.origin);url.hash="panelPopout="+token+"&kind="+kind;
  const win=window.open(url.href,"_blank","popup,width=650,height=760");if(!win)throw Error("Popup blocked by browser");const s={kind,token,win,owner,receive};brokers.set(kind,s);
  return {win,post:m=>{if(brokers.get(kind)!==s||s.owner!==frame.contentWindow||m?.kind!==kind||m.token!==token||!outgoing.has(m.type)||!Number.isSafeInteger(m.seq))throw Error("Invalid panel transport");win.postMessage(m,location.origin);},close:()=>closeBroker(s)};
 };
 const relay=e=>{const m=e.data,s=brokers.get(m?.kind);if(!s||e.origin!==location.origin||e.source!==s.win||s.owner!==frame.contentWindow||m.token!==s.token||!incoming.has(m.type))return;try{s.receive(m);}catch(err){status("Panel transport: "+String(err.message).slice(0,200));closeBroker(s);}if(m.type==="panel-closed")closeBroker(s);};
 window.addEventListener("message",relay);frame.addEventListener("load",()=>{for(const s of brokers.values())closeBroker(s);});
 window.addEventListener("pagehide",()=>{window.removeEventListener("message",relay);for(const s of brokers.values())closeBroker(s);},{once:true});
 const row=$("planeFromSelection").parentElement;for(const kind of ["control","selection"]){const b=document.createElement("button");b.type="button";b.id="workspacePopout_"+kind;b.textContent=kind==="control"?"3D Control popout":"3D Selection popout";b.onclick=()=>{try{if(window.pqviewerPanelBlocked())throw Error(window.pqviewerPanelBlocked());const owner=frame.contentWindow,a4=owner.PQViewerA4;if(!a4?.ready())throw Error("3D viewer not ready");if(!a4.openPanel(kind,(k,t,receive)=>openBroker(owner,k,t,receive)))throw Error("See 3D panel status");}catch(e){status(e.message);}};row.append(b);}
}
const readJSON=async(f,max)=>{if(!f)throw Error("No file");if(f.size>max)throw Error("File exceeds local input budget");return validateJSONTree(JSON.parse(await f.text()),max>16384?2200000:200000);};
async function replaceGrid(read){
 if(slice.pending||document.body.inert)throw Error("Wait for current field");
 const start=commands.snapshot().revision,child=$("legacy3d")?.contentDocument?.body,old=child?.inert;document.body.inert=true;if(child)child.inert=true;
 try{const {data,sha256,kind}=await read();await commands.execute("spatial2d.load",data,start);directRef={sha256,kind};slice.invalidate();slice.directReady();status("Grid committed");}
 finally{document.body.inert=slice.failed;if(child)child.inert=old||slice.failed;}
}
$("demo").onclick=async()=>{try{await replaceGrid(demoReference);}catch(e){status("Grid rejected: "+e.message);}};
$("file").onchange=async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{await replaceGrid(async()=>{const {text,sha256}=await readHashedFile(file,24*1024*1024);return {data:validateJSONTree(JSON.parse(text),2200000),sha256,kind:"local-grid-json"};});}catch(e){status("Grid rejected: "+e.message);}};
for(const k of keys.filter(x=>!presentationKeys.includes(x)&&!["min","max","rangeMode","glyphMin","glyphMax","glyphRange"].includes(x)))$(k).onchange=e=>configure({[k]:e.target.type==="checkbox"?e.target.checked:e.target.type==="number"?Number(e.target.value):e.target.value});
$("rangeMode").onchange=e=>{if(e.target.value==="fixed"){$("fixed").hidden=false;return;}configure({rangeMode:e.target.value});};
$("glyphRange").onchange=e=>{if(e.target.value!=="fixed")configure({glyphRange:e.target.value});};
$("applyGlyphRange").onclick=()=>configure({glyphRange:$("glyphRange").value,glyphMin:Number($("glyphMin").value),glyphMax:Number($("glyphMax").value)});
$("applyRange").onclick=()=>configure({rangeMode:"fixed",min:Number($("min").value),max:Number($("max").value)});
$("reset").onclick=()=>exec("spatial2d.reset",{});
const zoom=f=>{const p=commands.snapshot().state.settings;if(p)configure({zoom:Math.min(20,Math.max(.2,p.zoom*f))});};
$("zoomIn").onclick=()=>zoom(1.25);$("zoomOut").onclick=()=>zoom(.8);
let drag=null;const pos=e=>{const r=$("plot").getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
$("plot").onpointerdown=e=>{if(e.button!==0||!renderer.L)return;drag={p:pos(e),id:e.pointerId};$("plot").setPointerCapture(e.pointerId);};
$("plot").onpointercancel=()=>{drag=null;};
$("plot").onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;const xy=pos(e);if(workspace&&Math.hypot(xy[0]-drag.p[0],xy[1]-drag.p[1])<5){drag=null;workspace.pick(...xy,e.shiftKey);return;}const a=renderer.L.inverse(...drag.p),b=renderer.L.inverse(...pos(e)),s=commands.snapshot().state.settings;drag=null;configure({x:s.x+a[0]-b[0],y:s.y+a[1]-b[1]});};
$("plot").onpointermove=e=>{const p=renderer.pick(...pos(e));$("cursor").textContent=p?"u="+p.u.toPrecision(5)+", v="+p.v.toPrecision(5)+", value="+(Number.isFinite(p.value)?p.value.toPrecision(6):"masked"):"Outside plot";};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
commands.register({id:"spatial2d.export",title:"Export PNG",effect:"export",inputSchema:{type:"object",properties:{width:{type:"integer",minimum:220},height:{type:"integer",minimum:180}},required:["width","height"],additionalProperties:false}},async(args,{revision})=>({result:{blob:await renderer.export("png",{...args,revision})}}));
$("export").onclick=async()=>{if(slice.pending||commands.snapshot().state.descriptor?.source?.quality==="preview"){status("Wait for full slice");return;}exportAllowed=true;$("export").disabled=true;try{const r=await exec("spatial2d.export",{width:Number($("pngW").value),height:Number($("pngH").value)});if(r&&!slice.failed&&!slice.pending)download(r.blob,"pqviewer-2d.png");}finally{exportAllowed=false;$("export").disabled=slice.pending;}};
const exportSize=()=>{const width=Number($("pngW").value),height=Number($("pngH").value);if(!Number.isInteger(width)||!Number.isInteger(height)||width<220||height<180||width*height>2000000)throw Error("PNG dimensions outside budget");return {width,height};};
$("saveSettings").onclick=()=>{try{if(slice.failed)throw Error("Workspace unavailable; reload page");download(new Blob([JSON.stringify({schemaVersion:1,settings:commands.snapshot().state.settings,exportSize:exportSize()},null,2)],{type:"application/json"}),"pqviewer-2d-settings.json");}catch(e){status(e.message);}};
$("settingsFile").onchange=async e=>{const rev=commands.snapshot().revision;try{const f=await readJSON(e.target.files[0],16384);if(f.schemaVersion!==1||!f.settings||typeof f.settings!=="object"||Array.isArray(f.settings))throw Error("Unknown settings schema");const q=f.exportSize;if(q&&(!Number.isInteger(q.width)||!Number.isInteger(q.height)||q.width<220||q.height<180||q.width*q.height>2000000))throw Error("Invalid saved PNG dimensions");await commands.execute("spatial2d.configure",{...presentationDefaults,...f.settings},rev);if(q){$("pngW").value=q.width;$("pngH").value=q.height;}}catch(e){status(e.message)}finally{e.target.value="";}};

const popButton=document.createElement("button");popButton.id="openPlotPopout";popButton.textContent="Popout completed PNG";$("export").before(popButton);
let popSession=null;
function popSend(s,type,fields={}){if(s&&popSession===s&&!s.win.closed)s.win.postMessage({type,token:s.token,seq:++s.seq,...fields},location.origin);}
function closePop(){const s=popSession;if(!s)return;popSend(s,"plot-close");clearTimeout(s.timer);clearInterval(s.liveTimer);popSession=null;if(!s.win.closed)s.win.close();}
async function sendPopImage(s){
 if(!s||s!==popSession||s.busy)return;s.busy=true;
 const rev=commands.snapshot().revision;
 try{
  if(slice.pending||$("export").disabled||commands.snapshot().state.descriptor?.source?.quality==="preview"||renderer.completedRevision!==rev||exportAllowed)throw Error("Wait for the current full rendered revision");
  const size=exportSize();exportAllowed=true;let r;try{r=await commands.execute("spatial2d.export",size,rev);}finally{exportAllowed=false;}
  if(s!==popSession||commands.snapshot().revision!==rev||slice.pending||renderer.completedRevision!==rev)throw Error("Plot changed during popout export");
  if(!r?.blob||r.blob.size>16*1024*1024)throw Error("Popout PNG exceeds budget");popSend(s,"plot-image",{revision:rev,blob:r.blob,...size});s.sentRevision=rev;s.invalid=false;
 }catch(e){popSend(s,"plot-error",{message:e.message});status(e.message);}finally{s.busy=false;}
}
function popReceive(e){const s=popSession,m=e.data;if(!s||e.origin!==location.origin||e.source!==s.win||m?.token!==s.token)return;
 if(m.type==="plot-closed"){clearTimeout(s.timer);clearInterval(s.liveTimer);popSession=null;return;}
 if(m.type==="plot-live"&&s.ready){s.live=true;s.attempt=null;pollPop(s);return;}if(m.type==="plot-manual"){s.live=false;return;}
 if(m.type==="plot-ready"&&!s.ready){s.ready=true;clearTimeout(s.timer);sendPopImage(s);}else if(m.type==="plot-refresh"&&s.ready)sendPopImage(s);
}
function pollPop(s){if(s!==popSession)return;if(s.win.closed){clearTimeout(s.timer);clearInterval(s.liveTimer);popSession=null;return;}if(!s.ready)return;const rev=commands.snapshot().revision,ready=!slice.failed&&!slice.pending&&!$("export").disabled&&renderer.completedRevision===rev&&commands.snapshot().state.descriptor?.source?.quality!=="preview";if(!ready){if(!s.invalid){s.invalid=true;s.sentRevision=null;popSend(s,"plot-invalidated",{revision:rev});}s.attempt=null;return;}if(s.live&&!s.busy&&s.sentRevision!==rev&&s.attempt!==rev){s.attempt=rev;sendPopImage(s);}}
window.addEventListener("message",popReceive);
let lastPopRevision=commands.snapshot().revision;const unsubPop=commands.subscribe(({revision})=>{if(revision===lastPopRevision)return;lastPopRevision=revision;if(popSession?.win.closed){clearTimeout(popSession.timer);clearInterval(popSession.liveTimer);popSession=null;}else if(popSession?.ready){popSession.invalid=true;popSession.sentRevision=null;popSession.attempt=null;popSend(popSession,"plot-invalidated",{revision});}});
popButton.onclick=()=>{if(popSession&&!popSession.win.closed){popSession.win.focus();return;}if(popSession)closePop();const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join(""),url=new URL(location.href);url.hash="plotPopout="+token;url.search="";
 const win=window.open(url.href,"_blank","popup,width=1000,height=760");if(!win){status("Popup blocked by browser");return;}const s={win,token,seq:0,ready:false,busy:false,live:false,sentRevision:null,attempt:null,invalid:false};popSession=s;s.liveTimer=setInterval(()=>pollPop(s),350);s.timer=setTimeout(()=>{if(popSession===s&&!s.ready){closePop();status("Popout handshake timed out");}},5000);
};
window.addEventListener("pagehide",()=>{unsubPop();window.removeEventListener("message",popReceive);closePop();},{once:true});

window.addEventListener("pagehide",()=>{workspace?.dispose();slice.dispose();renderer.dispose();},{once:true});
// Read-only diagnostics for the local regression harness.
window.pqviewerDiagnostics=()=>({snapshot:commands.snapshot(),counts:{...renderer.counts},timing:{readMs,render:renderer.lastTiming},completedRevision:renderer.completedRevision,bytes:host.data.bytes,slice:slice.diagnostics(),workspace3d:workspace?.diagnostics()});
const initial=await demoReference();if(await exec("spatial2d.load",initial.data))directRef={sha256:initial.sha256,kind:initial.kind};

}
