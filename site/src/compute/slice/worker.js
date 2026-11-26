import {readHashedFile} from "../../core/input-validation.js";
import {buildField3D} from "./field3d.js";
import {readSource,describeSource,MAX_FILE_BYTES,MAX_SOURCE_BYTES} from "./source.js";
import {buildSlice} from "./engine.js";
import {gridGeometry} from "../../plot/spatial2d/grid.js";
import {makeColorScale} from "../../plot/spatial2d/color.js";
import {contourLevels,contourSegments} from "../../plot/spatial2d/contours.js";
let source=null,overlay=null,aux=null,generation=0;const cache=new Map();let geometryCache=null,stage=null,activated=null;
// Yield to the worker event loop without nested timer clamping.
// Keep every existing row-boundary generation check and FIFO waiter.
const yieldChannel=new MessageChannel(),yieldWaiters=[];
yieldChannel.port1.onmessage=()=>{const resolve=yieldWaiters.shift();if(resolve)resolve();};
const yieldTask=()=>new Promise(resolve=>{yieldWaiters.push(resolve);yieldChannel.port2.postMessage(0);});
const copyResult=r=>({descriptor:structuredClone(r.descriptor),arrays:{values:r.arrays.values.slice(),mask:r.arrays.mask.slice()}});
self.onmessage=async({data:m})=>{
 const token=++generation;
 try{
  if(m.type==="cancel"||m.type==="rollbackLoad"){if(activated){({source,overlay,aux}=activated);activated=null;cache.clear();geometryCache=null;}stage=null;if(m.type==="rollbackLoad")self.postMessage({type:"rolledBack",id:m.id});return;}
  // Acknowledge reversible activation before the main-thread Command commits.
  if(m.type==="commitLoad"){if(activated||!stage||stage.id!==m.stageId)throw Error("Missing prepared field");activated={id:stage.id,source,overlay,aux};({source,overlay,aux}=stage);stage=null;cache.clear();geometryCache=null;self.postMessage({type:"activated",id:m.id});return;}
  if(m.type==="finalizeLoad"){if(!activated||activated.id!==m.stageId)throw Error("Missing activated field");activated=null;self.postMessage({type:"finalized",id:m.id});return;}
  if(m.type==="clear"){stage=activated=null;source=null;overlay=null;aux=null;cache.clear();geometryCache=null;return;}
  if(activated)throw Error("Field activation awaiting finalize or rollback");
  if(m.type==="prepareLoad"||m.type==="prepareRestore"){
   stage=null;let ns=source,no=overlay,na=aux;
   if(m.type==="prepareLoad"){
    const role=m.role;if(!["source","overlay","aux"].includes(role))throw Error("Invalid field role");
    let next=null;if(m.file){const {text,sha256}=await readHashedFile(m.file,MAX_FILE_BYTES);if(token!==generation)return;
     const live=[source,overlay,aux].reduce((a,x)=>a+(x?.values.byteLength||0),0);
     next=readSource(text,m.file.name,m.sourceId,MAX_SOURCE_BYTES-live);next.provenance.sha256=sha256;
     if(live+next.values.byteLength>MAX_SOURCE_BYTES)throw Error("Replacement staging byte budget exceeded; clear old data first");
    }
    if(role==="source"){if(!next)throw Error("Source required");ns=next;no=na=null;}
    else if(role==="overlay"){if(!ns||next?.components===1)throw Error("Overlay requires vector/tensor data and background");no=next;}
    else {if(!ns||next&&next.components!==1)throw Error("Auxiliary scalar requires scalar data and background");na=next;}
   }else{
    if(!source||source.id!==m.sourceId||source.revision!==m.sourceRevision||source.provenance.sha256!==m.sha256)throw Error("Stale restore source");
    const ids=m.atomIds;if(!Array.isArray(ids)||ids.length!==source.atoms.length||new Set(ids).size!==ids.length||ids.some(x=>typeof x!=="string"||!/^[a-zA-Z0-9_:-]{1,100}$/.test(x)))throw Error("Invalid restored atom IDs");
    ns={...source,atoms:source.atoms.map((a,i)=>({...a,id:ids[i]})),stableStructureId:m.structureId};if(no){const a=m.overlayAtomIds;if(!Array.isArray(a)||a.length!==no.atoms.length||new Set(a).size!==a.length||a.some(x=>typeof x!=="string"||!/^[a-zA-Z0-9_:-]{1,100}$/.test(x)))throw Error("Invalid overlay atom IDs");no={...no,atoms:no.atoms.map((x,i)=>({...x,id:a[i]}))};}
   }
   const choices=v=>v.fieldType==="vector"?["magnitude","x","y","z","u","v","normal"]:v.fieldType==="tensor"?["magnitude","eig1","eig2","trace","det"]:["magnitude"];
   const q={...m.request,sourceId:ns.id,sourceRevision:ns.revision,requestId:m.id,quality:"full"};
   delete q.overlayId;delete q.overlayRevision;if(no){q.overlayId=no.id;q.overlayRevision=no.revision;}
   if(m.type==="prepareLoad"){if(!choices(ns).includes(q.component))q.component="magnitude";if(!choices(no||ns).includes(q.glyphComponent))q.glyphComponent="magnitude";}
   const result=await buildSlice(ns,q,{cancel:()=>token!==generation,yieldTask,overlay:no});if(token!==generation)return;
   let packet=null;if(m.fieldOptions)packet=buildField3D(ns,{sourceId:ns.id,sourceRevision:ns.revision,requestId:m.id,options:m.fieldOptions,...(no?{overlayId:no.id}:{})},no,na);
   const transfers=Object.values(result.arrays).map(a=>a.buffer);if(packet)transfers.push(packet.lines.buffer,packet.arrows.buffer,...packet.mesh.flatMap(v=>[v.positions.buffer,v.normals.buffer,v.scalars.buffer]));
   stage={id:m.id,source:ns,overlay:no,aux:na};
   self.postMessage({type:"prepared",id:m.id,result,packet,request:q,source:describeSource(ns),overlay:no?describeSource(no):null,aux:na?describeSource(na):null},transfers);return;
  }
  if(m.type==="field3d"){const {requestId,...keyArgs}=m.request,key=JSON.stringify(keyArgs),hit=geometryCache?.key===key;const p=hit?geometryCache.packet:buildField3D(source,m.request,overlay,aux);if(!hit)geometryCache={key,packet:p};const packet=structuredClone(p);packet.requestId=requestId;const transfer=[packet.lines.buffer,packet.arrows.buffer,...packet.mesh.flatMap(v=>[v.positions.buffer,v.normals.buffer,v.scalars.buffer])];self.postMessage({type:"field3d",id:m.id,packet,cacheHit:hit,options:m.request.options},transfer);return;}
  if(m.type!=="slice"||!source)throw Error("No source");
  const {requestId,...scientific}=m.request,key=JSON.stringify(scientific);let r=cache.get(key);const start=performance.now(),timing={yieldMs:0,yields:0};const timedYield=async()=>{const t=performance.now();await yieldTask();timing.yieldMs+=performance.now()-t;timing.yields++;};
  if(!r){r=await buildSlice(source,m.request,{cancel:()=>token!==generation,yieldTask:timedYield,overlay: m.request.overlayId?overlay:null});if(token!==generation)return;cache.set(key,r);while(cache.size>2)cache.delete(cache.keys().next().value);}
  timing.buildMs=performance.now()-start;const copyStart=performance.now();const result=copyResult(r);result.descriptor.source.requestId=requestId;
  timing.copyMs=performance.now()-copyStart;const contourStart=performance.now();
  if(m.request.quality==="full"&&m.settings?.contours){
   const scale=makeColorScale(result.descriptor.statistics,m.settings,result.descriptor.unit),levels=contourLevels(scale,m.settings.count,m.settings.manualLevels?.trim()?m.settings.manualLevels.trim().split(/[\s,;]+/).map(Number):undefined);
   const segments=contourSegments(gridGeometry(result.descriptor),result.arrays.values,result.arrays.mask,levels);
   const packed=new Float64Array(segments.length*4);segments.forEach((s,i)=>packed.set([...s.a,...s.b],4*i));result.arrays.contours=packed;result.descriptor.precomputedLevels=levels;
  }
  if(token!==generation)return;
  timing.contourMs=performance.now()-contourStart;timing.sent=performance.timeOrigin+performance.now();self.postMessage({type:"slice",id:m.id,result,timing,cacheHit:!!cache.get(key)&&r.descriptor.source.requestId!==requestId},Object.values(result.arrays).map(a=>a.buffer));
 }catch(e){if(token===generation)self.postMessage({type:"error",id:m.id,operation:m.type,error:e.message});}
};
