// Marching squares edge interpolation adapted from legacy L426–428.
// Unlike the legacy implementation, masked cells are never filled or decimated.
import {clamp} from "./color.js";
export function contourLevels(scale,count,manual){
 if(manual!==undefined){if(!Array.isArray(manual)||manual.length>120||!manual.every(Number.isFinite))throw Error("Invalid contour levels");return [...new Set(manual)].sort((a,b)=>a-b);}
 if(scale.resolvedMin===null)return [];
 const n=Math.max(2,Math.min(120,Math.round(count||12))),out=[];
 for(let i=1;i<n;i++)out.push(scale.resolvedMin+(scale.resolvedMax-scale.resolvedMin)*i/n);return out;
}
export function contourSegments(g,values,mask,levels,{maxSegments=500000,maxWork=20000000}={}){
 if((g.w-1)*(g.h-1)*levels.length>maxWork)throw Error("Contour work budget exceeded");
 const out=[];
 for(const lev of levels){
  for(let y=0;y<g.h-1;y++)for(let x=0;x<g.w-1;x++){
   const i0=y*g.w+x,i1=i0+1,i2=(y+1)*g.w+x+1,i3=i2-1;
   const a=values[i0],b=values[i1],c=values[i2],d=values[i3];
   if(!mask[i0]||!mask[i1]||!mask[i2]||!mask[i3]||!Number.isFinite(a)||!Number.isFinite(b)||!Number.isFinite(c)||!Number.isFinite(d))continue;
   // Uniform-side cells cannot have any crossing; keep edge and saddle rules unchanged.
   const side=a<lev;if((b<lev)===side&&(c<lev)===side&&(d<lev)===side)continue;
   const vs=[a,b,c,d],p=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],pts=[];
   for(let k=0;k<4;k++){const l=(k+1)%4,a=vs[k],b=vs[l];if((a<lev)===(b<lev))continue;const t=clamp((lev-a)/(b-a),0,1);pts.push([p[k][0]+(p[l][0]-p[k][0])*t,p[k][1]+(p[l][1]-p[k][1])*t]);}
   const add=(a,b)=>{if(out.length>=maxSegments)throw Error("Contour segment budget exceeded");if(a[0]!==b[0]||a[1]!==b[1])out.push({level:lev,a:g.world(...a),b:g.world(...b)});};
   if(pts.length===2)add(pts[0],pts[1]);
   else if(pts.length===4){
    // Bilinear asymptotic decider. Exact saddle tie chooses the first pairing.
    const d=vs.map(v=>v-lev),s=Math.max(...d.map(Math.abs)),q=(d[0]/s)*(d[2]/s)-(d[1]/s)*(d[3]/s);
    if(q>=0){add(pts[0],pts[1]);add(pts[2],pts[3]);}else{add(pts[0],pts[3]);add(pts[1],pts[2]);}
   }
  }
 }return out;
}
