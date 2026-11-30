// SPDX-License-Identifier: MPL-2.0
// Only the display transform uses meters; scientific view-space remains angstroms.
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const identity=()=>[[1,0,0],[0,1,0],[0,0,1]];
const rotate=(R,v)=>R[0].map((_,i)=>R.reduce((n,c,k)=>n+c[i]*v[k],0));
const inverseRotate=(R,v)=>R.map(c=>dot(c,v));
const yaw=(v,a)=>[Math.cos(a)*v[0]+Math.sin(a)*v[2],v[1],-Math.sin(a)*v[0]+Math.cos(a)*v[2]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function worldPoint(p,d){return add(d.offset,mul(rotate(d.rotation||identity(),sub(p,d.center)),d.scale));}
export function worldRay(pose){const m=pose.transform.matrix;return {origin:[m[12],m[13],m[14]],dir:[-m[8],-m[9],-m[10]]};}
export const panel={left:-.48,bottom:-.38,z:-.9,width:.38,height:.20};
export function panelHit(ray){
  const t=(panel.z-ray.origin[2])/ray.dir[2];
  if(!Number.isFinite(t)||t<=0)return null;
  const p=add(ray.origin,mul(ray.dir,t)),u=(p[0]-panel.left)/panel.width,v=(p[1]-panel.bottom)/panel.height;
  if(u<0||u>1||v<0||v>1)return null;
  return {t,action:v<.30?(u<.55?"reset":"exit"):"panel"};
}
export function updateDisplay(d,input,dt){
  if(input.translation)d.offset=add(d.offset,input.translation);
  if(Number.isFinite(input.yaw))d.rotation=(d.rotation||identity()).map(v=>yaw(v,input.yaw*dt));
  if(Number.isFinite(input.zoom))d.scale=clamp(d.scale*Math.exp(input.zoom*dt),d.initialScale*.1,d.initialScale*10);
  return d;
}
export function createDisplayTransform(bounds){
  const center=bounds.min.map((v,i)=>(v+bounds.max[i])*.5);
  const diameter=Math.max(1,Math.hypot(...bounds.max.map((v,i)=>v-bounds.min[i])));
  if(!center.every(Number.isFinite)||!Number.isFinite(diameter))throw Error("Invalid XR scene bounds");
  const scale=1/diameter,offset=[0,0,-1.5];
  return {center,scale,initialScale:scale,offset,rotation:identity()};
}
export function scientificView(xrView,display,viewport){
  const {center,scale,offset}=display,m=xrView.transform.inverse.matrix;
  const view=Array.from(m),proj=Array.from(xrView.projectionMatrix),R=display.rotation||identity();
  for(let c=0;c<3;c++)for(let i=0;i<3;i++)view[c*4+i]=m[i]*R[c][0]+m[4+i]*R[c][1]+m[8+i]*R[c][2];
  for(let i=0;i<3;i++)view[12+i]=(m[12+i]+m[i]*offset[0]+m[4+i]*offset[1]+m[8+i]*offset[2])/scale-view[i]*center[0]-view[4+i]*center[1]-view[8+i]*center[2];
  for(let i=0;i<12;i++)proj[i]*=scale;
  const t=xrView.transform.position;
  const eye=add(center,inverseRotate(R,mul(sub([t.x,t.y,t.z],offset),1/scale)));
  return {view,proj,eye,worldView:Array.from(m),worldProj:Array.from(xrView.projectionMatrix),origin:[viewport.x,viewport.y],width:viewport.width,height:viewport.height,distance:Math.hypot(...eye.map((v,i)=>v-center[i]))};
}
export function scientificRay(pose,display){
  const ray=worldRay(pose),R=display.rotation||identity();
  return {origin:add(display.center,inverseRotate(R,mul(sub(ray.origin,display.offset),1/display.scale))),dir:inverseRotate(R,ray.dir)};
}
export function createXRSessionController({getGL,bounds,drawView,prepareFrame,restore,pick,canStart,onState=()=>{},onError=console.error}){
  let session=null,starting=false,space=null,display=null,ready=false,lastTime=null,error=null;
  const grips=new Map();
  const status=()=>({active:!!session&&ready,starting,error});
  const notify=()=>onState(status());
  function resetModel(){if(display){display=createDisplayTransform(bounds());grips.clear();}}
  const supported=()=>globalThis.navigator?.xr?.isSessionSupported("immersive-vr")??Promise.resolve(false);
  function reset(s){
    if(session!==s)return;
    session=null;space=null;display=null;ready=false;grips.clear();lastTime=null;
    restore();notify();
  }
  async function start(){
    if(starting||session||!canStart())throw Error("XR unavailable or busy");
    if(!globalThis.navigator?.xr||!globalThis.navigator?.userActivation?.isActive)throw Error("XR requires a supported device and explicit user activation");
    const gl=getGL();if(!gl||gl.isContextLost())throw Error("WebGL unavailable");
    starting=true;error=null;notify();let s;
    try{
      s=await navigator.xr.requestSession("immersive-vr");
      session=s;s.addEventListener("end",()=>reset(s),{once:true});
      await gl.makeXRCompatible();
      if(session!==s||!canStart())throw Error("XR start cancelled");
      s.updateRenderState({baseLayer:new XRWebGLLayer(s,gl,{alpha:false,depth:true,antialias:true}),depthNear:.03,depthFar:100});
      space=await s.requestReferenceSpace("local");
      if(session!==s)throw Error("XR session ended");
      display=createDisplayTransform(bounds());ready=true;notify();
      s.addEventListener("squeezestart",e=>{if(session===s)grips.set(e.inputSource,null);});
      s.addEventListener("squeezeend",e=>grips.delete(e.inputSource));
      s.addEventListener("inputsourceschange",e=>{for(const source of e.removed||[])grips.delete(source);});
      s.addEventListener("select",e=>{
        if(session!==s||!space||!display)return;
        const pose=e.frame.getPose(e.inputSource.targetRaySpace,space);
        if(pose)try{
          const hit=panelHit(worldRay(pose));
          if(hit){if(hit.action==="reset")resetModel();else if(hit.action==="exit")stop().catch(onError);return;}
          if(canStart())pick(scientificRay(pose,display));
        }catch(e){onError(e);}
      });
      const frame=(time,f)=>{
        if(session!==s)return;
        try{
          if(gl.isContextLost())throw Error("XR WebGL context lost");
          const pose=f.getViewerPose(space),layer=s.renderState.baseLayer;
          const dt=lastTime===null?0:clamp((time-lastTime)*.001,0,.05);lastTime=time;
          if(pose&&layer){
            const rays=[];let moved=false;
            for(const input of s.inputSources||[]){
              const p=f.getPose(input.targetRaySpace,space);
              if(p){const ray=worldRay(p),hit=panelHit(ray);rays.push({...ray,length:Math.min(hit?.t??2,2)});}
              if(grips.has(input)){
                const g=input.gripSpace?f.getPose(input.gripSpace,space):p;
                const prior=grips.get(input),position=g?worldRay(g).origin:null;
                if(position&&prior&&!moved){updateDisplay(display,{translation:sub(position,prior)},dt);moved=true;}
                grips.set(input,position);
              }
              const axes=input.gamepad?.mapping==="xr-standard"?input.gamepad.axes:null;
              if(axes?.length>=4){const x=axes[2],y=axes[3];updateDisplay(display,{yaw:Math.abs(x)>.18?x*1.5:0,zoom:Math.abs(y)>.18?-y*1.2:0},dt);}
            }
            prepareFrame(time);
            const draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),vp=gl.getParameter(gl.VIEWPORT),sc=gl.getParameter(gl.SCISSOR_BOX),enabled=gl.isEnabled(gl.SCISSOR_TEST);
            try{
              gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.enable(gl.SCISSOR_TEST);
              for(const eye of pose.views){
                const v=layer.getViewport(eye);if(!v)continue;
                gl.viewport(v.x,v.y,v.width,v.height);gl.scissor(v.x,v.y,v.width,v.height);
                gl.colorMask(true,true,true,true);gl.depthMask(true);
                drawView({...scientificView(eye,display,v),display,rays});
              }
            }finally{
              gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);gl.viewport(...vp);gl.scissor(...sc);if(!enabled)gl.disable(gl.SCISSOR_TEST);
            }
          }else for(const k of grips.keys())grips.set(k,null);
          if(session===s)s.requestAnimationFrame(frame);
        }catch(e){error=e.message;onError(e);s.end().catch(()=>reset(s));}
      };
      s.requestAnimationFrame(frame);
    }catch(e){error=e.message;if(s){try{await s.end();}catch{}reset(s);}throw e;}
    finally{starting=false;notify();}
  }
  async function stop(){const s=session;if(s)await s.end();}
  return Object.freeze({supported,start,stop,status,resetModel,displayStatus:()=>display?structuredClone(display):null});
}
