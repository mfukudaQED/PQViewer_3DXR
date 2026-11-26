import {gridInverse,makePlane,sample,projectAtoms} from "./sampling.js";
import {scalarValue,glyph} from "./glyphs.js";
export async function buildSlice(s,request,{cancel=()=>false,yieldTask=()=>Promise.resolve(),overlay=null}={}){
 const {sourceId,sourceRevision,requestId,quality,plane:definition,component="magnitude",atomTolerance=.75,glyphDensity=15,periodicImages=false,glyphComponent="magnitude"}=request;
 if(sourceId!==s.id||sourceRevision!==s.revision)throw Error("Stale source revision");
 if(!["preview","full"].includes(quality))throw Error("Invalid quality");
 const plane=makePlane(s,definition),[a,b,c,d]=plane.extent,du=b-a,dv=d-c,max=quality==="preview"?96:512;
 const w=Math.max(2,Math.round(max*du/Math.max(du,dv))),h=Math.max(2,Math.round(max*dv/Math.max(du,dv))),dx=du/(w-1),dy=dv/(h-1);
 const values=new Float64Array(w*h),mask=new Uint8Array(w*h),inv=gridInverse(s);let min=Infinity,maxValue=-Infinity,count=0;
 const method=request.interpolation||"trilinear";
 for(let j=0;j<h;j++){
  if(j%8===0){await yieldTask();if(cancel())throw Error("Canceled");}
  for(let i=0;i<w;i++){const k=j*w+i,T=sample(s,inv,plane.world(a+i*dx,c+j*dy),method),v=T?scalarValue(s,T,plane,component):NaN;values[k]=v;if(Number.isFinite(v)){mask[k]=1;min=Math.min(min,v);maxValue=Math.max(maxValue,v);count++;}}
 }
 const glyphs=[];let rejectedGlyphs=0;
 const gs=overlay||s,ginv=gs===s?inv:gridInverse(gs);
 if(!Number.isInteger(glyphDensity)||glyphDensity<2||glyphDensity>40)throw Error("Invalid glyph density");
 if(request.overlayId&&(!overlay||overlay.id!==request.overlayId||overlay.revision!==request.overlayRevision))throw Error("Stale overlay revision");
 if(gs.components>1)for(let j=0;j<glyphDensity;j++)for(let i=0;i<glyphDensity;i++){
  const u=a+(i+.5)*du/glyphDensity,v=c+(j+.5)*dv/glyphDensity,T=sample(gs,ginv,plane.world(u,v),"nearest");if(!T)continue;const g=glyph(gs,T,plane,u,v);if(g){g.colorValue=scalarValue(gs,T,plane,glyphComponent);if(g.kind==="vector"){g.cartesian=T;g.direction=plane.direction(g.x,g.y);}else{g.d1=plane.direction(...g.v1);g.d2=plane.direction(...g.v2);}glyphs.push(g);}else rejectedGlyphs++;
 }
 const atoms=projectAtoms(s,plane,atomTolerance,periodicImages),planeMeta={origin:plane.origin,normal:plane.normal,basisU:plane.basisU,basisV:plane.basisV,extent:plane.extent,displayU:plane.displayU,displayV:plane.displayV};
 const unit=s.fieldType==="tensor"&&component==="det"?"("+s.unit+")²":s.unit;
 return {descriptor:{kind:"Field2D",dimensions:[w,h],coordinates:{origin:[a,c],stepU:[dx,0],stepV:[0,dy],unit:plane.coordinateMode==="physical"?"Å":plane.coordinateMode==="grid"?"grid":"fractional",sampling:"nodes",plane:planeMeta},quantity:s.name+" · "+s.fieldType+(s.components>1?" "+component:""),unit,components:[{kind:"scalar"}],layout:"x-fastest",statistics:{min:count?min:null,max:count?maxValue:null,validCount:count,invalidCount:w*h-count},source:{...request,plane:planeMeta,planeDefinition:definition,extent:[a,b,c,d],resolution:{width:w,height:h},coordinateMode:plane.coordinateMode,boundaryMode:"mask",interpolation:method},provenance:s.provenance,atoms,glyphs,rejectedGlyphs,glyphUnit:gs.fieldType==="tensor"&&glyphComponent==="det"?"("+gs.unit+")²":gs.unit,glyphSource:{id:gs.id,revision:gs.revision,name:gs.name,component:glyphComponent,provenance:gs.provenance}},arrays:{values,mask}};
}
