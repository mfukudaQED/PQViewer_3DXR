// Trusted legacy renderer adapter; no scientific field arrays enter this iframe.
(function(){
 "use strict";
 const core=window.PQSharedCore;
 if(!core||!core.getGL())throw Error("Legacy WebGL2 unavailable");
 const canvas=core.getCanvas(),state=()=>core.getViewerState();
 for(const ev of ["drop","dragover"])window.addEventListener(ev,e=>{e.preventDefault();e.stopImmediatePropagation();},true);
 let structure=null,packet=null,selected=[],listener=null,updating=false,raf=0,renderCount=0,structureCount=0;
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg"),poly=document.createElementNS(svg.namespaceURI,"polygon");
 svg.setAttribute("id","a3Plane");svg.setAttribute("aria-hidden","true");svg.append(poly);document.body.append(svg);
 Object.assign(svg.style,{position:"fixed",inset:"0",width:"100vw",height:"100vh",pointerEvents:"none",zIndex:"20"});
 poly.setAttribute("fill","#14b8a6");poly.setAttribute("fill-opacity",".12");poly.setAttribute("stroke","#087f8c");poly.setAttribute("stroke-width","2");poly.setAttribute("stroke-dasharray","6 3");
 const style=document.createElement("style");
 style.textContent="body{margin:0!important;overflow:hidden!important}#controlPanel{display:none!important}#main{margin:0!important;display:block!important} .plotBox{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;min-width:0!important;z-index:10;background:white} .actionButtons,.modeButtons,.plotQuickButtons{display:none!important}";document.head.append(style);
 // Keep the legacy controls in the DOM for readControls(), but isolate the actual input surface.
 const plotBox=core.getPlotBox();if(!plotBox||!plotBox.contains(canvas))throw Error("Legacy plot container missing");
 document.body.append(plotBox);plotBox.style.setProperty("z-index","2147483000","important");
 svg.style.zIndex="2147483001";
 for(const el of document.body.children)if(el!==plotBox&&el!==svg&&!["SCRIPT","STYLE","LINK"].includes(el.tagName)){el.inert=true;el.style.setProperty("visibility","hidden","important");}
 // The linked structure is read-only in A3. The legacy camera and picking remain active.
 for(const name of ["drop","dragover","keydown"])window.addEventListener(name,e=>{e.preventDefault();e.stopImmediatePropagation();},{capture:true});
 function sync(){
  raf=0;renderCount++;
  if(packet){const points=packet.vertices.map(p=>worldToScreen(p));
   if(points.every(p=>p&&p.depth>0&&Number.isFinite(p.x)&&Number.isFinite(p.y)))poly.setAttribute("points",points.map(p=>p.x+","+p.y).join(" "));else poly.removeAttribute("points");
  }else poly.removeAttribute("points");
  if(!structure||updating)return;
  const st=state();
  // Fail closed on any unexpected legacy structure mutation rather than guessing an identity.
  if(st.atoms.length!==structure.atoms.length||st.atoms.some((a,i)=>a.symbol!==structure.atoms[i].symbol||a.position.some((v,j)=>Math.abs(v-structure.atoms[i].position[j])>1e-9))){
   if(listener)listener({type:"invalid",structureId:structure.id});return;
  }
  const ids=core.selectedDisplayAtoms().filter(a=>a.rep.every(v=>v===0)).map(a=>structure.atoms[a.baseIndex]?.id).filter(Boolean);
  if(JSON.stringify(ids)!==JSON.stringify(selected)){selected=ids;if(listener)listener({type:"selection",structureId:structure.id,structureRevision:structure.revision,ids:ids.slice()});}
 }
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(sync);};
 let fieldRenderer=null;const fieldReady=import("./field-renderer.js").then(m=>fieldRenderer=m.createFieldRenderer(core));
 const original=window.render;
 if(typeof original!=="function")throw Error("Legacy render hook missing");
 window.render=function(...args){const out=original.apply(this,args);fieldRenderer?.draw();schedule();return out;};
 const ro=new ResizeObserver(()=>{core.requestRender();schedule();});ro.observe(canvas);
 function setStructure(s){
  updating=true;try{
   fieldRenderer?.set(null);structure=structuredClone(s);selected=[];packet=null;structureCount++;
   const st=state(),cfg={...st.config,repX:1,repY:1,repZ:1,repOrigin:"zero",showCell:false,showSubcellLines:false,showStructure:true,showAtoms:true,interactionMode:"navigate"};
   core.applySceneJSON({atoms:s.atoms.map(a=>({symbol:a.symbol,position:a.position.slice(),groupId:1})),cell:s.displayCell,origin:s.origin,atomGroups:[{id:1,name:"Linked field atoms"}],nextGroupId:2,manualBonds:[],deletedBonds:[],config:cfg});
   core.requestRender();
  }finally{updating=false;schedule();}
 }
 function setSelection(ids){
  if(!structure)return;
  updating=true;try{selected=ids.slice();core.selectBaseAtoms(ids.map(id=>structure.atoms.findIndex(a=>a.id===id)).filter(i=>i>=0));core.requestRender();}finally{updating=false;schedule();}
 }
 window.PQViewerA3=Object.freeze({
  async setField(p){const r=await fieldReady;if(p&&(!structure||p.sourceId!==structure.sourceId||p.sourceRevision!==structure.sourceRevision))throw Error("Stale 3D field packet");r.set(p);core.requestRender();},
  setFieldPair(key){fieldRenderer?.setPair(key);core.requestRender();},setFieldStyle(style){fieldRenderer?.setStyle(style);core.requestRender();},setStructure,setSelection,setPlane(p){packet=p?structuredClone(p):null;schedule();},
  onEvent(f){listener=f;},clear(){fieldRenderer?.set(null);structure=null;packet=null;selected=[];state().atoms=[];core.requestRebuild();core.requestRender();schedule();},
  view(){const v=core.computeViewProjection();return {view:Array.from(v.view),projection:Array.from(v.proj),viewport:[0,0,canvas.width,canvas.height],eyePosition:Array.from(v.eye)};},
  diagnostics(){const st=state();return {field:fieldRenderer?.diagnostics(),structureId:structure?.id,structureCount,renderCount,selected:selected.slice(),packet:packet?structuredClone(packet):null,planePoints:poly.getAttribute("points"),atoms:st.atoms.length,displayAtoms:st.displayAtoms.length,bonds:st.bonds?.length||0,glError:core.getGL().getError(),contextLost:core.getGL().isContextLost(),atomScreens:st.displayAtoms.map(a=>({id:structure?.atoms[a.baseIndex]?.id,screen:worldToScreen(a.position)}))};}
 });
 window.addEventListener("pagehide",()=>{fieldRenderer?.dispose();ro.disconnect();if(raf)cancelAnimationFrame(raf);listener=null;},{once:true});
 schedule();
})();
