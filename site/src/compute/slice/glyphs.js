import {dot} from "./sampling.js";
// Legacy L432–433 tensor contraction/eigensystem; require a symmetric tensor.
export function tensorApply(T,a,b){return a[0]*(T[0]*b[0]+T[1]*b[1]+T[2]*b[2])+a[1]*(T[3]*b[0]+T[4]*b[1]+T[5]*b[2])+a[2]*(T[6]*b[0]+T[7]*b[1]+T[8]*b[2]);}
export function eig2(a,b,d){
 const tr=(a+d)/2,del=Math.hypot((a-d)/2,b),l1=tr+del,l2=tr-del,theta=.5*Math.atan2(2*b,a-d);
 return {l1,l2,v1:[Math.cos(theta),Math.sin(theta)],v2:[-Math.sin(theta),Math.cos(theta)]};
}
export function symmetric(T){const m=Math.max(...T.map(Math.abs),1e-300);return [[1,3],[2,6],[5,7]].every(([a,b])=>Math.abs(T[a]-T[b])<=1e-10*m);}
export function scalarValue(s,T,p,component="magnitude"){
 if(s.fieldType==="scalar")return T[0];
 if(s.fieldType==="vector"){if(component==="u")return dot(T,p.basisU);if(component==="v")return dot(T,p.basisV);if(component==="normal")return dot(T,p.normal);if(["x","y","z"].includes(component))return T[["x","y","z"].indexOf(component)];return Math.hypot(...T);}
 if(component==="magnitude")return Math.hypot(...T);
 if(!symmetric(T))return NaN;
 const a=tensorApply(T,p.basisU,p.basisU),b=tensorApply(T,p.basisU,p.basisV),d=tensorApply(T,p.basisV,p.basisV),e=eig2(a,b,d);
 return component==="trace"?a+d:component==="det"?a*d-b*b:component==="eig2"?e.l2:e.l1;
}
export function glyph(s,T,p,u,v){
 if(s.fieldType==="vector")return {kind:"vector",u,v,x:dot(T,p.basisU),y:dot(T,p.basisV),magnitude:Math.hypot(...T)};
 if(s.fieldType==="tensor"&&symmetric(T)){const a=tensorApply(T,p.basisU,p.basisU),b=tensorApply(T,p.basisU,p.basisV),d=tensorApply(T,p.basisV,p.basisV);return {kind:"tensor",u,v,...eig2(a,b,d)};}
 return null;
}
