import {validateJSONTree} from "../src/core/input-validation.js";
import {validate} from "../src/core/host.js";
const finite=x=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=1e5,vec=x=>Array.isArray(x)&&x.length===3&&x.every(finite);
export function prepareReference(ref,current,state,settingsSchema,direct=null){
 validateJSONTree(ref);
 if(ref?.schemaVersion!==1||ref.kind!=="PQViewer workspace reference (development)"||typeof ref.linked!=="boolean"||!ref.structureScene||!ref.structure||!ref.plot?.descriptor||!ref.field)throw Error("Invalid workspace reference");
 if(!!state.workspace!==ref.linked)throw Error("Load matching linked or independent data first");
 if(ref.linked&&ref.md)throw Error("MD is not a linked Field source");
 if(ref.structure.id!==ref.structureScene.pqStructureId||!Array.isArray(ref.structureScene.atoms))throw Error("Invalid saved structure identity");
 const sceneIds=ref.structureScene.atoms.map(a=>a.pqStableId),validIds=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(x=>typeof x==="string"&&/^[a-zA-Z0-9_:-]{1,100}$/.test(x));
 const selected=ref.structure.selectedIds;
 if(!validIds(sceneIds)||!validIds(selected)||selected.some(x=>!sceneIds.includes(x)))throw Error("Invalid saved selection or atom IDs");
 validate(settingsSchema,ref.plot.settings);
 if(ref.plot.settings.rangeMode==="fixed"&&ref.plot.settings.max<=ref.plot.settings.min||ref.plot.settings.glyphRange==="fixed"&&ref.plot.settings.glyphMax<=ref.plot.settings.glyphMin)throw Error("Invalid saved range");
 if(!ref.plot.descriptor.source){
  if(ref.linked||ref.field3d||["source","overlay","aux"].some(k=>ref.field[k]||current[k])||state.descriptor?.source||!direct)throw Error("Load matching independent Grid first");
  const q=ref.plot.descriptor,identity=x=>JSON.stringify([x.quantity,x.unit,x.dimensions,x.coordinates?.origin,x.coordinates?.stepU,x.coordinates?.stepV,x.coordinates?.unit,x.coordinates?.sampling,x.provenance?.kind,x.provenance?.sha256]);
  if(!/^[a-f0-9]{64}$/.test(q.provenance?.sha256)||identity(q)!==identity(direct))throw Error("Independent Grid SHA-256 / geometry mismatch");
  return {mode:"direct",scene:ref.structureScene,selected,settings:ref.plot.settings,md:ref.md??null};
 }
 if(!current.source||!ref.field.source||(!ref.linked&&ref.field3d))throw Error("Load matching Field source; detached references cannot contain a 3D field");

 
 for(const key of ["source","overlay","aux"]){const saved=ref.field?.[key]??null,live=current[key]??null;if(!saved&&!live)continue;
 if(!saved||!live||!(/^[a-f0-9]{64}$/.test(saved.provenance?.sha256))||saved.provenance.sha256!==live.provenance?.sha256||saved.revision!==live.revision)throw Error("Source SHA-256 / revision mismatch: "+key);
 const fingerprint=x=>JSON.stringify([x.dimensions,x.origin,x.grid,x.coordinateUnit,x.fieldType,x.components,x.unit,x.atoms.map(a=>[a.symbol,a.position])]);if(fingerprint(saved)!==fingerprint(live))throw Error("Source geometry/atom order mismatch: "+key);}
 const s=ref.plot.descriptor.source,live=current.source,plane=s.planeDefinition;
 if(s.sourceId!==ref.field.source.id||s.sourceRevision!==ref.field.source.revision||ref.structure.id!==ref.structureScene.pqStructureId||s.quality!=="full"||s.interpolation!=="trilinear")throw Error("Stale or unsupported saved reference");
 if(!plane||!["axis","pointNormal","threePoints"].includes(plane.mode))throw Error("Invalid saved plane");
 if(plane.mode==="axis"&&(!["x","y","z"].includes(plane.axis)||!Number.isFinite(plane.position)||plane.position<0||plane.position>1||plane.positionUnit!=="fractional"||!["physical","fractional","grid"].includes(plane.coordinateMode)))throw Error("Invalid saved axis plane");
 if(plane.mode==="pointNormal"&&(!vec(plane.point)||!vec(plane.normal)))throw Error("Invalid saved point/normal");
 if(plane.mode==="threePoints"&&(!Array.isArray(plane.points)||plane.points.length!==3||!plane.points.every(vec)))throw Error("Invalid saved three-point plane");
 const choices=v=>v.fieldType==="vector"?["magnitude","x","y","z","u","v","normal"]:v.fieldType==="tensor"?["magnitude","eig1","eig2","trace","det"]:["magnitude"];
 if(!choices(live).includes(s.component)||!choices(current.overlay||live).includes(s.glyphComponent)||!Number.isFinite(s.atomTolerance)||s.atomTolerance<0||s.atomTolerance>1e5||!Number.isInteger(s.glyphDensity)||s.glyphDensity<2||s.glyphDensity>40||typeof s.periodicImages!=="boolean")throw Error("Invalid saved slice settings");
 const ids=ref.field.source.atoms.map(a=>a.id),sceneAtoms=ref.structureScene.atoms,cell=live.grid.map((g,i)=>g.map(x=>x*(live.dimensions[i]-1)));
 if(!validIds(ids))throw Error("Invalid Field atom IDs");
 if(ref.linked&&(sceneAtoms.length!==ids.length||!ref.structureScene.pqFieldDomain||JSON.stringify([ref.structureScene.cell,ref.structureScene.origin,sceneAtoms.map(a=>[a.pqStableId,a.symbol,a.position])])!==JSON.stringify([cell,live.origin,ref.field.source.atoms.map(a=>[a.id,a.symbol,a.position])])||selected.some(x=>!ids.includes(x))))throw Error("Saved Scene geometry or atom IDs mismatch");
 const structureId=ref.linked?ref.structureScene.pqStructureId:(ref.field.source.stableStructureId??ref.field.source.id+":structure");
 if(typeof structureId!=="string"||!/^[a-zA-Z0-9_:-]{1,100}$/.test(structureId))throw Error("Invalid Field structure identity");
 const field3d=ref.field3d;
 if(field3d){if(field3d.sourceId!==ref.field.source.id||field3d.sourceRevision!==ref.field.source.revision||!field3d.options||!field3d.style||typeof field3d.pair!=="string")throw Error("Missing or stale 3D build recipe");
 const q=field3d.options,allowed=["isoPositiveColor","isoNegativeColor","isoOpacity","isoColorMode","isoPalette","isoRange","isoMin","isoMax","pairOpacity","clip","clipSource","clipMode","clipIso","integralSource","integralQuantity","integralMethod","iso","threshold","negative","periodic","sigma","glyph","stride","scale","normalize","representation","lagrange","candidate","refined"];
 if(Object.keys(q).some(k=>!allowed.includes(k)))throw Error("Unknown 3D option");if(q.clipMode!==undefined&&!["signed","absolute"].includes(q.clipMode))throw Error("Invalid clip metric");
 for(const k of ["iso","negative","periodic","glyph","normalize","clip"])if(typeof q[k]!=="boolean")throw Error("Invalid 3D option "+k);
 for(const k of ["threshold","sigma","stride","scale","candidate","refined","isoOpacity","isoPalette","isoMin","isoMax","pairOpacity","clipIso"])if(typeof q[k]!=="number"||!Number.isFinite(q[k]))throw Error("Invalid 3D number "+k);
 for(const k of ["isoPositiveColor","isoNegativeColor"])if(!/^#[0-9a-f]{6}$/i.test(q[k]))throw Error("Invalid 3D color");
 for(const [k,values] of Object.entries({isoColorMode:["solid","gradient","cube"],isoRange:["auto","fixed"],clipSource:["source","aux"],integralQuantity:["magnitude","x","y","z"],integralMethod:["centroid","vertexAverage"],representation:["arrow","line","principal","ellipsoid","astroid"],lagrange:["none","points","basin"]}))if(!values.includes(q[k]))throw Error("Invalid 3D choice "+k);
 if(q.integralSource!==undefined&&!["source","aux","vector"].includes(q.integralSource))throw Error("Invalid integration source");
 const t=field3d.style;if(t.rangeMode!==undefined&&!["auto","fixed"].includes(t.rangeMode))throw Error("Invalid saved field range mode");const rgba=x=>Array.isArray(x)&&x.length===4&&x.every(v=>typeof v==="number"&&v>=0&&v<=1);
 if(!rgba(t.positive)||!rgba(t.negative)||!Number.isFinite(t.pairOpacity)||t.pairOpacity<0||t.pairOpacity>1||![0,1,2,3].includes(t.palette)||t.range!==null&&(!Array.isArray(t.range)||t.range.length!==2||!t.range.every(Number.isFinite)||t.range[1]<=t.range[0])||field3d.pair!=="all"&&!/^\d+,\d+$/.test(field3d.pair))throw Error("Invalid saved 3D style or pair");
 }
 return {mode:ref.linked?"linked":"detached",md:ref.md??null,atomIds:ids,structureId,field3d,overlayAtomIds:ref.field.overlay?.atoms.map(a=>a.id),request:{plane,interpolation:s.interpolation,component:s.component,atomTolerance:s.atomTolerance,periodicImages:s.periodicImages,glyphDensity:s.glyphDensity,glyphComponent:s.glyphComponent},settings:ref.plot.settings,scene:ref.structureScene,selected};
}
