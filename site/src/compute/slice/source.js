import {validateJSONTree} from "../../core/input-validation.js";
import {gridInverse} from "./sampling.js";
import {parseCubeVolume,parseFieldCube} from "../../compat/legacy-readers.js";
export const MAX_SOURCE_BYTES=64*1024*1024, MAX_FILE_BYTES=32*1024*1024;
const nums=s=>String(s??"").trim().split(/\s+/).filter(Boolean).map(x=>Number(x.replace(/[dD]([+-]?\d+)$/,"e$1")));
const ints=x=>Number.isSafeInteger(x);
export function readSource(text,name="source",sourceId="source-1",maxBytes=MAX_SOURCE_BYTES){
 if(typeof text!=="string"||text.length>MAX_FILE_BYTES)throw Error("Source text budget exceeded");
 text=text.replace(/\r\n?/g,"\n");
 const raw=text.split("\n"),field=raw[0]?.trim()==="PQViewer FieldCube v1";
 const meta=field?validateJSONTree(JSON.parse(raw[1])):{}, h=nums(raw[2]),rows=raw.slice(3,6).map(nums);
 if(h.length<4||!h.every(Number.isFinite)||!ints(h[0])||rows.length!==3||rows.some(r=>r.length!==4||!r.every(Number.isFinite)||!ints(r[0])||!r[0]))throw Error("Invalid source header");
 const nat=Math.abs(h[0]),dims=rows.map(r=>Math.abs(r[0])),n=dims.reduce((a,b)=>a*b,1);
 if(nat>20000||!Number.isSafeInteger(n)||dims.some(x=>x<2))throw Error("Unsupported atom/grid dimensions");
 const comp=field?Number(meta.components):1;
 if(![1,3,6,9].includes(comp)||n*Math.max(comp,comp===6?9:comp)*8>Math.min(MAX_SOURCE_BYTES,maxBytes))throw Error("Source byte budget exceeded; no thinning");
 if(!field&&(h[0]<0||h.length>4&&h[4]!==1||rows.some(r=>Math.sign(r[0])!==Math.sign(rows[0][0]))))throw Error("Multi-orbital or mixed-unit Cube unsupported in this adapter");
 for(let i=0;i<nat;i++){const a=nums(raw[6+i]);if(a.length!==(field&&a.length===4?4:5)||!a.every(Number.isFinite)||!ints(a[0])||a[0]<0||a[0]>118)throw Error("Invalid atom row");}
 const tokens=nums(raw.slice(6+nat).join(" "));if(tokens.length!==n*comp||!tokens.every(Number.isFinite))throw Error("Source value count or finite-value error");
 // Normalize Fortran D exponents for the legacy reader.
 text=text.replace(/([0-9.])[dD]([+-]?\d+)(?=\s|$)/g,"$1E$2");
 const s=field?parseFieldCube(text,name):parseCubeVolume(text,name);
 const coord=field?String(meta.coordinateUnit||"").toLowerCase():"angstrom";
 if(!["angstrom","ångström","å","bohr","a.u."].includes(coord))throw Error("Explicit supported coordinateUnit required");
 const f=coord==="bohr"||coord==="a.u."?.529177210903:1;
 const scale=v=>v.map(x=>x*f);
 const grid=(s.gridVectors||s.grid.map(x=>x.v)).map(scale),origin=scale(s.origin);
 gridInverse({grid,origin});if(!origin.every(Number.isFinite))throw Error("Invalid source origin");
 if(!s.values.every(Number.isFinite))throw Error("Non-finite canonical source values");
 const atoms=s.atoms.map((a,i)=>({id:sourceId+":atom:"+i,symbol:a.symbol,position:scale(a.position),image:[0,0,0]}));
 return {id:sourceId,revision:1,name:s.name,kind:s.kind,dimensions:dims,origin,grid,atoms,values:s.values,components:s.components||1,fieldType:s.fieldType||"scalar",unit:field?String(meta.valueUnit||"unknown"):"unknown",coordinateUnit:"Å",originalCoordinateUnit:field?meta.coordinateUnit:(rows[0][0]<0?"angstrom":"bohr"),originalBasis:s.originalBasis||"cartesian",componentOrder:s.componentOrder||"",metadata:s.metadata||{},provenance:{reader:"legacy L22–137",sourceName:name,precision:"Float64",boundary:"mask",layout:"ijk-kfastest-components"}};
}
export function describeSource(s){const {values,...meta}=s;return {...meta,byteLength:values.byteLength};}
